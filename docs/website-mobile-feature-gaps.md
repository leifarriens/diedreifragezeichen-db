# Mobile episode discovery implementation plan

This plan replaces the initial website/mobile gap inventory with the agreed mobile scope. It is based on the implementations in `apps/website/src` and `apps/mobile/src`, plus the product decisions captured in review.

## Product decisions

- **Implement episode metadata discovery and related-Folge shelves on mobile.** The episode detail screen should help users discover related episodes and navigate from credits or a type shelf to matching archive results.
- **Postpone the general archive-filter UI expansion.** The mobile filter sheet currently offers only a year range. Do not attempt to port the website's complete set of type, speaker, role, author, and script-author controls as part of this work. Add only the archive navigation/filter handoff needed by the episode detail experience.
- **Do not add global quick search.** The archive tab's native search is sufficient for mobile.
- **Do not build shareable archive-search URLs.** Route parameters may be used internally to pass a selected facet to the archive, but share/copy/bookmark behavior is not a product requirement.
- **Do not add a profile overview.** The existing bookmarks, listened, and ratings tabs provide direct access to those collections.
- **Keep the mobile preferred-streaming-service behavior.** The single Play action is intentional; do not copy the website's per-episode list of provider links.

## Recommended architecture: route-param filter handoff, not a full URL-state rewrite

The existing mobile archive state is held by `ArchiveFilterProvider`, which uses the shared `useSearchState` hook. That hook already models types, roles, speakers, authors, script authors, text, year range, and sort, and `useSearch` already applies those criteria to the cached Folge list. The filter screen currently edits only the year range. The website serializes its complete archive state into the browser URL, but that behavior is not needed in the app.

Use Expo Router route params as a **one-time in-app navigation preset** from an episode detail to the archive. For example, a type shelf can navigate to the archive with a `type` facet; a role or speaker credit can navigate with the corresponding role or speaker facet. At the archive entry point, validate and normalize the params, reset stale search/filter criteria, apply the requested preset to the existing `ArchiveFilterProvider`, and consume or otherwise prevent reapplying the same preset when the screen rerenders. Keep the provider as the active source of truth after navigation.

This limited query-based handoff is a good fit because the user needs a reliable way to reach a filtered archive, while a full URL-backed state system would add synchronization, history, and share-link behavior that is explicitly out of scope. It also avoids implementing filter controls that are being postponed. The route-param adapter should be small and typed, and should not be coupled directly to UI components.

### Presets needed for this work

Support the archive facets that the episode detail experience can link to:

- `type`: a type shelf's “Alle anzeigen” action;
- `roles`: a role name from the episode's voice-role credits or a role-based related shelf;
- `speakers`: a speaker name from a voice-role credit;
- `authors` and `scriptAuthors`: book and script-author links, matching website behavior if those links are included in the mobile credits UI;
- `yearRange`: a decade shelf's “Alle anzeigen” action.

The filter sheet does not need new controls for these fields in this phase. The archive still needs a clear/reset path for an applied preset; update the existing reset action so it resets the complete `SearchState`, not only the year range. Avoid combining a new detail-link preset with unrelated criteria left over from an older archive search, since that can yield confusingly narrow or empty results.

## Implementation phases

### 1. Add episode detail metadata and credit navigation

Update `apps/mobile/src/features/folgen-details/components/folgen-details.tsx` to show the metadata available on the Folge model that the website already surfaces:

- formatted total duration when present;
- a type badge for specials and short stories, and the anniversary badge where applicable;
- actionable credit values that navigate to the archive with the matching role, speaker, book-author, or script-author preset.

Use small reusable components for badges and linked credits rather than embedding route-building and filter parsing throughout the detail screen. Keep absent metadata hidden and preserve the existing text presentation for all values. The mobile app already displays summary, voice roles, authors, dates, and ratings, so those do not need to be rebuilt.

### 2. Add related-Folge shelves to episode details

Implement the related sections currently produced by `apps/website/src/features/related-folgen/related-folgen-sections.tsx` and `related-folgen-section.tsx`:

