import { useQuery } from "@tanstack/react-query";

import type { FolgenResponseV0 } from "@/app/api/v0/folgen/route";

export function useFolgen() {
  const query = useQuery({
    queryFn: async () => {
      const response = await fetch("/api/v0/folgen");

      if (!response.ok) {
        throw new Error("Failed to fetch folgen");
      }
      const data = (await response.json()) as FolgenResponseV0;

      if ("errors" in data) {
        throw new Error("Failed to fetch folgen");
      }

      return data.items;
    },
    queryKey: ["folgen"],
    staleTime: 1000 * 60 * 60 * 24, // 24 hours
  });

  return query;
}
