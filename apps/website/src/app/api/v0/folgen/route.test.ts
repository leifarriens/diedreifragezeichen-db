import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getFolgeListItems, search } = vi.hoisted(() => ({
  getFolgeListItems: vi.fn().mockResolvedValue([]),
  search: vi.fn().mockResolvedValue({ count: 0, results: [] }),
}));

vi.mock("@/server/queries/folgen", () => ({ getFolgeListItems }));
vi.mock("@ddfdb/core/search", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@ddfdb/core/search")>()),
  createSearchEngine: vi.fn(() => ({ search })),
}));

import { GET } from "./route";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/v0/folgen", () => {
  it("returns only the selected fields for each result", async () => {
    search.mockResolvedValueOnce({
      count: 1,
      results: [
        { cover: "cover", extra: "private", id: "1", number: 1, title: "Mond" },
      ],
    });

    const response = await GET(
      new NextRequest("http://localhost/api/v0/folgen?q=mond"),
    );

    expect(await response.json()).toEqual({
      items: [{ cover: "cover", id: "1", number: 1, title: "Mond" }],
      limit: 1,
      offset: 0,
      total: 1,
    });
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

  it.each([0, 1, 25])(
    "accepts offset %i with a limit of 25",
    async (offset) => {
      const response = await GET(
        new NextRequest(
          `http://localhost/api/v0/folgen?limit=25&offset=${String(offset)}`,
        ),
      );

      expect(response.status).toBe(200);
      expect(search).toHaveBeenCalledWith({
        limit: 25,
        offset,
        sort: { by: "releaseDate", order: "DESC" },
      });
    },
  );

  it.each(["?limit=24", "?offset=-1"])(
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
      expect(getFolgeListItems).not.toHaveBeenCalled();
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
    expect(getFolgeListItems).not.toHaveBeenCalled();
    expect(search).not.toHaveBeenCalled();
  });
});
