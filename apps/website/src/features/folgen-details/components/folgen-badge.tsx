import { type FolgeWithCommunityRating, isAnniversaryFolge } from "@ddfdb/core";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";

interface FolgenBadgeProps {
  folge: FolgeWithCommunityRating;
}

export function FolgenBadge({ folge }: FolgenBadgeProps) {
  const searchParams = new URLSearchParams();

  if (isAnniversaryFolge(folge.number)) {
    return (
      <Badge className="mt-2 bg-yellow-600 md:mt-4" label="Jubiläumsfolge" />
    );
  }

  if (folge.collection === "specials") {
    searchParams.set("collections", "specials");

    return (
      <Link href={`/?${searchParams.toString()}`}>
        <Badge className="mt-2 bg-[#93c31b] md:mt-4" label="Special" />
      </Link>
    );
  }

  if (folge.collection === "kurzgeschichten") {
    searchParams.set("collections", "kurzgeschichten");

    return (
      <Link href={`/?${searchParams.toString()}`}>
        <Badge className="mt-2 bg-blue-600 md:mt-4" label="Kurzgeschichte" />
      </Link>
    );
  }

  return null;
}
