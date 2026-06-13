import { db } from "@my-all-friends/db";
import { user } from "@my-all-friends/db/schema/auth";
import { comment } from "@my-all-friends/db/schema/comment";
import { TRPCError } from "@trpc/server";
import { and, asc, eq } from "drizzle-orm";
import z from "zod";

import { protectedProcedure, router } from "../index";
import { loadWatchableVideo } from "./video";

export const commentRouter = router({
	// 发表评论 / 回复（parentId 存在即为回复）。仅有权观看该视频者可评论。
	create: protectedProcedure
		.input(
			z.object({
				videoId: z.string().uuid(),
				content: z.string().min(1, "评论内容不能为空").max(1000),
				parentId: z.string().uuid().optional(),
			})
		)
		.mutation(async ({ ctx, input }) => {
			await loadWatchableVideo(ctx.session.user.id, input.videoId);

			// 回复必须挂在同一视频下的父评论
			if (input.parentId) {
				const [parent] = await db
					.select({ id: comment.id })
					.from(comment)
					.where(
						and(
							eq(comment.id, input.parentId),
							eq(comment.videoId, input.videoId)
						)
					)
					.limit(1);
				if (!parent) {
					throw new TRPCError({ code: "BAD_REQUEST", message: "父评论不存在" });
				}
			}

			const [created] = await db
				.insert(comment)
				.values({
					videoId: input.videoId,
					userId: ctx.session.user.id,
					content: input.content,
					parentId: input.parentId,
				})
				.returning({ id: comment.id });

			return { id: created?.id };
		}),

	// 列出某视频全部评论（前端按 parentId 组装楼中楼）
	list: protectedProcedure
		.input(z.object({ videoId: z.string().uuid() }))
		.query(async ({ ctx, input }) => {
			await loadWatchableVideo(ctx.session.user.id, input.videoId);

			const items = await db
				.select({
					id: comment.id,
					content: comment.content,
					parentId: comment.parentId,
					createdAt: comment.createdAt,
					authorName: user.name,
					authorImage: user.image,
				})
				.from(comment)
				.innerJoin(user, eq(user.id, comment.userId))
				.where(eq(comment.videoId, input.videoId))
				.orderBy(asc(comment.createdAt));

			return { items };
		}),
});
