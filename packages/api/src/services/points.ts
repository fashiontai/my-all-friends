import { db } from "@my-all-friends/db";
import { user } from "@my-all-friends/db/schema/auth";
import { pointsLog } from "@my-all-friends/db/schema/points";
import { and, eq, sql } from "drizzle-orm";

// 积分规则（可调常量）
export const POINTS = {
	VIDEO_UPLOAD: 10,
	SHARE: 5,
} as const;

// 活跃度等级阈值（按累计积分推导）
const LEVEL_ACTIVE_THRESHOLD = 50;
const LEVEL_SENIOR_THRESHOLD = 200;

export type ActivityLevel = "新手" | "活跃" | "资深";

export function activityLevel(points: number): ActivityLevel {
	if (points >= LEVEL_SENIOR_THRESHOLD) {
		return "资深";
	}
	if (points >= LEVEL_ACTIVE_THRESHOLD) {
		return "活跃";
	}
	return "新手";
}

interface AwardPointsInput {
	delta: number;
	reason: string;
	/** 业务事件 id，用于幂等去重（同一 reason+refId 只加一次） */
	refId?: string;
	userId: string;
}

/**
 * 发放积分（事务 + 幂等）。返回是否实际发放（重复事件返回 false）。
 * 幂等由 points_log 的 unique(reason, ref_id) 兜底。
 */
export function awardPoints(input: AwardPointsInput): Promise<boolean> {
	return db.transaction(async (tx) => {
		if (input.refId) {
			const [existing] = await tx
				.select({ id: pointsLog.id })
				.from(pointsLog)
				.where(
					and(
						eq(pointsLog.reason, input.reason),
						eq(pointsLog.refId, input.refId)
					)
				)
				.limit(1);
			if (existing) {
				return false;
			}
		}

		await tx.insert(pointsLog).values({
			userId: input.userId,
			delta: input.delta,
			reason: input.reason,
			refId: input.refId,
		});
		await tx
			.update(user)
			.set({ points: sql`${user.points} + ${input.delta}` })
			.where(eq(user.id, input.userId));
		return true;
	});
}
