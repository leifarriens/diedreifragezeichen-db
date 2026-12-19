# Website

Next.js application for the public website and user-facing API. User authentication is handled by Better Auth with PostgreSQL storage through Drizzle. The tRPC router lives in `@ddfdb/user-api` and is served at `/api/trpc`.

## Local setup

1. Start PostgreSQL from the repository root:

   ```sh
   docker compose up -d postgres
   ```

2. Create the website environment file and replace the Better Auth secret with the output of `pnpm dlx auth@latest secret`:

   ```sh
   cp apps/website/.env.example apps/website/.env.local
   ```

3. Apply the checked-in Drizzle migrations:

   ```sh
   DATABASE_URL=postgres://ddfdb:ddfdb@localhost:5435/ddfdb pnpm --filter @ddfdb/db db:migrate
   ```

4. Start the development servers from the repository root with `pnpm dev`, or start only the website with `pnpm --filter @ddfdb/website dev`.

The `/login` page and mobile app use email OTP for sign-in. A user account is created after the first successful OTP verification, so there is no separate sign-up step. In development, verification codes are printed by the website server's console email transport. Production email delivery uses Resend and requires `RESEND_API_KEY` plus a verified `RESEND_FROM_EMAIL` sender. Authenticated website users can view their profile at `/profil`; unauthenticated requests are redirected to `/login`. The mobile app's Expo Web origin is controlled by `TRPC_CORS_ORIGINS` in `.env.local`.

## Error monitoring

Set `NEXT_PUBLIC_SENTRY_DSN` to the website project's DSN at build time and runtime to report uncaught server and Edge errors to Sentry Issues. Without a DSN, reporting is disabled. Configure it for each deployment environment. Despite the variable's name, it is only used by the server and Edge SDK configurations; browser error monitoring is disabled.

For readable production stack traces, set `SENTRY_ORG`, `SENTRY_PROJECT`, and the secret `SENTRY_AUTH_TOKEN` in the build environment. Source maps are uploaded when the token is present. Keep the token out of version control and browser variables. Tracing and session replay are not enabled.

Sentry is configured to minimize data: automatic collection categories are disabled, and user, request, breadcrumb, and other context fields are removed from error events. Error messages and stack traces are retained and can still contain personal information. In Sentry's **Project Settings > Processing > Security & Privacy**, enable IP address scrubbing and configure advanced scrubbing for geographic information. Review the [privacy policy](src/app/legal/privacy/page.md) and Sentry's data handling before production use.

The website uses Sentry's EU organization. Ensure the DSN, organization, project, and auth token in each deployment environment belong to that organization. When switching regions, Sentry requires a new organization; historical events and settings remain in the old one.

To verify reporting, temporarily trigger a server-side test exception in a non-production environment, then check **Issues** in Sentry. Remove the test code afterward. Browser-only exceptions are not reported.

## Folgen API field selection

See the [v0 REST API reference](../../README.md#v0-rest-api) for search, pagination, sorting, field selection, and response details.

Available fields are `artwork`, `authors`, `communityRating`, `cover`, `description`, `id`, `number`, `releaseDate`, `scriptAuthors`, `streaming`, `title`, `totalDuration`, `type`, `voiceRoles`, and `weblink`. Names are case-sensitive, whitespace around names is ignored, and duplicates are allowed. Empty or unknown names return HTTP 400.

## Run E2E tests

From the repository root, you can run the end-to-end tests for the website using:

```sh
pnpm --filter @ddfdb/website test:e2e
```

### Run against deployment

Run the end-to-end tests against the deployed instance with the following command:

```sh
VERCEL_AUTOMATION_BYPASS_SECRET="SECRET" PLAYWRIGHT_BASE_URL="https://ddfdb.de" pnpm --filter=website test:e2e --project=api
```
