import type { Folge } from "@ddfdb/archiv/contracts";
import type { ComponentType } from "react";

import { STREAMING_SERVICES, type StreamingService } from "@ddfdb/core";

import {
  AmazonMusicIcon,
  AppleMusicIcon,
  BookBeatIcon,
  DeezerIcon,
  SpotifyIcon,
  type StreamingIconProps,
  YoutubeMusicIcon,
} from "@/components/icons/streaming-icons";
import { ExternalLink } from "@/components/ui/external-link";

const STREAMING_SERVICE_ICONS: Record<
  StreamingService,
  ComponentType<StreamingIconProps>
> = {
  amazonMusic: AmazonMusicIcon,
  appleMusic: AppleMusicIcon,
  bookbeat: BookBeatIcon,
  deezer: DeezerIcon,
  spotify: SpotifyIcon,
  youtubeMusic: YoutubeMusicIcon,
};

interface FolgeStreamingLinksProps {
  streaming: Folge["streaming"];
}

export function FolgeStreamingLinks({ streaming }: FolgeStreamingLinksProps) {
  return Object.entries(streaming)
    .filter(([key]) => Object.hasOwn(STREAMING_SERVICES, key))
    .map(([key, { link }]) => {
      const label = STREAMING_SERVICES[key as StreamingService];
      const Icon = STREAMING_SERVICE_ICONS[key as StreamingService];
      const ariaLabel = `Öffnet ${label} in einem neuen Tab`;

      return (
        <ExternalLink
          ariaLabel={ariaLabel}
          className="inline-flex items-center justify-center rounded-md text-neutral-200 transition-colors hover:text-white"
          href={link}
          key={key}
          title={label}
        >
          <Icon aria-hidden="true" className="size-8 shrink-0 fill-current" />
        </ExternalLink>
      );
    });
}