- **Same type:** show for non-`serie` Folgen, matching the website's current behavior.
- **Significant recurring roles:** show a section for each matching role in the website's `SIGNIFICANT_ROLES` list. Extract that list to a shared module, or otherwise establish one source of truth, rather than letting the website and mobile lists drift.
- **Same decade:** show when the Folge has a release date, using its release decade.

For each section, exclude the current Folge, show up to four recommendations and the matching total count, and provide an “Alle anzeigen” action that invokes the route-param filter handoff from phase 1. Hide sections with no recommendations. Use a mobile-appropriate compact horizontal shelf or card layout that fits the existing detail scroll view and routes cards to the existing episode detail screen.

Use the existing mobile Folge query and shared local search engine (`useFolgenWithCommunityRating` / `useSearch`) where practical. The website also filters the in-memory catalog, so no new API or database capability appears necessary. Avoid rebuilding a separate search implementation or making one network request per shelf.

Before implementing role-shelf sort behavior, reconcile the website's current mismatch: the shelf query sorts by community rating descending, while its “Alle anzeigen” URL currently sets `sort=oldest`. Choose and test one intended behavior for both the preview and archive destination rather than reproducing the inconsistency.

### 3. Complete navigation behavior and regression coverage

Add focused tests for:

- parsing/normalizing route presets and clearing stale criteria;
- navigating from each shelf or credit to the archive with the expected facet active;
- “Alle anzeigen” destinations retaining the selected type, role, or decade;
- recommendations excluding the current episode, respecting the four-item limit, and hiding empty sections;
- optional metadata being omitted cleanly;
- existing archive text search, year filter, and sort continuing to work after a preset is applied or cleared.

Verify the mobile package with its lint and typecheck commands, plus targeted tests for the changed screens/components.

## Acceptance criteria

- An episode detail page shows its available duration and type/anniversary classification without blank placeholders when data is missing.
- Tapping a role, speaker, author, or script author reaches the archive with the matching result facet active.
- The detail page shows related type, significant-role, and decade shelves when applicable, excludes the current episode, and gives each shelf a working “Alle anzeigen” path.
- Entering the archive from a detail link does not retain unrelated prior filters; the user can clear the resulting preset with the reset action and continue using current search, year filtering, and sorting.
- No global quick search, profile overview, broad archive-filter UI, share-link feature, or per-episode streaming-provider picker is added as part of this work.
- No backend or database changes are made unless implementation uncovers a concrete missing data/API requirement.

## Deferred or intentionally out of scope

- Full mobile parity with the website's archive filter form, including its type/speaker/role/author/script-author controls.
- Global quick search/autocomplete.
- Shareable or bookmarkable archive-filter URLs.
- A profile dashboard with collection previews/counts.
- Per-episode selection among all available streaming providers.
- The initial audit also noted website-only account-detail fields and footer links such as the imprint and contribution repository. They are not prerequisites for this episode-discovery work and are not included in the implementation phases above.

## Code references

- Current mobile archive filter state: `apps/mobile/src/features/archive/context/archive-filter-provider.tsx`, `apps/mobile/src/features/archive/screens/archive-filter-screen.tsx`, and `apps/mobile/src/features/archive/screens/archive-screen.tsx`.
- Shared filter state/search: `packages/client/src/features/search/use-search-state.ts`, `packages/client/src/features/search/use-search.ts`, and `packages/core/src/search/search-engine.ts`.
- Website related shelves and their filter criteria: `apps/website/src/features/related-folgen/related-folgen-sections.tsx` and `apps/website/src/features/related-folgen/related-folgen-section.tsx`.
- Mobile episode detail and list routes: `apps/mobile/src/features/folgen-details/components/folgen-details.tsx`, `apps/mobile/src/features/folgen-details/screens/folgen-details-screen.tsx`, and `apps/mobile/src/app/(tabs)/(archiv)/`.
- Website detail metadata and linked credits: `apps/website/src/app/folge/[id]/page.tsx` and `apps/website/src/features/folgen-details/components/folgen-badge.tsx`.
