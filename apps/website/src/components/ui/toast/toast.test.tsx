// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ToastProvider, useToast } from "./toast";

function ToastTrigger({ customType = false }: { customType?: boolean }) {
  const toast = useToast();

  return (
    <button
      onClick={() =>
        toast.add({
          description: "Your changes are stored.",
          title: customType ? "Custom" : "Saved",
          type: customType ? ("custom" as never) : "success",
        })
      }
      type="button"
    >
      Show toast
    </button>
  );
}

afterEach(cleanup);

describe("ToastProvider", () => {
  it("displays and dismisses a toast added through the hook", async () => {
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Show toast" }));

    expect(await screen.findByText("Saved")).toBeTruthy();
    expect(screen.getByText("Your changes are stored.")).toBeTruthy();

    const toast = screen.getByRole("dialog", { name: "Saved" });
    const closeButton = toast.querySelector("button");
    expect(closeButton).not.toBeNull();
    if (closeButton) fireEvent.click(closeButton);
    expect(screen.queryByText("Saved")).toBeNull();
  });

  it("uses the default style for an unrecognized toast type", async () => {
    render(
      <ToastProvider>
        <ToastTrigger customType />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Show toast" }));
    const toast = await screen.findByRole("dialog", { name: "Custom" });

    expect(toast.className).toContain("bg-ddf-blue-950/60");
    expect(toast.className).not.toContain("bg-green-500/60");
  });
});
