"""
Uploaded pictures are resized and saved as WebP, so pages load quickly on
mobile data. A 4 MB phone photo typically becomes 150-300 KB.
"""

from io import BytesIO
from pathlib import Path

from django.core.files.base import ContentFile
from PIL import Image, ImageOps

MAX_SIDE = 1800


def optimise(uploaded, max_side=MAX_SIDE, quality=82):
    """Return a WebP copy of an uploaded picture, no larger than max_side pixels."""
    uploaded.seek(0)
    image = Image.open(uploaded)
    image = ImageOps.exif_transpose(image)  # phone photos taken sideways
    has_alpha = image.mode in ("RGBA", "LA") or (image.mode == "P" and "transparency" in image.info)
    image = image.convert("RGBA" if has_alpha else "RGB")
    image.thumbnail((max_side, max_side), Image.LANCZOS)
    buf = BytesIO()
    image.save(buf, "WEBP", quality=quality, method=4)
    stem = Path(getattr(uploaded, "name", "") or "picture").stem[:60] or "picture"
    return ContentFile(buf.getvalue(), name=f"{stem}.webp")
