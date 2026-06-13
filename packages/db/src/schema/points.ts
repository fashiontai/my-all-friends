import { relations } from "drizzle-orm";
import {
	index,
	integer,
	pgTable,
	text,
	timestamp,
	unique,
	uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";

// 积分明细（来源可追溯）。unique(reason, ref_id) 保证同一业务事件只加一次分
export const pointsLog = pgTable(
	"points_log",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		delta: integer("delta").notNull(),
		reason: text("reason").notNull(),
		refId: text("ref_id"),
		createdAt: timestamp("created_at").defaultNow().notNull(),
	},
	(table) => [
		unique("points_log_reason_ref_unique").on(table.reason, table.refId),
		index("points_log_userId_idx").on(table.userId),
	]
);

export const pointsLogRelations = relations(pointsLog, ({ one }) => ({
	user: one(user, {
		fields: [pointsLog.userId],
		references: [user.id],
	}),
}));
