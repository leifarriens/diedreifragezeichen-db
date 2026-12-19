import * as z from "zod";

import type { ApiErrorCode, ApiFetch } from "../http";
import type {
  FolgeField,
  FolgeItem,
  FolgenOptions,
  PaginatedFolgen,
  SelectedFolge,
} from "./contracts";

import { archiveFieldSchemas, communityRatingSchema } from "../folge-schemas";
import { normalizeBaseUrl, requestJson } from "../http";
import { defaultFolgeFields } from "./contracts";

export interface FolgenApiOptions {
  /** Use an empty string for same-origin browser requests. */
  baseUrl: string;
  fetch?: FolgenFetch;
}

export type FolgenFetch = ApiFetch;

const fieldSchemas = {
  ...archiveFieldSchemas,
  communityRating: communityRatingSchema,
} satisfies { [K in FolgeField]: z.ZodType<FolgeItem[K]> };

const pageSchema = z.object({
  items: z.array(z.record(z.string(), z.unknown())),
  limit: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  total: z.number().int().nonnegative(),
});

export type FolgenApiErrorCode = ApiErrorCode;

export class FolgenApi {
  private readonly baseUrl: string;
  private readonly fetch: FolgenFetch;

  constructor(options: FolgenApiOptions) {
    this.baseUrl = normalizeBaseUrl(options.baseUrl, "Folgen", true);
    this.fetch = options.fetch ?? ((url, init) => globalThis.fetch(url, init));
  }

  public async getFolgen<
    const F extends readonly FolgeField[] | undefined = undefined,
  >(
    options: FolgenOptions<F> = {},
  ): Promise<PaginatedFolgen<SelectedFolge<F>>> {
    const params = new URLSearchParams();
    if (options.term !== undefined) params.set("q", options.term);
    if (options.sort) {
      params.set("sortBy", options.sort.by);
      params.set("sortOrder", options.sort.order);
    }
    if (options.limit !== undefined) params.set("limit", String(options.limit));
    if (options.page !== undefined) params.set("page", String(options.page));
    const fields =
      options.fields === undefined
        ? defaultFolgeFields
        : [...options.fields].sort();
    if (options.fields !== undefined) params.set("fields", fields.join(","));
    const query = params.toString();
    const url = `${this.baseUrl}/api/v0/folgen${query ? `?${query}` : ""}`;
    const { payload, status } = await requestJson(
      this.fetch,
      url,
      options.signal,
      "Folgen",
      FolgenApiError,
      "Folgen API returned invalid JSON",
    );
    const page = pageSchema.safeParse(payload);
    if (
      !page.success ||
      !page.data.items.every((item) =>
        ["id" as const, ...fields].every(
          (field) =>
            Object.hasOwn(item, field) &&
            Object.hasOwn(fieldSchemas, field) &&
            fieldSchemas[field].safeParse(item[field]).success,
        ),
      )
    ) {
      throw new FolgenApiError(
        "Folgen API returned an invalid response",
        "invalid-response",
        status,
      );
    }
    return page.data as PaginatedFolgen<SelectedFolge<F>>;
  }
}

export class FolgenApiError extends Error {
  constructor(
    message: string,
    public readonly code: FolgenApiErrorCode,
    public readonly status?: number,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "FolgenApiError";
  }
}
