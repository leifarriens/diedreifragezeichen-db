import type { ErrorEvent, EventHint, ExhaustiveDataCollection } from "@sentry/nextjs";

const dataCollection = {
  cookies: false,
  databaseQueryData: false,
  frameContextLines: 0,
  genAI: { inputs: false, outputs: false },
  graphQL: { document: false, variables: false },
  httpBodies: [],
  httpHeaders: false,
  mcp: { inputs: false, outputs: false },
  queues: false,
  stackFrameVariables: false,
  urlQueryParams: false,
  userInfo: false,
} satisfies ExhaustiveDataCollection;

function beforeSend(event: ErrorEvent, hint: EventHint): ErrorEvent {
  delete event.breadcrumbs;
  delete event.contexts;
  delete event.extra;
  delete event.fingerprint;
  delete event.request;
  delete event.server_name;
  delete event.tags;
  delete event.transaction;
  delete event.transaction_info;
  if (event.logentry) delete event.logentry.params;
  event.user = { ip_address: null };
  hint.attachments = [];
  return event;
}

export const sentryPrivacyOptions = {
  beforeSend,
  dataCollection,
  maxBreadcrumbs: 0,
  sendClientReports: false,
};
