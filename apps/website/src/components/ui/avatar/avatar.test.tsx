// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Avatar } from "./avatar";

afterEach(cleanup);

describe("Avatar", () => {
  it("shows the uppercase initials from a name", async () => {
    render(<Avatar name="  ada lovelace  " />);

    expect(await screen.findByText("AD")).toBeTruthy();
  });

  it("uses a question mark when the name is missing", async () => {
    render(<Avatar name={undefined} size="large" />);

    expect(await screen.findByText("?")).toBeTruthy();
  });
});
