import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const harvests = sqliteTable("harvests", {
  id: text("id").primaryKey(),
  revision: integer("revision").notNull(),
  booking: text("booking").notNull(),
});
