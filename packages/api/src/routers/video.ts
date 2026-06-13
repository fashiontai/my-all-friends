import { db } from "@my-all-friends/db";
import { user } from "@my-all-friends/db/schema/auth";
import {
	videoSummary,
	videoTranscript,
} from "@my-all-friends/db/schema/comment";
import { video, videoViewer } from "@my-all-friends/db/schema/video";
import { env } from "@my-all-friends/env/server";
import { TRPCError } from "@trpc/server";
import {
	and,
	desc,
	eq,
	exists,
	ilike,
	lt,
	ne,
	or,
	type SQL,
} from "drizzle-orm";
import z from "zod";

import { protectedProcedure, router } from "../index";
import { transcribe } from "../services/asr";
import { awardPoints, POINTS } from "../services/points";
import { summarizeTranscript } from "../services/summarize";

const USER_SEARCH_LIMIT = 10;
const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 50;

/** 当前用户可见性条件：public / 自己的 / 在 restricted 名单内 */
export function visibleToUser(userId: string): SQL | undefined {
	return or(
		eq(video.visibility, "public"),
		eq(video.userId, userId),
		and(
			eq(video.visibility, "restricted"),
			exists(
				db
					.select({ one: videoViewer.id })
					.from(videoViewer)
					.where(
						and(
							eq(videoViewer.videoId, video.id),
							eq(videoViewer.viewerUserId, userId)
						)
					)
			)
		)
	);
}

/** filePath → 可访问 URL（简化存储经 /uploads 静态服务） */
function fileUrl(filePath: string): string {
	return `${env.BETTER_AUTH_URL}/uploads/${filePath}`;
}

/** 按文件路径判断用户是否可访问该视频（供静态文件鉴权用，避免绕过可见性） */
export async function canWatchVideoFile(
	userId: string,
	filePath: string
): Promise<boolean> {
	const [row] = await db
		.select({ id: video.id })
		.from(video)
		.where(and(eq(video.filePath, filePath), visibleToUser(userId)))
		.limit(1);
	return Boolean(row);
}

/** 校验当前用户对视频的观看权限，返回视频（含 filePath）；无权抛 FORBIDDEN */
export async function loadWatchableVideo(userId: string, videoId: string) {
	const [row] = await db
		.select({ id: video.id, filePath: video.filePath })
		.from(video)
		.where(and(eq(video.id, videoId), visibleToUser(userId)))
		.limit(1);
	if (!row) {
		throw new TRPCError({ code: "FORBIDDEN", message: "视频不存在或无权访问" });
	}
	return row;
}

const createVideoInput = z.object({
	title: z.string().min(1, "标题不能为空").max(200),
	description: z.string().max(2000).optional(),
	filePath: z.string().min(1, "缺少视频文件"),
	visibility: z.enum(["public", "restricted", "private"]),
	viewerUserIds: z.array(z.string()).optional(),
});

