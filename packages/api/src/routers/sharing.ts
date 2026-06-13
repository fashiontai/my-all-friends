import { db } from "@my-all-friends/db";
import { user } from "@my-all-friends/db/schema/auth";
import { post, share } from "@my-all-friends/db/schema/share";
import { env } from "@my-all-friends/env/server";
import { TRPCError } from "@trpc/server";
import { and, desc, eq, lt } from "drizzle-orm";
import z from "zod";

import { protectedProcedure, router } from "../index";
import { awardPoints, POINTS } from "../services/points";

const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 50;

export const sharingRouter = router({
	// 发布心得（图文，需求 4-1）
	create: protectedProcedure
		.input(
			z.object({
				title: z.string().min(1, "标题不能为空").max(200),
				content: z.string().min(1, "内容不能为空").max(10_000),
				imageUrl: z.string().max(500).optional(),
			})
		)
		.mutation(async ({ ctx, input }) => {
			const [created] = await db
				.insert(post)
				.values({
					userId: ctx.session.user.id,
					title: input.title,
					content: input.content,
					imageUrl: input.imageUrl,
				})
				.returning({ id: post.id });
			return { id: created?.id };
		}),

	// 心得列表（createdAt 游标分页）
	list: protectedProcedure
		.input(
			z.object({
				cursor: z.string().datetime().optional(),
				limit: z
					.number()
					.int()
					.min(1)
					.max(MAX_PAGE_SIZE)
					.default(DEFAULT_PAGE_SIZE),
			})
		)
		.query(async ({ input }) => {
			const rows = await db
				.select({
					id: post.id,
					title: post.title,
					content: post.content,
					imageUrl: post.imageUrl,
					createdAt: post.createdAt,
					authorName: user.name,
				})
				.from(post)
				.innerJoin(user, eq(user.id, post.userId))
				.where(
					input.cursor ? lt(post.createdAt, new Date(input.cursor)) : undefined
				)
				.orderBy(desc(post.createdAt))
				.limit(input.limit + 1);

			const hasMore = rows.length > input.limit;
			const items = hasMore ? rows.slice(0, input.limit) : rows;
			const nextCursor = hasMore
				? items.at(-1)?.createdAt.toISOString()
				: undefined;
			return { items, nextCursor };
		}),

	// 心得详情
	get: protectedProcedure
		.input(z.object({ id: z.string().uuid() }))
		.query(async ({ input }) => {
			const [row] = await db
				.select({
					id: post.id,
					title: post.title,
					content: post.content,
					imageUrl: post.imageUrl,
					createdAt: post.createdAt,
					authorName: user.name,
				})
				.from(post)
				.innerJoin(user, eq(user.id, post.userId))
				.where(eq(post.id, input.id))
				.limit(1);

			if (!row) {
				throw new TRPCError({ code: "NOT_FOUND", message: "心得不存在" });
			}
			return row;
		}),

	// 分享心得给他人（需求 4-2）：写分享记录 + 首次分享获积分（按 user+post 去重）
	share: protectedProcedure
		.input(z.object({ postId: z.string().uuid() }))
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;

			const [existing] = await db
				.select({ id: share.id })
				.from(share)
				.where(and(eq(share.userId, userId), eq(share.postId, input.postId)))
				.limit(1);

			// 仅首次分享该心得才记录 + 加分（去重防刷）
			let awarded = false;
			if (!existing) {
				await db.insert(share).values({ userId, postId: input.postId });
				awarded = await awardPoints({
					userId,
					delta: POINTS.SHARE,
					reason: "share",
					refId: `${userId}:${input.postId}`,
				});
			}

			const url = `${env.CORS_ORIGIN}/posts/${input.postId}`;
			return { url, awarded };
		}),
});
