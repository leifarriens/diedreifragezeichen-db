// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FolgenArtworkBackground } from "./folgen-artwork-background";

vi.mock("@/components/ui/optimized-image", () => ({
  OptimizedImage: (props: { loading?: string }) => (
    <div data-loading={props.loading ?? "omitted"} data-testid="background" />
  ),
}));

afterEach(cleanup);

describe("FolgenArtworkBackground", () => {
  it('defaults the image loading prop to "lazy"', () => {
    render(
      <FolgenArtworkBackground imageUrl="https://example.com/artwork.jpg" />,
    );

    expect(screen.getByTestId("background").getAttribute("data-loading")).toBe(
      "lazy",
    );
  });
});
