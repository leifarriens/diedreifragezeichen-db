import { describe, expect, it } from "vitest";

import type { ArchiveFilters } from "./archive-filters";

import { readArchiveFilters, writeArchiveFilters } from "./archive-filters";

const CURRENT_YEAR = 2026;

describe("archive filter query parameters", () => {
  it("uses defaults for an empty URL", () => {
    expect(readArchiveFilters("", CURRENT_YEAR)).toEqual({
      authors: [],
      collections: [],
      roles: [],
      scriptAuthors: [],
      searchTerm: "",
      sortOrder: "newest",
      speakers: [],
      yearRange: { max: CURRENT_YEAR, min: 1979 },
    });
  });

  it("round-trips search, sorting, collections and years", () => {
    const filters: ArchiveFilters = {
      authors: ["André Marx", "H. G. Francis"],
      collections: ["serie", "specials"],
      roles: ["Hugenay"],
      scriptAuthors: ["André Minninger"],
      searchTerm: "Geister & ??? ä",
      sortOrder: "rating",
      speakers: ["Dorette Hugo", "Oliver Rohrbeck"],
      yearRange: { max: 2020, min: 1990 },
    };
    expect(
      readArchiveFilters(
        writeArchiveFilters("", filters, CURRENT_YEAR),
        CURRENT_YEAR,
      ),
    ).toEqual(filters);
  });

  it("reads collection filters and boolean collection flags", () => {
    expect(readArchiveFilters("", CURRENT_YEAR).collections).toEqual([]);
    expect(
      readArchiveFilters("?collections=specials", CURRENT_YEAR).collections,
    ).toEqual(["specials"]);
    expect(
      readArchiveFilters(
        "?collections=specials&collections=serie&collections=specials&collections=unknown",
        CURRENT_YEAR,
      ).collections,
    ).toEqual(["serie", "specials"]);
    expect(
      readArchiveFilters("?collections=specials&specials=0", CURRENT_YEAR)
        .collections,
    ).toEqual(["specials"]);
    expect(readArchiveFilters("?serie=0", CURRENT_YEAR).collections).toEqual([
      "specials",
      "kurzgeschichten",
    ]);
    expect(readArchiveFilters("?specials=0", CURRENT_YEAR).collections).toEqual(
      ["serie", "kurzgeschichten"],
    );
    expect(
      readArchiveFilters("?kurzgeschichten=0", CURRENT_YEAR).collections,
    ).toEqual(["serie", "specials"]);
    expect(
      readArchiveFilters("?specials=0&kurzgeschichten=0", CURRENT_YEAR)
        .collections,
    ).toEqual(["serie"]);
    expect(
      readArchiveFilters("?kurzgeschichten=1", CURRENT_YEAR).collections,
    ).toEqual([]);
    expect(readArchiveFilters("?specials=1", CURRENT_YEAR).collections).toEqual(
      [],
    );
  });

  it("writes all or selected collection values", () => {
    const defaults = readArchiveFilters("", CURRENT_YEAR);

    expect(writeArchiveFilters("", defaults, CURRENT_YEAR)).toBe("");
    expect(
      writeArchiveFilters(
        "",
        { ...defaults, collections: ["serie"] },
        CURRENT_YEAR,
      ),
    ).toBe("collections=serie");
    expect(
      writeArchiveFilters(
        "",
        { ...defaults, collections: ["specials"] },
        CURRENT_YEAR,
      ),
    ).toBe("collections=specials");
    expect(
      writeArchiveFilters(
        "",
        { ...defaults, collections: ["serie", "specials"] },
        CURRENT_YEAR,
      ),
    ).toBe("collections=serie&collections=specials");
    expect(
      writeArchiveFilters(
        "",
        { ...defaults, collections: ["serie", "specials", "kurzgeschichten"] },
        CURRENT_YEAR,
      ),
    ).toBe(
      "collections=serie&collections=specials&collections=kurzgeschichten",
    );
    expect(
      writeArchiveFilters(
        "?serie=0&specials=0&kurzgeschichten=0",
        defaults,
        CURRENT_YEAR,
      ),
    ).toBe("");
  });

  it("reads repeated filter parameters and ignores empty or duplicate values", () => {
    expect(
      readArchiveFilters(
        "?speakers=Hugo&speakers=&speakers=Hugo&authors=Marx&roles=Hugenay&scriptAuthors=Minninger",
        CURRENT_YEAR,
      ),
    ).toMatchObject({
      authors: ["Marx"],
      roles: ["Hugenay"],
      scriptAuthors: ["Minninger"],
      speakers: ["Hugo"],
    });
  });

  it("round-trips popularity sorting through the URL", () => {
    const filters = {
      ...readArchiveFilters("", CURRENT_YEAR),
      sortOrder: "popularity",
    } as const;

    expect(
      readArchiveFilters(
        writeArchiveFilters("", filters, CURRENT_YEAR),
        CURRENT_YEAR,
      ),
    ).toEqual(filters);
  });

  it("removes default filters and preserves unrelated parameters", () => {
    expect(
      writeArchiveFilters(
        "?q=test&sort=oldest&collections=serie&collections=specials&yearFrom=1990&yearTo=2000&speakers=Hugo&roles=Hugenay&authors=Marx&scriptAuthors=Minninger&utm_source=link",
        readArchiveFilters("", CURRENT_YEAR),
        CURRENT_YEAR,
      ),
    ).toBe("utm_source=link");
  });

  it.each(["invalid", "", "2000.5", "Infinity", "999999999999999999999"])(
    "ignores invalid years: %s",
    (year) => {
      expect(
        readArchiveFilters(
          `?yearFrom=${year}&yearTo=${year}&sort=invalid&collections=invalid`,
          CURRENT_YEAR,
        ),
      ).toEqual(readArchiveFilters("", CURRENT_YEAR));
    },
  );

  it("clamps out-of-bounds years", () => {
    expect(
      readArchiveFilters("?yearFrom=1900&yearTo=2100", CURRENT_YEAR).yearRange,
    ).toEqual({ max: CURRENT_YEAR, min: 1979 });
    expect(readArchiveFilters("?yearTo=1900", CURRENT_YEAR).yearRange).toEqual({
      max: 1980,
      min: 1979,
    });
  });

  it("keeps reversed or equal years one step apart", () => {
    expect(
      readArchiveFilters("?yearFrom=2020&yearTo=1990", CURRENT_YEAR).yearRange,
    ).toEqual({ max: 1990, min: 1989 });
    expect(
      readArchiveFilters("?yearFrom=2000&yearTo=2000", CURRENT_YEAR).yearRange,
    ).toEqual({ max: 2000, min: 1999 });
  });
});
