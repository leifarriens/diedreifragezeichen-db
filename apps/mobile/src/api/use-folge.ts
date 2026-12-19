import { useFolgen } from "./use-folgen";

export function useFolge(folgeId: string) {
  const folgenQuery = useFolgen();

  const data = folgenQuery.data?.find((f) => String(f.id) === folgeId);

  return {
    data,
    isError: !!folgenQuery.error || (!folgenQuery.isLoading && !data),
    isLoading: folgenQuery.isLoading,
  };
}
