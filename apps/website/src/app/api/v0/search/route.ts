import type { FolgeWithCommunityRating } from "@ddfdb/core";

import { createSearchEngine } from "@ddfdb/core/search";
import { NextRequest, NextResponse } from "next/server";
import * as z from "zod";

import type { ErrorResponseV0 } from "@/features/api/contracts";

import { normalizeSearchQuery } from "@/features/global-search/utils";
import { getAllFolgenWithCommunityRatings } from "@/server/queries/folgen";

const searchParamsSchema = z.object({
  q: z
    .string()
    .max(100)
    .transform(normalizeSearchQuery)
    .pipe(z.string().min(2)),
});

type SearchResponseV0 =
  ErrorResponseV0<typeof searchParamsSchema> | SearchSuccessResponseV0;

interface SearchSuccessResponseV0 {
  results: Pick<
    FolgeWithCommunityRating,
    "cover" | "id" | "number" | "title"
  >[];
}

export async function GET(
  request: NextRequest,
): Promise<NextResponse<SearchResponseV0>> {
  const searchParams = Object.fromEntries(request.nextUrl.searchParams);
  const result = searchParamsSchema.safeParse(searchParams);

  if (!result.success) {
    return NextResponse.json(
      {
        errors: z.flattenError(result.error),
      },
      {
        headers: {
          "Cache-Control":
            "public, max-age=0, s-maxage=60, stale-while-revalidate=120",
        },
        status: 400,
      },
    );
  }

  const { q } = result.data;

  const folgen = await getAllFolgenWithCommunityRatings();
  const engine = await createSearchEngine(folgen);

  const { results } = await engine.search({
    limit: 25,
    sort: { by: "releaseDate", order: "DESC" },
    term: q,
  });

  return NextResponse.json(
    {
      results: results.map(({ cover, id, number, title }) => ({
        cover,
        id,
        number,
        title,
      })),
    },
    {
      headers: {
        "Cache-Control":
          "public, max-age=0, s-maxage=3600, stale-while-revalidate=3600",
      },
    },
  );
}
