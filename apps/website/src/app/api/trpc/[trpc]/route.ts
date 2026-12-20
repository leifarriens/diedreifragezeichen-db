import { appRouter, createTRPCContext } from "@ddfdb/user-api";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";

import { auth } from "@/server/auth";
import { folgeExists } from "@/server/queries/folgen";
import { userBookmarkRepository } from "@/server/repositories/bookmark/bookmark.repository";
import { userListenedRepository } from "@/server/repositories/listened/listened.repository";
import { userRatingRepository } from "@/server/repositories/rating/rating.repository";

const allowedOrigins = new Set(
  (process.env.TRPC_CORS_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
);

const handler = async (req: Request) => {
  const response = await fetchRequestHandler({
    createContext: async () => {
      // The auth client owns cookie renewal, including Expo's secure storage.
      const session = await auth.api.getSession({
        headers: req.headers,
        query: { disableRefresh: true },
      });
      return createTRPCContext({
        bookmarks: userBookmarkRepository,
        folgenCatalog: {
          exists: folgeExists,
        },
        headers: req.headers,
        listened: userListenedRepository,
        ratings: userRatingRepository,
        user: session?.user ?? null,
      });
    },
    endpoint: "/api/trpc",
    req,
    router: appRouter,
  });

  return withCors(response, req);
};

export function OPTIONS(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || !allowedOrigins.has(origin)) {
    return new Response(null, { status: 403 });
  }

  return new Response(null, {
    headers: corsHeaders(origin),
    status: 204,
  });
}

export { handler as GET, handler as POST };

function corsHeaders(origin: string) {
  return new Headers({
    "Access-Control-Allow-Headers": "Content-Type, trpc-accept",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Max-Age": "600",
    Vary: "Origin",
  });
}

function withCors(response: Response, req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || !allowedOrigins.has(origin)) {
    return response;
  }

  const headers = new Headers(response.headers);
  const vary = headers.get("Vary");
  headers.set("Vary", vary ? `${vary}, Origin` : "Origin");

  for (const [name, value] of corsHeaders(origin)) {
    if (name !== "Vary") {
      headers.set(name, value);
    }
  }

  return new Response(response.body, {
    headers,
    status: response.status,
    statusText: response.statusText,
  });
}
