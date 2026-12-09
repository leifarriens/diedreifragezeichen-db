"use client";

import type { SearchOptions } from "@ddfdb/archiv/contracts";

import { type FolgeListItem, useSearch } from "@ddfdb/client";

import { Wrapper } from "@/components/ui/wrapper";
import { FolgenGrid } from "@/features/folgen/components/folgen-grid";
import { useHydrateFolgenWithUserData } from "@/features/folgen/use-hydrate-folgen-with-user-data";

import { useArchiveSearchState } from "../context/archive-search-state-provider";
import { ArchiveBrowserSearchCriteria } from "./archive-browser-search-criteria";

interface ArchiveBrowserProps {
  availableOptions: SearchOptions;
  folgen: FolgeListItem[];
}

export function ArchiveBrowser({
  availableOptions,
  folgen,
}: ArchiveBrowserProps) {
  const {
    currentYear,
    isEmptySearchState,
    resetState,
    searchCriteria,
    state,
    updateState,
  } = useArchiveSearchState();

  const searchQuery = useSearch(folgen, searchCriteria);

  const hydratedFolgen = useHydrateFolgenWithUserData(
    searchQuery.data?.results ?? folgen,
  );

  const displayedFolgen = hydratedFolgen;

  const includeSpecials =
    state.collections.length === 0 || state.collections.includes("specials");

  return (
    <Wrapper>
      <h1 className="mb-6 text-3xl font-semibold">Archiv</h1>

      <section
        aria-label="Archivfilter"
        className="mb-8 space-y-3 lg:space-y-8"
      >
        <ArchiveBrowserSearchCriteria
          availableOptions={availableOptions}
          currentYear={currentYear}
          onChange={updateState}
          state={state}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p aria-live="polite" className="text-sm text-slate-300">
            <span className="font-semibold text-white">
              {displayedFolgen.length}
            </span>{" "}
            {displayedFolgen.length === 1 ? "Folge" : "Folgen"}
            {includeSpecials && (
              <span className="text-slate-400"> inklusive Specials</span>
            )}
          </p>
          {!isEmptySearchState && (
            <button
              className="cursor-pointer text-sm font-medium text-sky-300 transition hover:text-sky-200"
              onClick={() => {
                resetState();
              }}
              type="button"
            >
              Suche zurücksetzen
            </button>
          )}
        </div>
      </section>

      <FolgenGrid
        emptyMessage={{
          description: "Ändere deine Suche oder passe die Filter an.",
          title: "Keine Folgen gefunden",
        }}
        folgen={displayedFolgen}
      />
    </Wrapper>
  );
}
