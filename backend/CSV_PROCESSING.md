# Wheelie Backend — CSV Upload & Processing (Phase 4)

This document describes Wheelie's Phase 4 OBD-II CSV upload API, safe local filesystem storage, Pandas-based validation and normalization pipeline, JSONB data quality reports, and how downstream phases consume processed telemetry.

> **Phase 4 Scope Boundary:** No ML, anomaly detection, RAG, LLMs, PDF processing, authentication, frontend integration, or Docker are included in Phase 4.

## 1. CSV Upload Workflow

```mermaid
flowchart TD
    A["Client: POST /uploads/csv (vehicle_id, file)"] --> B["Validate vehicle_id UUID & confirm vehicle exists"]
    B -->|Missing / invalid UUID| E422["422 Unprocessable Entity"]
    B -->|Not found| E404["404 Not Found"]
    B -->|Exists| C["Stream file to UPLOAD_STORAGE_DIR/<uuid>.csv"]
    C -->|Non-.csv / binary / non-UTF-8| E415["415 Unsupported Media Type (delete partial file)"]
    C -->|Empty 0-byte file| E400["400 Bad Request (delete file)"]
    C -->|Exceeds MAX_UPLOAD_SIZE_BYTES| E413["413 Payload Too Large (delete partial file)"]
    C -->|I/O error| E500["500 Storage Error (sanitized, cleanup)"]
    C -->|Saved| D["process_csv_file(path) via Pandas"]
    D -->|status = invalid| F["Delete stored file (no DB row)"] --> E422CSV["422 {detail, quality_report}"]
    D -->|status = valid / valid_with_warnings| G["Insert uploads metadata + JSONB data_quality_report"]
    G --> H["201 Created UploadResponse"]
```

On any database error while persisting metadata, SQLAlchemy rolls back the transaction, the stored file is cleaned up, and FastAPI returns a sanitized `409`/`503`/`500` JSON response without leaking raw SQL, credentials, or server paths.

## 2. Supported Input Structure

- **File format:** UTF-8 (with or without BOM) comma-separated text file with a `.csv` extension.
- **Header row:** First row must contain non-empty column names. Duplicate headers are warned about and tracked without losing original names.
- **Columns:** At least one recognized OBD-II sensor column is required (single-column random prose/JSON/HTML disguised as `.csv` is rejected as `invalid`). An optional timestamp column and optional extra/unknown columns are supported.
- **Data rows:** At least one data row with at least one valid numeric sensor reading (`parsed_rows > 0`). All rows must have a consistent column count with balanced quotes.
- **New dependencies:** `python-multipart` (FastAPI multipart form parsing) and `pandas` (numeric coercion and tabular CSV processing).

Sample files live in `backend/sample_data/`:
- [`valid_obd_sample.csv`](sample_data/valid_obd_sample.csv) — clean 10-row log (timestamp + 8 sensors, zero warnings).
- [`warnings_obd_sample.csv`](sample_data/warnings_obd_sample.csv) — 8-row log with mixed header casing/aliases/units, a missing value, an invalid numeric string (`ERR`), a duplicate timestamp, and an unknown extra column (`ambient_note`).
- [`invalid_malformed_sample.csv`](sample_data/invalid_malformed_sample.csv) — malformed CSV with inconsistent column count and an unclosed quote (`422` rejection).

## 3. Header Normalization & Sensor Aliases

`normalize_header(raw_header)` in `app/services/csv_processor.py` runs before alias lookup:
1. Strips UTF-8 BOM (`\ufeff`), surrounding whitespace, and enclosing quotes.
2. Extracts an optional trailing unit suffix inside `(...)` or `[...]` (for example, `Engine RPM (rpm)` → base `"Engine RPM"`, unit `"rpm"`; `Speed [km/h]` → base `"Speed"`, unit `"km/h"`).
3. Lowercases the base name and collapses non-alphanumeric separators into single underscores (`_`).

Original headers are always preserved in `SensorColumnInfo.original_name`, `column_mapping`, `unmapped_columns`, `missing_value_counts`, and `invalid_numeric_counts` for traceability.

