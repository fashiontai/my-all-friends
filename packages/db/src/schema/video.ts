import { relations } from "drizzle-orm";
import {
	index,
	pgEnum,
	pgTable,
	text,
	timestamp,
	unique,
	uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";

// 可见性：全部可见 / 指定人可见 / 仅自己（需求 2-2）
export const videoVisibility = pgEnum("video_visibility", [
	"public",
	"restricted",
	"private",
]);

export const video = pgTable(
	"video",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		title: text("title").notNull(),
		description: text("description"),
		filePath: text("file_path").notNull(),
		visibility: videoVisibility("visibility").default("private").notNull(),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => /* @__PURE__ */ new Date())
			.notNull(),
	},
	(table) => [index("video_userId_idx").on(table.userId)]
);

// 指定人可见名单（visibility = 'restricted' 时生效）
export const videoViewer = pgTable(
	"video_viewer",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		videoId: uuid("video_id")
			.notNull()
			.references(() => video.id, { onDelete: "cascade" }),
		viewerUserId: text("viewer_user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
	},
	(table) => [
		unique("video_viewer_unique").on(table.videoId, table.viewerUserId),
		index("video_viewer_videoId_idx").on(table.videoId),
	]
);

export const videoRelations = relations(video, ({ one, many }) => ({
	author: one(user, {
		fields: [video.userId],
		references: [user.id],
	}),
	viewers: many(videoViewer),
}));

export const videoViewerRelations = relations(videoViewer, ({ one }) => ({
	video: one(video, {
		fields: [videoViewer.videoId],
		references: [video.id],
	}),
	viewer: one(user, {
		fields: [videoViewer.viewerUserId],
		references: [user.id],
	}),
}));
