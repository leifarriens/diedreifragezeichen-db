import { l } from "@ddfdb/core/labels";

import { ArrowCounterClockwise } from "@/components/icons";

export function ResetFilterButton({ onPress }: { onPress: () => void }) {
  return (
    <button
      className="flex cursor-pointer items-center gap-1 text-sm font-medium text-sky-300 transition hover:text-sky-200"
      onClick={onPress}
      type="button"
    >
      <ArrowCounterClockwise /> {l.ARCHIVE.FILTER_RESET}
    </button>
  );
}
