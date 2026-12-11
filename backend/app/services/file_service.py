import io
import os
import re
import time
import uuid
import zipfile
from typing import Tuple, Union
from fastapi import UploadFile, HTTPException, status


ALLOWED_EXTENSIONS = {".pdf", ".docx"}


def validate_file_extension(filename: str) -> bool:
    """Validate if file extension is allowed (.pdf, .docx)."""
    _, ext = os.path.splitext(filename)
    return ext.lower() in ALLOWED_EXTENSIONS


def validate_file_size(size_bytes: int, max_mb: int = 10) -> bool:
    """Verify that file size does not exceed max_mb."""
    return size_bytes <= max_mb * 1024 * 1024


def validate_file_signature(file_bytes: bytes) -> str:
    """Validate magic bytes for PDF and DOCX files. Returns 'pdf', 'docx', or 'unknown'."""
    if not file_bytes:
        return "unknown"

    # PDF magic signature: starts with %PDF- (hex: 25 50 44 46)
    if file_bytes.startswith(b"%PDF"):
        return "pdf"

    # DOCX magic signature: ZIP header PK\x03\x04 or PK\x05\x06
    if file_bytes.startswith(b"PK\x03\x04") or file_bytes.startswith(b"PK\x05\x06"):
        try:
            with zipfile.ZipFile(io.BytesIO(file_bytes)) as z:
                names = z.namelist()
                if any(n.startswith("word/") for n in names) or "[Content_Types].xml" in names:
                    return "docx"
        except Exception:
            return "unknown"

    return "unknown"


def sanitize_filename(filename: str) -> str:
    """Sanitize filename to prevent directory traversal or invalid characters."""
    base = os.path.basename(filename)
    clean = re.sub(r"[^a-zA-Z0-9_.-]", "_", base)
    return clean or "resume_file"


async def save_upload_file(
    file: UploadFile,
    user_id: Union[uuid.UUID, str],
    upload_dir: str,
) -> Tuple[str, str, int, str]:
    """Save an uploaded file safely to disk and return (file_path, stored_filename, size, mime)."""
    os.makedirs(upload_dir, exist_ok=True)

    contents = await file.read()
    size_bytes = len(contents)

    orig_clean = sanitize_filename(file.filename or "resume")
    ext = os.path.splitext(orig_clean)[1].lower()
    stored_filename = f"{user_id}_{uuid.uuid4().hex[:12]}{ext}"
    stored_path = os.path.join(upload_dir, stored_filename)

    with open(stored_path, "wb") as f:
        f.write(contents)

    # Determine MIME type
    mime_type = file.content_type or ("application/pdf" if ext == ".pdf" else "application/vnd.openxmlformats-officedocument.wordprocessingml.document")

    # Reset file pointer in case caller needs it
    await file.seek(0)

    return stored_path, stored_filename, size_bytes, mime_type


def delete_file(file_path: str) -> bool:
    """Safely delete a file from disk if it exists."""
    try:
        if file_path and os.path.exists(file_path):
            os.remove(file_path)
            return True
    except Exception:
        pass
    return False


def get_file_path(filename: str, upload_dir: str) -> str:
    """Get absolute or resolved file path within upload directory."""
    return os.path.join(upload_dir, sanitize_filename(filename))


def cleanup_temp_files(directory: str, older_than_hours: int = 24) -> int:
    """Delete files older than older_than_hours in directory."""
    if not os.path.exists(directory):
        return 0

    cutoff = time.time() - (older_than_hours * 3600)
    deleted_count = 0

    for fname in os.listdir(directory):
        fpath = os.path.join(directory, fname)
        if os.path.isfile(fpath):
            try:
                if os.path.getmtime(fpath) < cutoff:
                    os.remove(fpath)
                    deleted_count += 1
            except Exception:
                continue

    return deleted_count
