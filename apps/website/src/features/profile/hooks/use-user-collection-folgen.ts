import {
  type SearchableFolgeListItem,
  type SearchableFolgeListItemWithUserData,
  useSearch,
} from "@ddfdb/client";
import { sortFolgen, type UserDataSortOption } from "@ddfdb/core";
import { useMemo } from "react";

import { useHydrateFolgenWithUserData } from "@/features/folgen/use-hydrate-folgen-with-user-data";

export function useCollectionFolgen(
  folgen: SearchableFolgeListItem[],
  searchTerm: string,
  sortOption: UserDataSortOption,
): SearchableFolgeListItemWithUserData[] {
  const searchQuery = useSearch(folgen, { term: searchTerm });

  const hydratedFolgen = useHydrateFolgenWithUserData(
    searchQuery.data?.results ?? folgen,
  );

  return useMemo(
    () => sortFolgen(hydratedFolgen, sortOption),
    [hydratedFolgen, sortOption],
  );
}
