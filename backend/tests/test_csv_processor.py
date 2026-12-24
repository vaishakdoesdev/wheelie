from pathlib import Path

import pytest

from app.services import (
    SENSOR_SPECS,
    TIMESTAMP_ALIASES,
    DataQualityStatus,
    StorageError,
    normalize_header,
    process_csv_file,
    resolve_storage_path,
    sanitize_original_filename,
)

SAMPLE_DATA_DIR = Path(__file__).resolve().parents[1] / "sample_data"


def _write_csv(path: Path, content: str | bytes) -> Path:
    if isinstance(content, str):
        path.write_text(content, encoding="utf-8")
    else:
        path.write_bytes(content)
    return path


def test_sensor_specs_have_13_unique_canonical_sensors_and_no_alias_collisions() -> None:
    assert len(SENSOR_SPECS) == 13
    seen_aliases: dict[str, str] = {}
    for spec in SENSOR_SPECS:
        for alias in spec.aliases:
            assert alias == alias.lower()
            assert alias not in seen_aliases, f"Collision on {alias}"
            assert alias not in TIMESTAMP_ALIASES, f"Timestamp collision on {alias}"
            seen_aliases[alias] = spec.name


def test_valid_obd_sample_csv() -> None:
    result = process_csv_file(SAMPLE_DATA_DIR / "valid_obd_sample.csv")
    report = result.quality_report

    assert report.status == DataQualityStatus.VALID
    assert report.total_rows == 10
    assert report.total_columns == 9
    assert report.parsed_rows == 10
    assert report.problematic_rows == 0
    assert report.detected_timestamp_column == "timestamp"
    assert report.unmapped_columns == []
    assert report.missing_value_counts == {}
    assert report.invalid_numeric_counts == {}
    assert report.duplicate_timestamp_count == 0
    assert report.warnings == []
    assert report.errors == []
    assert len(report.detected_sensor_columns) == 8

    for col in result.columns:
        if col.is_known_sensor:
            assert col.unit is not None
            assert col.canonical_name is not None


def test_warnings_obd_sample_csv() -> None:
    result = process_csv_file(SAMPLE_DATA_DIR / "warnings_obd_sample.csv")
    report = result.quality_report

    assert report.status == DataQualityStatus.VALID_WITH_WARNINGS
    assert report.total_rows == 8
    assert report.total_columns == 7
    assert report.parsed_rows == 8
    assert report.problematic_rows == 3
    assert report.detected_timestamp_column == "Time"
    assert report.unmapped_columns == ["ambient_note"]
    assert report.missing_value_counts == {"MAF (g/s)": 1}
    assert report.invalid_numeric_counts == {"Engine RPM (rpm)": 1}
    assert report.duplicate_timestamp_count == 1
    assert report.warnings
    assert report.errors == []
    assert result.rows[0].extra_values["ambient_note"] is not None


def test_invalid_malformed_sample_csv() -> None:
    result = process_csv_file(SAMPLE_DATA_DIR / "invalid_malformed_sample.csv")
    report = result.quality_report

    assert report.status == DataQualityStatus.INVALID
    assert report.errors
    assert report.parsed_rows == 0


def test_header_normalization_and_unit_extraction() -> None:
    assert normalize_header("\ufeffEngine RPM (rpm)") == ("engine_rpm", "rpm")
    assert normalize_header("  Coolant Temp [°C]  ") == ("coolant_temp", "°C")
    assert normalize_header('"Vehicle-Speed"') == ("vehicle_speed", None)
    assert normalize_header("  'STFT Bank 1 (%)'  ") == ("stft_bank_1", "%")
    assert normalize_header("   ") == ("", None)


