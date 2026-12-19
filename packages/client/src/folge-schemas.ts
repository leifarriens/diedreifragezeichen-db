import type { Folge, SearchOptions } from "@ddfdb/archiv/contracts";
import type { CommunityRatingSummary } from "@ddfdb/core";

import * as z from "zod";

const nullableString = z.string().nullable();
const folgeType = z.enum(["serie", "specials", "kurzgeschichten"]);
export const archiveFieldSchemas = {
  artwork: nullableString,
  authors: z.array(z.string()),
  cover: nullableString,
  description: nullableString,
  id: z.number().int(),
  number: z.number().int().nullable(),
  releaseDate: nullableString,
  scriptAuthors: z.array(z.string()),
  streaming: z.record(
    z.string(),
    z.object({ id: z.string(), link: z.string() }),
  ),
  title: z.string(),
  totalDuration: z.number().int().nullable(),
  type: folgeType,
  voiceRoles: z.array(z.object({ role: z.string(), speaker: z.string() })),
  weblink: nullableString,
} satisfies { [K in keyof Folge]: z.ZodType<Folge[K]> };

export const archiveFolgeSchema = z.object(archiveFieldSchemas);
export const communityRatingSchema = z
  .object({
    numberOfRatings: z.number(),
    popularity: z.number(),
    score: z.number(),
    updatedAt: z.string(),
  })
  .nullable() satisfies z.ZodType<CommunityRatingSummary | null>;

export const archiveSearchOptionsSchema = z.object({
  authors: z.array(z.string()),
  roles: z.array(z.string()),
  scriptAuthors: z.array(z.string()),
  speakers: z.array(z.string()),
  types: z.array(folgeType),
}) satisfies z.ZodType<SearchOptions>;
