import "server-only";
import type { UserRatingRepository } from "@ddfdb/user-api";

import { db, schema } from "@ddfdb/db";
import { and, desc, eq } from "drizzle-orm";

import { toUserRatingInsert, toUserRatingResponse } from "./rating.mapper";

const ratingResponseSelection = {
  folgeId: schema.rating.folgeId,
  score: schema.rating.score,
  updatedAt: schema.rating.updatedAt,
};

export const userRatingRepository: UserRatingRepository = {
  async deleteUserRating({ folgeId, userId }) {
    await db
      .delete(schema.rating)
      .where(
        and(
          eq(schema.rating.userId, userId),
          eq(schema.rating.folgeId, folgeId),
        ),
      );
  },

  /**
   * Finds all ratings made by a specific user, ordered by the most recent update.
   */
  async findUserRatingsByUserId({ userId }) {
    const ratings = await db
      .select(ratingResponseSelection)
      .from(schema.rating)
      .where(eq(schema.rating.userId, userId))
      .orderBy(desc(schema.rating.updatedAt));

    return ratings.map(toUserRatingResponse);
  },

  async upsertUserRating({ folgeId, score, userId }) {
    const values = toUserRatingInsert({ folgeId, score, userId });
    const [rating] = await db
      .insert(schema.rating)
      .values(values)
      .onConflictDoUpdate({
        set: { score: values.score, updatedAt: new Date() },
        target: [schema.rating.userId, schema.rating.folgeId],
      })
      .returning(ratingResponseSelection);

    if (!rating) {
      throw new Error("Failed to save rating");
    }

    return toUserRatingResponse(rating);
  },
};
