export interface CommunityRatingSummary {
  numberOfRatings: number;
  popularity: number;
  score: number;
  updatedAt: string;
}

export interface FolgeCommunityRating extends CommunityRatingSummary {
  folgeId: number;
}

export type WithCommunityRating<T> = T & {
  communityRating: CommunityRatingSummary | null;
};

/**
 * Adds community ratings to Folgen by ID. Folgen without a rating receive null.
 */
export function enrichFolgenWithCommunityRatings<T extends { id: number }>(
  folgen: readonly T[],
  communityRatings: readonly FolgeCommunityRating[] = [],
): WithCommunityRating<T>[] {
  if (folgen.length === 0) {
    return [];
  }

  const ratingsByFolgeId = new Map(
    communityRatings.map((rating) => [rating.folgeId, rating] as const),
  );

  return folgen.map((folge) => {
    const communityRating = ratingsByFolgeId.get(folge.id);

    return {
      ...folge,
      communityRating: communityRating
        ? {
            numberOfRatings: communityRating.numberOfRatings,
            popularity: communityRating.popularity,
            score: communityRating.score,
            updatedAt: communityRating.updatedAt,
          }
        : null,
    };
  });
}
