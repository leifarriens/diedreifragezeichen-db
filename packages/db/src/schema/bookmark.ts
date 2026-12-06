import { index, pgTable, primaryKey } from "drizzle-orm/pg-core";

import { userId } from "./auth";
import { createdAt, folgeId } from "./shared";

export const bookmark = pgTable(
  "bookmark",
  {
    createdAt,
    folgeId,
    userId,
  },
  (table) => [
    primaryKey({
      columns: [table.userId, table.folgeId],
      name: "bookmark_user_id_folge_id_pk",
    }),
    index("bookmark_user_created_at_idx").on(table.userId, table.createdAt),
  ],
);
