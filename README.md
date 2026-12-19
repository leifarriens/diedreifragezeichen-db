# ddfdb

Website and mobile app for browsing Die drei Fragezeichen Folgen and managing user-specific data.

Start with the [architecture overview](ARCHITECTURE.md) to understand the Archiv metadata service, user API, database ownership, and code locations. Contributors and coding agents should also read the [agent guidelines](AGENTS.md).

## Features

- Search and browse Die drei ??? episodes, including specials.
- Filter by release year, voice actor, character, author, and scriptwriter.
- Sort episodes by release date or community rating.
- View episode summaries, cover artwork, release dates, and cast credits.
- Open episodes on Spotify, Apple Music, Amazon Music, Deezer, and YouTube Music.
- Bookmark episodes and track which ones you have listened to.
- Rate episodes and see community ratings.
- Browse and search your personal bookmarks, listened episodes, and ratings.

## Legacy API

> [!WARNING]
> This API is considered legacy and will be deprecated in the future.

> [!NOTE]
> The legacy API no longer requires an API key (formerly named `apikey`).

### Lists all folgen

GET `/api/folgen`

#### Parameters

##### Query parameters

| Param  | Description                                                                                                                              |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| limit  | Type `number` - limits the listed items (max 50)                                                                                         |
| offset | Type `number` - skips the `offset` amount of results                                                                                     |
| sort   | Type `string` - determines the order of the returned data. Possible values are: `['release_date', '-release_date', 'rating', '-rating']` |
| query  | Type `string` - search for `name` and `number`                                                                                           |

#### HTTP response status codes

| Status code | Description  |
| ----------- | ------------ |
| `200`       | OK           |
| `304`       | Not modified |
| `400`       | Bad request  |

### Get folge by folgeId

GET `/api/folgen/{folgeId}`

#### HTTP response status codes

| Status code | Description  |
| ----------- | ------------ |
| `200`       | OK           |
| `304`       | Not modified |
| `404`       | Not found    |

#### Folgen Response Example

> [!Tip]
> The `id` field is the ID used by the new Archive API. `_id` is the legacy ID.

```json
{
  "_id": "6a1b5c18b4ca864fa6d86468",
  "created_at": "2026-05-30T21:52:24.927Z",
  "deezer_id": "945481241",
  "id": 430,
  "images": [
    {
      "height": 640,
      "url": "https://i.scdn.co/image/ab67616d0000b27394a88ff27c87eca641f10725",
      "width": 640
    }
  ],
  "inhalt": "Wer hat die Bibliothek von Mr. Lehmann verwüstet? ...",
  "isHidden": false,
  "name": "Das Geheimnis der sieben Palmen",
  "number": "239",
  "number_of_ratings": 0,
  "popularity": 0,
  "rating": 0,
  "release_date": "2026-05-22T00:00:00.000Z",
  "spotify_id": "2mh0BDhRAJFa7clABwut3L",
  "sprecher": "Erzähler - Axel Milberg \nJustus Jonas, Erster Detektiv - Oliver Rohrbeck ...",
  "type": "regular",
  "upc": "",
  "updated_at": "2026-08-10T20:54:12.178Z",
  "weblink": "https://www.dreifragezeichen.de/produktwelt/details/das-geheimnis-der-sieben-palmen"
}
```

## V0 Rest API

> [!NOTE]
> **This API is unstable and subject to change**, including its parameters and response format.

### List and search episodes

GET `/api/v0/folgen`

| Query parameter | Description                                                                                                                                                                                                                       |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `q`             | Optional search text, at most 100 characters before trimming. After trimming, it must be empty or at least 3 characters; empty or omitted values list episodes without a search. The query is lowercased using the German locale. |
| `limit`         | Optional integer of at least 25. If omitted, all matches are returned.                                                                                                                                                            |
| `page`          | Optional positive integer, starting at 1. Defaults to 1. With no `limit`, all matches fit on the first page.                                                                                                                      |
| `fields`        | Optional comma-separated list of top-level fields to return. `id` is always included. See the supported fields below.                                                                                                             |
| `sortBy`        | Optional: `relevance`, `releaseDate`, or `communityRating`. Defaults to `relevance` with a search query and `releaseDate` without one. `relevance` requires a query.                                                              |
| `sortOrder`     | Optional: `asc` or `desc`, case-insensitive. Defaults to `desc`. Requires `sortBy` when supplied. `releaseDate` supports both directions; `relevance` and `communityRating` only support descending.                              |

Supported fields are `artwork`, `authors`, `communityRating`, `cover`, `description`, `id`, `number`, `releaseDate`, `scriptAuthors`, `streaming`, `title`, `totalDuration`, `type`, `voiceRoles`, and `weblink`. Whitespace around field names is ignored. Without `fields`, items contain `number`, `title`, `id`, `type`, `releaseDate`, and `cover`. With `fields`, items contain only the selected fields and `id`; search and sorting still use the full data.

For example, `GET /api/v0/folgen?q=geister&sortBy=releaseDate&limit=25&page=2&fields=title,cover` searches for episodes and returns the second page sorted by release date descending. Unknown parameters, including `offset`, and invalid values return HTTP 400 with an `errors` object containing `formErrors` and `fieldErrors`.

A successful response has this shape. `total` is the number of matches before pagination; `limit` is the requested limit, or the total number of matches when omitted. Pages beyond the results have an empty `items` array.

```json
{
  "total": 1,
  "limit": 1,
  "page": 1,
  "items": [
    {
      "cover": "https://ddfdb.de/feuermond.jpg",
      "id": 140,
      "number": 125,
      "releaseDate": "2008-10-10",
      "title": "Feuermond",
      "type": "serie"
    }
  ]
}
```

## Development

### Prerequisites

- [pnpm](https://pnpm.io/) - install dependencies and run project scripts
- [Docker](https://www.docker.com/) - run the development environment
- [mise](https://mise.jdx.dev/) - manage the development tools

### Setup

Install the project dependencies using pnpm:

```bash
pnpm install
```

Start the development environment using Docker:

```bash
docker compose up
```

Start the development server using pnpm:

```bash
pnpm dev
```

Install the agent skills (optional):

```bash
pnpx skills experimental_install
```

<p align=center>Made with 🐦 by <a href="https://leifarriens.dev"><b>Leif</b></a></p>
