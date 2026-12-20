import type { CommunityRatingSummary, Folge, FolgeUserData } from "@ddfdb/core";
import type { SearchableFolge } from "@ddfdb/core/search";

/** Public episode data used to display a list item. */
export type FolgeListItem = Pick<
  Folge,
  | "artwork"
  | "authors"
  | "cover"
  | "id"
  | "number"
  | "releaseDate"
  | "title"
  | "type"
> & {
  communityRating: null | Pick<CommunityRatingSummary, "score">;
  coverPlaceholder?: Folge["coverPlaceholder"];
};

export type FolgeListItemWithUserData = FolgeListItem & FolgeUserData;

/** Display data combined with the fields needed for client search. */
export type SearchableFolgeListItem = FolgeListItem & SearchableFolge;

export type SearchableFolgeListItemWithUserData = FolgeUserData &
  SearchableFolgeListItem;