def test_all_13_obd_sensors_recognized_with_varied_aliases(tmp_path: Path) -> None:
    csv_path = _write_csv(
        tmp_path / "all_sensors.csv",
        "\ufeffTimestamp,RPM (rpm),VSS [km/h],ECT (°C),IAT (°C),MAF (g/s),TPS (%),"
        "Calculated Load (%),FRP (kPa),STFT1 (%),LTFT1 (%),MAP (kPa),"
        "Ignition Timing (°),O2 Sensor Voltage (V)\n"
        "2026-01-01T00:00:00Z,850,0,88,24,3.4,12.5,22.0,320,-1.0,2.5,34,14.5,0.45\n",
    )
    result = process_csv_file(csv_path)
    report = result.quality_report

    assert report.status == DataQualityStatus.VALID
    assert report.detected_sensor_columns == [spec.name for spec in SENSOR_SPECS]
    assert report.column_mapping["RPM (rpm)"] == "engine_rpm"
    assert report.column_mapping["O2 Sensor Voltage (V)"] == "oxygen_sensor"
    assert len(result.columns) == 14
    for col in result.columns:
        if col.is_known_sensor:
            assert col.unit is not None


@pytest.mark.parametrize(
    ("filename", "content"),
    [
        ("empty.csv", b""),
        ("whitespace.csv", "   \n\t\r\n"),
        ("header_only.csv", "timestamp,engine_rpm,vehicle_speed\n"),
        ("ragged.csv", "timestamp,engine_rpm,vehicle_speed\n0,800\n1,900,25\n"),
        ("unclosed_quote.csv", 'timestamp,engine_rpm\n0,"800\n'),
        ("empty_header.csv", "timestamp,,engine_rpm\n0,1,800\n"),
        ("binary_pdf.csv", b"%PDF-1.7\n%binary\n"),
        ("nul_byte.csv", b"timestamp,engine_rpm\n0,80\x000\n"),
        ("non_utf8.csv", b"timestamp,engine_rpm\n0,\xff\xfe\n"),
        ("single_col_prose.csv", "hello world\nrandom text line\n"),
        ("no_known_sensors.csv", "name,age,city\nalice,30,nyc\n"),
        ("all_invalid_readings.csv", "time,rpm,speed\n0,NA,ERR\n1,-,bad\n"),
    ],
)
def test_invalid_csv_inputs_return_invalid_status(
    tmp_path: Path, filename: str, content: str | bytes
) -> None:
    result = process_csv_file(_write_csv(tmp_path / filename, content))
    assert result.quality_report.status == DataQualityStatus.INVALID
    assert result.quality_report.errors


def test_missing_file_returns_invalid(tmp_path: Path) -> None:
    result = process_csv_file(tmp_path / "does_not_exist.csv")
    assert result.quality_report.status == DataQualityStatus.INVALID
    assert result.quality_report.errors


def test_missing_tokens_distinguished_from_invalid_numerics(tmp_path: Path) -> None:
    csv_path = _write_csv(
        tmp_path / "mixed_values.csv",
        "elapsed_time,RPM,Speed\n"
        "0,,10\n"
        "1,NA,20\n"
        "2,n/a,30\n"
        "3,null,40\n"
        "4,none,50\n"
        "5,-,60\n"
        "6,abc,inf\n"
        "7,ERR,-inf\n",
    )
    result = process_csv_file(csv_path)
    report = result.quality_report

    assert report.status == DataQualityStatus.VALID_WITH_WARNINGS
    assert report.total_rows == 8
    assert report.parsed_rows == 6
    assert report.problematic_rows == 8
    assert report.missing_value_counts == {"RPM": 6}
    assert report.invalid_numeric_counts == {"RPM": 2, "Speed": 2}
    # Numeric elapsed timestamps leave timestamp_iso as None without warnings.
    assert result.rows[0].timestamp_raw == "0"
    assert result.rows[0].timestamp_iso is None
    assert not any("unparseable timestamp" in w.lower() for w in report.warnings)


def test_duplicate_and_unparseable_timestamps(tmp_path: Path) -> None:
    csv_path = _write_csv(
        tmp_path / "timestamps.csv",
        "Timestamp,RPM\n"
        "2026-01-01T10:00:00Z,800\n"
        "2026-01-01T10:00:00Z,850\n"
        "not-a-timestamp,900\n",
    )
    result = process_csv_file(csv_path)
    report = result.quality_report

    assert report.status == DataQualityStatus.VALID_WITH_WARNINGS
    assert report.duplicate_timestamp_count == 1
    assert report.problematic_rows == 2
    assert result.rows[0].timestamp_iso is not None
    assert result.rows[1].has_issues is True
    assert result.rows[2].has_issues is True
    assert any("unparseable timestamp" in w.lower() for w in report.warnings)
    assert any("duplicate timestamp" in w.lower() for w in report.warnings)


