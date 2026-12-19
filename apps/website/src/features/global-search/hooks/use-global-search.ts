import { useDebouncedValue } from "@ddfdb/client/utils";
import { useQuery } from "@tanstack/react-query";

import { folgenApi } from "@/features/folgen/folgen-api";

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
    queryFn: async ({ signal }) => {
      const res = await folgenApi.getFolgen({
        fields: ["id", "title", "cover", "number"],
        limit: 25,
        signal,
        term: normalizedQuery,
      });

      return res.items;
    },
    queryKey: ["global-search", normalizedQuery],
    staleTime: 24 * 60 * 60 * 1000, // 24 hours
  });
}