export const videoRouter = router({
	// 创建视频元数据（文件已先经 /upload 落地，传回 filePath）
	createVideo: protectedProcedure
		.input(createVideoInput)
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;

			const [created] = await db
				.insert(video)
				.values({
					userId,
					title: input.title,
					description: input.description,
					filePath: input.filePath,
					visibility: input.visibility,
				})
				.returning({ id: video.id });

			if (!created) {
				throw new TRPCError({
					code: "INTERNAL_SERVER_ERROR",
					message: "视频创建失败",
				});
			}

			// 指定人可见：写入可见名单（去重后的用户 id，排除作者本人）
			if (input.visibility === "restricted" && input.viewerUserIds?.length) {
				const uniqueIds = [...new Set(input.viewerUserIds)].filter(
					(id) => id !== userId
				);
				if (uniqueIds.length > 0) {
					await db.insert(videoViewer).values(
						uniqueIds.map((viewerUserId) => ({
							videoId: created.id,
							viewerUserId,
						}))
					);
				}
			}

			// 上传视频获积分（幂等：同一视频只加一次，见 profile feature）
			await awardPoints({
				userId,
				delta: POINTS.VIDEO_UPLOAD,
				reason: "video_upload",
				refId: created.id,
			});

			return { id: created.id };
		}),

	// 指定人可见时搜索用户（仅返回必要字段，不泄露邮箱/手机号）
	searchUsers: protectedProcedure
		.input(z.object({ keyword: z.string().min(1).max(100) }))
		.query(async ({ ctx, input }) => {
			const pattern = `%${input.keyword}%`;
			const users = await db
				.select({ id: user.id, name: user.name, image: user.image })
				.from(user)
				.where(
					and(
						ne(user.id, ctx.session.user.id),
						or(ilike(user.name, pattern), ilike(user.email, pattern))
					)
				)
				.limit(USER_SEARCH_LIMIT);
			return { users };
		}),

	// 视频列表：按当前用户可见性过滤 + createdAt 游标分页
	listVideos: protectedProcedure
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
		.query(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;
			const where = and(
				visibleToUser(userId),
				input.cursor ? lt(video.createdAt, new Date(input.cursor)) : undefined
			);

			const rows = await db
				.select({
					id: video.id,
					title: video.title,
					description: video.description,
					visibility: video.visibility,
					createdAt: video.createdAt,
					authorName: user.name,
					authorImage: user.image,
				})
				.from(video)
				.innerJoin(user, eq(user.id, video.userId))
				.where(where)
				.orderBy(desc(video.createdAt))
				.limit(input.limit + 1);

			const hasMore = rows.length > input.limit;
			const items = hasMore ? rows.slice(0, input.limit) : rows;
			const nextCursor = hasMore
				? items.at(-1)?.createdAt.toISOString()
				: undefined;
			return { items, nextCursor };
		}),

	// 视频详情/播放：二次权限校验；sources/lines 当前各一项（占位，预留多清晰度/多线路）
	getVideo: protectedProcedure
		.input(z.object({ id: z.string().uuid() }))
		.query(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;
			const [row] = await db
				.select({
					id: video.id,
					title: video.title,
					description: video.description,
					filePath: video.filePath,
					createdAt: video.createdAt,
					authorName: user.name,
					authorImage: user.image,
				})
				.from(video)
				.innerJoin(user, eq(user.id, video.userId))
				.where(and(eq(video.id, input.id), visibleToUser(userId)))
				.limit(1);

			if (!row) {
				throw new TRPCError({
					code: "FORBIDDEN",
					message: "视频不存在或无权访问",
				});
			}

			const { filePath, ...rest } = row;
			return {
				...rest,
				// TODO(转码): 接入多清晰度后由转码产物填充
				sources: [{ quality: "auto", url: fileUrl(filePath) }],
				// TODO(CDN): 接入多线路后按地区返回
				lines: [{ id: "default", label: "默认线路" }],
			};
		}),

	// 语音转写（需求 2-5 前置）：命中缓存直接返回，否则调用 ASR 并落库
	transcribe: protectedProcedure
		.input(z.object({ videoId: z.string().uuid() }))
		.mutation(async ({ ctx, input }) => {
			const watchable = await loadWatchableVideo(
				ctx.session.user.id,
				input.videoId
			);
			const [existing] = await db
				.select({ text: videoTranscript.text })
				.from(videoTranscript)
				.where(eq(videoTranscript.videoId, watchable.id))
				.limit(1);
			if (existing) {
				return { text: existing.text };
			}
			const text = await transcribe(watchable.filePath);
			await db.insert(videoTranscript).values({ videoId: watchable.id, text });
			return { text };
		}),

	// AI 总结（需求 2-5）：命中缓存直接返回；否则确保有 transcript 再调用 Claude
	summarize: protectedProcedure
		.input(z.object({ videoId: z.string().uuid() }))
		.mutation(async ({ ctx, input }) => {
			const watchable = await loadWatchableVideo(
				ctx.session.user.id,
				input.videoId
			);

			const [cached] = await db
				.select({ summary: videoSummary.summary, model: videoSummary.model })
				.from(videoSummary)
				.where(eq(videoSummary.videoId, watchable.id))
				.limit(1);
			if (cached) {
				return { ...cached, cached: true };
			}

			const [existingTranscript] = await db
				.select({ text: videoTranscript.text })
				.from(videoTranscript)
				.where(eq(videoTranscript.videoId, watchable.id))
				.limit(1);

			let transcriptText = existingTranscript?.text;
			if (!transcriptText) {
				transcriptText = await transcribe(watchable.filePath);
				await db
					.insert(videoTranscript)
					.values({ videoId: watchable.id, text: transcriptText });
			}

			const { summary, model } = await summarizeTranscript(transcriptText);
			await db
				.insert(videoSummary)
				.values({ videoId: watchable.id, summary, model });
			return { summary, model, cached: false };
		}),
});
