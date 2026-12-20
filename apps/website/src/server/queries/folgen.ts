import "server-only";
import type { SearchOptions } from "@ddfdb/archiv/contracts";
import type { SearchableFolgeListItem } from "@ddfdb/client";

import { type Folge } from "@ddfdb/core";
import { getFolgeByMongoId } from "@ddfdb/legacy-api";
import { cacheLife, cacheTag } from "next/cache";

import { archivApi } from "../archiv-api";
import { profile } from "./cache";
import { getCoverAltText, getCoverPlaceholder } from "./cover-meta";
import { getAllCommunityRatings } from "./ratings";

export async function folgeExists(folgeId: number): Promise<boolean> {
  "use cache";

  cacheLife(profile);

  const folgen = await archivApi.getFolgen();
  return folgen.some((folge) => folge.id === folgeId);
}

export async function getAllFolgen(): Promise<Folge[]> {
  "use cache";
  cacheLife(profile);
  cacheTag("folgen");

  const [archiveFolgen, communityRatings] = await Promise.all([
    archivApi.getFolgen(),
    getAllCommunityRatings(),
  ]);

  const ratingsByFolgeId = new Map(
    communityRatings.map((rating) => [rating.folgeId, rating] as const),
  );

  return archiveFolgen.map((folge) => {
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
      coverAlt: getCoverAltText(folge.id) ?? null,
      coverPlaceholder: getCoverPlaceholder(folge.id) ?? null,
    };
  });
}

export async function getAllFolgenSearchOptions(): Promise<SearchOptions> {
  "use cache";

  cacheLife(profile);

  cacheTag("search-options");

  const searchOptions = await archivApi.getSearchOptions();

  return searchOptions;
}

export async function getFolgeById(folgeId: number): Promise<Folge | null> {
  const folgen = await getAllFolgen();

  const folge = folgen.find((f) => f.id === folgeId);

  return folge ?? null;
}

export async function getFolgeByLegacyId(
  legacyId: string,
): Promise<Folge | null> {
  "use cache";
  cacheLife(profile);
  cacheTag(`legacy-folge:${legacyId}`);

  const legacyFolge = await getFolgeByMongoId(legacyId);

  if (!legacyFolge) {
    return null;
  }

  const folgen = await getAllFolgen();

  return (
    folgen.find((folge) => {
      if (!folge.streaming.spotify) return false;

      return folge.streaming.spotify.id === legacyFolge.spotify_id;
    }) ?? null
  );
}

export async function getLatestFolgeArtwork(): Promise<string> {
  const folgen = await getAllFolgen();

  for (const folge of folgen) {
    if (folge.artwork) {
      return folge.artwork;
    }

    if (folge.cover) {
      return folge.cover;
    }
  }

  return "https://dreimetadaten.de/data/Serie/078/artwork.webp";
}

/** Returns only the public fields needed for episode lists and client search. */
export async function getSearchableFolgenListItems(): Promise<
  SearchableFolgeListItem[]
> {
  const folgen = await getAllFolgen();

  return folgen.map(
    (folge) =>
      ({
        artwork: folge.artwork,
        authors: folge.authors,
        communityRating:
          folge.communityRating === null
            ? null
            : { score: folge.communityRating.score },
        cover: folge.cover,
        coverPlaceholder: folge.coverPlaceholder,
        id: folge.id,
        number: folge.number,
        releaseDate: folge.releaseDate,
        scriptAuthors: folge.scriptAuthors,
        title: folge.title,
        type: folge.type,
        voiceRoles: folge.voiceRoles,
      }) satisfies SearchableFolgeListItem,
  );
}
