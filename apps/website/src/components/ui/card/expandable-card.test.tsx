// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ExpandableCard } from "./expandable-card";

let contentHeight = 180;

beforeEach(() => {
  contentHeight = 180;
  vi.stubGlobal(
    "ResizeObserver",
    class ResizeObserverMock {
      constructor(private readonly callback: ResizeObserverCallback) {}
      disconnect() {
        return undefined;
      }
      observe() {
        this.callback([], this);
      }
      unobserve() {
        return undefined;
      }
    },
  );
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      const height = this.classList.contains("flow-root") ? contentHeight : 80;
      return { bottom: height, height, left: 0, right: 100, toJSON: () => ({}), top: 0, width: 100, x: 0, y: 0 };
    },
  );
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
    configurable: true,
    get() {
      return contentHeight;
    },
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(HTMLElement.prototype, "scrollHeight");
});

describe("ExpandableCard", () => {
  it("expands and collapses content that exceeds its initial height", async () => {
    render(<ExpandableCard initialHeight={80}>Long description</ExpandableCard>);

    const toggle = await screen.findByRole("button", { name: "Mehr anzeigen" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Weniger anzeigen" }).getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Weniger anzeigen" }));
    expect(screen.getByRole("button", { name: "Mehr anzeigen" }).getAttribute("aria-expanded")).toBe("false");
  });

  it("animates between measured heights when reduced motion is not preferred", async () => {
    let animationFrame: FrameRequestCallback | undefined;
    const cancelAnimationFrameMock = vi.fn();
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      animationFrame = callback;
      return 7;
    });
    vi.stubGlobal("cancelAnimationFrame", cancelAnimationFrameMock);

    const { unmount } = render(
      <ExpandableCard initialHeight={80}>Long description</ExpandableCard>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Mehr anzeigen" }));

    const collapseButton = screen.getByRole("button", {
      name: "Weniger anzeigen",
    });
    const panelId = collapseButton.getAttribute("aria-controls");
    const panel = panelId ? document.getElementById(panelId) : null;
    expect(panel?.style.height).toBe("180px");

    fireEvent.click(collapseButton);
    expect(panel?.style.height).toBe("80px");
    expect(animationFrame).toBeTypeOf("function");
    act(() => animationFrame?.(0));

    fireEvent.click(screen.getByRole("button", { name: "Mehr anzeigen" }));
    fireEvent.click(screen.getByRole("button", { name: "Weniger anzeigen" }));
    fireEvent.click(screen.getByRole("button", { name: "Mehr anzeigen" }));
    expect(cancelAnimationFrameMock).toHaveBeenCalledWith(7);
    unmount();
    expect(cancelAnimationFrameMock).toHaveBeenCalledTimes(2);
  });

  it("settles the expanded height after the height transition", async () => {
    render(<ExpandableCard initialHeight={80}>Long description</ExpandableCard>);

    fireEvent.click(await screen.findByRole("button", { name: "Mehr anzeigen" }));
    const panelId = screen
      .getByRole("button", { name: "Weniger anzeigen" })
      .getAttribute("aria-controls");
    const panel = panelId ? document.getElementById(panelId) : null;
    expect(panel).not.toBeNull();
    if (!panel) throw new Error("Expanded panel was not rendered");

    fireEvent.transitionEnd(panel, { propertyName: "height" });
    expect(panel.getAttribute("style")).toContain("height: auto");
  });

  it("does not show an expand control when content fits", async () => {
    contentHeight = 40;
    render(<ExpandableCard initialHeight={80}>Short description</ExpandableCard>);

    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Mehr anzeigen" })).toBeNull();
    });
  });
});
