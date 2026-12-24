import csv
import io
import re
from dataclasses import dataclass
from enum import StrEnum
from pathlib import Path

import numpy as np
import pandas as pd
from pydantic import BaseModel, Field


class DataQualityStatus(StrEnum):
    VALID = "valid"
    VALID_WITH_WARNINGS = "valid_with_warnings"
    INVALID = "invalid"


@dataclass(frozen=True)
class SensorSpec:
    name: str
    default_unit: str
    aliases: tuple[str, ...]


SENSOR_SPECS: tuple[SensorSpec, ...] = (
    SensorSpec(
        name="engine_rpm",
        default_unit="rpm",
        aliases=(
            "engine_rpm",
            "rpm",
            "engine_speed",
            "rev",
            "revs",
            "revolutions_per_minute",
            "tach",
            "tachometer",
            "pid_0c",
        ),
    ),
    SensorSpec(
        name="vehicle_speed",
        default_unit="km/h",
        aliases=(
            "vehicle_speed",
            "speed",
            "vss",
            "car_speed",
            "veh_speed",
            "road_speed",
            "pid_0d",
        ),
    ),
    SensorSpec(
        name="engine_coolant_temp",
        default_unit="°C",
        aliases=(
            "engine_coolant_temp",
            "engine_coolant_temperature",
            "coolant_temp",
            "coolant_temperature",
            "ect",
            "water_temp",
            "coolant",
            "pid_05",
        ),
    ),
    SensorSpec(
        name="intake_air_temp",
        default_unit="°C",
        aliases=(
            "intake_air_temp",
            "intake_air_temperature",
            "intake_temp",
            "iat",
            "air_intake_temp",
            "pid_0f",
        ),
    ),
    SensorSpec(
        name="mass_air_flow",
        default_unit="g/s",
        aliases=(
            "mass_air_flow",
            "mass_airflow",
            "maf",
            "maf_rate",
            "airflow",
            "air_flow",
            "air_flow_rate",
            "pid_10",
        ),
    ),
    SensorSpec(
        name="throttle_position",
        default_unit="%",
        aliases=(
            "throttle_position",
            "throttle_pos",
            "throttle",
            "tps",
            "absolute_throttle_position",
            "relative_throttle_position",
            "throttle_pct",
            "pid_11",
        ),
    ),
    SensorSpec(
        name="engine_load",
        default_unit="%",
        aliases=(
            "engine_load",
            "calculated_engine_load",
            "calculated_load",
            "load",
            "load_value",
            "engine_load_value",
            "pid_04",
        ),
    ),
    SensorSpec(
        name="fuel_pressure",
        default_unit="kPa",
        aliases=(
            "fuel_pressure",
            "fuel_rail_pressure",
            "frp",
            "fp",
            "pid_0a",
        ),
    ),
    SensorSpec(
        name="short_term_fuel_trim",
        default_unit="%",
        aliases=(
            "short_term_fuel_trim",
            "stft",
            "stft_1",
            "stft1",
            "stft_b1",
            "stft_bank_1",
            "short_term_fuel_trim_bank_1",
            "short_term_fuel_trim_1",
            "short_term_fuel_trim_b1",
            "short_fuel_trim",
            "pid_06",
        ),
    ),
    SensorSpec(
        name="long_term_fuel_trim",
        default_unit="%",
        aliases=(
            "long_term_fuel_trim",
            "ltft",
            "ltft_1",
            "ltft1",
            "ltft_b1",
            "ltft_bank_1",
            "long_term_fuel_trim_bank_1",
            "long_term_fuel_trim_1",
            "long_term_fuel_trim_b1",
            "long_fuel_trim",
            "pid_07",
        ),
    ),
    SensorSpec(
        name="manifold_absolute_pressure",
        default_unit="kPa",
        aliases=(
            "manifold_absolute_pressure",
            "manifold_pressure",
            "intake_manifold_pressure",
            "intake_manifold_absolute_pressure",
            "intake_manifold_abs_pressure",
            "map",
            "map_sensor",
            "imap",
            "pid_0b",
        ),
    ),
    SensorSpec(
        name="timing_advance",
        default_unit="°",
        aliases=(
            "timing_advance",
            "ignition_timing",
            "ignition_advance",
            "spark_advance",
            "timing",
            "pid_0e",
        ),
    ),
    SensorSpec(
        name="oxygen_sensor",
        default_unit="V",
        aliases=(
            "oxygen_sensor",
            "o2_sensor",
            "o2",
            "o2_voltage",
            "o2_sensor_voltage",
            "oxygen_sensor_voltage",
            "o2_s1",
            "o2_b1s1",
            "o2s1",
            "o2_b1_s1",
            "oxygen_sensor_b1s1",
            "lambda_voltage",
            "pid_14",
        ),
    ),
)

