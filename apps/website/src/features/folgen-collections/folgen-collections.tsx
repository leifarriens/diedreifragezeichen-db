import type { FolgeListItem, SearchableFolgeListItem } from "@ddfdb/client";

import { type FolgeWithCommunityRating } from "@ddfdb/core";
import {
  createFolgenRepository,
  createSearchEngine,
  type FolgenRepository,
} from "@ddfdb/core/search";
import { capitalize, getDateYear } from "@ddfdb/core/utils";

import { getSearchableFolgenListItems } from "@/server/queries/folgen";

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
  repo: FolgenRepository<SearchableFolgeListItem>;
}

export async function FolgenCollections({
  folge,
}: {
  folge: FolgeWithCommunityRating;
}) {
  const folgen = await getSearchableFolgenListItems();

  const engine = await createSearchEngine(folgen);
  const repo = createFolgenRepository(engine);

  const folgeSignificantRoles = folge.voiceRoles.filter((v) =>
    SIGNIFICANT_ROLES.includes(v.role),
  );

  return (
    <>
      <FolgenCollectionCollection refFolge={folge} repo={repo} />

      {folgeSignificantRoles.map(({ role }) => (
        <RoleCollection key={role} refFolge={folge} repo={repo} role={role} />
      ))}

      <FolgenDecadeCollection refFolge={folge} repo={repo} />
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
  repo,
}: CollectionBaseProps) {
  const type = refFolge.type;
  if (type === "serie") {
    return null;
  }

  const { count, results } = await repo.getFolgenByType(type);
  const searchParams = new URLSearchParams();
  searchParams.set("type", type);

  return (
    <FolgenCollection
      folgen={filterCollection(results, refFolge.id)}
      showAllQuery={searchParams.toString()}
      title={
        <span className="text-neutral-200">
          Weitere{" "}
          <span className="font-bold text-white">{capitalize(type)}</span>
        </span>
      }
      totalFolgenCount={count}
    />
  );
}

async function FolgenDecadeCollection({ refFolge, repo }: CollectionBaseProps) {
  if (!refFolge.releaseDate) {
    return null;
  }

  const folgeYear = getDateYear(refFolge.releaseDate) / 10;
  const minYear = parseInt(String(folgeYear)) * 10;
  const maxYear = minYear + 9;

  const { count, results } = await repo.getFolgenInYearRange(minYear, maxYear);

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
  repo,
  role,
}: CollectionBaseProps & { role: string }) {
  const { count, results } = await repo.getFolgenWithRole(role);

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
