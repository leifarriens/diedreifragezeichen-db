// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Card } from "./card";
import { HoverCard } from "./hover-card";

afterEach(cleanup);

describe("Card", () => {
  it("renders children and forwards native div props", () => {
    render(
      <Card className="custom-card" data-testid="card">
        Card content
      </Card>,
    );

    const card = screen.getByTestId("card");
    expect(card.textContent).toBe("Card content");
    expect(card.classList.contains("custom-card")).toBe(true);
  });
});

describe("HoverCard", () => {
  it("renders children and optional background content", () => {
    render(
      <HoverCard aria-label="Episode card" backgroundImage={<span aria-label="Artwork" role="img" />}>
        Episode details
      </HoverCard>,
    );

    expect(screen.getByRole("article", { name: "Episode card" }).textContent).toContain(
      "Episode details",
    );
    expect(screen.getByRole("img", { name: "Artwork" })).toBeTruthy();
  });

  it("supports cards without a background image", () => {
    render(<HoverCard>Plain card</HoverCard>);

    expect(screen.getByRole("article").textContent).toContain("Plain card");
  });
});
