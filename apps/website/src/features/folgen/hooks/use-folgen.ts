import { useQuery } from "@tanstack/react-query";

import { folgenApi } from "../folgen-api";

export function useFolgen() {
  const query = useQuery({
    queryFn: async ({ signal }) => {
      const res = await folgenApi.getFolgen({
        fields: [
          "artwork",
          "authors",
          "communityRating",
          "cover",
          "id",
          "number",
          "releaseDate",
          "scriptAuthors",
          "title",
          "totalDuration",
          "type",
          "voiceRoles",
        ],
        signal,
      });

      return res.items;
    },
    queryKey: ["folgen"],
    staleTime: 1000 * 60 * 60 * 24, // 24 hours
  });

  return query;
}
