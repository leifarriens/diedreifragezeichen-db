import { describe, expect, it } from "vitest";

import { enrichFolgenWithCommunityRatings } from "./folge-community-rating";

interface TestFolge {
  id: number;
  title: string;
}

const folgen: TestFolge[] = [
  { id: 1, title: "Erste Folge" },
  { id: 2, title: "Zweite Folge" },
];

describe("enrichFolgenWithCommunityRatings", () => {
  it("attaches matching ratings and projects away the rating Folge ID", () => {
    const result = enrichFolgenWithCommunityRatings(folgen, [
      {
        folgeId: 1,
        numberOfRatings: 3,
        popularity: 13.5,
        score: 4.5,
        updatedAt: "2025-01-01T12:00:00.000Z",
      },
    ]);

    expect(result).toEqual([
      {
        ...folgen[0],
        communityRating: {
          numberOfRatings: 3,
          popularity: 13.5,
          score: 4.5,
          updatedAt: "2025-01-01T12:00:00.000Z",
        },
      },
      { ...folgen[1], communityRating: null },
    ]);
  });

  it("uses null when ratings are omitted", () => {
    expect(enrichFolgenWithCommunityRatings(folgen)).toEqual(
      folgen.map((folge) => ({ ...folge, communityRating: null })),
    );
  });

  it("returns a new array and preserves the input episodes", () => {
    const input = Object.freeze([
      Object.freeze({ extra: "preserved", id: 1, title: "Eine Folge" }),
    ]);
    const result = enrichFolgenWithCommunityRatings(input);

    expect(result).not.toBe(input);
    expect(result[0]).not.toBe(input[0]);
    expect(result[0]?.extra).toBe("preserved");
    expect(input[0]).toEqual({
      extra: "preserved",
      id: 1,
      title: "Eine Folge",
    });
  });

  it("returns an empty array for empty input", () => {
    expect(
      enrichFolgenWithCommunityRatings(folgen.slice(0, 0), [
        {
          folgeId: 1,
          numberOfRatings: 3,
          popularity: 13.5,
          score: 4.5,
          updatedAt: "2025-01-01T12:00:00.000Z",
        },
      ]),
    ).toEqual([]);
  });
});
