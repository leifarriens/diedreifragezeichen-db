import { describe, expect, it } from "vitest";

import { capitalize } from "./str";

describe("capitalize", () => {
  it("capitalizes first letter", () => {
    expect(capitalize("hello")).toBe("Hello");
  });

  it("returns empty for empty string", () => {
    expect(capitalize("")).toBe("");
  });

  it("doesn't change first letter if already capital", () => {
    expect(capitalize("Hello")).toBe("Hello");
  });

  it("capitalized singe chars", () => {
    expect(capitalize("a")).toBe("A");
  });
});
