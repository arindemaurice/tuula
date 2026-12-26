import hashlib
import io
import os
import uuid
from pathlib import Path
from django.conf import settings
from django.core.exceptions import ValidationError
from PIL import Image, ImageOps

ALLOWED_IMAGE_FORMATS = {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_DOC_BYTES = 10 * 1024 * 1024  # 10 MB
ALLOWED_DOC_SIGNATURES = {
    b"%PDF": (".pdf", "application/pdf"),
    b"\x89PNG": (".png", "image/png"),
    b"\xff\xd8\xff": (".jpg", "image/jpeg"),
}


def _store_bytes(key: str, data: bytes, content_type: str, is_private: bool) -> None:
    backend = os.environ.get("STORAGE_BACKEND", "local").lower()
    if backend == "s3":
        import boto3

        bucket = os.environ["S3_PRIVATE_BUCKET"] if is_private else os.environ["S3_PUBLIC_BUCKET"]
        client = boto3.client(
            "s3",
            endpoint_url=os.environ.get("S3_ENDPOINT_URL") or None,
            region_name=os.environ.get("S3_REGION", "auto"),
            aws_access_key_id=os.environ["S3_ACCESS_KEY_ID"],
            aws_secret_access_key=os.environ["S3_SECRET_ACCESS_KEY"],
        )
        client.put_object(Bucket=bucket, Key=key, Body=data, ContentType=content_type)
        return

    root = Path(settings.PRIVATE_MEDIA_ROOT if is_private else settings.MEDIA_ROOT)
    dest = root / key
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(data)


def sanitize_and_store_public_image(uploaded_file, prefix: str = "listings") -> dict:
    """Validate image magic bytes via Pillow, strip EXIF/GPS metadata, and store under a server-generated key."""
    if uploaded_file.size > MAX_IMAGE_BYTES:
        raise ValidationError("Image exceeds 5 MB maximum size.")

    raw_bytes = uploaded_file.read()
    try:
        img = Image.open(io.BytesIO(raw_bytes))
        img.verify()
        img = Image.open(io.BytesIO(raw_bytes))
    except Exception as exc:
        raise ValidationError("Uploaded file is not a valid image.") from exc

    fmt = (img.format or "").upper()
    if fmt not in ALLOWED_IMAGE_FORMATS:
        raise ValidationError(f"Unsupported image format: {fmt}. Allowed: JPEG, PNG, WEBP.")

    img = ImageOps.exif_transpose(img)
    if img.mode in ("RGBA", "P") and fmt == "JPEG":
        img = img.convert("RGB")
    out_buf = io.BytesIO()
    img.save(out_buf, format=fmt)
    clean_bytes = out_buf.getvalue()

    ext = ALLOWED_IMAGE_FORMATS[fmt]
    key = f"{prefix}/{uuid.uuid4().hex}{ext}"
    mime = f"image/{fmt.lower()}"
    _store_bytes(key, clean_bytes, mime, is_private=False)

    return {
        "storage_key": key,
        "mime_type": mime,
        "size_bytes": len(clean_bytes),
        "checksum_sha256": hashlib.sha256(clean_bytes).hexdigest(),
    }


def store_private_document(uploaded_file, prefix: str = "private_docs") -> dict:
    """Validate document magic bytes and store in private storage with a server-generated key."""
    if uploaded_file.size > MAX_DOC_BYTES:
        raise ValidationError("Document exceeds 10 MB maximum size.")

    raw_bytes = uploaded_file.read()
    matched = None
    for sig, (ext, mime) in ALLOWED_DOC_SIGNATURES.items():
        if raw_bytes.startswith(sig):
            matched = (ext, mime)
            break
    if not matched:
        raise ValidationError("Unsupported document format. Allowed: PDF, PNG, JPEG.")

    ext, mime = matched
    key = f"{prefix}/{uuid.uuid4().hex}{ext}"
    _store_bytes(key, raw_bytes, mime, is_private=True)

    return {
        "storage_key": key,
        "mime_type": mime,
        "size_bytes": len(raw_bytes),
        "checksum_sha256": hashlib.sha256(raw_bytes).hexdigest(),
    }


def get_private_download_url(key: str, expires_in: int = 300) -> str | None:
    """Return a short-lived S3 presigned URL when STORAGE_BACKEND=s3, else None (use local file)."""
    if os.environ.get("STORAGE_BACKEND", "local").lower() != "s3":
        return None
    import boto3

    client = boto3.client(
        "s3",
        endpoint_url=os.environ.get("S3_ENDPOINT_URL") or None,
        region_name=os.environ.get("S3_REGION", "auto"),
        aws_access_key_id=os.environ["S3_ACCESS_KEY_ID"],
        aws_secret_access_key=os.environ["S3_SECRET_ACCESS_KEY"],
    )
    return client.generate_presigned_url(
        "get_object",
        Params={"Bucket": os.environ["S3_PRIVATE_BUCKET"], "Key": key},
        ExpiresIn=expires_in,
    )
