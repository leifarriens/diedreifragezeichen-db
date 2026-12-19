// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { FolgenCover } from "./folgen-cover";

afterEach(cleanup);

describe("FolgenCover", () => {
  it("reveals a loaded cover when it enters view", async () => {
    const { rerender } = render(
      <FolgenCover coverUrl="https://example.com/cover.jpg" folgenTitle="Test" isInView={false} />,
    );
    const image = screen.getByAltText<HTMLImageElement>("Cover für Test");
    expect(image.style.visibility).toBe("hidden");
    expect(image.style.opacity).toBe("0");

    image.decode = () => Promise.resolve();
    fireEvent.load(image);
    await waitFor(() => { expect(image.style.visibility).toBe("visible"); });
    expect(image.style.opacity).toBe("0");

    rerender(<FolgenCover coverUrl="https://example.com/cover.jpg" folgenTitle="Test" isInView />);
    expect(image.style.opacity).toBe("1");
  });

  it("shows the title when both optimized and original images fail", () => {
    render(<FolgenCover coverUrl="https://example.com/cover.jpg" folgenTitle="Test" />);
    fireEvent.error(screen.getByAltText("Cover für Test"));
    expect(screen.getByAltText("Cover für Test")).toBeTruthy();
    fireEvent.error(screen.getByAltText("Cover für Test"));
    expect(screen.getByText("Test")).toBeTruthy();
  });
});
