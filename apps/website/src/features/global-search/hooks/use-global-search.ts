import { useDebouncedValue } from "@ddfdb/client/utils";
import { useQuery } from "@tanstack/react-query";

import type { FolgenResponseV0 } from "@/app/api/v0/folgen/route";

import { normalizeSearchQuery } from "../utils";

export function useGlobalSearch(
  searchQuery: string,
  { enabled }: { enabled: boolean },
) {
  const normalizedQuery = useDebouncedValue(
    normalizeSearchQuery(searchQuery),
    300,
  );

  return useQuery({
    enabled: enabled && normalizedQuery.length > 2,
    queryFn: ({ signal }) => search(normalizedQuery, signal),
    queryKey: ["global-search", normalizedQuery],
    staleTime: 24 * 60 * 60 * 1000, // 24 hours
  });
}

async function search(query: string, signal: AbortSignal) {
  const res = await fetch(`/api/v0/folgen?q=${encodeURIComponent(query)}`, {
    signal,
  });

  if (!res.ok) {
    throw new Error("Failed to fetch search results");
  }

  const data = (await res.json()) as FolgenResponseV0;

  if ("errors" in data) {
    throw new Error("Search returned errors");
  }

  return data.items;
}
