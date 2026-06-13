import { db } from "@my-all-friends/db";
import { user } from "@my-all-friends/db/schema/auth";
import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import z from "zod";

import { protectedProcedure, router } from "../index";
import { activityLevel } from "../services/points";

export const profileRouter = router({
	// 修改头像 / 昵称（仅当前用户）
	update: protectedProcedure
		.input(
			z.object({
				name: z.string().min(2, "昵称至少 2 个字符").max(50).optional(),
				image: z.string().max(500).optional(),
			})
		)
		.mutation(async ({ ctx, input }) => {
			if (input.name === undefined && input.image === undefined) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "没有要更新的字段",
				});
			}
			await db
				.update(user)
				.set({
					...(input.name === undefined ? {} : { name: input.name }),
					...(input.image === undefined ? {} : { image: input.image }),
				})
				.where(eq(user.id, ctx.session.user.id));
			return { ok: true };
		}),

	// 当前用户资料 + 积分 + 活跃度（活跃度由积分实时推导）
	me: protectedProcedure.query(async ({ ctx }) => {
		const [row] = await db
			.select({
				name: user.name,
				image: user.image,
				points: user.points,
			})
			.from(user)
			.where(eq(user.id, ctx.session.user.id))
			.limit(1);

		if (!row) {
			throw new TRPCError({ code: "NOT_FOUND", message: "用户不存在" });
		}

		return { ...row, level: activityLevel(row.points) };
	}),
});
