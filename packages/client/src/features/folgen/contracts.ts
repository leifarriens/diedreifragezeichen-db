import type { Folge } from "@ddfdb/archiv/contracts";
import type { CommunityRatingSummary, FolgeUserData } from "@ddfdb/core";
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
};

export type FolgeListItemWithUserData = FolgeListItem & FolgeUserData;

/** Display data combined with the fields needed for client search. */
export type SearchableFolgeListItem = FolgeListItem & SearchableFolge;

export type SearchableFolgeListItemWithUserData = FolgeUserData &
  SearchableFolgeListItem;
