import test, { expect } from "@playwright/test";
import { expectJSON } from "./utils";
import type { SearchOptions } from "../generated/folge";

test("GET /search-options returns filter values and supports filtering and sorting", async ({
  request,
}) => {
  const response = await request.get("/search-options");
  expect(response.status()).toBe(200);
  expectJSON(response);
  const options = (await response.json()) as SearchOptions;

  expect(options).toEqual({
    speakers: expect.any(Array),
    roles: expect.any(Array),
    authors: expect.any(Array),
    scriptAuthors: expect.any(Array),
    collections: expect.any(Array),
  });
  expect(
    options.collections.every((collection) =>
      ["serie", "specials", "kurzgeschichten"].includes(collection),
    ),
  ).toBe(true);
  for (const values of [
    options.speakers,
    options.roles,
    options.authors,
    options.scriptAuthors,
  ]) {
    expect(values.every((value) => value.trim().length > 0)).toBe(true);
  }

  const filteredResponse = await request.get(
    "/search-options?min_occurrences=2",
  );
  expect(filteredResponse.status()).toBe(200);
  const filtered = (await filteredResponse.json()) as SearchOptions;
  expect(
    filtered.speakers.every((speaker) => options.speakers.includes(speaker)),
  ).toBe(true);
  expect(filtered.roles.every((role) => options.roles.includes(role))).toBe(
    true,
  );
  expect(filtered.authors).toEqual(options.authors);
  expect(filtered.scriptAuthors).toEqual(options.scriptAuthors);
  expect(filtered.collections).toEqual(options.collections);

  const sortedResponse = await request.get("/search-options?sort=name");
  expect(sortedResponse.status()).toBe(200);
  const sorted = (await sortedResponse.json()) as SearchOptions;
  expect(sorted.speakers).toEqual([...sorted.speakers].sort());
  expect(sorted.roles).toEqual([...sorted.roles].sort());
});

test("GET /search-options rejects invalid query parameters", async ({
  request,
}) => {
  for (const minOccurrences of ["0", "-1", "abc"]) {
    const response = await request.get(
      `/search-options?min_occurrences=${minOccurrences}`,
    );
    expect(response.status(), `min_occurrences=${minOccurrences}`).toBe(400);
    expectJSON(response);
    await expect(response.json()).resolves.toEqual({
      error: "min_occurrences must be a positive integer",
    });
  }

  const response = await request.get("/search-options?sort=unknown");
  expect(response.status()).toBe(400);
  expectJSON(response);
  await expect(response.json()).resolves.toEqual({
    error: "sort must be either name or occurrences",
  });
});
