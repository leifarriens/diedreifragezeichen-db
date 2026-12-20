# Cover Desciptions

The `scripts/generate_cover_alt_text.py` entry point fetches Folgen from the Archiv API, downloads each available `artwork` image, and generates alt text. It saves results as a JSON array of `{ "id": ..., "alt": "..." }` objects.

Start the Archiv service and make sure the selected model is available to Ollama, then run:

```sh
cd packages/meta-generation
uv run scripts/generate_cover_alt_text.py
```

By default, it uses the `gemma4:12b` model, requests `http://localhost:8080/folgen`, and writes results to `generated/alt-text.json`. The file is updated atomically after each generated alt text. On reruns, entries with an existing non-empty alt text are skipped, so their artwork is not downloaded again.

Options:

```sh
uv run scripts/generate_cover_alt_text.py --endpoint http://localhost:8080/folgen --output ./generated/alt-text.json --model gemma4:12b
```

`--model` selects the Ollama model and defaults to `gemma4:12b`. Pass `--show-thinking` to stream the model's thinking to stderr when supported by the selected Ollama model; this is off by default. `FOLGEN_URL` can be used instead of `--endpoint`. Set `OLLAMA_URL` to override the Ollama server URL. The startup logs the endpoint, model, output path, and skip counts. Console logs use Python's standard logging with timestamps and subtle terminal colors; colors are omitted when output is redirected. Each processed Folge gets a separate elapsed-time line after its alt text, and total runtime is printed at the end.

## Cover placeholders

Run `scripts/generate_cover_placeholder.py` to generate small WebP data URLs from each Folge's artwork for the Next.js Image placeholder, falling back to its cover if artwork is missing or cannot be fetched. It requires the Archiv service and the website's image proxy at `http://localhost:3000/_next/image`, but does not use Ollama.

```sh
cd packages/meta-generation
uv run scripts/generate_cover_placeholder.py
```

Results are written to `generated/cover-placeholders.json` as `{ "id": ..., "dataUrl": "..." }` objects and saved atomically after each successful image. Reruns skip existing IDs, even if a cover URL changes; remove an entry to regenerate it. Entries missing both images are skipped, and failures are retried on the next run. The script exits nonzero if any entries fail.

Use `--endpoint` or `FOLGEN_URL` to select the Archiv endpoint and `--output` to select the output file. Images are requested at width 640 through the proxy, then resized to at most 10 by 10 pixels before WebP encoding at quality 50. Existing PNG entries must be removed to regenerate them as WebP.

## Folgen tags

Run `scripts/generate_folgen_tags.py` to categorize each Folge using only its title and description:

```sh
uv run scripts/generate_folgen_tags.py
```

The script selects 1 to 3 tags in each of the five categories, saves results
incrementally to `generated/tags.json`, and skips Folgen that already have a saved tag set.
The title and description are the only episode data included in the model context.
Pass `--show-thinking` to stream the model's thinking to stderr during generation,
when supported by the selected Ollama model. Printing thinking is off by default.
It accepts the same `--endpoint`, `--output`, and `--model` options as `scripts/generate_cover_alt_text.py`.

### Select usefull information from archiv API

```sh
curl -s http://localhost:8080/folgen | jq '
  map({
    title,
    description,
    totalDuration,
    voiceRoles: (.voiceRoles | map({
      role
    }))
  })'
```
