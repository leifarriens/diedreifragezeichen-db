// @vitest-environment jsdom

import type { FolgeListItemWithUserData } from "@ddfdb/client";

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FolgenCard } from "./folgen-card";

const { useIntersectionObserver } = vi.hoisted(() => ({
  useIntersectionObserver: vi.fn(() => false),
}));
vi.mock("../hooks/use-intersection-observer", () => ({ useIntersectionObserver }));
vi.mock("./folgen-cover", () => ({
  FolgenCover: ({ isInView }: { isInView: boolean }) => (
    <div data-in-view={String(isInView)} data-testid="cover">Cover</div>
  ),
}));
vi.mock("@/features/bookmarks/folgen-bookmark-button", () => ({ FolgenBookmarkButton: () => null }));
vi.mock("@/features/listened/folgen-listened-button", () => ({ FolgenListenedButton: () => null }));
vi.mock("./folgen-artwork-background", () => ({
  FolgenArtworkBackground: ({
    className,
    imageUrl,
    loading,
  }: {
    className: string;
    imageUrl: string;
    loading: string;
  }) => (
    <div
      className={className}
      data-loading={loading}
      data-testid="background"
      data-url={imageUrl}
    />
  ),
}));
vi.mock("@/features/ratings/components/folgen-rating-display", () => ({
  FolgenRatingDisplay: () => null,
}));

const folge: FolgeListItemWithUserData = {
  artwork: "https://example.com/artwork.jpg",
  authors: [],
  bookmarkedAt: null,
  communityRating: null,
  cover: "https://example.com/cover.jpg",
  hasListened: false,
  id: 1,
  isBookmarked: false,
  listenedAt: null,
  number: 1,
  releaseDate: null,
  title: "Folge 1",
  type: "serie",
  userRating: null,
  userRatingUpdatedAt: null,
};

class TestPointerEvent extends MouseEvent {
  readonly pointerType: string;

  constructor(type: string, init?: PointerEventInit) {
    super(type, init);
    this.pointerType = init?.pointerType ?? "";
  }
}

beforeEach(() => {
  useIntersectionObserver.mockReturnValue(false);
  vi.stubGlobal("PointerEvent", TestPointerEvent);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("FolgenCard cover visibility", () => {
  it("keeps eager covers in view regardless of observer state", () => {
    render(<FolgenCard coverLoading="eager" folge={folge} />);
    expect(screen.getByTestId("cover").getAttribute("data-in-view")).toBe("true");
  });

  it("passes the observer state to lazy covers", () => {
    const { rerender } = render(<FolgenCard coverLoading="lazy" folge={folge} />);
    expect(screen.getByTestId("cover").getAttribute("data-in-view")).toBe("false");
    useIntersectionObserver.mockReturnValue(true);
    rerender(<FolgenCard coverLoading="lazy" folge={{ ...folge }} />);
    expect(screen.getByTestId("cover").getAttribute("data-in-view")).toBe("true");
  });
});

describe("FolgenCard background", () => {
  it("renders the background and keeps it mounted after mouse entry", () => {
    render(<FolgenCard coverLoading="lazy" folge={folge} />);
    const card = screen.getByRole("article");
    const background = screen.getByTestId("background");
    expect(background.getAttribute("data-url")).toBe(folge.artwork);
    expect(background.classList.contains("object-cover")).toBe(true);

    fireEvent.pointerOver(card, { pointerType: "mouse" });
    expect(screen.getByTestId("background")).toBe(background);

    fireEvent.pointerOut(card, { pointerType: "mouse" });
    expect(screen.getByTestId("background")).toBe(background);
  });

  it("keeps the background mounted on touch pointer entry", () => {
    render(<FolgenCard coverLoading="lazy" folge={folge} />);
    const background = screen.getByTestId("background");

    fireEvent.pointerOver(screen.getByRole("article"), {
      pointerType: "touch",
    });
    expect(screen.getByTestId("background")).toBe(background);
  });

  it("loads the cover as a fallback on keyboard focus", () => {
    render(
      <FolgenCard coverLoading="lazy" folge={{ ...folge, artwork: null }} />,
    );
    fireEvent.focusIn(screen.getByRole("link", { name: "Folge: Folge 1" }));
    const background = screen.getByTestId("background");
    expect(background.getAttribute("data-url")).toBe(folge.cover);
    expect(background.parentElement?.className).toContain(
      "group-focus-within:opacity-100",
    );
  });

  it("does not render a background image when no image is available", () => {
    render(
      <FolgenCard
        coverLoading="lazy"
        folge={{ ...folge, artwork: null, cover: null }}
      />,
    );
    fireEvent.pointerOver(screen.getByRole("article"), {
      pointerType: "mouse",
    });
    expect(screen.queryByTestId("background")).toBeNull();
  });
});
