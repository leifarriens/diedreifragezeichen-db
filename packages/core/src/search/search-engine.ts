import {
  type AnySchema,
  create,
  insertMultiple,
  type SchemaTypes,
  search,
} from "@orama/orama";
import * as z from "zod";

import { getDateYear } from "../utils";
import { createSubstringTokenizer } from "./tokenizer";

export type FolgeType = z.infer<typeof folgeTypeSchema>;

/** Episode fields used by client search, filtering, and sorting. */
export interface SearchableFolge {
  authors: string[];
  communityRating: null | {
    score: number;
  };
  id: number;
  number: null | number;
  releaseDate: null | string;
  scriptAuthors: string[];
  title: string;
  type: string;
  voiceRoles: { role: string; speaker: string }[];
}

const folgeTypeSchema = z.enum(["kurzgeschichten", "serie", "specials"]);

const ASC = z.literal("ASC");
const DESC = z.literal("DESC");

export const searchCriteriaSortSchema = z
  .union([
    z.object({
      by: z.literal("releaseDate"),
      order: z.union([ASC, DESC]),
    }),
    z.object({
      by: z.literal("communityRating"),
      order: DESC,
    }),
    z.object({
      by: z.literal("relevance"),
      order: DESC,
    }),
  ])
  .optional();

export const searchCriteriaSchema = z.object({
  filters: z
    .object({
      authors: z.array(z.string()).optional(),
      roles: z.array(z.string()).optional(),
      scriptAuthors: z.array(z.string()).optional(),
      speakers: z.array(z.string()).optional(),
      types: z.array(folgeTypeSchema).optional(),
      yearRange: z
        .object({
          max: z.number().int(),
          min: z.number().int(),
        })
        .optional(),
    })
    .optional(),
  limit: z.number().int().optional(),
  offset: z.number().int().optional(),
  sort: searchCriteriaSortSchema,
  term: z.string().optional(),
});

export type SearchCriteria = z.infer<typeof searchCriteriaSchema>;

export interface SearchEngine<T extends SearchableFolge> {
  search(options: SearchCriteria): Promise<{
    /**
     * Number of results found for given criteria.
     */
    count: number;
    results: T[];
  }>;
}

export type SortOption = z.infer<typeof searchCriteriaSortSchema>;

const searchSchema = {
  authors: "enum[]",
  communityRating: "number",
  id: "string",
  number: "string",
  releaseDate: "string",
  releaseYear: "number",
  roles: "enum[]",
  scriptAuthors: "enum[]",
  speakers: "enum[]",
  title: "string",
  type: "enum",
} as const satisfies AnySchema;

type DocumentFrom<S extends AnySchema> = {
  [K in keyof S]: SchemaTypes<S[K]>;
};

type OptionalSearchFields =
  "communityRating" | "number" | "releaseDate" | "releaseYear";

type SearchDocument = DocumentFrom<typeof searchSchema>;

type SearchDocumentInput = Omit<SearchDocument, OptionalSearchFields> &
  Partial<
    Pick<SearchDocument, Extract<keyof SearchDocument, OptionalSearchFields>>
  >;

export async function createSearchEngine<T extends SearchableFolge>(
  folgen: T[],
): Promise<SearchEngine<T>> {
  const tokenizer = createSubstringTokenizer();

  const db = create({
    components: { tokenizer },
    schema: searchSchema,
    sort: {
      // By default, Orama allows the sort on all properties defined in the schema.
      // This would create an in-memory sort index for each property.
      unsortableProperties: [
        "authors",
        "type",
        "id",
        "number",
        "releaseYear", // We already have releaseDate
        "roles",
        "scriptAuthors",
        "speakers",
        "title",
      ],
    },
  });

  await insertMultiple(db, folgen.map(toSearchDocument));

  const folgenById = new Map(
    folgen.map((folge) => [folge.id.toString(), folge]),
  );

  return {
    search: async ({ filters, limit, offset, sort, term }: SearchCriteria) => {
      const params = {
        ...(sort &&
          sort.by !== "relevance" && {
            sortBy: { order: sort.order, property: sort.by },
          }),
        term: term ?? "",
        ...(filters && {
          where: {
            ...(filters.authors &&
              filters.authors.length > 0 && {
                authors: { containsAny: filters.authors },
              }),
            ...(filters.roles &&
              filters.roles.length > 0 && {
                roles: { containsAny: filters.roles },
              }),
            ...(filters.scriptAuthors &&
              filters.scriptAuthors.length > 0 && {
                scriptAuthors: { containsAny: filters.scriptAuthors },
              }),
            ...(filters.speakers &&
              filters.speakers.length > 0 && {
                speakers: { containsAny: filters.speakers },
              }),
            ...(filters.types &&
              filters.types.length > 0 && {
                type: { in: filters.types },
              }),
            ...(filters.yearRange && {
              releaseYear: {
                between: [filters.yearRange.min, filters.yearRange.max] as [
                  number,
                  number,
                ],
              },
            }),
          },
        }),
      };

      const results = await search(db, {
        boost: {
          title: 1,
        },
        limit: limit ?? folgen.length, // set the default limit to the total number of folgen
        offset: offset ?? 0,
        properties: ["title", "number", "releaseDate"],
        ...params,
      });

      const foundFolgen = results.hits.flatMap((hit) => {
        const folge = folgenById.get(hit.document.id);
        return folge ? [folge] : [];
      });

      return {
        count: results.count,
        results: foundFolgen,
      };
    },
  };
}

function toSearchDocument(folge: SearchableFolge): SearchDocumentInput {
  return {
    ...(folge.communityRating !== null && {
      communityRating: folge.communityRating.score,
    }),
    id: folge.id.toString(),
    scriptAuthors: folge.scriptAuthors,
    type: folge.type,
    ...(folge.number !== null && { number: folge.number.toString() }),
    ...(folge.releaseDate !== null && { releaseDate: folge.releaseDate }),
    authors: folge.authors,
    roles: folge.voiceRoles.map(({ role }) => role),
    speakers: folge.voiceRoles.map(({ speaker }) => speaker),
    title: folge.title,
    ...(folge.releaseDate !== null && {
      releaseYear: getDateYear(folge.releaseDate),
    }),
  };
}
