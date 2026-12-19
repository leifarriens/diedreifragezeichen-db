import { expect, test } from "@playwright/test";

test.describe("GET /api/v0/folgen", () => {
  test("returns the result for a query", async ({ request }) => {
    const response = await request.get("/api/v0/folgen", {
      params: { q: "feuermond" },
    });

    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/json");

    const body: unknown = await response.json();

    expect(body).toMatchObject({
      items: expect.arrayContaining([
        expect.objectContaining({
          title: expect.stringContaining("Feuermond"),
        }),
      ]),
    });
  });

  test("returns the default fields when no selection is provided", async ({ request }) => {
    const response = await request.get("/api/v0/folgen", {
      params: { q: "feuermond" },
    });

    expect(response.status()).toBe(200);
    const body = (await response.json()) as { items: Record<string, unknown>[] };
    expect(body.items.length).toBeGreaterThan(0);
    for (const item of body.items) {
      expect(Object.keys(item).sort()).toEqual(
        ["cover", "id", "number", "releaseDate", "title", "type"].sort(),
      );
      expect(item.id).toEqual(expect.any(Number));
    }
  });

  test("returns only requested fields and id", async ({ request }) => {
    const response = await request.get("/api/v0/folgen", {
      params: { fields: "title,cover", q: "feuermond" },
    });

    expect(response.status()).toBe(200);
    const body = (await response.json()) as { items: Record<string, unknown>[] };
    expect(body.items.length).toBeGreaterThan(0);
    for (const item of body.items) {
      expect(Object.keys(item).sort()).toEqual(["cover", "id", "title"]);
      expect(item.id).toEqual(expect.any(Number));
    }
  });

  test("rejects unknown fields", async ({ request }) => {
    const response = await request.get("/api/v0/folgen", {
      params: { fields: "title,unknown" },
    });

    expect(response.status()).toBe(400);
  });

  test("returns 400 for too short query", async ({ request }) => {
    const response = await request.get("/api/v0/folgen", {
      params: { q: "x" },
    });

    expect(response.status()).toBe(400);
  });
});
