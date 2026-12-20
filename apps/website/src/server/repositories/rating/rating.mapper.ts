import type { FolgeCommunityRating, FolgeRating } from "@ddfdb/core";
import type { schema } from "@ddfdb/db";

type CommunityRatingSelectRow = Pick<RatingSelect, "folgeId"> & {
  numberOfRatings: number;
  popularity: number;
  score: number;
  updatedAt: Date | null; // updatedAt is calculated using MAX() and it is nullable in SQL.
};

type RatingInsert = typeof schema.rating.$inferInsert;
type RatingInsertInput = Pick<FolgeRating, "score"> &
  Pick<RatingInsert, "folgeId" | "userId">;
type RatingInsertValues = Pick<RatingInsert, "folgeId" | "score" | "userId">;
type RatingSelect = typeof schema.rating.$inferSelect;
type RatingSelectRow = Pick<RatingSelect, "folgeId" | "score" | "updatedAt">;

export function toCommunityRatingResponse({
  folgeId,
  numberOfRatings,
  popularity,
  score,
  updatedAt,
}: CommunityRatingSelectRow): FolgeCommunityRating {
  if (updatedAt === null) {
    throw new Error("Expected a rating group to have an updatedAt");
  }

  return {
    folgeId,
    numberOfRatings,
    popularity,
    score: score / 2,
    updatedAt: updatedAt.toISOString(),
  };
}

export function toUserRatingInsert({
  folgeId,
  score,
  userId,
}: RatingInsertInput): RatingInsertValues {
  return { folgeId, score: score * 2, userId };
}

export function toUserRatingResponse({
  folgeId,
  score,
  updatedAt,
}: RatingSelectRow): FolgeRating {
  return {
    folgeId,
    score: score / 2,
    updatedAt: updatedAt.toISOString(),
  };
}