TIMESTAMP_ALIASES: frozenset[str] = frozenset(
    {
        "timestamp",
        "time",
        "datetime",
        "date_time",
        "elapsed",
        "elapsed_time",
        "seconds",
        "t",
    }
)

_ALIAS_TO_SENSOR: dict[str, SensorSpec] = {
    alias: spec for spec in SENSOR_SPECS for alias in spec.aliases
}

_MISSING_TOKENS: frozenset[str] = frozenset(
    {"", "na", "n/a", "null", "none", "nan", "-"}
)

_BINARY_MAGIC_PREFIXES = (
    b"%PDF",
    b"\x89PNG",
    b"\xff\xd8\xff",
    b"PK\x03\x04",
    b"\x7fELF",
    b"\x1f\x8b",
    b"GIF8",
)

_TRAILING_UNIT_RE = re.compile(r"\s*[\(\[]([^\(\)\[\]]+)[\)\]]\s*$")
_NON_ALNUM_RE = re.compile(r"[^a-z0-9]+")


class SensorColumnInfo(BaseModel):
    original_name: str
    normalized_name: str
    canonical_name: str | None = None
    unit: str | None = None
    is_timestamp: bool = False
    is_known_sensor: bool = False


class SensorReadingRow(BaseModel):
    row_number: int
    timestamp_raw: str | None = None
    timestamp_iso: str | None = None
    readings: dict[str, float | None] = Field(default_factory=dict)
    extra_values: dict[str, str | None] = Field(default_factory=dict)
    has_issues: bool = False
    issues: list[str] = Field(default_factory=list)


class DataQualityReport(BaseModel):
    status: DataQualityStatus
    total_rows: int = 0
    total_columns: int = 0
    detected_sensor_columns: list[str] = Field(default_factory=list)
    column_mapping: dict[str, str] = Field(default_factory=dict)
    unmapped_columns: list[str] = Field(default_factory=list)
    detected_timestamp_column: str | None = None
    missing_value_counts: dict[str, int] = Field(default_factory=dict)
    invalid_numeric_counts: dict[str, int] = Field(default_factory=dict)
    duplicate_timestamp_count: int = 0
    parsed_rows: int = 0
    problematic_rows: int = 0
    warnings: list[str] = Field(default_factory=list)
    errors: list[str] = Field(default_factory=list)


class ProcessedCsvData(BaseModel):
    columns: list[SensorColumnInfo] = Field(default_factory=list)
    timestamp_column: str | None = None
    unmapped_columns: list[str] = Field(default_factory=list)
    rows: list[SensorReadingRow] = Field(default_factory=list)
    quality_report: DataQualityReport


def normalize_header(raw_header: str) -> tuple[str, str | None]:
    cleaned = raw_header.replace("\ufeff", "").strip()
    while len(cleaned) >= 2 and cleaned[0] == cleaned[-1] and cleaned[0] in {'"', "'"}:
        cleaned = cleaned[1:-1].strip()

    unit: str | None = None
    unit_match = _TRAILING_UNIT_RE.search(cleaned)
    if unit_match is not None:
        extracted_unit = unit_match.group(1).strip()
        unit = extracted_unit or None
        cleaned = cleaned[: unit_match.start()].strip()

    normalized = _NON_ALNUM_RE.sub("_", cleaned.lower()).strip("_")
    return normalized, unit


