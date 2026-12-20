export interface FolgeCoverMeta {
  alt: null | string;
  placeholder: null | string;
}

export type WithCoverMeta<T> = T & {
  coverAlt: FolgeCoverMeta["alt"];
  coverPlaceholder: FolgeCoverMeta["placeholder"];
};
