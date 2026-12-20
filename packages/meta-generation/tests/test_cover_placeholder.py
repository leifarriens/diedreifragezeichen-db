import base64
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from meta_generation.cover_placeholder import (  # noqa: E402
    generate_placeholder,
    generate_missing_placeholders,
    load_results,
)


class CoverPlaceholderTests(unittest.TestCase):
    def test_encodes_actual_image(self):
        image_bytes = io.BytesIO()
        Image.new("RGB", (80, 40), (255, 0, 0)).save(image_bytes, format="PNG")
        with patch(
            "meta_generation.cover_image.urlopen",
            return_value=io.BytesIO(image_bytes.getvalue()),
        ) as download:
            value = generate_placeholder("https://example.com/cover.png?size=640&v=1")
        download.assert_called_once_with(
            "http://localhost:3000/_next/image?url=https%3A%2F%2Fexample.com%2Fcover.png%3Fsize%3D640%26v%3D1&w=640&q=85",
            timeout=30,
        )
        self.assertTrue(value.startswith("data:image/webp;base64,"))
        with Image.open(io.BytesIO(base64.b64decode(value.split(",", 1)[1]))) as image:
            self.assertEqual(image.format, "WEBP")
            self.assertEqual(image.size, (10, 5))
            red, green, blue = image.getpixel((0, 0))
            self.assertGreater(red, 240)
            self.assertLess(green, 15)
            self.assertLess(blue, 15)

    def test_incremental_generation_skips_existing_and_retries_failures(self):
        folgen = [
            {"id": 1, "cover": "https://example.com/existing"},
            {"id": 2, "cover": "https://example.com/new", "artwork": "https://example.com/artwork"},
            {"id": 2, "cover": "https://example.com/duplicate"},
            {"id": 3, "cover": None},
            {"id": 4, "cover": "https://example.com/fail"},
            {"id": True, "cover": "https://example.com/invalid"},
        ]
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "results.json"
            output.write_text('[{"id": 1, "dataUrl": "old"}]', encoding="utf-8")
            with (
                patch("meta_generation.cover_placeholder.fetch_folgen", return_value=folgen),
                patch(
                    "meta_generation.cover_placeholder.generate_placeholder",
                    side_effect=["new-hash", ValueError("bad image")],
                ) as generate,
            ):
                self.assertEqual(generate_missing_placeholders("endpoint", output), (2, 1, 2))
                self.assertEqual(
                    [call.args[0] for call in generate.call_args_list],
                    ["https://example.com/artwork", "https://example.com/fail"],
                )
            self.assertEqual(json.loads(output.read_text()), [
                {"id": 1, "dataUrl": "old"},
                {"id": 2, "dataUrl": "new-hash"},
            ])
            with (
                patch("meta_generation.cover_placeholder.fetch_folgen", return_value=folgen[:5]),
                patch("meta_generation.cover_placeholder.generate_placeholder", return_value="retry") as generate,
            ):
                self.assertEqual(generate_missing_placeholders("endpoint", output), (0, 1, 3))
                generate.assert_called_once_with("https://example.com/fail", None)

    def test_artwork_download_falls_back_to_cover(self):
        image_bytes = io.BytesIO()
        Image.new("RGB", (20, 20), "blue").save(image_bytes, format="PNG")
        with patch(
            "meta_generation.cover_placeholder.download_cover_image",
            side_effect=[RuntimeError("unavailable"), image_bytes.getvalue()],
        ) as download:
            generate_placeholder("https://example.com/artwork", "https://example.com/cover")
        self.assertEqual([call.args[0] for call in download.call_args_list], [
            "https://example.com/artwork", "https://example.com/cover",
        ])

    def test_artwork_decode_failure_does_not_fall_back(self):
        with patch("meta_generation.cover_placeholder.download_cover_image", return_value=b"invalid") as download:
            with self.assertRaises(OSError):
                generate_placeholder("https://example.com/artwork", "https://example.com/cover")
        download.assert_called_once_with("https://example.com/artwork")

    def test_artwork_without_cover_is_processed(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "results.json"
            with (
                patch("meta_generation.cover_placeholder.fetch_folgen", return_value=[
                    {"id": 1, "artwork": "https://example.com/artwork", "cover": None},
                ]),
                patch("meta_generation.cover_placeholder.generate_placeholder", return_value="data") as generate,
            ):
                self.assertEqual(generate_missing_placeholders("endpoint", output), (0, 0, 1))
                generate.assert_called_once_with("https://example.com/artwork", None)

    def test_rejects_malformed_results(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "results.json"
            for contents in ('{}', '[{"id": true, "dataUrl": "x"}]', '[{"id": 1, "dataUrl": ""}]'):
                output.write_text(contents, encoding="utf-8")
                with self.subTest(contents=contents), self.assertRaises(ValueError):
                    load_results(output)

    def test_rejects_invalid_images_and_urls(self):
        with self.assertRaises(ValueError):
            generate_placeholder("file:///local")
        with patch("meta_generation.cover_image.urlopen", return_value=io.BytesIO(b"invalid")):
            with self.assertRaises(OSError):
                generate_placeholder("https://example.com/cover")


if __name__ == "__main__":
    unittest.main()