def _invalid_result(
    errors: list[str],
    *,
    total_rows: int = 0,
    total_columns: int = 0,
    columns: list[SensorColumnInfo] | None = None,
    timestamp_column: str | None = None,
    unmapped_columns: list[str] | None = None,
    detected_sensor_columns: list[str] | None = None,
    column_mapping: dict[str, str] | None = None,
    missing_value_counts: dict[str, int] | None = None,
    invalid_numeric_counts: dict[str, int] | None = None,
    duplicate_timestamp_count: int = 0,
    parsed_rows: int = 0,
    problematic_rows: int = 0,
    warnings: list[str] | None = None,
    rows: list[SensorReadingRow] | None = None,
) -> ProcessedCsvData:
    cols = columns or []
    unmapped = unmapped_columns or []
    report = DataQualityReport(
        status=DataQualityStatus.INVALID,
        total_rows=total_rows,
        total_columns=total_columns,
        detected_sensor_columns=detected_sensor_columns or [],
        column_mapping=column_mapping or {},
        unmapped_columns=unmapped,
        detected_timestamp_column=timestamp_column,
        missing_value_counts=missing_value_counts or {},
        invalid_numeric_counts=invalid_numeric_counts or {},
        duplicate_timestamp_count=duplicate_timestamp_count,
        parsed_rows=parsed_rows,
        problematic_rows=problematic_rows,
        warnings=warnings or [],
        errors=errors,
    )
    return ProcessedCsvData(
        columns=cols,
        timestamp_column=timestamp_column,
        unmapped_columns=unmapped,
        rows=rows or [],
        quality_report=report,
    )


def _check_csv_structure(text: str) -> tuple[list[str], int, list[str]]:
    """Validate CSV syntax and row widths using strict stdlib csv.reader."""
    errors: list[str] = []
    header: list[str] = []
    data_row_count = 0

    try:
        reader = csv.reader(io.StringIO(text, newline=""), strict=True)
        for row in reader:
            if not row:
                continue
            if not header:
                header = row
                continue
            data_row_count += 1
            if len(row) != len(header):
                errors.append(
                    f"Row {data_row_count} has {len(row)} column(s), expected {len(header)}."
                )
    except csv.Error as exc:
        errors.append(f"Malformed CSV structure: {exc}")

    return header, data_row_count, errors


def _classify_columns(
    header: list[str],
) -> tuple[
    list[SensorColumnInfo],
    int | None,
    str | None,
    list[str],
    dict[str, str],
    list[str],
    list[str],
]:
    columns: list[SensorColumnInfo] = []
    timestamp_col_idx: int | None = None
    timestamp_col_name: str | None = None
    detected_sensors: list[str] = []
    detected_sensor_set: set[str] = set()
    column_mapping: dict[str, str] = {}
    unmapped_columns: list[str] = []
    warnings: list[str] = []

    seen_original_headers: set[str] = set()
    duplicate_headers: list[str] = []
    duplicate_sensor_map: dict[str, list[str]] = {}

    for idx, raw_name in enumerate(header):
        if raw_name in seen_original_headers:
            duplicate_headers.append(raw_name)
        seen_original_headers.add(raw_name)

        normalized, unit_hint = normalize_header(raw_name)

        if normalized in TIMESTAMP_ALIASES and timestamp_col_idx is None:
            timestamp_col_idx = idx
            timestamp_col_name = raw_name
            column_mapping[raw_name] = "timestamp"
            columns.append(
                SensorColumnInfo(
                    original_name=raw_name,
                    normalized_name=normalized,
                    canonical_name=None,
                    unit=unit_hint,
                    is_timestamp=True,
                    is_known_sensor=False,
                )
            )
            continue

        sensor_spec = _ALIAS_TO_SENSOR.get(normalized)
        if sensor_spec is not None:
            canonical = sensor_spec.name
            if canonical not in detected_sensor_set:
                detected_sensor_set.add(canonical)
                detected_sensors.append(canonical)
                duplicate_sensor_map[canonical] = [raw_name]
            else:
                duplicate_sensor_map[canonical].append(raw_name)
            column_mapping[raw_name] = canonical
            columns.append(
                SensorColumnInfo(
                    original_name=raw_name,
                    normalized_name=normalized,
                    canonical_name=canonical,
                    unit=unit_hint if unit_hint is not None else sensor_spec.default_unit,
                    is_timestamp=False,
                    is_known_sensor=True,
                )
            )
            continue

        unmapped_columns.append(raw_name)
        columns.append(
            SensorColumnInfo(
                original_name=raw_name,
                normalized_name=normalized,
                canonical_name=None,
                unit=unit_hint,
                is_timestamp=False,
                is_known_sensor=False,
            )
        )

    if duplicate_headers:
        unique_dups = list(dict.fromkeys(duplicate_headers))
        warnings.append(
            f"Duplicate column header(s) detected: {', '.join(unique_dups)}."
        )

    for canonical, raw_names in duplicate_sensor_map.items():
        if len(raw_names) > 1:
            warnings.append(
                f"Multiple columns map to sensor '{canonical}': {', '.join(raw_names)}."
            )

    if unmapped_columns:
        warnings.append(
            f"Unmapped column(s) preserved without sensor mapping: {', '.join(unmapped_columns)}."
        )

    return (
        columns,
        timestamp_col_idx,
        timestamp_col_name,
        detected_sensors,
        column_mapping,
        unmapped_columns,
        warnings,
    )


