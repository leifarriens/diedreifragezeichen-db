# Shared clients

## Folgen V0 client

Import `FolgenApi` from `@ddfdb/client/folgen` on the website or in Expo. It does not import the website package. Configure an absolute website URL for mobile, or use `baseUrl: ""` for same-origin browser requests. An optional fetch adapter can add platform-specific behavior; forward the supplied options and signal.

```ts
import { FolgenApi } from "@ddfdb/client/folgen";

const api = new FolgenApi({
  baseUrl: configuredWebsiteUrl,
  fetch: (url, options) => fetch(url, options),
});

const page = await api.getFolgen({
  term: "feuermond",
  sort: { by: "releaseDate", order: "DESC" },
  limit: 25,
  fields: ["title", "cover"],
  signal: abortController.signal,
});
// page.items contains id, title and cover, with their corresponding types.
```

The options use the search engine's criteria shape except that V0 pagination uses `page` instead of `offset`. V0 supports `term`, `sort`, `limit`, and `page`; filters and other unsupported criteria are silently ignored. Pages are 1-based; without a limit, the entire collection is one page. V0 still validates supported parameters, including its minimum limit and search-term length. `id` is always returned. Omitting `fields` returns only `number`, `title`, `id`, `type`, `releaseDate`, and `cover`. An explicit selection returns only those selected fields and `id`. The client sorts requested fields alphabetically in the URL to improve cache reuse without changing the caller's array. Dynamically assembled field arrays have optional properties in the return type because their contents are not known at compile time.

The client validates the pagination envelope and all requested fields, and throws `FolgenApiError` with `http`, `network`, or `invalid-response` codes. HTTP errors retain their status, and cancellation and timeout errors are rethrown unchanged. Pagination and sorting happen before projection.

The mobile adapter in `apps/mobile/src/api/folgen.ts` uses `EXPO_PUBLIC_DDFDB_API_URL` and `expo/fetch`. Select `streaming` to retrieve streaming-service IDs and links; `weblink` is also available.

## Shared Archiv client

Import from `@ddfdb/client/archiv`. This subpath has no React dependency and can be used from Next.js server code or Expo.

```ts
import { ArchivApi, ArchivApiError } from "@ddfdb/client/archiv";

const archivApi = new ArchivApi({
  baseUrl: configuredArchiveUrl,
  // Optional: inject a platform fetch or a wrapper with app-specific policy.
  fetch: (url, options) => fetch(url, options),
});

const folgen = await archivApi.getFolgen();
const folge = await archivApi.getFolgeById(1, {
  signal: abortController.signal,
});
```

Applications own environment reads, timeout policies, caching, retries, and query lifecycles. A fetch adapter can add Next.js `next: { revalidate }` options or choose Expo's transport. Forward the supplied request options, especially the signal, when adding policy.

The client validates every field in the current `@ddfdb/archiv/contracts` contract, including streaming metadata and credits. It accepts empty collections, nullable metadata, and additional fields. It rejects incomplete or legacy responses rather than silently coercing them.

Failures use `ArchivApiError` with a `code` of `http`, `network`, or `invalid-response`. HTTP errors retain `status`; transport and JSON errors retain `cause`. Cancellation and timeout errors are rethrown unchanged.

Both applications use this client through local adapters: `apps/website/src/lib/archiv-api.ts` supplies the server URL, Next.js revalidation, and an 8-second timeout; `apps/mobile/src/api/archiv.ts` supplies the Expo public URL and uses the platform's global fetch.