### Canonical OBD-II Sensors (13)

| Canonical Name | Default Unit | Example Aliases (lowercase underscore) |
| --- | --- | --- |
| `engine_rpm` | `rpm` | `engine_rpm`, `rpm`, `engine_speed`, `tach`, `pid_0c` |
| `vehicle_speed` | `km/h` | `vehicle_speed`, `speed`, `veh_speed`, `vss` |
| `engine_coolant_temp` | `°C` | `engine_coolant_temp`, `coolant_temp`, `coolant_temperature`, `ect` |
| `intake_air_temp` | `°C` | `intake_air_temp`, `intake_temp`, `iat`, `intake_air_temperature` |
| `mass_air_flow` | `g/s` | `mass_air_flow`, `maf`, `maf_rate`, `air_flow_rate` |
| `throttle_position` | `%` | `throttle_position`, `throttle`, `throttle_pos`, `tps` |
| `engine_load` | `%` | `engine_load`, `load`, `calculated_engine_load`, `calculated_load`, `pid_04` |
| `fuel_pressure` | `kPa` | `fuel_pressure`, `fuel_rail_pressure`, `frp` |
| `short_term_fuel_trim` | `%` | `short_term_fuel_trim`, `stft`, `stft_b1`, `short_fuel_trim` |
| `long_term_fuel_trim` | `%` | `long_term_fuel_trim`, `ltft`, `ltft_b1`, `long_fuel_trim` |
| `manifold_absolute_pressure` | `kPa` | `manifold_absolute_pressure`, `map`, `intake_manifold_pressure` |
| `timing_advance` | `°` | `timing_advance`, `ignition_timing`, `spark_advance` |
| `oxygen_sensor` | `V` | `oxygen_sensor`, `o2_sensor`, `o2`, `lambda_voltage` |

### Timestamp Aliases

`timestamp`, `time`, `datetime`, `date_time`, `elapsed`, `elapsed_time`, `seconds`, `t`

> **Single source of truth:** Check `SENSOR_SPECS` and `TIMESTAMP_ALIASES` in `app/services/csv_processor.py` for the exact authoritative alias tuples used at runtime.

## 4. Data Validation Rules

1. **Structural check (`csv.reader(..., strict=True)`):** Detects unbalanced quotes, empty header names, ragged/inconsistent column counts, empty/header-only files, binary/NUL bytes, and non-UTF-8 content before accepting data.
2. **String-preserving load:** Data is read with `pandas.read_csv(..., dtype=str, keep_default_na=False)` so tokens like `NA` or `null` are accounted for explicitly rather than silently coerced by Pandas.
3. **Missing vs invalid numeric values (sensor columns):**
   - **Missing:** Trimmed, lowercased cell in `{"", "na", "n/a", "null", "none", "nan", "-"}` → counted in `missing_value_counts[original_header]`, stored as `None`.
   - **Invalid numeric:** Non-missing value that fails `pd.to_numeric(..., errors="coerce")` or evaluates to `inf`/`-inf` → counted in `invalid_numeric_counts[original_header]`, stored as `None`.
4. **Timestamps (optional):**
   - `timestamp_raw` is always retained.
   - Non-numeric timestamp strings are parsed with `pd.to_datetime` to populate `timestamp_iso`; unparseable non-empty strings emit a warning and flag the row.
   - Pure numeric elapsed timestamps (e.g., seconds) are accepted without warnings.
   - Duplicate non-empty timestamps increment `duplicate_timestamp_count` and flag the affected row(s).
5. **Unknown extra columns:** Never silently dropped — preserved in `SensorReadingRow.extra_values`, listed in `unmapped_columns`, and noted in `warnings`.
6. **Row accounting:**
   - `total_rows`: Total data rows parsed from the CSV body.
   - `parsed_rows`: Rows containing at least one valid numeric sensor reading.
   - `problematic_rows`: Rows with at least one issue (missing sensor value, invalid numeric value, unparseable timestamp, or duplicate timestamp).