def _parse_timestamp_series(
    raw_values: list[str],
) -> tuple[list[str | None], list[str | None], list[bool], list[bool], int, int]:
    """Return (raw_out, iso_out, unparseable_flags, duplicate_flags, dup_count, unparseable_count)."""
    raw_out: list[str | None] = []
    iso_out: list[str | None] = []
    unparseable_flags: list[bool] = []
    duplicate_flags: list[bool] = []

    seen: set[str] = set()
    dup_count = 0
    unparseable_count = 0

    stripped_values = [val.strip() for val in raw_values]
    numeric_parsed = pd.to_numeric(pd.Series(stripped_values, dtype=str), errors="coerce")

    non_numeric_indices: list[int] = []
    non_numeric_values: list[str] = []
    for i, text_val in enumerate(stripped_values):
        if not text_val:
            continue
        num_val = numeric_parsed.iloc[i]
        if pd.notna(num_val) and bool(np.isfinite(num_val)):
            continue
        non_numeric_indices.append(i)
        non_numeric_values.append(text_val)

    parsed_dt_by_idx: dict[int, str] = {}
    unparseable_idx_set: set[int] = set()
    if non_numeric_values:
        dt_series = pd.to_datetime(
            pd.Series(non_numeric_values, dtype=str),
            format="mixed",
            errors="coerce",
        )
        for idx, dt_val in zip(non_numeric_indices, dt_series, strict=True):
            if pd.isna(dt_val):
                unparseable_idx_set.add(idx)
            else:
                parsed_dt_by_idx[idx] = dt_val.isoformat()

    for i, text_val in enumerate(stripped_values):
        if not text_val:
            raw_out.append(None)
            iso_out.append(None)
            unparseable_flags.append(False)
            duplicate_flags.append(False)
            continue

        raw_out.append(text_val)
        iso_out.append(parsed_dt_by_idx.get(i))

        is_unparseable = i in unparseable_idx_set
        if is_unparseable:
            unparseable_count += 1
        unparseable_flags.append(is_unparseable)

        is_duplicate = text_val in seen
        if is_duplicate:
            dup_count += 1
        else:
            seen.add(text_val)
        duplicate_flags.append(is_duplicate)

    return raw_out, iso_out, unparseable_flags, duplicate_flags, dup_count, unparseable_count


