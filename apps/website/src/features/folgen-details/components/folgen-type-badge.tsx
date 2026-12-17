import type { Folge } from "@ddfdb/archiv/contracts";

import { isAnniversaryFolge } from "@ddfdb/core";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";

interface FolgenBadgeProps {
  folge: Pick<Folge, "number" | "type">;
}

export function FolgenTypeBadge({ folge }: FolgenBadgeProps) {
  const searchParams = new URLSearchParams();

  if (isAnniversaryFolge(folge.number)) {
    return (
      <Badge className="mt-2 bg-yellow-600 md:mt-4" label="Jubiläumsfolge" />
    );
  }

  if (folge.type === "specials") {
    searchParams.set("type", "specials");

    return (
      <Link href={`/?${searchParams.toString()}`}>
        <Badge className="mt-2 bg-[#93c31b] md:mt-4" label="Special" />
      </Link>
    );
  }

  if (folge.type === "kurzgeschichten") {
    searchParams.set("type", "kurzgeschichten");

    return (
      <Link href={`/?${searchParams.toString()}`}>
        <Badge className="mt-2 bg-blue-600 md:mt-4" label="Kurzgeschichte" />
      </Link>
    );
  }

  return null;
}
