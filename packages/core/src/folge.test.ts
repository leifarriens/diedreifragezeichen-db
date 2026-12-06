import { describe, expect, it } from "vitest";

import {
  formatFolgenSubtitle,
  getReleaseYear,
  isAnniversaryFolge,
} from "./folge";

describe("formatFolgenSubtitle", () => {
  it("should return the correct subtitle for a given number", () => {
    expect(formatFolgenSubtitle(1)).toBe("Die drei ??? Folge: 1");
  });

  it("should return the correct subtitle when no number is provided", () => {
    expect(formatFolgenSubtitle()).toBe("Die drei ???");
  });
});

describe("getReleaseYear", () => {
  it.each([
    ["1979-10-30", 1979],
    ["2005-09-10T00:00:00.000Z", 2005],
  ])("returns the year from release date %s", (date, year) => {
    expect(getReleaseYear(date)).toBe(year);
  });
});

describe("isAnniversaryFolge", () => {
  it.each([100, 125, 150, 175, 200])(
    "returns true for anniversary episode %i",
    (number) => {
      expect(isAnniversaryFolge(number)).toBe(true);
    },
  );

  it.each([null, 0, 25, 75, 99, 101, 124, 126, 149, 151])(
    "returns false for non-anniversary episode %s",
    (number) => {
      expect(isAnniversaryFolge(number)).toBe(false);
    },
  );
});
