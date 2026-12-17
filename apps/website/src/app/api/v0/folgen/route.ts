import type { FolgeListItem } from "@ddfdb/client";

import { createSearchEngine } from "@ddfdb/core/search";
import { type NextRequest, NextResponse } from "next/server";
import * as z from "zod";

import { getAllFolgenWithCommunityRatings } from "@/server/queries/folgen";

const searchParamsSchema = z.strictObject({
  limit: z.coerce.number().int().positive().min(0).default(50),
  offset: z.coerce.number().int().positive().min(0).default(0),
});

export async function GET(request: NextRequest): Promise<
  NextResponse<
    | {
        count: number;
        items: FolgeListItem[];
        limit: number;
        offset: number;
      }
    | { errors: unknown }
  >
> {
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

  const folgen = await getAllFolgenWithCommunityRatings();
  const engine = await createSearchEngine(folgen);

  const { count, results } = await engine.search({
    limit,
    offset,
    sort: { by: "releaseDate", order: "DESC" },
  });

  return NextResponse.json(
    {
      items: results,
      // NOTE: order of keys determines response JSON order
      // eslint-disable-next-line perfectionist/sort-objects
      count,
      limit,
      offset,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=43200, stale-while-revalidate=43200",
      },
    },
  );
}
