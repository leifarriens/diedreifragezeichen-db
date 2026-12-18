// @vitest-environment jsdom

import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Breadcrumb } from "./breadcrumb";

afterEach(cleanup);

describe("Breadcrumb", () => {
  it("renders non-current items as links in an accessible breadcrumb nav", () => {
    render(
      <Breadcrumb
        items={[
          { href: "/", label: "Home" },
          { href: "/archive", label: "Archive" },
          { current: true, href: "/archive/episode", label: "Episode" },
        ]}
      />,
    );

    const navigation = screen.getByRole("navigation", { name: "Breadcrumb" });
    const list = within(navigation).getByRole("list");
    const links = within(list).getAllByRole("link");

    expect(links).toHaveLength(2);
    expect(links[0]?.getAttribute("href")).toBe("/");
    expect(links[0]?.textContent).toBe("Home");
    expect(links[1]?.getAttribute("href")).toBe("/archive");
    expect(links[1]?.textContent).toBe("Archive");

    const currentItem = within(list).getByText("Episode").closest("li");
    expect(currentItem?.getAttribute("aria-current")).toBe("page");
    expect(currentItem?.querySelector("a")).toBeNull();
  });

  it("renders separators only between items and includes list positions", () => {
    render(
      <Breadcrumb
        items={[
          { href: "/", label: "Home" },
          { current: true, href: "/archive", label: "Archive" },
        ]}
      />,
    );

    const navigation = screen.getByRole("navigation", { name: "Breadcrumb" });
    const list = within(navigation).getByRole("list");
    const separators = within(list).getAllByRole("listitem", { hidden: true });

    expect(
      separators.filter((item) => item.getAttribute("aria-hidden") === "true"),
    ).toHaveLength(1);
    expect(list.querySelectorAll('[itemprop="position"]')).toHaveLength(2);
    expect(
      list.querySelector('[itemprop="position"][content="1"]'),
    ).toBeTruthy();
    expect(
      list.querySelector('[itemprop="position"][content="2"]'),
    ).toBeTruthy();
  });
});
