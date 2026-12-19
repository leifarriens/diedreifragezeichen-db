import { describe, expect, expectTypeOf, it, vi } from "vitest";

import type {
  DefaultFolgeItem,
  FolgeField,
  FolgeItem,
  FolgenOptions,
  PaginatedFolgen,
} from "./index";

import { FolgenApi, FolgenApiError } from "./index";

const item: FolgeItem = {
  artwork: null,
  authors: ["Author"],
  communityRating: {
    numberOfRatings: 4,
    popularity: 2,
    score: 4.5,
    updatedAt: "2025-01-01",
  },
  cover: null,
  description: "Details",
  id: 1,
  number: 42,
  releaseDate: "2025-01-01",
  scriptAuthors: [],
  streaming: {
    spotify: { id: "spotify-id", link: "https://example.com/album" },
  },
  title: "Mond",
  totalDuration: 120,
  type: "serie",
  voiceRoles: [{ role: "Justus", speaker: "Speaker" }],
  weblink: null,
};

function setup(
  payload: unknown = { items: [item], limit: 1, page: 1, total: 1 },
) {
  const fetch = vi
    .fn<(url: string, options: RequestInit) => Promise<Response>>()
    .mockImplementation(() =>
      Promise.resolve(new Response(JSON.stringify(payload))),
    );
  return {
    api: new FolgenApi({ baseUrl: "https://example.com///", fetch }),
    fetch,
  };
}

