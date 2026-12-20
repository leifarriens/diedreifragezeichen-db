import type { FolgeListItem } from "@ddfdb/client";
import type { WithUserData } from "@ddfdb/core";
import type { FolgeType } from "@ddfdb/core/search";

import { formatDate } from "@ddfdb/core/utils";
import Link from "next/link";
import { memo, useRef } from "react";

import { HoverCard } from "@/components/ui/card/hover-card";
import { FolgenBookmarkButton } from "@/features/bookmarks/folgen-bookmark-button";
import { FolgenListenedButton } from "@/features/listened/folgen-listened-button";
import { FolgenRatingDisplay } from "@/features/ratings/components/folgen-rating-display";

import { useIntersectionObserver } from "../hooks/use-intersection-observer";
import { FolgenArtworkBackground } from "./folgen-artwork-background";
import { FolgenCover, type FolgenCoverProps } from "./folgen-cover";

export interface FolgenCardProps {
  coverLoading: FolgenCoverProps["loading"];
  folge: WithUserData<FolgeListItem>;
}

export const FolgenCard = memo(function FolgenGridItem({
  coverLoading,
  folge,
}: FolgenCardProps) {
  const ref = useRef<HTMLElement>(null);
  const isInView = useIntersectionObserver(ref);

  const {
    artwork,
    communityRating,
    cover,
    coverPlaceholder,
    hasListened,
    id,
    isBookmarked,
    releaseDate,
    title,
    userRating,
  } = folge;

  const href = `/folge/${id.toString()}`;
  const ariaLabel = `${getFolgeTypeLabel(folge.type)} ${title}`;
  const backgroundImageUrl = coverPlaceholder ?? artwork ?? cover;

  return (
    <HoverCard
      backgroundImage={
        backgroundImageUrl && (
          <FolgenArtworkBackground
            className="aspect-square w-full object-cover"
            fetchPriority="low"
            imageUrl={backgroundImageUrl}
          />
        )
      }
      ref={ref}
    >
      <Link
        aria-label={ariaLabel}
        href={href}
        prefetch={false} // Prevent unnecessary auto prefetching on grid views
      >
        <FolgenCover
          className="aspect-square rounded-xl group-hover:rounded-b-none"
          coverUrl={cover}
          folgenTitle={title}
          isInView={coverLoading === "lazy" ? isInView : true}
          loading={coverLoading}
        />
      </Link>

      <div className="flex items-center justify-between px-3 py-2 text-sm">
        <div>
          <FolgenRatingDisplay
            className="h-5"
            folgenTitle={title}
            type="community"
            value={communityRating?.score ?? null}
          />

          {releaseDate && (
            <div className="text-xs font-extralight text-neutral-200">
              {formatDate(releaseDate)}
            </div>
          )}
        </div>

        {isInView && (
          <div className="flex items-center gap-0.5">
            {userRating !== null && (
              <FolgenRatingDisplay
                folgenTitle={title}
                type="user"
                value={userRating}
              />
            )}

            <FolgenBookmarkButton
              folgeId={id}
              folgeTitle={title}
              isBookmarked={isBookmarked}
              size={24}
            />

            <FolgenListenedButton
              folgeId={id}
              folgeTitle={title}
              hasListened={hasListened}
              size={24}
            />
          </div>
        )}
      </div>
    </HoverCard>
  );
});

function getFolgeTypeLabel(folgeType: FolgeType) {
  switch (folgeType) {
    case "kurzgeschichten":
      return "Kurzgeschichte:";
    case "specials":
      return "Special:";
    default:
      return "Folge:";
  }
}
