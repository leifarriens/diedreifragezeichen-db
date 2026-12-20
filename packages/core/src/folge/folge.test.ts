import type { Folge as ArchivFolge } from "@ddfdb/archiv/contracts";

import { describe, expectTypeOf, it } from "vitest";

import type { Folge, FolgeWithCommunityRating, FolgeWithUserData } from "./folge";
import type { CommunityRatingSummary } from "./folge-community-rating";
import type { FolgeUserData } from "./folge-user-data";

describe("Folge types", () => {
  it("models the public episode and client-side enrichment separately", () => {
    expectTypeOf<Folge>().toExtend<
      ArchivFolge & {
        communityRating: CommunityRatingSummary | null;
        coverAlt: null | string;
      }
    >();
    expectTypeOf<FolgeWithUserData>().toEqualTypeOf<Folge & FolgeUserData>();
    expectTypeOf<FolgeWithCommunityRating>().toEqualTypeOf<
      ArchivFolge & { communityRating: CommunityRatingSummary | null }
    >();
  });
});
