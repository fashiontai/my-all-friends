import { relations } from "drizzle-orm";
import {
	index,
	pgTable,
	text,
	timestamp,
	unique,
	uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { video } from "./video";

// 心得（图文，需求 4-1）
export const post = pgTable(
	"post",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		title: text("title").notNull(),
		content: text("content").notNull(),
		imageUrl: text("image_url"),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => /* @__PURE__ */ new Date())
			.notNull(),
	},
	(table) => [index("post_userId_idx").on(table.userId)]
);

// 分享记录（需求 4-2）。unique(user_id, post_id) 作为分享获积分的去重维度
export const share = pgTable(
	"share",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		postId: uuid("post_id").references(() => post.id, { onDelete: "cascade" }),
		videoId: uuid("video_id").references(() => video.id, {
			onDelete: "cascade",
		}),
		createdAt: timestamp("created_at").defaultNow().notNull(),
	},
	(table) => [
		unique("share_user_post_unique").on(table.userId, table.postId),
		index("share_userId_idx").on(table.userId),
	]
);

export const postRelations = relations(post, ({ one }) => ({
	author: one(user, {
		fields: [post.userId],
		references: [user.id],
	}),
}));

export const shareRelations = relations(share, ({ one }) => ({
	user: one(user, {
		fields: [share.userId],
		references: [user.id],
	}),
	post: one(post, {
		fields: [share.postId],
		references: [post.id],
	}),
}));