describe("FolgenApi", () => {
  it("returns and validates the default fields when none are selected", async () => {
    const defaultItem: DefaultFolgeItem = {
      cover: null,
      id: 1,
      number: 42,
      releaseDate: "2025-01-01",
      title: "Mond",
      type: "serie",
    };
    const { api, fetch } = setup({
      items: [defaultItem],
      limit: 1,
      page: 1,
      total: 1,
    });
    const page = await api.getFolgen();
    expectTypeOf(page).toEqualTypeOf<PaginatedFolgen<DefaultFolgeItem>>();
    expectTypeOf<keyof DefaultFolgeItem>().toEqualTypeOf<
      "cover" | "id" | "number" | "releaseDate" | "title" | "type"
    >();
    expect(page.items).toEqual([defaultItem]);
    expect(fetch).toHaveBeenCalledWith("https://example.com/api/v0/folgen", {
      headers: { Accept: "application/json" },
      method: "GET",
    });
  });

  it("serializes supported criteria and ignores filters", async () => {
    const { api, fetch } = setup({
      items: [{ cover: null, id: 1, title: "Mond" }],
      limit: 25,
      page: 2,
      total: 100,
    });
    const controller = new AbortController();
    const page = await api.getFolgen({
      fields: ["title", "cover"],
      filters: {
        authors: ["ignored"],
        types: ["serie"],
        yearRange: { max: 2000, min: 1980 },
      },
      limit: 25,
      page: 2,
      signal: controller.signal,
      sort: { by: "releaseDate", order: "ASC" },
      term: "Mond & Sonne",
    });
    expectTypeOf<(typeof page.items)[number]>().toEqualTypeOf<{
      cover: null | string;
      id: number;
      title: string;
    }>();
    expect(page.items).toEqual([{ cover: null, id: 1, title: "Mond" }]);
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0] as [string, RequestInit];
    const parsed = new URL(url);
    expect(parsed.pathname).toBe("/api/v0/folgen");
    expect(Object.fromEntries(parsed.searchParams)).toEqual({
      fields: "cover,title",
      limit: "25",
      page: "2",
      q: "Mond & Sonne",
      sortBy: "releaseDate",
      sortOrder: "ASC",
    });
    expect(init.signal).toBe(controller.signal);
  });

  it("selects and validates streaming data with its precise response type", async () => {
    const streaming = {
      spotify: { id: "spotify-id", link: "https://example.com/album" },
    };
    const { api, fetch } = setup({
      items: [{ id: 1, streaming }],
      limit: 1,
      page: 1,
      total: 1,
    });
    const page = await api.getFolgen({ fields: ["streaming"] });

    expectTypeOf<(typeof page.items)[number]>().toEqualTypeOf<
      Pick<FolgeItem, "id" | "streaming">
    >();
    expect(page.items).toEqual([{ id: 1, streaming }]);
    expect(fetch).toHaveBeenCalledWith(
      "https://example.com/api/v0/folgen?fields=streaming",
      expect.any(Object),
    );
  });

  it("serializes the same field list identically regardless of order without mutating it", async () => {
    const { api, fetch } = setup();
    const fields: FolgeField[] = ["title", "cover", "authors"];

    await api.getFolgen({ fields });
    await api.getFolgen({ fields: ["authors", "title", "cover"] });

    expect(fields).toEqual(["title", "cover", "authors"]);
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      "https://example.com/api/v0/folgen?fields=authors%2Ccover%2Ctitle",
      "https://example.com/api/v0/folgen?fields=authors%2Ccover%2Ctitle",
    ]);
  });

  it("types dynamic, optional and union-valued selections conservatively", async () => {
    const { api } = setup();
    const dynamic: FolgeField[] = ["title"];
    const page = await api.getFolgen({ fields: dynamic });
    expectTypeOf<(typeof page.items)[number]>().toEqualTypeOf<
      Partial<Omit<FolgeItem, "id">> & Pick<FolgeItem, "id">
    >();

    expect(page.items[0]?.id).toBe(1);
    const field: "cover" | "title" = Math.random() > 0.5 ? "title" : "cover";
    const options: FolgenOptions<readonly ["title"] | undefined> = {};
    const unionPage = await api.getFolgen({ fields: [field] });
    expectTypeOf<(typeof unionPage.items)[number]>().toEqualTypeOf<
      Partial<Pick<FolgeItem, "cover" | "title">> & Pick<FolgeItem, "id">
    >();
    expect(unionPage.items[0]?.id).toBe(1);
    const optionalPage = await api.getFolgen(options);
    expectTypeOf<(typeof optionalPage.items)[number]>().toEqualTypeOf<
      DefaultFolgeItem | Pick<FolgeItem, "id" | "title">
    >();
    expect(optionalPage.items[0]?.id).toBe(1);
  });

  it("accepts relative same-origin requests and empty results", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(
        new Response(
          JSON.stringify({ items: [], limit: 0, page: 1, total: 0 }),
        ),
      );
    const api = new FolgenApi({ baseUrl: "", fetch });
    expect((await api.getFolgen({ fields: ["id"] })).items).toEqual([]);
    expect(fetch).toHaveBeenCalledWith(
      "/api/v0/folgen?fields=id",
      expect.any(Object),
    );
  });

  it.each([
    [{ items: [{ title: "Mond" }], limit: 1, page: 1, total: 1 }, ["title"]],
    [{ items: [{ id: 1 }], limit: 1, page: 1, total: 1 }, ["title"]],
    [{ items: [{ id: 1, title: 99 }], limit: 1, page: 1, total: 1 }, ["title"]],
    [
      { items: [{ id: 1, title: "Mond" }], limit: "1", page: 1, total: 1 },
      ["title"],
    ],
    [
      {
        items: [{ id: 1, streaming: { spotify: { id: "missing-link" } } }],
        limit: 1,
        page: 1,
        total: 1,
      },
      ["streaming"],
    ],
    [
      { items: [{ id: 1, weblink: 5 }], limit: 1, page: 1, total: 1 },
      ["weblink"],
    ],
    [
      {
        items: [{ communityRating: { score: 2 }, id: 1 }],
        limit: 1,
        page: 1,
        total: 1,
      },
      ["communityRating"],
    ],
  ] as const)(
    "rejects malformed or incomplete responses",
    async (payload, fields) => {
      const { api } = setup(payload);
      await expect(api.getFolgen({ fields })).rejects.toMatchObject({
        code: "invalid-response",
      });
    },
  );

  it("distinguishes HTTP, network, and invalid JSON errors", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response("bad request", { status: 400 }))
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(new Response("not json"));
    const api = new FolgenApi({ baseUrl: "", fetch });
    await expect(api.getFolgen()).rejects.toMatchObject({
      code: "http",
      status: 400,
    });
    await expect(api.getFolgen()).rejects.toMatchObject({ code: "network" });
    await expect(api.getFolgen()).rejects.toBeInstanceOf(FolgenApiError);
  });

  it("preserves cancellation errors", async () => {
    const error = new Error("aborted");
    error.name = "AbortError";
    const api = new FolgenApi({
      baseUrl: "",
      fetch: vi.fn().mockRejectedValue(error),
    });
    await expect(api.getFolgen()).rejects.toBe(error);
  });
});
