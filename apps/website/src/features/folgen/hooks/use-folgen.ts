import type { FolgeListItem } from "@ddfdb/client";

import { useQuery } from "@tanstack/react-query";

export async function fetchAllFolgen(): Promise<FolgeListItem[]> {
  const folgen: FolgeListItem[] = [];
  let count: number;

  do {
    const params = new URLSearchParams();
    if (folgen.length > 0) params.set("offset", String(folgen.length));
    const response = await fetch(`/api/v0/folgen?${params}`);
    if (!response.ok) throw new Error("Failed to fetch folgen");

    const page = (await response.json()) as { count: number; items: FolgeListItem[] };
    if (!Array.isArray(page.items) || !Number.isInteger(page.count) || page.count < 0) {
      throw new Error("Invalid folgen response");
    }
    count = page.count;
    if (page.items.length === 0 && folgen.length < count) {
      throw new Error("Incomplete folgen response");
    }
    folgen.push(...page.items);
  } while (folgen.length < count);

  return folgen;
}

export function useFolgen() {
  const query = useQuery({
    queryFn: fetchAllFolgen,
    queryKey: ["folgen"],
    staleTime: 1000 * 60 * 60 * 24, // 24 hours
  });

  return query;
}
