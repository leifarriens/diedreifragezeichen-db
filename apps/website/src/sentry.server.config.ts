import * as Sentry from "@sentry/nextjs";

import { sentryPrivacyOptions } from "./sentry-privacy";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  ...sentryPrivacyOptions,
});
