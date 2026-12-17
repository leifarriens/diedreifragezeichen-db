import type { FolgeListItem } from "@ddfdb/client";

import { createSearchEngine } from "@ddfdb/core/search";
import { type NextRequest, NextResponse } from "next/server";
import * as z from "zod";

import { getFolgeListItems } from "@/server/queries/folgen";

const searchParamsSchema = z.strictObject({
  limit: z.coerce.number().int().min(1).optional(),
  offset: z.coerce.number().int().min(0).default(0),
});

export interface FolgenResponse {
  count: number;
  items: FolgeListItem[];
  limit: number;
  offset: number;
}

export async function GET(
  request: NextRequest,
): Promise<NextResponse<FolgenResponse | { errors: unknown }>> {
  const searchParamsResult = searchParamsSchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );

  if (!searchParamsResult.success) {
    return NextResponse.json(
      {
        errors: z.flattenError(searchParamsResult.error),
      },
      { status: 400 },
    );
  }

  const { limit, offset } = searchParamsResult.data;

  const folgen = await getFolgeListItems();
  const engine = await createSearchEngine(folgen);

  const { count, results } = await engine.search({
    ...(limit !== undefined ? { limit } : {}),
    offset,
    sort: { by: "releaseDate", order: "DESC" },
  });

  return NextResponse.json(
    {
      items: results.map((f) => ({
        artwork: f.artwork,
        authors: f.authors,
        communityRating: f.communityRating,
        cover: f.cover,
        id: f.id,
        number: f.number,
        releaseDate: f.releaseDate,
        scriptAuthors: f.scriptAuthors,
        title: f.title,
        totalDuration: f.totalDuration,
        type: f.type,
        voiceRoles: f.voiceRoles,
      })),
      // NOTE: order of keys determines response JSON order
      // eslint-disable-next-line perfectionist/sort-objects
      count,
      limit: count,
      offset,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=43200, stale-while-revalidate=43200",
      },
    },
  );
}
