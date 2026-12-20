// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Wrapper } from "./wrapper";

afterEach(cleanup);

describe("Wrapper", () => {
  it("renders its children and forwards div props", () => {
    render(
      <Wrapper className="custom-wrapper" data-testid="wrapper">
        Page content
      </Wrapper>,
    );

    const wrapper = screen.getByTestId("wrapper");
    expect(wrapper.textContent).toBe("Page content");
    expect(wrapper.classList.contains("custom-wrapper")).toBe(true);
  });
});
