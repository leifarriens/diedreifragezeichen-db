import { expect, test } from "@playwright/test";
import type { Folge } from "@ddfdb/archiv/contracts";
import { expectJSON } from "./utils";

test("root and health endpoints describe a healthy Archiv service", async ({
  request,
}) => {
  const root = await request.get("/");
  expect(root.status()).toBe(200);
  expectJSON(root);
  await expect(root.json()).resolves.toEqual({
    service: "archiv",
    endpoints: {
      health: "/healthz",
      folgen: "/folgen",
      folge: "/folgen/{id}",
      searchOptions: "/search-options",
    },
  });

  const health = await request.get("/healthz");
  expect(health.status()).toBe(200);
  expectJSON(health);
  await expect(health.json()).resolves.toEqual({ status: "ok" });
});

test("cross-origin requests are not authorized for browsers", async ({
  request,
}) => {
  for (const origin of ["http://localhost:8081", "https://example.com"]) {
    const response = await request.get("/healthz", {
      headers: { Origin: origin },
    });
    expect(response.status()).toBe(200);
    expect(response.headers()["access-control-allow-origin"]).toBeUndefined();

    const preflight = await request.fetch("/healthz", {
      method: "OPTIONS",
      headers: { Origin: origin, "Access-Control-Request-Method": "GET" },
    });
    expect(preflight.headers()["access-control-allow-origin"]).toBeUndefined();
  }
});

test("GET /folgen returns the available Folgen in release-date order", async ({
  request,
}) => {
  const response = await request.get("/folgen");
  expect(response.status()).toBe(200);
  expectJSON(response);

  const folgen = (await response.json()) as Folge[];
  expect(Array.isArray(folgen)).toBe(true);
  expect(folgen.length).toBeGreaterThan(0);

  let previousReleaseDate: string | null = null;
  let encounteredMissingDate = false;
  for (const folge of folgen) {
    expect(folge).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        title: expect.any(String),
        collection: expect.stringMatching(/^(serie|specials|kurzgeschichten)$/),
        streaming: expect.any(Object),
        authors: expect.any(Array),
        scriptAuthors: expect.any(Array),
        voiceRoles: expect.any(Array),
      }),
    );
    expect(folge.number === null || typeof folge.number === "number").toBe(
      true,
    );
    expect(
      folge.description === null || typeof folge.description === "string",
    ).toBe(true);
    expect(
      folge.releaseDate === null || typeof folge.releaseDate === "string",
    ).toBe(true);
    expect(
      folge.totalDuration === null || typeof folge.totalDuration === "number",
    ).toBe(true);
    expect(folge.cover === null || typeof folge.cover === "string").toBe(true);
    expect(folge.weblink === null || typeof folge.weblink === "string").toBe(
      true,
    );
    expect(folge.artwork === null || typeof folge.artwork === "string").toBe(
      true,
    );

    if (folge.releaseDate === null) {
      encounteredMissingDate = true;
      continue;
    }

    expect(encounteredMissingDate).toBe(false);
    expect(folge.releaseDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    if (previousReleaseDate !== null) {
      expect(folge.releaseDate <= previousReleaseDate).toBe(true);
    }
    previousReleaseDate = folge.releaseDate;
  }
});

test("GET /folgen/{id} returns a listed Folge and rejects unknown IDs", async ({
  request,
}) => {
  const listResponse = await request.get("/folgen");
  expect(listResponse.status()).toBe(200);
  const folgen = (await listResponse.json()) as Folge[];
  expect(folgen.length).toBeGreaterThan(0);

  const expectedFolge = folgen[0];
  const detailResponse = await request.get(`/folgen/${expectedFolge?.id}`);
  expect(detailResponse.status()).toBe(200);
  expectJSON(detailResponse);
  await expect(detailResponse.json()).resolves.toEqual(expectedFolge);

  const missingResponse = await request.get("/folgen/not-an-id");
  expect(missingResponse.status()).toBe(404);
  expectJSON(missingResponse);
  await expect(missingResponse.json()).resolves.toEqual({
    error: "Folge not found",
  });
});
