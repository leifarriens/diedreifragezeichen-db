import type { FolgeItem } from "@ddfdb/client/folgen";

import { folgeFields, FolgenApi } from "@ddfdb/client/folgen";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest";

import type { FolgenResponseV0 } from "./route";

const { getAllFolgenWithCommunityRatings, search } = vi.hoisted(() => ({
  getAllFolgenWithCommunityRatings: vi.fn().mockResolvedValue([]),
  search: vi.fn().mockResolvedValue({ count: 0, results: [] }),
}));

vi.mock("@/server/queries/folgen", () => ({
  getAllFolgenWithCommunityRatings,
}));
vi.mock("@ddfdb/core/search", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@ddfdb/core/search")>()),
  createSearchEngine: vi.fn(() => ({ search })),
}));

import { GET } from "./route";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/v0/folgen", () => {
  it("returns exactly the default fields when none are selected", async () => {
    search.mockResolvedValueOnce({
      count: 1,
      results: [
        {
          artwork: null,
          authors: ["Author"],
          cover: "cover",
          description: "Details",
          extra: "private",
          id: 1,
          number: 1,
          releaseDate: null,
          streaming: {},
          title: "Mond",
          type: "serie",
          weblink: "url",
        },
      ],
    });

    const response = await GET(
      new NextRequest("http://localhost/api/v0/folgen?q=mond"),
    );

    expect(await response.json()).toEqual({
      items: [
        {
          cover: "cover",
          id: 1,
          number: 1,
          releaseDate: null,
          title: "Mond",
          type: "serie",
        },
      ],
      limit: 1,
      page: 1,
      total: 1,
    });
  });

  it("projects requested fields after searching and preserves pagination metadata", async () => {
    search.mockResolvedValueOnce({
      count: 42,
      results: [
        { cover: null, extra: "private", id: 1, title: "Mond" },
        { cover: "cover", extra: "private", id: 2, title: "Sonne" },
      ],
    });

    const response = await GET(
      new NextRequest(
        "http://localhost/api/v0/folgen?q=mond&limit=25&page=2&fields=%20title%20,cover,title",
      ),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      items: [
        { cover: null, id: 1, title: "Mond" },
        { cover: "cover", id: 2, title: "Sonne" },
      ],
      limit: 25,
      page: 2,
      total: 42,
    });
    expect(search).toHaveBeenCalledWith({
      limit: 25,
      offset: 25,
      sort: { by: "relevance", order: "DESC" },
      term: "mond",
    });
    expect(response.headers.get("Cache-Control")).toBe(
      "public, s-maxage=43200, stale-while-revalidate=43200",
    );
  });

  it("passes the client's page through to the search offset and response", async () => {
    search.mockResolvedValueOnce({
      count: 60,
      results: [{ id: 26, title: "Mond" }],
    });
    const api = new FolgenApi({
      baseUrl: "https://example.com",
      fetch: (url) => GET(new NextRequest(url)),
    });

    const result = await api.getFolgen({ fields: ["title"], limit: 25, page: 2 });

    expect(result).toEqual({
      items: [{ id: 26, title: "Mond" }],
      limit: 25,
      page: 2,
      total: 60,
    });
    expect(search).toHaveBeenCalledWith({
      limit: 25,
      offset: 25,
      sort: { by: "releaseDate", order: "DESC" },
    });
  });

  it("serves a projected response to the shared client", async () => {
    search.mockResolvedValueOnce({
      count: 1,
      results: [{ description: null, id: 1, title: "Mond" }],
    });
    const api = new FolgenApi({
      baseUrl: "https://example.com",
      fetch: (url) => GET(new NextRequest(url)),
    });

    const result = await api.getFolgen({ fields: ["title", "description"] });
    expect(result.items).toEqual([{ description: null, id: 1, title: "Mond" }]);
  });

  it("serves the default projection to the shared client", async () => {
    const item = {
      cover: null,
      id: 1,
      number: null,
      releaseDate: null,
      title: "Mond",
      type: "serie",
    };
    search.mockResolvedValueOnce({
      count: 1,
      results: [{ ...item, artwork: null, description: "omitted" }],
    });
    const api = new FolgenApi({
      baseUrl: "https://example.com",
      fetch: (url) => GET(new NextRequest(url)),
    });

    const result = await api.getFolgen();
    expect(result.items).toEqual([item]);
  });

  it("serves requested streaming data to the shared client", async () => {
    const streaming = {
      spotify: { id: "spotify-id", link: "https://example.com/album" },
    };
    search.mockResolvedValueOnce({
      count: 1,
      results: [{ id: 1, streaming, title: "Mond" }],
    });
    const api = new FolgenApi({
      baseUrl: "https://example.com",
      fetch: (url) => GET(new NextRequest(url)),
    });

    const result = await api.getFolgen({ fields: ["streaming"] });
    expect(result.items).toEqual([{ id: 1, streaming }]);
  });

  it.each(folgeFields)(
    "supports selecting %s through the client and endpoint",
    async (field) => {
      const item: FolgeItem = {
        artwork: null,
        authors: ["Author"],
        communityRating: null,
        cover: null,
        description: "Details",
        id: 1,
        number: null,
        releaseDate: null,
        scriptAuthors: [],
        streaming: {},
        title: "Mond",
        totalDuration: null,
        type: "serie",
        voiceRoles: [],
        weblink: null,
      };
      search.mockResolvedValueOnce({ count: 1, results: [item] });
      const api = new FolgenApi({
        baseUrl: "https://example.com",
        fetch: (url) => GET(new NextRequest(url)),
      });

      const result = await api.getFolgen({ fields: [field] });
      expect(result.items).toEqual([{ [field]: item[field], id: item.id }]);
    },
  );

  it("includes id when it is the only requested field", async () => {
    search.mockResolvedValueOnce({
      count: 1,
      results: [{ id: 1, title: "Mond" }],
    });

    const response = await GET(
      new NextRequest("http://localhost/api/v0/folgen?fields=id"),
    );

    expect(await response.json()).toEqual({
      items: [{ id: 1 }],
      limit: 1,
      page: 1,
      total: 1,
    });
  });

  it("includes id in the projected response type", () => {
    type Item = Extract<
      FolgenResponseV0<"title">,
      { items: unknown[] }
    >["items"][number];
    expectTypeOf<Item>().toEqualTypeOf<{ id: number; title: string }>();
  });

  it.each([
    "",
    "id,",
    ",id",
    "id,,title",
    "unknown",
    "id,extra",
    "ID",
    "__proto__",
  ])("rejects invalid fields: %s", async (fields) => {
    const response = await GET(
      new NextRequest(`http://localhost/api/v0/folgen?fields=${fields}`),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      errors: { fieldErrors: { fields: [expect.any(String)] } },
    });
    expect(getAllFolgenWithCommunityRatings).not.toHaveBeenCalled();
    expect(search).not.toHaveBeenCalled();
  });

  it.each([
    ["", { by: "releaseDate", order: "DESC" }, undefined],
    ["?q=%20%20", { by: "releaseDate", order: "DESC" }, undefined],
    ["?q=%20mond%20", { by: "relevance", order: "DESC" }, "mond"],
    [
      "?q=mond&sortBy=relevance&sortOrder=desc",
      { by: "relevance", order: "DESC" },
      "mond",
    ],
    ["?q=mond&sortBy=relevance", { by: "relevance", order: "DESC" }, "mond"],
    ["?sortBy=releaseDate", { by: "releaseDate", order: "DESC" }, undefined],
    [
      "?q=mond&sortBy=releaseDate",
      { by: "releaseDate", order: "DESC" },
      "mond",
    ],
    [
      "?sortBy=communityRating",
      { by: "communityRating", order: "DESC" },
      undefined,
    ],
    [
      "?q=mond&sortBy=releaseDate&sortOrder=ASC",
      { by: "releaseDate", order: "ASC" },
      "mond",
    ],
    [
      "?sortBy=releaseDate&sortOrder=ASC",
      { by: "releaseDate", order: "ASC" },
      undefined,
    ],
    [
      "?sortBy=releaseDate&sortOrder=DESC",
      { by: "releaseDate", order: "DESC" },
      undefined,
    ],
    [
      "?sortBy=communityRating&sortOrder=DESC",
      { by: "communityRating", order: "DESC" },
      undefined,
    ],
    [
      "?q=mond&sortBy=communityRating&sortOrder=DESC",
      { by: "communityRating", order: "DESC" },
      "mond",
    ],
  ])("accepts sort parameters %s", async (query, sort, term) => {
    const response = await GET(
      new NextRequest(`http://localhost/api/v0/folgen${query}`),
    );

    expect(response.status).toBe(200);
    expect(search).toHaveBeenCalledWith({
      offset: 0,
      sort,
      ...(term && { term }),
    });
  });

  it.each([1, 2, 25])("accepts page %i with a limit of 25", async (page) => {
    const response = await GET(
      new NextRequest(
        `http://localhost/api/v0/folgen?limit=25&page=${String(page)}`,
      ),
    );

    expect(response.status).toBe(200);
    expect(search).toHaveBeenCalledWith({
      limit: 25,
      offset: (page - 1) * 25,
      sort: { by: "releaseDate", order: "DESC" },
    });
  });

  it.each(["?limit=24", "?page=0", "?page=-1", "?page=1.5", "?offset=0"])(
    "rejects invalid pagination %s",
    async (query) => {
      const response = await GET(
        new NextRequest(`http://localhost/api/v0/folgen${query}`),
      );

      expect(response.status).toBe(400);
      expect(search).not.toHaveBeenCalled();
    },
  );

  it.each([
    [
      "?q=mond&sortBy=unknown",
      "sortBy",
      "Expected one of: releaseDate, communityRating, relevance",
    ],
    [
      "?q=mond&sortBy=releaseDate&sortOrder=sideways",
      "sortOrder",
      "Expected one of: ASC, DESC",
    ],
    [
      "?q=mond&sortBy=communityRating&sortOrder=asc",
      "sortOrder",
      "Expected one of: DESC",
    ],
    [
      "?q=mond&sortOrder=ASC",
      "sortBy",
      "sortBy is required when sortOrder is provided",
    ],
    [
      "?sortBy=relevance",
      "sortBy",
      "Relevance sorting requires a search query",
    ],
  ])("reports URL parameter errors for %s", async (query, field, message) => {
    const response = await GET(
      new NextRequest(`http://localhost/api/v0/folgen${query}`),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      errors: { fieldErrors: { [field]: [message] }, formErrors: [] },
    });
    expect(search).not.toHaveBeenCalled();
  });

  it.each(["?q=a", "?q=%20ab%20"])(
    "rejects non-empty queries shorter than three characters: %s",
    async (query) => {
      const response = await GET(
        new NextRequest(`http://localhost/api/v0/folgen${query}`),
      );

      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        errors: { fieldErrors: { q: [expect.any(String)] } },
      });
      expect(getAllFolgenWithCommunityRatings).not.toHaveBeenCalled();
    },
  );

  it.each([
    "?sortBy=relevance&sortOrder=DESC",
    "?q=%20&sortBy=relevance&sortOrder=DESC",
    "?q=mond&sortBy=relevance&sortOrder=ASC",
    "?sortBy=communityRating&sortOrder=ASC",
    "?sortBy=unknown&sortOrder=DESC",
    "?sortOrder=ASC",
    "?unexpected=value",
  ])("rejects invalid parameters %s", async (query) => {
    const response = await GET(
      new NextRequest(`http://localhost/api/v0/folgen${query}`),
    );

    expect(response.status).toBe(400);
    expect(getAllFolgenWithCommunityRatings).not.toHaveBeenCalled();
    expect(search).not.toHaveBeenCalled();
  });
});