7. **Status classification (`DataQualityStatus`):**
   - `invalid`: Structural error, non-UTF-8/binary content, empty/header-only file, zero recognized sensor columns, or `parsed_rows == 0`. Rejected with `422`, stored file deleted, and no `uploads` row created.
   - `valid_with_warnings`: Valid structure with ≥1 sensor column and `parsed_rows > 0`, plus any warning, missing value, invalid numeric value, duplicate timestamp, or unmapped column.
   - `valid`: Zero errors, zero warnings, zero missing/invalid numeric values, zero duplicate timestamps, and zero unmapped columns.

## 5. File Storage Design & Security Safeguards

Raw CSV bytes and parsed sensor rows are **never** stored in PostgreSQL. Only upload metadata and the JSONB `data_quality_report` live in the `uploads` table (added by Alembic migration `0002_upload_quality_report` in `alembic/versions/0002_add_upload_data_quality_report.py`, adding nullable JSONB column `data_quality_report` to `uploads`).

| Safeguard | Implementation |
| --- | --- |
| **Storage location** | Local filesystem directory configured by `UPLOAD_STORAGE_DIR` (defaults to `backend/storage/uploads`, relative paths resolved against `backend/`). Gitignored via `storage/` in `backend/.gitignore`. |
| **Safe disk filenames** | Client filenames are never used on disk; files are saved as `<uuid>.csv`. `original_filename` is sanitized (strips `/` and `\`, removes control/NUL chars, trims, falls back to `upload.csv`, truncates to 255 chars preserving extension). |
| **Path traversal protection** | `resolve_storage_path()` enforces `resolved.is_relative_to(base_dir)` and rejects absolute paths or `..` escapes. |
| **Size enforcement** | `MAX_UPLOAD_SIZE_BYTES` (default `10485760` / 10 MB) is enforced strictly while streaming in 64 KB chunks; oversized uploads delete the partial file and return `413`. |
| **Content sniffing & UTF-8 check** | Rejects non-`.csv` extensions, common binary magic headers (`%PDF`, PNG, JPEG, ZIP/`PK`, ELF, gzip, GIF), NUL bytes, and invalid UTF-8 sequences via `codecs.getincrementaldecoder("utf-8-sig")()` across chunk boundaries. |
| **Failure cleanup** | Partial or rejected files are removed on any validation, storage, or DB error. I/O errors return a sanitized `500` message without exposing server paths. |

## 6. API Endpoints

| Method & Path | Description | Success | Common Errors |
| --- | --- | --- | --- |
| `POST /uploads/csv` | Upload and validate an OBD-II CSV (`multipart/form-data`: `vehicle_id` UUID, `file` CSV). | `201 Created` (`UploadResponse`) | `400` empty file, `404` vehicle not found, `413` oversized, `415` non-CSV extension/content, `422` missing/invalid `vehicle_id` or invalid CSV (`detail` + `quality_report`), `500` storage error, `409`/`503`/`500` sanitized DB errors |
| `GET /uploads` | List uploads (optional `?vehicle_id=<uuid>` filter). | `200 OK` (`list[UploadResponse]`) | `422` invalid UUID query param, `409`/`503`/`500` sanitized DB errors |
| `GET /uploads/{upload_id}` | Retrieve a single upload record with metadata and `data_quality_report`. | `200 OK` (`UploadResponse`) | `404` upload not found |
| `GET /uploads/{upload_id}/quality` | Retrieve only the `DataQualityReport` for an upload. | `200 OK` (`DataQualityReport`) | `404` upload or quality report missing |

### Example `curl` Request

```bash
curl -X POST http://127.0.0.1:8000/uploads/csv \
  -F "vehicle_id=11111111-1111-1111-1111-111111111111" \
  -F "file=@backend/sample_data/valid_obd_sample.csv"
```

### Example Response — Valid (`201 Created`)

```json
{
  "id": "a9c4b210-6f1e-4b67-9a4a-8c3f6f72c101",
  "vehicle_id": "11111111-1111-1111-1111-111111111111",
  "original_filename": "valid_obd_sample.csv",
  "file_type": "obd_csv",
  "storage_path": "d4e8f9a1-2b3c-4d5e-8f90-1a2b3c4d5e6f.csv",
  "file_size": 721,
  "upload_status": "uploaded",
  "created_at": "2026-06-15T10:05:00Z",
  "data_quality_report": {
    "status": "valid",
    "total_rows": 10,
    "total_columns": 9,
    "detected_sensor_columns": [
      "engine_rpm",
      "vehicle_speed",
      "engine_coolant_temp",
      "intake_air_temp",
      "mass_air_flow",
      "throttle_position",
      "engine_load",
      "fuel_pressure"
    ],
    "column_mapping": {
      "timestamp": "timestamp",
      "engine_rpm": "engine_rpm",
      "vehicle_speed": "vehicle_speed",
      "engine_coolant_temp": "engine_coolant_temp",
      "intake_air_temp": "intake_air_temp",
      "mass_air_flow": "mass_air_flow",
      "throttle_position": "throttle_position",
      "engine_load": "engine_load",
      "fuel_pressure": "fuel_pressure"
    },
    "unmapped_columns": [],
    "detected_timestamp_column": "timestamp",
    "missing_value_counts": {},
    "invalid_numeric_counts": {},
    "duplicate_timestamp_count": 0,
    "parsed_rows": 10,
    "problematic_rows": 0,
    "warnings": [],
    "errors": []
  }
}
```

### Example Response — Warnings (`201 Created`, `warnings_obd_sample.csv`)

```json
{
  "id": "b7d2e340-1a4b-4c89-9e12-4d5e6f7a8b02",
  "vehicle_id": "11111111-1111-1111-1111-111111111111",
  "original_filename": "warnings_obd_sample.csv",
  "file_type": "obd_csv",
  "storage_path": "9f8e7d6c-5b4a-4321-8765-0fedcba98765.csv",
  "file_size": 552,
  "upload_status": "uploaded",
  "created_at": "2026-06-15T10:06:00Z",
  "data_quality_report": {
    "status": "valid_with_warnings",
    "total_rows": 8,
    "total_columns": 7,
    "detected_sensor_columns": [
      "engine_rpm",
      "vehicle_speed",
      "engine_coolant_temp",
      "mass_air_flow",
      "throttle_position"
    ],
    "column_mapping": {
      "Time": "timestamp",
      "Engine RPM (rpm)": "engine_rpm",
      "Speed [km/h]": "vehicle_speed",
      "Coolant Temp (°C)": "engine_coolant_temp",
      "MAF (g/s)": "mass_air_flow",
      "Throttle Position (%)": "throttle_position"
    },
    "unmapped_columns": ["ambient_note"],
    "detected_timestamp_column": "Time",
    "missing_value_counts": {
      "MAF (g/s)": 1
    },
    "invalid_numeric_counts": {
      "Engine RPM (rpm)": 1
    },
    "duplicate_timestamp_count": 1,
    "parsed_rows": 8,
    "problematic_rows": 3,
    "warnings": [
      "Unmapped column(s) preserved without sensor mapping: ambient_note.",
      "Missing sensor value(s) detected: MAF (g/s) (1).",
      "Invalid numeric value(s) detected: Engine RPM (rpm) (1).",
      "1 duplicate timestamp value(s) detected in column 'Time'."
    ],
    "errors": []
  }
}
```

### Example Response — Invalid (`422 Unprocessable Entity`, `invalid_malformed_sample.csv`)

```json
{
  "detail": "Invalid CSV file.",
  "quality_report": {
    "status": "invalid",
    "total_rows": 2,
    "total_columns": 4,
    "detected_sensor_columns": [],
    "column_mapping": {},
    "unmapped_columns": [],
    "detected_timestamp_column": null,
    "missing_value_counts": {},
    "invalid_numeric_counts": {},
    "duplicate_timestamp_count": 0,
    "parsed_rows": 0,
    "problematic_rows": 0,
    "warnings": [],
    "errors": [
      "Row 2 has 3 column(s), expected 4.",
      "Malformed CSV structure: unexpected end of data"
    ]
  }
}
```

## 7. Data Quality Report Format

`DataQualityReport` is returned directly by `GET /uploads/{upload_id}/quality`, embedded in `UploadResponse.data_quality_report` (persisted as JSONB), and included in `422` responses on invalid CSV uploads.

| Field | Type | Meaning |
| --- | --- | --- |
| `status` | `"valid" \| "valid_with_warnings" \| "invalid"` | Overall validation outcome. |
| `total_rows` | `int` | Total data rows present (excluding header). |
| `total_columns` | `int` | Number of columns in the header row. |
| `detected_sensor_columns` | `list[str]` | Deduplicated canonical OBD-II sensor names in order of appearance. |
| `column_mapping` | `dict[str, str]` | Maps each recognized original header to its canonical sensor name or `"timestamp"`. |
| `unmapped_columns` | `list[str]` | Original header names not matched to a timestamp or known sensor. |
| `detected_timestamp_column` | `str \| null` | Original header name of the detected timestamp column, if any. |
| `missing_value_counts` | `dict[str, int]` | Per-original-header count of missing placeholders (`""`, `na`, `n/a`, `null`, `none`, `nan`, `-`). |
| `invalid_numeric_counts` | `dict[str, int]` | Per-original-header count of non-missing values that failed numeric parsing or were non-finite. |
| `duplicate_timestamp_count` | `int` | Count of repeated non-empty timestamp values. |
| `parsed_rows` | `int` | Rows containing at least one valid numeric sensor value. |
| `problematic_rows` | `int` | Rows containing at least one missing, invalid, duplicate-timestamp, or timestamp-parse issue. |
| `warnings` | `list[str]` | Human-readable non-fatal data quality warnings. |
| `errors` | `list[str]` | Human-readable fatal validation errors. |

## 8. Downstream Consumption (Phase 5 & Phase 6)

`app/services/csv_processor.py` is intentionally decoupled from FastAPI and SQLAlchemy so future background workers, analysis pipelines, and CLI scripts can call it directly without HTTP or ORM boilerplate:

```python
from pathlib import Path
from app.core.config import get_settings
from app.services.storage import resolve_storage_path
from app.services.csv_processor import DataQualityStatus, process_csv_file

settings = get_settings()
csv_path = resolve_storage_path(upload.storage_path, storage_dir=settings.upload_storage_dir)
processed = process_csv_file(csv_path)

if processed.quality_report.status != DataQualityStatus.INVALID:
    for row in processed.rows:
        rpm = row.readings.get("engine_rpm")
        # Phase 5: feature extraction / statistical summaries / anomaly detection
        # Phase 6: grounding structured diagnostic reports & findings
```

`ProcessedCsvData` exposes:
- `columns: list[SensorColumnInfo]` — header normalization metadata (`original_name`, `normalized_name`, `canonical_name`, `unit`, `is_timestamp`, `is_known_sensor`).
- `timestamp_column: str | None` — original header name of the timestamp column.
- `unmapped_columns: list[str]` — original names of extra columns.
- `rows: list[SensorReadingRow]` — row number, raw/ISO timestamps, canonical `readings: dict[str, float | None]`, `extra_values: dict[str, str | None]`, `has_issues`, and per-row `issues`.
- `quality_report: DataQualityReport` — structured summary stored on `uploads.data_quality_report`.

## 9. Known Limitations

- **UTF-8 only:** Non-UTF-8 encodings (e.g., Latin-1, UTF-16) are rejected with `415`.
- **No unit conversion yet:** Trailing unit suffixes (e.g., `°F`, `mph`, `psi`) are extracted for metadata only; numeric values are stored as reported without converting to canonical default units.
- **Synchronous in-request processing:** `process_csv_file()` runs during the `POST /uploads/csv` request; background job queuing is deferred to later phases.
- **No authentication or per-user authorization:** Uploads are scoped to `vehicle_id` without user ownership checks.
- **Local disk storage:** Files live in `UPLOAD_STORAGE_DIR` on a single host; object storage (e.g., S3/GCS) is not configured yet.
- **CSV only:** PDF manuals, compressed archives, and Excel workbooks are not processed in Phase 4.
