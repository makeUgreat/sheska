import { pgTable, text, timestamp } from 'drizzle-orm/pg-core';

export const memos = pgTable('memos', {
  id: text('id').primaryKey(),
  body: text('body').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export type MemoRow = typeof memos.$inferSelect;
export type MemoInsert = typeof memos.$inferInsert;
