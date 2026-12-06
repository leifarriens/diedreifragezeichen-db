import { index, pgTable, primaryKey } from "drizzle-orm/pg-core";

import { userId } from "./auth";
import { createdAt, folgeId } from "./shared";

export const listened = pgTable(
  "listened",
  {
    createdAt,
    folgeId,
    userId,
  },
  (table) => [
    primaryKey({
      columns: [table.userId, table.folgeId],
      name: "listened_user_id_folge_id_pk",
    }),
    index("listened_user_created_at_idx").on(table.userId, table.createdAt),
  ],
);
