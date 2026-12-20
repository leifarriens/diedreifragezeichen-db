// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Select } from "./select";

afterEach(cleanup);

describe("Select", () => {
  it("opens the available options and selects a value", async () => {
    const onValueChange = vi.fn();
    render(
      <Select
        items={[
          { label: "Newest", value: "newest" },
          { label: "Oldest", value: "oldest" },
        ]}
        label="Sort episodes"
        onValueChange={onValueChange}
        placeholder="Choose an order"
      />,
    );

    const trigger = screen.getByRole("combobox", { name: "Sort episodes" });
    expect(trigger.textContent).toContain("Choose an order");
    fireEvent.click(trigger);

    const option = await screen.findByRole("option", { name: "Newest" });
    fireEvent.click(option);
    expect(trigger.textContent).toContain("Newest");
    expect(onValueChange.mock.calls[0]?.[0]).toBe("newest");
  });
});
