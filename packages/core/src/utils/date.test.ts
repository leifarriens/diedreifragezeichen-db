import { afterEach, describe, expect, it, vi } from "vitest";

import {
  DATE_FORMAT,
  formatDate,
  formatDuration,
  formatRelativeTime,
  getDateYear,
  isDateBefore,
  isDateInThePast,
} from "./date";

afterEach(() => {
  vi.useRealTimers();
});

describe("formatDate", () => {
  it("formats dates using the default German date format", () => {
    expect(DATE_FORMAT).toBe("DD.MM.YYYY");
    expect(formatDate("2024-02-03")).toBe("03.02.2024");
    expect(formatDate(new Date(2024, 1, 3))).toBe("03.02.2024");
  });

  it("accepts a custom format template", () => {
    expect(formatDate("2024-02-03", "YYYY/MM/DD")).toBe("2024/02/03");
  });
});

describe("formatDuration", () => {
  it.each([
    [0, "0 Minuten"],
    [30_000, "0 Minuten"],
    [60_000, "1 Minute"],
    [120_000, "2 Minuten"],
    [3_600_000, "1 Stunde"],
    [7_200_000, "2 Stunden"],
    [3_660_000, "1 Stunde 1 Minute"],
    [7_320_000, "2 Stunden 2 Minuten"],
  ])("formats %i milliseconds as %s", (duration, expected) => {
    expect(formatDuration(duration)).toBe(expected);
  });
});

describe("formatRelativeTime", () => {
  it("formats past and future dates in German relative to now", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2024-02-03T12:00:00"));

    expect(formatRelativeTime("2024-02-01T12:00:00")).toBe("vor 2 Tagen");
    expect(formatRelativeTime("2024-02-06T12:00:00")).toBe("in 3 Tagen");
  });
});

describe("getDateYear", () => {
  it("returns the year for date strings and Date objects", () => {
    expect(getDateYear("2024-02-03")).toBe(2024);
    expect(getDateYear(new Date(1999, 11, 31))).toBe(1999);
  });
});

describe("isDateBefore", () => {
  it("compares exact instants and excludes equal dates", () => {
    expect(isDateBefore("2024-02-03T11:59:59", "2024-02-03T12:00:00")).toBe(
      true,
    );
    expect(isDateBefore("2024-02-03T12:00:00", "2024-02-03T12:00:00")).toBe(
      false,
    );
    expect(isDateBefore("2024-02-04", "2024-02-03")).toBe(false);
  });
});

describe("isDateInThePast", () => {
  it("considers any time today and earlier dates to be in the past", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2024-02-03T12:00:00"));

    expect(isDateInThePast("2024-02-02T23:59:59")).toBe(true);
    expect(isDateInThePast("2024-02-03T23:59:59")).toBe(true);
    expect(isDateInThePast("2024-02-04T00:00:00")).toBe(false);
  });

  it("returns false for null, empty, and invalid dates", () => {
    expect(isDateInThePast(null)).toBe(false);
    expect(isDateInThePast("")).toBe(false);
    expect(isDateInThePast("not a date")).toBe(false);
  });
});