def process_csv_file(file_path: Path) -> ProcessedCsvData:
    try:
        raw_bytes = file_path.read_bytes()
    except OSError:
        return _invalid_result(["Failed to read CSV file."])

    if not raw_bytes:
        return _invalid_result(["CSV file is empty."])

    if raw_bytes.startswith(_BINARY_MAGIC_PREFIXES) or b"\x00" in raw_bytes:
        return _invalid_result(["File contains binary data and is not a valid UTF-8 CSV."])

    try:
        text = raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        return _invalid_result(["File is not valid UTF-8 encoded text."])

    if not text.strip():
        return _invalid_result(["CSV file is empty."])

    header, data_row_count, structural_errors = _check_csv_structure(text)
    if structural_errors:
        return _invalid_result(
            structural_errors,
            total_rows=data_row_count,
            total_columns=len(header),
        )

    if not header:
        return _invalid_result(["CSV file is empty."])

    total_columns = len(header)
    if any(not cell.strip() for cell in header):
        return _invalid_result(
            ["CSV header contains an empty column name."],
            total_rows=data_row_count,
            total_columns=total_columns,
        )

    (
        columns,
        timestamp_col_idx,
        timestamp_col_name,
        detected_sensors,
        column_mapping,
        unmapped_columns,
        warnings,
    ) = _classify_columns(header)

    if total_columns < 2 and not detected_sensors:
        return _invalid_result(
            ["File does not appear to be a valid OBD-II CSV (single unrecognized column)."],
            total_rows=data_row_count,
            total_columns=total_columns,
            columns=columns,
            timestamp_column=timestamp_col_name,
            unmapped_columns=unmapped_columns,
            detected_sensor_columns=detected_sensors,
            column_mapping=column_mapping,
            warnings=warnings,
        )

    if not detected_sensors:
        return _invalid_result(
            ["No recognized OBD-II sensor columns were found in the CSV header."],
            total_rows=data_row_count,
            total_columns=total_columns,
            columns=columns,
            timestamp_column=timestamp_col_name,
            unmapped_columns=unmapped_columns,
            detected_sensor_columns=detected_sensors,
            column_mapping=column_mapping,
            warnings=warnings,
        )

    if data_row_count == 0:
        return _invalid_result(
            ["CSV file contains a header row but no data rows."],
            total_rows=0,
            total_columns=total_columns,
            columns=columns,
            timestamp_column=timestamp_col_name,
            unmapped_columns=unmapped_columns,
            detected_sensor_columns=detected_sensors,
            column_mapping=column_mapping,
            warnings=warnings,
        )

    internal_names = [f"__col_{idx}" for idx in range(total_columns)]
    try:
        df = pd.read_csv(
            io.StringIO(text),
            header=0,
            names=internal_names,
            dtype=str,
            keep_default_na=False,
            skip_blank_lines=True,
        )
    except Exception as exc:
        return _invalid_result(
            [f"Failed to parse CSV data: {exc}"],
            total_rows=data_row_count,
            total_columns=total_columns,
            columns=columns,
            timestamp_column=timestamp_col_name,
            unmapped_columns=unmapped_columns,
            detected_sensor_columns=detected_sensors,
            column_mapping=column_mapping,
            warnings=warnings,
        )

    total_rows = len(df)
    if total_rows == 0:
        return _invalid_result(
            ["CSV file contains a header row but no data rows."],
            total_rows=0,
            total_columns=total_columns,
            columns=columns,
            timestamp_column=timestamp_col_name,
            unmapped_columns=unmapped_columns,
            detected_sensor_columns=detected_sensors,
            column_mapping=column_mapping,
            warnings=warnings,
        )

    sensor_indices = [idx for idx, col in enumerate(columns) if col.is_known_sensor]
    extra_indices = [
        idx for idx, col in enumerate(columns) if not col.is_known_sensor and not col.is_timestamp
    ]

    missing_value_counts: dict[str, int] = {}
    invalid_numeric_counts: dict[str, int] = {}
    sensor_parsed_values: dict[int, list[float | None]] = {}
    sensor_missing_flags: dict[int, list[bool]] = {}
    sensor_invalid_flags: dict[int, list[bool]] = {}
    sensor_raw_strings: dict[int, list[str]] = {}

    for idx in sensor_indices:
        col = columns[idx]
        raw_list = df[internal_names[idx]].tolist()
        stripped = [val.strip() for val in raw_list]
        numeric = pd.to_numeric(pd.Series(stripped, dtype=str), errors="coerce")

        parsed_col: list[float | None] = []
        missing_col: list[bool] = []
        invalid_col: list[bool] = []
        missing_count = 0
        invalid_count = 0

        for text_val, num_val in zip(stripped, numeric, strict=True):
            if text_val.lower() in _MISSING_TOKENS:
                parsed_col.append(None)
                missing_col.append(True)
                invalid_col.append(False)
                missing_count += 1
            elif pd.isna(num_val) or not bool(np.isfinite(num_val)):
                parsed_col.append(None)
                missing_col.append(False)
                invalid_col.append(True)
                invalid_count += 1
            else:
                parsed_col.append(float(num_val))
                missing_col.append(False)
                invalid_col.append(False)

        sensor_parsed_values[idx] = parsed_col
        sensor_missing_flags[idx] = missing_col
        sensor_invalid_flags[idx] = invalid_col
        sensor_raw_strings[idx] = stripped

        if missing_count > 0:
            missing_value_counts[col.original_name] = (
                missing_value_counts.get(col.original_name, 0) + missing_count
            )
        if invalid_count > 0:
            invalid_numeric_counts[col.original_name] = (
                invalid_numeric_counts.get(col.original_name, 0) + invalid_count
            )

    ts_raw_out: list[str | None] = [None] * total_rows
    ts_iso_out: list[str | None] = [None] * total_rows
    ts_unparseable_flags: list[bool] = [False] * total_rows
    ts_duplicate_flags: list[bool] = [False] * total_rows
    duplicate_timestamp_count = 0
    unparseable_timestamp_count = 0

    if timestamp_col_idx is not None and timestamp_col_name is not None:
        (
            ts_raw_out,
            ts_iso_out,
            ts_unparseable_flags,
            ts_duplicate_flags,
            duplicate_timestamp_count,
            unparseable_timestamp_count,
        ) = _parse_timestamp_series(
            df[internal_names[timestamp_col_idx]].tolist(),
        )

    extra_raw_lists: dict[int, list[str]] = {
        idx: [val.strip() for val in df[internal_names[idx]].tolist()]
        for idx in extra_indices
    }

    rows: list[SensorReadingRow] = []
    parsed_rows = 0
    problematic_rows = 0

    for row_idx in range(total_rows):
        issues: list[str] = []
        readings: dict[str, float | None] = {name: None for name in detected_sensors}
        has_valid_reading = False

        for idx in sensor_indices:
            col = columns[idx]
            canonical = col.canonical_name
            assert canonical is not None
            value = sensor_parsed_values[idx][row_idx]
            if value is not None:
                has_valid_reading = True
                if readings[canonical] is None:
                    readings[canonical] = value
            elif sensor_missing_flags[idx][row_idx]:
                issues.append(f"Missing value in column '{col.original_name}'.")
            elif sensor_invalid_flags[idx][row_idx]:
                issues.append(
                    f"Invalid numeric value '{sensor_raw_strings[idx][row_idx]}' in column '{col.original_name}'."
                )

        if timestamp_col_name is not None:
            if ts_unparseable_flags[row_idx]:
                issues.append(
                    f"Unparseable timestamp '{ts_raw_out[row_idx]}' in column '{timestamp_col_name}'."
                )
            if ts_duplicate_flags[row_idx]:
                issues.append(
                    f"Duplicate timestamp '{ts_raw_out[row_idx]}' in column '{timestamp_col_name}'."
                )

        extra_values = {
            columns[idx].original_name: (extra_raw_lists[idx][row_idx] or None)
            for idx in extra_indices
        }

        has_issues = bool(issues)
        if has_valid_reading:
            parsed_rows += 1
        if has_issues:
            problematic_rows += 1

        rows.append(
            SensorReadingRow(
                row_number=row_idx + 1,
                timestamp_raw=ts_raw_out[row_idx],
                timestamp_iso=ts_iso_out[row_idx],
                readings=readings,
                extra_values=extra_values,
                has_issues=has_issues,
                issues=issues,
            )
        )

    if missing_value_counts:
        summary = ", ".join(
            f"{col} ({count})" for col, count in missing_value_counts.items()
        )
        warnings.append(f"Missing sensor value(s) detected: {summary}.")
    if invalid_numeric_counts:
        summary = ", ".join(
            f"{col} ({count})" for col, count in invalid_numeric_counts.items()
        )
        warnings.append(f"Invalid numeric value(s) detected: {summary}.")
    if unparseable_timestamp_count > 0:
        warnings.append(
            f"{unparseable_timestamp_count} unparseable timestamp value(s) detected in column '{timestamp_col_name}'."
        )
    if duplicate_timestamp_count > 0:
        warnings.append(
            f"{duplicate_timestamp_count} duplicate timestamp value(s) detected in column '{timestamp_col_name}'."
        )

    errors: list[str] = []
    if parsed_rows == 0:
        errors.append("No valid numeric sensor readings could be parsed from the CSV file.")
        status = DataQualityStatus.INVALID
    elif (
        warnings
        or missing_value_counts
        or invalid_numeric_counts
        or duplicate_timestamp_count > 0
        or unmapped_columns
    ):
        status = DataQualityStatus.VALID_WITH_WARNINGS
    else:
        status = DataQualityStatus.VALID

    report = DataQualityReport(
        status=status,
        total_rows=total_rows,
        total_columns=total_columns,
        detected_sensor_columns=detected_sensors,
        column_mapping=column_mapping,
        unmapped_columns=unmapped_columns,
        detected_timestamp_column=timestamp_col_name,
        missing_value_counts=missing_value_counts,
        invalid_numeric_counts=invalid_numeric_counts,
        duplicate_timestamp_count=duplicate_timestamp_count,
        parsed_rows=parsed_rows,
        problematic_rows=problematic_rows,
        warnings=warnings,
        errors=errors,
    )

    return ProcessedCsvData(
        columns=columns,
        timestamp_column=timestamp_col_name,
        unmapped_columns=unmapped_columns,
        rows=rows,
        quality_report=report,
    )
