/** Read-only access to the authoritative episode catalog. */
export interface FolgenCatalog {
  /** Returns false only when the episode is confirmed absent; failures must reject. */
  exists(folgeId: number): Promise<boolean>;
}
