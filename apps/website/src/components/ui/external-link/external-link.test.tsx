// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ExternalLink } from "./external-link";

afterEach(cleanup);

describe("ExternalLink", () => {
  it("opens the destination safely in a new tab", () => {
    render(
      <ExternalLink
        ariaLabel="Project website"
        href="https://example.com"
        title="Visit"
      >
        Website
      </ExternalLink>,
    );

    const link = screen.getByRole("link", { name: "Project website" });
    expect(link.getAttribute("href")).toBe("https://example.com");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link.getAttribute("title")).toBe("Visit");
  });
});
