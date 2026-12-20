import base64
import io
import time
from pathlib import Path
from typing import cast

from PIL import Image, ImageOps

from .archiv import fetch_folgen
from .cli import create_parser
from .config import GENERATED_DIR
from .cover_image import download_cover_image
from .json_storage import load_json_file, save_json_file
from .logger import logger

DEFAULT_OUTPUT_PATH = GENERATED_DIR / "cover-placeholders.json"
IMAGE_SIZE = 10


def generate_placeholder(image_url: str, fallback_url: str | None = None) -> str:
    try:
        data = download_cover_image(image_url)
    except Exception:
        if fallback_url is None:
            raise
        logger.warning("Failed to fetch artwork %s; trying cover %s", image_url, fallback_url)
        data = download_cover_image(fallback_url)
    with Image.open(io.BytesIO(data)) as original:
        image = ImageOps.exif_transpose(original).convert("RGB")
        image.thumbnail((IMAGE_SIZE, IMAGE_SIZE))
        output = io.BytesIO()
        image.save(output, format="WEBP", quality=50, method=6)
        return "data:image/webp;base64," + base64.b64encode(output.getvalue()).decode("ascii")


def load_results(output_path: Path) -> list[dict[str, object]]:
    results = load_json_file(output_path)
    if not isinstance(results, list) or not all(
        isinstance(result, dict)
        and isinstance(result.get("id"), int)
        and not isinstance(result.get("id"), bool)
        and isinstance(result.get("dataUrl"), str)
        and bool(result["dataUrl"].strip())
        for result in results
    ):
        raise ValueError(
            f"Output file must contain an array of {{id, dataUrl}} objects: {output_path}"
        )
    return cast(list[dict[str, object]], results)


def generate_missing_placeholders(
    endpoint_url: str, output_path: Path
) -> tuple[int, int, int]:
    folgen = fetch_folgen(endpoint_url)
    results = load_results(output_path)
    completed_ids = {result["id"] for result in results}
    queued_ids: set[int] = set()
    pending_folgen: list[tuple[int, object, str, str | None]] = []
    completed_count = 0
    missing_cover_count = 0
    invalid_id_count = 0
    duplicate_count = 0

    for folge in folgen:
        folge_id = folge.get("id")
        if not isinstance(folge_id, int) or isinstance(folge_id, bool):
            invalid_id_count += 1
            continue
        if folge_id in completed_ids:
            completed_count += 1
            continue
        if folge_id in queued_ids:
            duplicate_count += 1
            continue
        artwork = folge.get("artwork")
        cover = folge.get("cover")
        artwork_url = artwork.strip() if isinstance(artwork, str) and artwork.strip() else None
        cover_url = cover.strip() if isinstance(cover, str) and cover.strip() else None
        image_url = artwork_url or cover_url
        if image_url is None:
            missing_cover_count += 1
            continue
        queued_ids.add(folge_id)
        pending_folgen.append((folge_id, folge.get("title"), image_url, cover_url if artwork_url else None))

    logger.info(
        "Found %d Folgen. Skipping %d already complete, %d without artwork or cover, "
        "%d invalid IDs, %d duplicates; processing %d.",
        len(folgen), completed_count, missing_cover_count, invalid_id_count,
        duplicate_count, len(pending_folgen),
    )
    save_json_file(output_path, results)
    failed_count = invalid_id_count
    for index, (folge_id, title, image_url, fallback_url) in enumerate(pending_folgen, start=1):
        logger.info(
            "Processing Folge ID: %s, Title: %s (%d/%d)",
            folge_id, title, index, len(pending_folgen),
        )
        started_at = time.perf_counter()
        try:
            data_url = generate_placeholder(image_url, fallback_url)
            logger.info("-> Generated placeholder")
        except Exception as error:
            logger.error("Failed to generate Cover placeholder for Folge %s: %s", folge_id, error)
            failed_count += 1
            continue
        finally:
            logger.info(
                "Cover placeholder generation for Folge %s took %.2f seconds",
                folge_id, time.perf_counter() - started_at,
            )
        results.append({"id": folge_id, "dataUrl": data_url})
        save_json_file(output_path, results)

    return failed_count, missing_cover_count, len(results)


def main() -> int:
    started_at = time.perf_counter()
    parser = create_parser(
        "Generate and incrementally save cover placeholders for Archiv covers.",
        DEFAULT_OUTPUT_PATH,
        include_model=False,
    )
    args = parser.parse_args()
    logger.info("Configuration: Folgen endpoint=%s | output=%s", args.endpoint, args.output)
    try:
        failed_count, missing_cover_count, saved_count = generate_missing_placeholders(
            args.endpoint, args.output
        )
        logger.info(
            "Done. %d cover placeholders in output; %d entries had no artwork or cover; "
            "%d entries failed. Output: %s",
            saved_count, missing_cover_count, failed_count, args.output,
        )
        return 1 if failed_count else 0
    finally:
        logger.info("Total runtime: %.2f seconds", time.perf_counter() - started_at)


if __name__ == "__main__":
    raise SystemExit(main())
