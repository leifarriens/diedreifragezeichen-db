// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Badge } from "./badge";

afterEach(cleanup);

describe("Badge", () => {
  it("renders its label and forwards span props", () => {
    render(
      <Badge className="custom-badge" data-testid="status-badge" label="New" />,
    );

    const badge = screen.getByTestId("status-badge");
    expect(badge.tagName).toBe("SPAN");
    expect(badge.textContent).toBe("New");
    expect(badge.classList.contains("custom-badge")).toBe(true);
  });
});
