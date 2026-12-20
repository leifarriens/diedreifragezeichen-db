import type { Folge } from "@ddfdb/archiv/contracts";

import { STREAMING_SERVICES, type StreamingService } from "@ddfdb/core";
import { beforeEach, expect, it, vi } from "vitest";

import { FolgenPlayButton } from "./folgen-play-button";

const { settings } = vi.hoisted(() => {
  const settings: {
    hasHydrated: boolean;
    streamingService: null | StreamingService;
  } = {
    hasHydrated: true,
    streamingService: "spotify",
  };
  return { settings };
});

vi.mock("expo-router", () => ({ Link: "Link" }));
vi.mock("react-native", () => ({ View: "View" }));
vi.mock("@/components/ui/button", () => ({ UIButton: "UIButton" }));
vi.mock("@/features/settings/hooks/use-user-settings-store", () => ({
  useUserSettingsStore: (selector: (state: typeof settings) => unknown) =>
    selector(settings),
}));

const streaming = Object.fromEntries(
  Object.keys(STREAMING_SERVICES).map((service) => [
    service,
    {
      id: `${service}-id`,
      link: `https://example.com/${service}`,
    },
  ]),
) as Record<
  StreamingService,
  NonNullable<Folge["streaming"][StreamingService]>
>;

const streamingServices = Object.keys(
  STREAMING_SERVICES,
) as StreamingService[];

beforeEach(() => {
  settings.hasHydrated = true;
  settings.streamingService = "spotify";
});

it.each(streamingServices)("uses the selected %s streaming link", (service) => {
  settings.streamingService = service;
  const button = FolgenPlayButton({ streaming });
  expect(button).toMatchObject({
    props: {
      asChild: true,
      children: {
        props: {
          accessibilityLabel: `Auf ${STREAMING_SERVICES[service]} Abspielen`,
          label: "Play",
        },
      },
      href: streaming[service].link,
    },
  });
});

it("uses a descriptive accessibility label for the selected service", () => {
  expect(FolgenPlayButton({ streaming })).toMatchObject({
    props: {
      children: {
        props: { accessibilityLabel: "Auf Spotify Abspielen" },
      },
    },
  });
});

it("hides the button until settings have hydrated", () => {
  settings.hasHydrated = false;
  expect(FolgenPlayButton({ streaming })).toMatchObject({ type: "View" });
});

it("hides the button when no streaming service is selected", () => {
  settings.streamingService = null;
  expect(FolgenPlayButton({ streaming })).toMatchObject({ type: "View" });
});

it("does not fall back to Spotify when the selected service has no link", () => {
  settings.streamingService = "deezer";
  expect(
    FolgenPlayButton({ streaming: { spotify: streaming.spotify } }),
  ).toMatchObject({
    type: "View",
  });
});

it("hides the button for an empty link", () => {
  expect(
    FolgenPlayButton({
      streaming: { spotify: { id: "spotify-id", link: "" } },
    }),
  ).toMatchObject({
    type: "View",
  });
});

it("uses a changed streaming-service preference", () => {
  expect(FolgenPlayButton({ streaming })).toMatchObject({
    props: { href: streaming.spotify.link },
  });
  settings.streamingService = "appleMusic";
  expect(FolgenPlayButton({ streaming })).toMatchObject({
    props: { href: streaming.appleMusic.link },
  });
});
