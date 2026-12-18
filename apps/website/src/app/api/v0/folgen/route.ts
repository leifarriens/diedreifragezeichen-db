import type { FolgeListItem } from "@ddfdb/client";

import {
  createSearchEngine,
  searchCriteriaSchema,
  searchCriteriaSortSchema,
} from "@ddfdb/core/search";
import { type NextRequest, NextResponse } from "next/server";
import * as z from "zod";

import type {
  ErrorResponseV0,
  PaginatedResponse,
} from "@/features/api/contracts";

import { getFolgeListItems } from "@/server/queries/folgen";

const searchParamsSchema = z
  .strictObject({
    limit: z.coerce.number().int().min(25).optional(),
    offset: z.coerce.number().int().min(0).default(0),
    q: z
      .string()
      .max(100)
      .default("")
      .transform((s) => s.trim().toLocaleLowerCase("de-DE"))
      .refine((s) => s.length === 0 || s.length >= 3, {
        error: "Search query must contain at least 3 characters",
      }),
    sortBy: z.string().optional(),
    sortOrder: z.string().optional(),
  })
  .transform(({ q, sortBy, sortOrder, ...pagination }, ctx) => {
    const term = q === "" ? undefined : q;
    const by = sortBy ?? (term ? "relevance" : "releaseDate");
    const order = sortOrder?.toUpperCase() ?? "DESC";

    if (sortBy === undefined && sortOrder !== undefined) {
      ctx.addIssue({
        code: "custom",
        message: "sortBy is required when sortOrder is provided",
        path: ["sortBy"],
      });
      return z.NEVER;
    }

    const sortResult = searchCriteriaSortSchema.safeParse({ by, order });
    if (!sortResult.success) {
      const sortOptions = searchCriteriaSortSchema.unwrap().options;
      const validBy = sortOptions.some(
        (option) => option.shape.by.safeParse(by).success,
      );
      const allowed = validBy
        ? ["ASC", "DESC"].filter(
            (direction) =>
              searchCriteriaSortSchema.safeParse({ by, order: direction })
                .success,
          )
        : sortOptions.map((option) => option.shape.by.value);
      ctx.addIssue({
        code: "custom",
        message: `Expected one of: ${allowed.join(", ")}`,
        path: [validBy ? "sortOrder" : "sortBy"],
      });
      return z.NEVER;
    }

    const result = searchCriteriaSchema.safeParse({
      ...pagination,
      ...(term && { term }),
      sort: sortResult.data,
    });

    if (!result.success) {
      for (const issue of result.error.issues) {
        ctx.addIssue({ ...issue });
      }
      return z.NEVER;
    }

    if (result.data.sort?.by === "relevance" && !term) {
      ctx.addIssue({
        code: "custom",
        message: "Relevance sorting requires a search query",
        path: ["sortBy"],
      });
      return z.NEVER;
    }

    return result.data;
  });

export type FolgenResponseV0 =
  ErrorResponseV0<typeof searchParamsSchema> | FolgenSuccessResponseV0;

type FolgenSuccessResponseV0 = PaginatedResponse<FolgeListItem>;

export async function GET(
  request: NextRequest,
): Promise<NextResponse<FolgenResponseV0>> {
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

  const folgen = await getFolgeListItems();
  const engine = await createSearchEngine(folgen);

  const options = searchParamsResult.data;

  const { count, results } = await engine.search(options);

  return NextResponse.json(
    {
      limit: options.limit ?? count,
      offset: options.offset ?? 0,
      total: count,
      // NOTE: object order determines API response shape
      // eslint-disable-next-line perfectionist/sort-objects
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
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=43200, stale-while-revalidate=43200",
      },
    },
  );
}
