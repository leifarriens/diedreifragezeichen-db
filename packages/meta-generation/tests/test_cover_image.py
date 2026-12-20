import io
import sys
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.error import URLError

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from meta_generation.alt_text import generate_alt_text  # noqa: E402
from meta_generation.cover_image import download_cover_image  # noqa: E402


class CoverImageTests(unittest.TestCase):
    def test_alt_text_downloads_artwork_through_shared_proxy(self):
        with (
            patch("meta_generation.cover_image.urlopen", return_value=io.BytesIO(b"image")) as urlopen,
            patch("meta_generation.alt_text.client.chat", return_value={"message": {"content": "alt"}}) as chat,
        ):
            self.assertEqual(generate_alt_text("https://example.com/artwork.png"), "alt")
        urlopen.assert_called_once_with(
            "http://localhost:3000/_next/image?url=https%3A%2F%2Fexample.com%2Fartwork.png&w=640&q=85",
            timeout=30,
        )
        self.assertEqual(chat.call_args.kwargs["messages"][0]["images"], [b"image"])

    def test_download_errors(self):
        for response in (b"", b"x" * (16 * 1024 * 1024 + 1)):
            with self.subTest(length=len(response)):
                with patch("meta_generation.cover_image.urlopen", return_value=io.BytesIO(response)):
                    with self.assertRaises(ValueError):
                        download_cover_image("https://example.com/image")
        with patch("meta_generation.cover_image.urlopen", side_effect=URLError("offline")):
            with self.assertRaises(RuntimeError):
                download_cover_image("https://example.com/image")


if __name__ == "__main__":
    unittest.main()
