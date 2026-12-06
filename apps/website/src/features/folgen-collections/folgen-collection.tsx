"use client";

import type { FolgeWithCommunityRating } from "@ddfdb/core";

import Link from "next/link";

import { FolgenGrid } from "../folgen/components/folgen-grid";
import { useHydrateFolgenWithUserData } from "../folgen/use-hydrate-folgen-with-user-data";

interface FolgenCollectionProps {
  folgen: FolgeWithCommunityRating[];
  showAllQuery: string;
  title: string;
  totalFolgenCount: number;
}

export function FolgenCollection({
  folgen,
  showAllQuery,
  title,
  totalFolgenCount,
}: FolgenCollectionProps) {
  const hydratedFolgen = useHydrateFolgenWithUserData(folgen);

  const href = `/?${showAllQuery}`;

  return (
    <div>
      <div className="flex">
        <Link className="flex flex-row items-center" href={href}>
          <h2 className="group mb-7 text-xl font-semibold">
            {title}{" "}
            <span className="text-xl font-light">({totalFolgenCount})</span>{" "}
            <span className="text-base font-light hover:underline">
              Alle Anzeigen
            </span>
          </h2>
        </Link>
      </div>
      <FolgenGrid eagerCoverCount={0} folgen={hydratedFolgen} />
    </div>
  );
}
