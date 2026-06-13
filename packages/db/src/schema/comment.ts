import { relations } from "drizzle-orm";
import {
	type AnyPgColumn,
	index,
	pgTable,
	text,
	timestamp,
	uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { video } from "./video";

// 视频评论（parentId 自引用支持楼中楼回复，需求 2-4）
export const comment = pgTable(
	"comment",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		videoId: uuid("video_id")
			.notNull()
			.references(() => video.id, { onDelete: "cascade" }),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		content: text("content").notNull(),
		parentId: uuid("parent_id").references((): AnyPgColumn => comment.id, {
			onDelete: "cascade",
		}),
		createdAt: timestamp("created_at").defaultNow().notNull(),
	},
	(table) => [
		index("comment_videoId_idx").on(table.videoId),
		index("comment_parentId_idx").on(table.parentId),
	]
);

// 视频语音转写缓存（一视频一份，ASR 产物）
export const videoTranscript = pgTable("video_transcript", {
	videoId: uuid("video_id")
		.primaryKey()
		.references(() => video.id, { onDelete: "cascade" }),
	text: text("text").notNull(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
});

// AI 总结缓存（一视频一份，基于 transcript，需求 2-5）
export const videoSummary = pgTable("video_summary", {
	videoId: uuid("video_id")
		.primaryKey()
		.references(() => video.id, { onDelete: "cascade" }),
	summary: text("summary").notNull(),
	model: text("model").notNull(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const commentRelations = relations(comment, ({ one }) => ({
	video: one(video, {
		fields: [comment.videoId],
		references: [video.id],
	}),
	author: one(user, {
		fields: [comment.userId],
		references: [user.id],
	}),
	parent: one(comment, {
		fields: [comment.parentId],
		references: [comment.id],
	}),
}));
