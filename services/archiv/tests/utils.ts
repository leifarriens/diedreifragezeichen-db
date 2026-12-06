import { expect } from "@playwright/test";

export function expectJSON(response: { headers(): Record<string, string> }) {
  expect(response.headers()["content-type"]).toMatch(
    /^application\/json(?:;|$)/,
  );
}
