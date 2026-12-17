import {
  type FolgeType,
  type SearchableFolge,
  type SearchEngine,
} from "./search-engine";

export interface FolgenRepository<T extends SearchableFolge> {
  getFolgenByType(folgeType: FolgeType): Promise<RepositoryResult<T>>;
  getFolgenInYearRange(from: number, to: number): Promise<RepositoryResult<T>>;
  getFolgenWithRole(role: string): Promise<RepositoryResult<T>>;
}

interface RepositoryResult<T> {
  count: number;
  results: T[];
}

export function createFolgenRepository<T extends SearchableFolge>(
  engine: SearchEngine<T>,
): FolgenRepository<T> {
  return {
    getFolgenByType(folgeType: FolgeType) {
      return engine.search({
        filters: { types: [folgeType] },
      });
    },
    getFolgenInYearRange(from: number, to: number) {
      return engine.search({
        filters: {
          yearRange: {
            max: to,
            min: from,
          },
        },
        sort: { by: "releaseDate", order: "ASC" },
      });
    },
    getFolgenWithRole(role: string) {
      return engine.search({
        filters: { roles: [role] },
        sort: {
          by: "communityRating",
          order: "DESC",
        },
      });
    },
  };
}
