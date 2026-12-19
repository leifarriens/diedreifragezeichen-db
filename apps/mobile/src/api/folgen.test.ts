import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }));
vi.mock("expo/fetch", () => ({ fetch: fetchMock }));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.stubEnv("EXPO_PUBLIC_DDFDB_API_URL", "https://example.com/");
});

afterEach(() => vi.unstubAllEnvs());

describe("mobile Folgen API adapter", () => {
  it("uses Expo fetch with the configured URL", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          items: [{ id: 1, title: "Mond" }],
          limit: 1,
          page: 1,
          total: 1,
        }),
      ),
    );
    const { folgenApi } = await import("./folgen");
    const signal = new AbortController().signal;
    await expect(
      folgenApi.getFolgen({ fields: ["title"], signal }),
    ).resolves.toMatchObject({ items: [{ id: 1, title: "Mond" }] });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://example.com/api/v0/folgen?fields=title",
      {
        headers: { Accept: "application/json" },
        method: "GET",
        signal,
      },
    );
  });

  it.each([undefined, ""])("requires a configured URL: %s", async (url) => {
    vi.stubEnv("EXPO_PUBLIC_DDFDB_API_URL", url);
    await expect(import("./folgen")).rejects.toThrow(
      "EXPO_PUBLIC_DDFDB_API_URL must be configured",
    );
  });
});
