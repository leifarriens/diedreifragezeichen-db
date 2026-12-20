import type { FolgeRating } from "@ddfdb/core";

export interface UserRatingRepository {
  deleteUserRating(input: { folgeId: number; userId: string }): Promise<void>;
  findUserRatingsByUserId(input: { userId: string }): Promise<FolgeRating[]>;
  upsertUserRating(input: {
    folgeId: number;
    score: number;
    userId: string;
  }): Promise<FolgeRating>;
}
