import "server-only";
import { appRouter, createTRPCContext } from "@ddfdb/user-api";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";
import { headers } from "next/headers";
import { cache } from "react";

import { getServerSession } from "@/server/auth";
import { folgeExists } from "@/server/queries/folgen";
import { userBookmarkRepository } from "@/server/repositories/bookmark/bookmark.repository";
import { userListenedRepository } from "@/server/repositories/listened/listened.repository";
import { userRatingRepository } from "@/server/repositories/rating/rating.repository";

import { makeQueryClient } from "./query-client";

const getQueryClient = cache(makeQueryClient);

const getTRPCContext = cache(async () => {
  const requestHeaders = await headers();
  const session = await getServerSession();

  return createTRPCContext({
    bookmarks: userBookmarkRepository,
    folgenCatalog: {
      exists: folgeExists,
    },
    headers: requestHeaders,
    listened: userListenedRepository,
    ratings: userRatingRepository,
    user: session?.user ?? null,
  });
});

export const trpc = createTRPCOptionsProxy({
  ctx: getTRPCContext,
  queryClient: getQueryClient,
  router: appRouter,
});

export const caller = appRouter.createCaller(getTRPCContext);
