import codecs
import uuid
from dataclasses import dataclass
from pathlib import Path

from fastapi import UploadFile

CHUNK_SIZE_BYTES = 64 * 1024
ALLOWED_CSV_EXTENSION = ".csv"

_DEFAULT_FILENAME = "upload.csv"
_MAX_FILENAME_LENGTH = 255
_BINARY_MAGIC_PREFIXES = (
    b"%PDF",
    b"\x89PNG",
    b"\xff\xd8\xff",
    b"PK\x03\x04",
    b"\x7fELF",
    b"\x1f\x8b",
    b"GIF8",
)
_MAX_MAGIC_LEN = max(len(prefix) for prefix in _BINARY_MAGIC_PREFIXES)


class StorageError(Exception):
    """Raised when reading, resolving, or persisting a stored file fails."""


class InvalidFileError(Exception):
    """Raised when an uploaded file fails extension, emptiness, or content checks."""


class FileTooLargeError(Exception):
    """Raised when an uploaded file exceeds the configured size limit."""


@dataclass(frozen=True)
class StoredFile:
    original_filename: str
    storage_path: str
    file_size: int


def _clean_filename(filename: str) -> str:
    basename = filename.replace("\\", "/").rsplit("/", maxsplit=1)[-1]
    cleaned = "".join(
        ch for ch in basename if ord(ch) >= 0x20 and ord(ch) != 0x7F
    )
    return cleaned.strip()


def _truncate_filename(filename: str) -> str:
    if len(filename) <= _MAX_FILENAME_LENGTH:
        return filename
    suffix = Path(filename).suffix
    if suffix and len(suffix) < _MAX_FILENAME_LENGTH:
        stem = filename[: -len(suffix)]
        return f"{stem[: _MAX_FILENAME_LENGTH - len(suffix)]}{suffix}"
    return filename[:_MAX_FILENAME_LENGTH]


def sanitize_original_filename(filename: str | None) -> str:
    if not filename:
        return _DEFAULT_FILENAME
    cleaned = _clean_filename(filename)
    if not cleaned or cleaned in {".", ".."}:
        return _DEFAULT_FILENAME
    return _truncate_filename(cleaned)


def resolve_storage_path(storage_path: str, *, storage_dir: Path) -> Path:
    if not storage_path or "\x00" in storage_path:
        raise StorageError("Invalid storage path.")
    if storage_path.startswith(("/", "\\")) or "\\" in storage_path:
        raise StorageError("Invalid storage path.")

    candidate = Path(storage_path)
    if candidate.is_absolute() or ".." in candidate.parts:
        raise StorageError("Invalid storage path.")

    base_dir = storage_dir.resolve()
    resolved = (base_dir / candidate).resolve()
    if resolved == base_dir or not resolved.is_relative_to(base_dir):
        raise StorageError("Invalid storage path.")
    return resolved


def delete_stored_file(storage_path: str, *, storage_dir: Path) -> None:
    target = resolve_storage_path(storage_path, storage_dir=storage_dir)
    try:
        target.unlink()
    except FileNotFoundError:
        pass


def _validate_upload_filename(raw_filename: str | None) -> str:
    if raw_filename is None or not raw_filename.strip():
        raise InvalidFileError("Uploaded file must have a .csv filename.")
    cleaned = _clean_filename(raw_filename)
    if not cleaned or cleaned in {".", ".."}:
        raise InvalidFileError("Uploaded file must have a .csv filename.")
    sanitized = _truncate_filename(cleaned)
    if Path(sanitized).suffix.lower() != ALLOWED_CSV_EXTENSION:
        raise InvalidFileError("Only .csv files are supported.")
    return sanitized


def _cleanup_partial_file(path: Path) -> None:
    try:
        path.unlink()
    except OSError:
        pass


async def save_upload_file_stream(
    upload_file: UploadFile,
    *,
    storage_dir: Path,
    max_size_bytes: int,
) -> StoredFile:
    original_filename = _validate_upload_filename(upload_file.filename)
    storage_filename = f"{uuid.uuid4()}{ALLOWED_CSV_EXTENSION}"

    try:
        storage_dir.mkdir(parents=True, exist_ok=True)
        target_path = storage_dir.resolve() / storage_filename
    except OSError as exc:
        raise StorageError("Failed to store uploaded file.") from exc

    total_bytes = 0
    prefix_buf = bytearray()
    magic_checked = False
    decoder = codecs.getincrementaldecoder("utf-8-sig")()
    file_created = False

    try:
        with target_path.open("xb") as file_handle:
            file_created = True
            while chunk := await upload_file.read(CHUNK_SIZE_BYTES):
                total_bytes += len(chunk)
                if total_bytes > max_size_bytes:
                    raise FileTooLargeError(
                        f"Uploaded file exceeds maximum allowed size of {max_size_bytes} bytes."
                    )

                if not magic_checked:
                    needed = _MAX_MAGIC_LEN - len(prefix_buf)
                    prefix_buf.extend(chunk[:needed])
                    if bytes(prefix_buf).startswith(_BINARY_MAGIC_PREFIXES):
                        raise InvalidFileError(
                            "Uploaded file content is not a valid CSV."
                        )
                    if len(prefix_buf) >= _MAX_MAGIC_LEN:
                        magic_checked = True

                if b"\x00" in chunk:
                    raise InvalidFileError(
                        "Uploaded file contains binary data and is not a valid CSV."
                    )

                try:
                    decoder.decode(chunk, final=False)
                except UnicodeDecodeError as exc:
                    raise InvalidFileError(
                        "Uploaded file must be valid UTF-8 encoded CSV."
                    ) from exc

                file_handle.write(chunk)

        if total_bytes == 0:
            raise InvalidFileError("Uploaded CSV file is empty.")

        try:
            decoder.decode(b"", final=True)
        except UnicodeDecodeError as exc:
            raise InvalidFileError(
                "Uploaded file must be valid UTF-8 encoded CSV."
            ) from exc

    except (InvalidFileError, FileTooLargeError):
        if file_created:
            _cleanup_partial_file(target_path)
        raise
    except OSError as exc:
        if file_created:
            _cleanup_partial_file(target_path)
        raise StorageError("Failed to store uploaded file.") from exc
    except BaseException:
        if file_created:
            _cleanup_partial_file(target_path)
        raise

    return StoredFile(
        original_filename=original_filename,
        storage_path=storage_filename,
        file_size=total_bytes,
    )
