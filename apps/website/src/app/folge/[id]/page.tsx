import type { Metadata, ResolvingMetadata } from "next";

import { type FolgeWithCommunityRating } from "@ddfdb/core";
import {
  buildOptimizationUrl,
  type ImageSize,
} from "@ddfdb/image-optimization";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";

import { SITE_URL } from "@/app/constants";
import { Folge } from "@/features/folgen-details/components/folge";
import { archivApi } from "@/server/archiv-api";
import {
  getFolgeByLegacyId,
  getFolgeWithCommunityRatingById,
} from "@/server/queries/folgen";
import { numericFolgeIdSchema } from "@/server/validators/folge-id";

const getCachedPageData = cache(async (id: string) => {
  if (/^[\da-f]{24}$/i.test(id)) {
    const legacyFolge = await getFolgeByLegacyId(id);
    if (!legacyFolge) {
      notFound();
    }
    permanentRedirect(`/folge/${legacyFolge.id.toString()}`);
  }

  const parsedId = numericFolgeIdSchema.safeParse(id);
  if (!parsedId.success) {
    notFound();
  }

  const folgeId = parsedId.data;

  const normalizedId = folgeId.toString();
  if (id !== normalizedId) {
    permanentRedirect(`/folge/${normalizedId}`);
  }

  const folge = await getFolgeWithCommunityRatingById(folgeId);
  if (folge === null) {
    notFound();
  }

  return folge;
});

interface Props {
  params: Promise<{ id: string }>;
}

export default async function FolgePage({ params }: Props) {
  const { id } = await params;

  const folge = await getCachedPageData(id);

  return <Folge folge={folge} />;
}

export async function generateMetadata(
  { params }: Props,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { id } = await params;

  const folge = await getCachedPageData(id);

  const title = getFolgenPageTitle(folge);

  const ogImageWidth: ImageSize = 640;
  const url = `${SITE_URL}/folge/${folge.id.toString()}`;
  const { openGraph } = await parent;

  return {
    alternates: {
      canonical: url,
    },
    description: folge.description,
    openGraph: {
      ...openGraph,
      description: folge.description ?? undefined,
      images: folge.cover
        ? {
            url: buildOptimizationUrl(folge.cover, ogImageWidth),
            width: ogImageWidth,
          }
        : undefined,
      title,
      url,
    },
    title,
  };
}

export async function generateStaticParams() {
  const folgen = await archivApi.getFolgen();

  return folgen.map(({ id }) => ({ id: String(id) }));
}

function getFolgenPageTitle(folge: FolgeWithCommunityRating) {
  return folge.number
    ? `Folge ${folge.number.toString()} ${folge.title}`
    : folge.title;
}
