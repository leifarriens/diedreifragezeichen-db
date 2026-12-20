import "server-only";
import { cacheLife, cacheTag } from "next/cache";

import { findAllFolgenCommunityRatings } from "../repositories/rating/community-rating.repository";
import { profile } from "./cache";

export async function getAllCommunityRatings() {
  "use cache";

  cacheLife(profile);

  cacheTag("community-ratings");

  return findAllFolgenCommunityRatings();
}
