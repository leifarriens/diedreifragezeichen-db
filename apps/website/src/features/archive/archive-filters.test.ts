import { describe, expect, it } from "vitest";

import type { ArchiveFilters } from "./archive-filters";

import { readArchiveFilters, writeArchiveFilters } from "./archive-filters";

const CURRENT_YEAR = 2026;

describe("archive filter query parameters", () => {
  it("uses defaults for an empty URL", () => {
    expect(readArchiveFilters("", CURRENT_YEAR)).toEqual({
      authors: [],
      folgeTypes: [],
      roles: [],
      scriptAuthors: [],
      searchTerm: "",
      sortOrder: "newest",
      speakers: [],
      yearRange: { max: CURRENT_YEAR, min: 1979 },
    });
  });

  it("round-trips search, sorting, Folgenarten and years", () => {
    const filters: ArchiveFilters = {
      authors: ["André Marx", "H. G. Francis"],
      folgeTypes: ["serie", "specials"],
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

  it("reads Folgenart filters and legacy Folgenart flags", () => {
    expect(readArchiveFilters("", CURRENT_YEAR).folgeTypes).toEqual([]);
    expect(
      readArchiveFilters("?type=specials", CURRENT_YEAR).folgeTypes,
    ).toEqual(["specials"]);
    expect(
      readArchiveFilters(
        "?type=specials&type=serie&type=specials&type=unknown",
        CURRENT_YEAR,
      ).folgeTypes,
    ).toEqual(["serie", "specials"]);
    expect(
      readArchiveFilters("?type=specials&specials=0", CURRENT_YEAR)
        .folgeTypes,
    ).toEqual(["specials"]);
    expect(readArchiveFilters("?serie=0", CURRENT_YEAR).folgeTypes).toEqual([
      "specials",
      "kurzgeschichten",
    ]);
    expect(readArchiveFilters("?specials=0", CURRENT_YEAR).folgeTypes).toEqual(
      ["serie", "kurzgeschichten"],
    );
    expect(
      readArchiveFilters("?kurzgeschichten=0", CURRENT_YEAR).folgeTypes,
    ).toEqual(["serie", "specials"]);
    expect(
      readArchiveFilters("?specials=0&kurzgeschichten=0", CURRENT_YEAR)
        .folgeTypes,
    ).toEqual(["serie"]);
    expect(
      readArchiveFilters("?kurzgeschichten=1", CURRENT_YEAR).folgeTypes,
    ).toEqual([]);
    expect(readArchiveFilters("?specials=1", CURRENT_YEAR).folgeTypes).toEqual(
      [],
    );
    expect(readArchiveFilters("?collections=specials", CURRENT_YEAR).folgeTypes).toEqual(
      ["specials"],
    );
    expect(
      writeArchiveFilters(
        "?collections=specials",
        readArchiveFilters("?collections=specials", CURRENT_YEAR),
        CURRENT_YEAR,
      ),
    ).toBe("type=specials");
  });

  it("writes all or selected Folgenart values to the existing query parameter", () => {
    const defaults = readArchiveFilters("", CURRENT_YEAR);

    expect(writeArchiveFilters("", defaults, CURRENT_YEAR)).toBe("");
    expect(
      writeArchiveFilters(
        "",
        { ...defaults, folgeTypes: ["serie"] },
        CURRENT_YEAR,
      ),
    ).toBe("type=serie");
    expect(
      writeArchiveFilters(
        "",
        { ...defaults, folgeTypes: ["specials"] },
        CURRENT_YEAR,
      ),
    ).toBe("type=specials");
    expect(
      writeArchiveFilters(
        "",
        { ...defaults, folgeTypes: ["serie", "specials"] },
        CURRENT_YEAR,
      ),
    ).toBe("type=serie&type=specials");
    expect(
      writeArchiveFilters(
        "",
        { ...defaults, folgeTypes: ["serie", "specials", "kurzgeschichten"] },
        CURRENT_YEAR,
      ),
    ).toBe(
      "type=serie&type=specials&type=kurzgeschichten",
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
        "?q=test&sort=oldest&type=serie&type=specials&yearFrom=1990&yearTo=2000&speakers=Hugo&roles=Hugenay&authors=Marx&scriptAuthors=Minninger&utm_source=link",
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
          `?yearFrom=${year}&yearTo=${year}&sort=invalid&type=invalid`,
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
