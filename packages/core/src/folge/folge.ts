import type { Folge as ArchivFolge } from "@ddfdb/archiv/contracts";

import type { WithCommunityRating } from "./folge-community-rating";
import type { WithCoverMeta } from "./folge-cover-meta";
import type { WithUserData } from "./folge-user-data";

/** The application episode, enriched with public server-side data. */
export type Folge = WithCoverMeta<WithCommunityRating<ArchivFolge>>;

/** An intermediate episode before cover metadata has been added. */
export type FolgeWithCommunityRating<T extends { id: number } = ArchivFolge> =
  WithCommunityRating<T>;

export type FolgeWithCoverMeta<T extends { id: number } = ArchivFolge> =
  WithCoverMeta<T>;

export type FolgeWithUserData<T extends { id: number } = Folge> =
  WithUserData<T>;
