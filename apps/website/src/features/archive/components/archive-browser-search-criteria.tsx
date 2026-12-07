import type { SearchOptions } from "@ddfdb/archiv/contracts";
import type { SearchSort, SearchState } from "@ddfdb/client";

import { l } from "@ddfdb/core/labels";
import { capitalize } from "@ddfdb/core/utils";

import { Combobox, type ComboboxItem } from "@/components/ui/combobox/combobox";
import { Select } from "@/components/ui/select/select";
import { ToggleGroup } from "@/components/ui/toggle-group/toggle-group";

import styles from "./archive-browser.module.css";
import { YearRangeInput } from "./year-range-input";

interface ArchiveBrowserSearchCriteriaProps {
  availableOptions: SearchOptions;
  currentYear: number;
  onChange: (updates: Partial<SearchState>) => void;
  state: SearchState;
}

export function ArchiveBrowserSearchCriteria({
  availableOptions,
  currentYear,
  onChange,
  state,
}: ArchiveBrowserSearchCriteriaProps) {
  const speakerOptions = toComboboxItems(availableOptions.speakers);
  const roleOptions = toComboboxItems(availableOptions.roles);
  const authorOptions = toComboboxItems(availableOptions.authors);
  const scriptAuthorOptions = toComboboxItems(availableOptions.scriptAuthors);
  const collectionOptions = availableOptions.collections.map((value) => ({
    label: capitalize(value),
    value,
  }));

  return (
    <>
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-[auto_minmax(260px,1fr)_260px] lg:items-center">
        <ToggleGroup
          aria-label={l.ARCHIVE.SORTING.LABEL}
          className="md: w-full sm:w-auto"
          label="Sortieren nach"
          onValueChange={(sort) => {
            onChange({ sort });
          }}
          options={sortOptions}
          value={state.sort}
        />

        <YearRangeInput
          currentYear={currentYear}
          onChange={(yearRange) => {
            onChange({ yearRange });
          }}
          yearRange={state.yearRange}
        />

        <div className={styles.collection}>
          <Select
            items={collectionOptions}
            label="Kollektion"
            multiple
            onValueChange={(collections) => {
              onChange({ collections });
            }}
            placeholder="z.B. Specials"
            value={collectionOptions
              .filter((item) => state.collections.includes(item.value))
              .map((item) => item.value)}
          />
        </div>
      </div>

      <div className={styles.additional}>
        <Combobox
          items={speakerOptions}
          label="Sprechrollen"
          multiple
          onValueChange={(items) => {
            onChange({ speakers: items.map((item) => item.value) });
          }}
          placeholder="z.B. Dorette Hugo"
          value={speakerOptions.filter((item) =>
            state.speakers.includes(item.value),
          )}
        />
        <Combobox
          items={roleOptions}
          label="Rollen"
          multiple
          onValueChange={(items) => {
            onChange({ roles: items.map((item) => item.value) });
          }}
          placeholder="z.B. Hugenay"
          value={roleOptions.filter((item) => state.roles.includes(item.value))}
        />
        <Combobox
          items={authorOptions}
          label="Buch von"
          multiple
          onValueChange={(items) => {
            onChange({ authors: items.map((item) => item.value) });
          }}
          placeholder="z.B. André Marx"
          value={authorOptions.filter((item) =>
            state.authors.includes(item.value),
          )}
        />
        <Combobox
          items={scriptAuthorOptions}
          label="Drehbuch von"
          multiple
          onValueChange={(items) => {
            onChange({ scriptAuthors: items.map((item) => item.value) });
          }}
          placeholder="z.B. André Minninger"
          value={scriptAuthorOptions.filter((item) =>
            state.scriptAuthors.includes(item.value),
          )}
        />
      </div>
    </>
  );
}

function toComboboxItems<T extends string>(values: T[]): ComboboxItem<T>[] {
  return values.map((value) => ({ label: value, value }));
}

const sortOptions: { label: string; value: SearchSort }[] = [
  {
    label: l.ARCHIVE.SORTING.NEWEST_FIRST,
    value: "newest",
  },
  {
    label: l.ARCHIVE.SORTING.OLDEST_FIRST,
    value: "oldest",
  },
  {
    label: l.ARCHIVE.SORTING.HIGHEST_RATED_FIRST,
    value: "rating",
  },
];
