import type { FolgeWithCommunityRating } from "@ddfdb/core";

import { createSearchEngine, type SearchEngine } from "@ddfdb/core/search";

import { getAllFolgenWithCommunityRatings } from "@/server/queries/folgen";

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
];

interface CollectionBaseProps {
  refFolge: FolgeWithCommunityRating;
  searchEngine: SearchEngine<FolgeWithCommunityRating>;
}

export async function FolgenCollections({
  folge,
}: {
  folge: FolgeWithCommunityRating;
}) {
  const folgen = await getAllFolgenWithCommunityRatings();

  const engine = await createSearchEngine(folgen);

  const folgenSignificantRoles = folge.voiceRoles.filter((v) =>
    SIGNIFICANT_ROLES.includes(v.role),
  );

  return (
    <>
      <FolgenSpecialsCollection refFolge={folge} searchEngine={engine} />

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
function filterCollection(folgen: FolgeWithCommunityRating[], refId: number) {
  return folgen.filter((f) => f.id !== refId).slice(0, 4);
}

async function FolgenDecadeCollection({
  refFolge,
  searchEngine,
}: CollectionBaseProps) {
  if (!refFolge.releaseDate) {
    return null;
  }

  const folgeYear = new Date(refFolge.releaseDate).getFullYear() / 10;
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

async function FolgenSpecialsCollection({
  refFolge,
  searchEngine,
}: CollectionBaseProps) {
  if (refFolge.collection !== "specials") {
    return null;
  }

  const { count, results } = await searchEngine.search({
    filters: { collections: ["specials"] },
  });

  const searchParams = new URLSearchParams();
  searchParams.set("collections", "specials");

  return (
    <FolgenCollection
      folgen={filterCollection(results, refFolge.id)}
      showAllQuery={searchParams.toString()}
      title={
        <span className="text-neutral-200">
          Weitere <span className="font-bold text-white">Specials</span>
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
