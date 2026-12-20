import "server-only";
import type { FolgeCommunityRating } from "@ddfdb/core";

import { db, schema } from "@ddfdb/db";
import { avg, count, max, sum } from "drizzle-orm";

import { toCommunityRatingResponse } from "./rating.mapper";

const numberOfRatings = count();
const popularity = sum(schema.rating.score).mapWith(Number);
const score = avg(schema.rating.score).mapWith(Number);

export async function findAllFolgenCommunityRatings(): Promise<
  FolgeCommunityRating[]
> {
  const ratings = await db
    .select({
      folgeId: schema.rating.folgeId,
      numberOfRatings,
      popularity,
      score,
      updatedAt: max(schema.rating.updatedAt),
    })
    .from(schema.rating)
    .groupBy(schema.rating.folgeId);

  return ratings.map(toCommunityRatingResponse);
}