def test_csv_without_timestamp_and_with_unknown_columns(tmp_path: Path) -> None:
    csv_path = _write_csv(
        tmp_path / "no_ts.csv",
        "RPM,Coolant Temp,driver_note,road_type\n"
        "850,90,smooth,city\n"
        "2100,92,accelerating,highway\n",
    )
    result = process_csv_file(csv_path)
    report = result.quality_report

    assert report.status == DataQualityStatus.VALID_WITH_WARNINGS
    assert result.timestamp_column is None
    assert report.detected_timestamp_column is None
    assert report.unmapped_columns == ["driver_note", "road_type"]
    assert result.rows[0].extra_values == {"driver_note": "smooth", "road_type": "city"}
    assert result.rows[1].readings["engine_rpm"] == 2100.0
    assert any("unmapped" in w.lower() for w in report.warnings)


def test_duplicate_headers_and_blank_lines_handling(tmp_path: Path) -> None:
    csv_path = _write_csv(
        tmp_path / "dups_and_blanks.csv",
        "Time,RPM,Engine RPM,Note,Note\n"
        "0,800,820,first,second\n"
        "\n"
        "1,900,910,third,fourth\n\n",
    )
    result = process_csv_file(csv_path)
    report = result.quality_report

    assert report.status == DataQualityStatus.VALID_WITH_WARNINGS
    assert report.total_rows == 2
    assert report.detected_sensor_columns == ["engine_rpm"]
    assert any("Duplicate column header" in w for w in report.warnings)
    assert any("Multiple columns map to sensor 'engine_rpm'" in w for w in report.warnings)


def test_all_empty_data_row_is_not_skipped(tmp_path: Path) -> None:
    csv_path = _write_csv(
        tmp_path / "empty_row.csv",
        "Time,RPM,Speed\n"
        ",,\n"
        "1,800,20\n",
    )
    result = process_csv_file(csv_path)
    report = result.quality_report

    assert report.status == DataQualityStatus.VALID_WITH_WARNINGS
    assert report.total_rows == 2
    assert report.parsed_rows == 1
    assert report.problematic_rows == 1
    assert report.missing_value_counts == {"RPM": 1, "Speed": 1}


def test_sanitize_original_filename_edge_cases() -> None:
    assert sanitize_original_filename(None) == "upload.csv"
    assert sanitize_original_filename("") == "upload.csv"
    assert sanitize_original_filename("   ") == "upload.csv"
    assert sanitize_original_filename("../../etc/passwd.csv") == "passwd.csv"
    assert sanitize_original_filename(r"C:\Users\driver\obd_log.CSV") == "obd_log.CSV"
    assert sanitize_original_filename("bad\x00name\r\n.csv") == "badname.csv"

    truncated = sanitize_original_filename("a" * 300 + ".csv")
    assert len(truncated) == 255
    assert truncated.endswith(".csv")


@pytest.mark.parametrize(
    "bad_path",
    [
        "",
        ".",
        "../escape.csv",
        "sub/../../escape.csv",
        "/etc/passwd",
        r"sub\file.csv",
        "valid.csv\x00.txt",
    ],
)
def test_resolve_storage_path_blocks_traversal(tmp_path: Path, bad_path: str) -> None:
    storage_dir = tmp_path / "uploads"
    with pytest.raises(StorageError):
        resolve_storage_path(bad_path, storage_dir=storage_dir)


def test_resolve_storage_path_blocks_symlink_escape(tmp_path: Path) -> None:
    storage_dir = tmp_path / "uploads"
    storage_dir.mkdir()
    outside = tmp_path / "outside.csv"
    outside.write_text("secret", encoding="utf-8")
    (storage_dir / "link.csv").symlink_to(outside)

    with pytest.raises(StorageError):
        resolve_storage_path("link.csv", storage_dir=storage_dir)
