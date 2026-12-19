import type { FolgeWithCommunityRating } from "@ddfdb/core";
import type { SearchCriteria } from "@ddfdb/core/search";

// Every source field is selectable. The value controls its inclusion by default.
const folgeFieldConfig = {
  artwork: false,
  authors: false,
  communityRating: false,
  cover: true,
  description: false,
  id: true,
  number: true,
  releaseDate: true,
  scriptAuthors: false,
  streaming: false,
  title: true,
  totalDuration: false,
  type: true,
  voiceRoles: false,
  weblink: false,
} as const satisfies Record<keyof FolgeWithCommunityRating, boolean> & {
  id: true;
};

export type DefaultFolgeField = {
  [K in FolgeField]: (typeof folgeFieldConfig)[K] extends true ? K : never;
}[FolgeField];

export type FolgeField = keyof typeof folgeFieldConfig;

export const folgeFields: readonly FolgeField[] = Object.keys(
  folgeFieldConfig,
) as FolgeField[];
export const defaultFolgeFields: readonly DefaultFolgeField[] =
  folgeFields.filter(
    (field): field is DefaultFolgeField => folgeFieldConfig[field],
  );

export type DefaultFolgeItem = Pick<FolgeItem, DefaultFolgeField>;
export type FolgeItem = Pick<FolgeWithCommunityRating, FolgeField>;

/** Filters are accepted for compatibility with SearchCriteria but ignored by V0. */
export type FolgenOptions<
  F extends readonly FolgeField[] | undefined =
    readonly FolgeField[] | undefined,
> = Omit<Partial<SearchCriteria>, "offset"> & {
  fields?: F;
  page?: number;
  signal?: AbortSignal;
};

export interface PaginatedFolgen<T> {
  items: T[];
  limit: number;
  page: number;
  total: number;
}

export type SelectedFolge<F extends readonly FolgeField[] | undefined> =
  F extends undefined
    ? DefaultFolgeItem
    : F extends readonly FolgeField[]
      ? number extends F["length"]
        ? Partial<Omit<FolgeItem, "id">> & Pick<FolgeItem, "id">
        : [Exclude<F[number], "id" | GuaranteedFields<F>>] extends [never]
          ? Pick<FolgeItem, "id" | GuaranteedFields<F>>
          : Partial<
              Pick<FolgeItem, Exclude<F[number], "id" | GuaranteedFields<F>>>
            > &
              Pick<FolgeItem, "id" | GuaranteedFields<F>>
      : never;
type GuaranteedFields<F extends readonly FolgeField[]> = F extends readonly [
  infer Head extends FolgeField,
  ...infer Tail extends FolgeField[],
]
  ? GuaranteedFields<Tail> | (true extends IsUnion<Head> ? never : Head)
  : never;

// A tuple element with a union value is not guaranteed to be any particular field.
type IsUnion<T, Whole = T> = T extends Whole
  ? [Whole] extends [T]
    ? false
    : true
  : never;
