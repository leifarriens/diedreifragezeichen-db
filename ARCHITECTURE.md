# Architecture

DDFDB separates public episode metadata from user-owned data. Episodes are called **Folgen** (singular: **Folge**). The [editable architecture diagram](docs/architecture.drawio) shows the services, clients, and presentation data flows.

## Data domains

- **Public metadata:** The standalone [Archiv service](services/archiv/README.md) imports the upstream dreimetadaten SQL dump into a rebuildable local SQLite database. It serves read-only JSON, including `/folgen`, `/folgen/{id}` and `/search-options`. It refreshes in the background and continues serving the last valid catalog if refresh fails. See the [field inventory](services/archiv/AVAILABLE_FIELDS.md) for what the API exposes.
- **User data:** PostgreSQL stores accounts, sessions, bookmarks, listened state and ratings. The [user API](packages/user-api/src/index.ts) is a tRPC router hosted by the Next.js website, alongside Better Auth. Website server code can call the router directly; browsers and mobile use HTTP. Community ratings are public; personal operations require authentication.
- **Legacy data:** The website uses [legacy MongoDB access](packages/legacy-api/src/index.ts) to resolve old Folge URLs. It is not the public metadata source.

## Presentation and code ownership

The website combines Archiv metadata with community ratings on the server and delivers rendered pages and list data to the browser. Its public `/api/v0/folgen` endpoint serves the combined data, with search, sorting, pagination and field selection. The Expo app fetches its Folge data, including community ratings, from this endpoint rather than directly from Archiv. Both clients use the user API for personal state, which they associate with Folgen by ID.

- The shared [Archiv client](packages/client/src/archiv) is used by the website's server-side [`archiv-api.ts`](apps/website/src/server/archiv-api.ts) adapter to access metadata and search options.
- The shared [Folgen API client](packages/client/src/folgen) accesses the website endpoint. The [website browser](apps/website/src/features/folgen/folgen-api.ts) and [mobile app](apps/mobile/src/api/folgen.ts) configure it through local adapters.
- Archiv owns the generated [TypeScript metadata contract](services/archiv/generated/folge.ts). Change the Go model and regenerate it rather than editing the generated file.
- [`packages/user-api`](packages/user-api/src/index.ts) owns the tRPC contract. The website supplies server-side repositories; [`packages/db`](packages/db/README.md) owns the PostgreSQL schema and migrations.

## Boundaries

- Keep metadata and user state separate. Do not store user data in Archiv or create a second authoritative Folge catalog in PostgreSQL.
- Associate user state with the upstream Folge `id`, not its display `number`. There is no cross-database foreign key; existence validation belongs at the application boundary.
- Keep database connections and credentials on the server. Authenticated operations must enforce ownership, not just authentication.
- Public archive browsing must not require a user account or a client-side user API request. The website endpoint combines Archiv metadata with public community ratings on the server.

## Further reading

- [Archiv setup and deployment](services/archiv/README.md)
- [PostgreSQL setup and migrations](packages/db/README.md)
- [Website](apps/website/README.md) and [mobile app](apps/mobile/README.md)
- [Agent guidelines and verification commands](AGENTS.md)
