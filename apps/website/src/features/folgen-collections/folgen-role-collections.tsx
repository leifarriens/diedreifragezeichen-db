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

interface RoleCollectionProps {
  refFolgeId: number;
  role: string;
  searchEngine: SearchEngine<FolgeWithCommunityRating>;
}

export async function FolgenRoleCollections({
  folge,
}: {
  folge: FolgeWithCommunityRating;
}) {
  const folgen = await getAllFolgenWithCommunityRatings();

  const engine = await createSearchEngine(folgen);

  const folgenSignificantRoles = folge.voiceRoles.filter((v) =>
    SIGNIFICANT_ROLES.includes(v.role),
  );

  return folgenSignificantRoles.map(({ role }) => (
    <RoleCollection
      key={role}
      refFolgeId={folge.id}
      role={role}
      searchEngine={engine}
    />
  ));
}

async function RoleCollection({
  refFolgeId,
  role,
  searchEngine,
}: RoleCollectionProps) {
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
      folgen={results.filter((f) => f.id !== refFolgeId).slice(0, 4)}
      showAllQuery={searchParams.toString()}
      title={`Weitere Folgen mit ${role}`}
      totalFolgenCount={count}
    />
  );
}
