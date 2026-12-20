import type { Metadata } from "next";

import { ArchiveBrowser } from "@/features/archive/components/archive-browser";
import {
  getAllFolgenSearchOptions,
  getLatestFolgeArtwork,
  getSearchableFolgenListItems,
} from "@/server/queries/folgen";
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

  return (
    <>
      <main>
        <ArchiveBrowser folgen={folgen} searchOptions={searchOptions} />
      </main>

      <PageBackground imageUrl={await getLatestFolgeArtwork()} />
    </>
  );
}
