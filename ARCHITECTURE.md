# Architecture

DDFDB separates public episode metadata from user-owned data. Episodes are called **Folgen** (singular: **Folge**). The [editable architecture diagram](docs/architecture.drawio) shows the services, clients, and presentation data flows.

![DDFDB architecture and data flows](docs/architecture.png)

## Data domains

- **Public metadata:** The standalone [Archiv service](services/archiv/README.md) imports the upstream dreimetadaten SQL dump into a rebuildable local SQLite database. It serves read-only JSON, including `/folgen`, `/folgen/{id}` and `/search-options`. It refreshes in the background and continues serving the last valid catalog if refresh fails. See the [field inventory](services/archiv/AVAILABLE_FIELDS.md) for what the API exposes.
- **User data:** PostgreSQL stores accounts, sessions, bookmarks, listened state and ratings. The [user API](packages/user-api/src/index.ts) is a tRPC router hosted by the Next.js website, alongside Better Auth. Website server code can call the router directly; browsers and mobile use HTTP. Community ratings are public; personal operations require authentication.
- **Legacy data:** The website uses [legacy MongoDB access](packages/legacy-api/src/index.ts) to resolve old Folge URLs. It is not the public metadata source.

## Presentation and code ownership

The website combines Archiv metadata with community ratings on the server and delivers rendered pages and list data to the browser. The Expo app fetches Archiv metadata directly and combines it with community ratings from the user API. Both clients use the user API for personal state.

- The shared Archiv fetch client is in [`packages/client`](packages/client/src/archiv); its website and mobile adapters are [`archiv-api.ts`](apps/website/src/server/archiv-api.ts) and [`archiv.ts`](apps/mobile/src/api/archiv.ts).
- Archiv owns the generated [TypeScript metadata contract](services/archiv/generated/folge.ts). Change the Go model and regenerate it rather than editing the generated file.
- [`packages/user-api`](packages/user-api/src/index.ts) owns the tRPC contract. The website supplies server-side repositories; [`packages/db`](packages/db/README.md) owns the PostgreSQL schema and migrations.

## Boundaries

- Keep metadata and user state separate. Do not store user data in Archiv or create a second authoritative Folge catalog in PostgreSQL.
- Associate user state with the upstream Folge `id`, not its display `number`. There is no cross-database foreign key; existence validation belongs at the application boundary.
- Keep database connections and credentials on the server. Authenticated operations must enforce ownership, not just authentication.
- Public archive browsing must remain independent of a user account and the user API.

## Further reading

- [Archiv setup and deployment](services/archiv/README.md)
- [PostgreSQL setup and migrations](packages/db/README.md)
- [Website](apps/website/README.md) and [mobile app](apps/mobile/README.md)
- [Agent guidelines and verification commands](AGENTS.md)
