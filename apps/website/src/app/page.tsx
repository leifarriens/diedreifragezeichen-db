import type { Metadata } from "next";

import { ArchiveBrowser } from "@/features/archive/components/archive-browser";
import { getSearchableFolgenListItems } from "@/server/queries/folgen";
import { getAllFolgenSearchOptions } from "@/server/queries/search";
import { PageBackground } from "@/shell/page-background";

import { SITE_NAME } from "./constants";

const title = `Archiv | ${SITE_NAME}`;

export const metadata: Metadata = {
  title,
};

export default async function HomePage() {
  const [folgen, searchOptions] = await Promise.all([
    getSearchableFolgenListItems(),
    getAllFolgenSearchOptions(),
  ]);

  const backgroundArtwork = folgen.find((f) => f.artwork)?.artwork;

  return (
    <>
      <main>
        <ArchiveBrowser folgen={folgen} searchOptions={searchOptions} />
      </main>

      {backgroundArtwork && <PageBackground imageUrl={backgroundArtwork} />}
    </>
  );
}
