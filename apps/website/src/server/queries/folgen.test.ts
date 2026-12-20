import { ArchivApiError } from "@ddfdb/client/archiv";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  getAllFolgen,
  getFolgeById,
  getLatestFolgeArtwork,
  getSearchableFolgenListItems,
} from "./folgen";
import { getAllCommunityRatings } from "./ratings";

const { getFolgen } = vi.hoisted(() => ({
  getFolgen: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@ddfdb/legacy-api", () => ({ getFolgeByMongoId: vi.fn() }));
vi.mock("next/cache", () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
}));
vi.mock("../archiv-api", () => ({
  archivApi: { getFolgen },
}));
vi.mock("./ratings", () => ({
  getAllCommunityRatings: vi.fn(),
}));
vi.mock("./cover-meta", () => ({
  getCoverAltText: vi.fn(),
  getCoverPlaceholder: vi.fn(),
}));

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getAllCommunityRatings).mockResolvedValue([]);
});

describe("getLatestFolgeArtwork", () => {
  it("prefers artwork from the latest episode", async () => {
    getFolgen.mockResolvedValue([
      { artwork: "latest-artwork", cover: "latest-cover" },
      { artwork: "older-artwork", cover: "older-cover" },
    ]);

    await expect(getLatestFolgeArtwork()).resolves.toBe("latest-artwork");
  });

  it("uses the latest episode's cover before checking older episodes", async () => {
    getFolgen.mockResolvedValue([
      { artwork: null, cover: "latest-cover" },
      { artwork: "older-artwork", cover: "older-cover" },
    ]);

    await expect(getLatestFolgeArtwork()).resolves.toBe("latest-cover");
  });

  it("continues to older episodes when the latest has no artwork or cover", async () => {
    getFolgen.mockResolvedValue([
      { artwork: null, cover: null },
      { artwork: "older-artwork", cover: "older-cover" },
    ]);

    await expect(getLatestFolgeArtwork()).resolves.toBe("older-artwork");
  });

  it("uses the fallback when no episode has artwork or a cover", async () => {
    getFolgen.mockResolvedValue([
      { artwork: null, cover: null },
      { artwork: null, cover: null },
    ]);

    await expect(getLatestFolgeArtwork()).resolves.toBe(
      "https://dreimetadaten.de/data/Serie/078/artwork.webp",
    );
  });
});

describe("getAllFolgen", () => {
  const folge = {
    artwork: "https://example.com/artwork.jpg",
    authors: ["Robert Arthur"],
    cover: "https://example.com/cover.jpg",
    description: "A full episode description",
    id: 1,
    number: 1,
    releaseDate: "1979-10-12",
    scriptAuthors: ["H. G. Francis"],
    streaming: {
      spotify: { id: "spotify-id", link: "https://open.spotify.com/album/id" },
    },
    title: "Der Super-Papagei",
    totalDuration: 3600,
    type: "serie",
    voiceRoles: [{ role: "Justus Jonas", speaker: "Oliver Rohrbeck" }],
    weblink: "https://example.com/episode",
  };

  it("adds community ratings and generated cover metadata", async () => {
    getFolgen.mockResolvedValue([folge]);
    vi.mocked(getAllCommunityRatings).mockResolvedValue([
      {
        folgeId: 1,
        numberOfRatings: 10,
        popularity: 0.8,
        score: 4.5,
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ]);

    await expect(getAllFolgen()).resolves.toStrictEqual([
      {
        ...folge,
        communityRating: {
          numberOfRatings: 10,
          popularity: 0.8,
          score: 4.5,
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
        coverAlt: null,
        coverPlaceholder: null,
      },
    ]);
    expect(getFolgen).toHaveBeenCalledOnce();
    expect(getAllCommunityRatings).toHaveBeenCalledOnce();
  });

  it("projects list fields and only the community rating score", async () => {
    getFolgen.mockResolvedValue([folge]);
    vi.mocked(getAllCommunityRatings).mockResolvedValue([
      {
        folgeId: 1,
        numberOfRatings: 10,
        popularity: 0.8,
        score: 4.5,
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ]);

    await expect(getSearchableFolgenListItems()).resolves.toStrictEqual([
      {
        artwork: folge.artwork,
        authors: folge.authors,
        communityRating: { score: 4.5 },
        cover: folge.cover,
        coverPlaceholder: null,
        id: folge.id,
        number: folge.number,
        releaseDate: folge.releaseDate,
        scriptAuthors: folge.scriptAuthors,
        title: folge.title,
        type: folge.type,
        voiceRoles: folge.voiceRoles,
      },
    ]);
  });

  it("preserves null fields and missing ratings", async () => {
    getFolgen.mockResolvedValue([
      { ...folge, artwork: null, cover: null, number: null, releaseDate: null },
    ]);

    const [item] = await getSearchableFolgenListItems();

    expect(item).toMatchObject({
      artwork: null,
      communityRating: null,
      cover: null,
      coverPlaceholder: null,
      number: null,
      releaseDate: null,
    });
  });

  it("returns an empty list when no episodes exist", async () => {
    getFolgen.mockResolvedValue([]);

    await expect(getSearchableFolgenListItems()).resolves.toStrictEqual([]);
  });
});

describe("getFolgeById", () => {
  it("returns the matching episode with rating and cover metadata", async () => {
    getFolgen.mockResolvedValue([{ id: 2 }, { id: 1 }]);

    await expect(getFolgeById(1)).resolves.toMatchObject({
      communityRating: null,
      coverAlt: null,
      coverPlaceholder: null,
      id: 1,
    });
    expect(getFolgen).toHaveBeenCalledOnce();
  });

  it("returns null when the requested episode is absent", async () => {
    getFolgen.mockResolvedValue([{ id: 1 }]);

    await expect(getFolgeById(4655)).resolves.toBeNull();
  });

  it("returns null when the archive is empty", async () => {
    getFolgen.mockResolvedValue([]);

    await expect(getFolgeById(1)).resolves.toBeNull();
  });

  it.each([
    new ArchivApiError("Archive unavailable", "http", 503),
    new ArchivApiError("Network failure", "network"),
    new Error("Unexpected failure"),
  ])("preserves errors: %s", async (error) => {
    getFolgen.mockRejectedValue(error);

    await expect(getFolgeById(1)).rejects.toBe(error);
  });
});
