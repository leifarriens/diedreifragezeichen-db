from urllib.error import URLError
from urllib.parse import urlencode
from urllib.request import urlopen

from .archiv import validate_http_url
from .logger import logger

MAX_IMAGE_BYTES = 16 * 1024 * 1024
COVER_IMAGE_WIDTH = 640


def build_image_proxy_url(image_url: str, width: int) -> str:
    validate_http_url(image_url, "image_url")
    query = urlencode({"url": image_url, "w": width, "q": 85})
    return f"http://localhost:3000/_next/image?{query}"


def download_cover_image(image_url: str) -> bytes:
    proxy_url = build_image_proxy_url(image_url, COVER_IMAGE_WIDTH)
    logger.info("Downloading image from %s", proxy_url)
    try:
        with urlopen(proxy_url, timeout=30) as response:
            image = response.read(MAX_IMAGE_BYTES + 1)
    except URLError as error:
        message = f"Could not download image from {proxy_url}: {error}"
        raise RuntimeError(message) from error

    if not image:
        raise ValueError(f"No image data received from {proxy_url}")
    if len(image) > MAX_IMAGE_BYTES:
        raise ValueError(f"Image exceeds {MAX_IMAGE_BYTES} bytes")
    return image
