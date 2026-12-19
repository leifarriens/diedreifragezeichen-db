import { useQuery } from "@tanstack/react-query";

import { folgenApi } from "./folgen";

const folgenQueryKey = ["folgen"] as const;

export function useFolgen() {
  return useQuery({
    queryFn: async ({ signal }) => {
      const res = await folgenApi.getFolgen({
        fields: [
          "artwork",
          "authors",
          "communityRating",
          "cover",
          "description",
          "id",
          "number",
          "releaseDate",
          "scriptAuthors",
          "streaming",
          "title",
          "totalDuration",
          "type",
          "voiceRoles",
          "weblink",
        ],
        signal,
      });

      return res.items;
    },
    queryKey: folgenQueryKey,
    staleTime: 24 * 60 * 60 * 1000, // 24 hours
  });
}
