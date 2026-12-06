import type { FolgeListItem } from "@ddfdb/client";

import { type FolgeWithCommunityRating, getReleaseYear } from "@ddfdb/core";
import { createSearchEngine, type SearchEngine } from "@ddfdb/core/search";

import { getFolgeListItems } from "@/server/queries/folgen";

import { FolgenCollection } from "./folgen-collection";

const SIGNIFICANT_ROLES = [
  "Skinny Norris",
  "Hugenay",
  "Morton",
  "Kelly",
  "Mr. Andrews",
  "Kommissar Reynolds",
  "Rubbish George",
  "Jelena Charkova",
  "Lys",
  "Mr. Shaw",
  "Mrs. Shaw",
  "Mrs. Andrews",
  "Clarissa Franklin",
  "Allie Jamison",
];

interface CollectionBaseProps {
  refFolge: FolgeListItem;
  searchEngine: SearchEngine<FolgeListItem>;
}

export async function FolgenCollections({
  folge,
}: {
  folge: FolgeWithCommunityRating;
}) {
  const folgen = await getFolgeListItems();

  const engine = await createSearchEngine(folgen);

  const folgenSignificantRoles = folge.voiceRoles.filter((v) =>
    SIGNIFICANT_ROLES.includes(v.role),
  );

  return (
    <>
      <FolgenCollectionCollection refFolge={folge} searchEngine={engine} />

      {folgenSignificantRoles.map(({ role }) => (
        <RoleCollection
          key={role}
          refFolge={folge}
          role={role}
          searchEngine={engine}
        />
      ))}

      <FolgenDecadeCollection refFolge={folge} searchEngine={engine} />
    </>
  );
}

/**
 * Filters out the reference Folge and limits to 4 items.
 */
function filterCollection(folgen: FolgeListItem[], refId: number) {
  return folgen.filter((f) => f.id !== refId).slice(0, 4);
}

async function FolgenCollectionCollection({
  refFolge,
  searchEngine,
}: CollectionBaseProps) {
  const collection = refFolge.collection;
  if (collection === "serie") {
    return null;
  }

  const { count, results } = await searchEngine.search({
    filters: { collections: [collection] },
  });
  const searchParams = new URLSearchParams();
  searchParams.set("collections", collection);

  return (
    <FolgenCollection
      folgen={filterCollection(results, refFolge.id)}
      showAllQuery={searchParams.toString()}
      title={
        <span className="text-neutral-200">
          Weitere{" "}
          <span className="font-bold text-white">
            {collection.charAt(0).toUpperCase() + collection.slice(1)}
          </span>
        </span>
      }
      totalFolgenCount={count}
    />
  );
}

async function FolgenDecadeCollection({
  refFolge,
  searchEngine,
}: CollectionBaseProps) {
  if (!refFolge.releaseDate) {
    return null;
  }

  const folgeYear = getReleaseYear(refFolge.releaseDate) / 10;
  const minYear = parseInt(String(folgeYear)) * 10;
  const maxYear = minYear + 9;

  const { count, results } = await searchEngine.search({
    filters: {
      yearRange: {
        max: maxYear,
        min: minYear,
      },
    },
    sort: { by: "releaseDate", order: "ASC" },
  });

  const searchParams = new URLSearchParams();
  searchParams.set("yearFrom", minYear.toString());
  searchParams.set("yearTo", maxYear.toString());

  return (
    <FolgenCollection
      folgen={filterCollection(results, refFolge.id)}
      showAllQuery={searchParams.toString()}
      title={
        <span className="text-neutral-200">
          Folgen aus den{" "}
          <span className="font-bold text-white">
            {String(minYear)}er Jahren
          </span>
        </span>
      }
      totalFolgenCount={count}
    />
  );
}

async function RoleCollection({
  refFolge,
  role,
  searchEngine,
}: CollectionBaseProps & { role: string }) {
  const { count, results } = await searchEngine.search({
    filters: { roles: [role] },
    sort: {
      by: "communityRating",
      order: "DESC",
    },
  });

  const searchParams = new URLSearchParams();
  searchParams.set("roles", role);
  searchParams.set("sort", "oldest");

  return (
    <FolgenCollection
      folgen={filterCollection(results, refFolge.id)}
      showAllQuery={searchParams.toString()}
      title={
        <span className="text-neutral-200">
          Folgen mit <span className="font-bold text-white">{role}</span>
        </span>
      }
      totalFolgenCount={count}
    />
  );
}
