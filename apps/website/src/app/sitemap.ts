import type { MetadataRoute } from "next";

import { getAllFolgen } from "@/server/queries/folgen";

import { SITE_URL } from "./constants";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const folgen = await getAllFolgen();

  const folgenPages: MetadataRoute.Sitemap = folgen.map((folge) => ({
    changeFrequency: "monthly",
    lastModified: folge.communityRating?.updatedAt ?? undefined,
    priority: 0.5,
    url: `${SITE_URL}/folge/${folge.id.toString()}`,
  }));

  return [
    {
      changeFrequency: "monthly",
      priority: 1,
      url: SITE_URL,
    },
    ...folgenPages,
  ];
}
