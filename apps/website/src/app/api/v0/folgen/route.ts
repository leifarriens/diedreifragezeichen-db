import type {
  DefaultFolgeField,
  FolgeField,
  FolgeItem,
} from "@ddfdb/client/folgen";

import { defaultFolgeFields, folgeFields } from "@ddfdb/client/folgen";
import {
  createSearchEngine,
  searchCriteriaSchema,
  searchCriteriaSortSchema,
} from "@ddfdb/core/search";
import { type NextRequest, NextResponse } from "next/server";
import * as z from "zod";

import type {
  ErrorResponseV0,
  PaginatedResponseV0,
} from "@/features/api/contracts";

import { getAllFolgenWithCommunityRatings } from "@/server/queries/folgen";

const searchParamsSchema = z
  .strictObject({
    fields: z
      .string()
      .transform((value) => value.split(",").map((field) => field.trim()))
      .pipe(z.array(z.enum(folgeFields)).min(1))
      .optional(),
    limit: z.coerce.number().int().min(25).optional(),
    page: z.coerce.number().int().min(1).default(1),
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
  .transform(({ fields, page, q, sortBy, sortOrder, ...pagination }, ctx) => {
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

    return { fields, page, ...result.data };
  });

export type FolgenResponseV0<K extends FolgeField = DefaultFolgeField> =
  | ErrorResponseV0<typeof searchParamsSchema>
  | PaginatedResponseV0<Pick<FolgeItem, "id" | K>>;

export async function GET(
  request: NextRequest,
): Promise<
  NextResponse<
    | ErrorResponseV0<typeof searchParamsSchema>
    | PaginatedResponseV0<Partial<FolgeItem> & Pick<FolgeItem, "id">>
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

  const folgen = await getAllFolgenWithCommunityRatings();
  const engine = await createSearchEngine(folgen);

  const { fields, page, ...options } = searchParamsResult.data;

  const { count, results } = await engine.search({
    ...options,
    offset: (page - 1) * (options.limit ?? folgen.length),
  });
  const selectedFields = fields
    ? folgeFields.filter((field) => field === "id" || fields.includes(field))
    : defaultFolgeFields;

  return NextResponse.json(
    {
      limit: options.limit ?? count,
      page,
      total: count,
      // Preserve the existing response property order.
      // eslint-disable-next-line perfectionist/sort-objects
      items: results.map((folge) => ({
        ...(Object.fromEntries(
          selectedFields.map((field) => [field, folge[field]]),
        ) as Partial<FolgeItem>),
        id: folge.id,
      })),
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=43200, stale-while-revalidate=43200",
      },
    },
  );
}
