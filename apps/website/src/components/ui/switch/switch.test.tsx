// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Switch } from "./switch";

afterEach(cleanup);

describe("Switch", () => {
  it("renders an accessible labeled switch and reports changes", () => {
    const onCheckedChange = vi.fn();
    render(<Switch label="Enable notifications" onCheckedChange={onCheckedChange} />);

    const control = screen.getByRole("switch", { name: "Enable notifications" });
    expect(control.getAttribute("aria-checked")).toBe("false");

    fireEvent.click(control);
    expect(onCheckedChange.mock.calls[0]?.[0]).toBe(true);
  });

  it("supports an initially enabled uncontrolled state", () => {
    render(<Switch defaultChecked label="Enabled" />);

    expect(screen.getByRole("switch", { name: "Enabled" }).getAttribute("aria-checked")).toBe("true");
  });
});
