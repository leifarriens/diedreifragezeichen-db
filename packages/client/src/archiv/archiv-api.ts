import type { Folge, SearchOptions } from "@ddfdb/archiv/contracts";

import type { ApiErrorCode, ApiFetch } from "../http";

import {
  archiveFolgeSchema,
  archiveSearchOptionsSchema,
} from "../folge-schemas";
import { normalizeBaseUrl, requestJson } from "../http";

export type ArchivApiErrorCode = ApiErrorCode;

export interface ArchivApiOptions {
  baseUrl: string;
  /** Wrap fetch here to supply platform-specific caching, headers, or timeouts. */
  fetch?: ArchivFetch;
}

export type ArchivFetch = ApiFetch;

export interface ArchivRequestOptions {
  signal?: AbortSignal;
}

/** A framework-independent client for the current Archiv service contract. */
export class ArchivApi {
  private readonly baseUrl: string;
  private readonly fetch: ArchivFetch;

  constructor(options: ArchivApiOptions) {
    this.baseUrl = normalizeBaseUrl(options.baseUrl, "Archiv");
    this.fetch = options.fetch ?? ((url, init) => globalThis.fetch(url, init));
  }

  public async getFolgeById(
    id: number | string,
    options: ArchivRequestOptions = {},
  ): Promise<Folge> {
    const payload = await this.request(
      `/folgen/${encodeURIComponent(id)}`,
      options,
    );
    if (!archiveFolgeSchema.safeParse(payload).success) {
      throw new ArchivApiError(
        "Archiv API returned an invalid Folge response",
        "invalid-response",
      );
    }
    return payload as Folge;
  }

  public async getFolgen(options: ArchivRequestOptions = {}): Promise<Folge[]> {
    const payload = await this.request("/folgen", options);
    if (
      !Array.isArray(payload) ||
      !payload.every(
        (item: unknown) => archiveFolgeSchema.safeParse(item).success,
      )
    ) {
      throw new ArchivApiError(
        "Archiv API returned an invalid Folgen response",
        "invalid-response",
      );
    }
    return payload as Folge[];
  }

  public async getSearchOptions(
    options: ArchivRequestOptions = {},
  ): Promise<SearchOptions> {
    const payload = await this.request("/search-options", options);
    if (!archiveSearchOptionsSchema.safeParse(payload).success) {
      throw new ArchivApiError(
        "Archiv API returned an invalid search options response",
        "invalid-response",
      );
    }
    return payload as SearchOptions;
  }

  private async request(
    endpoint: string,
    options: ArchivRequestOptions,
  ): Promise<unknown> {
    const { payload } = await requestJson(
      this.fetch,
      `${this.baseUrl}${endpoint}`,
      options.signal,
      "Archiv",
      ArchivApiError,
      "Archiv API returned an invalid JSON response",
    );
    return payload;
  }
}

export class ArchivApiError extends Error {
  constructor(
    message: string,
    public readonly code: ArchivApiErrorCode,
    public readonly status?: number,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "ArchivApiError";
  }
}
