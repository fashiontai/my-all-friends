import { createDb } from "@my-all-friends/db";
// biome-ignore lint/performance/noNamespaceImport: better-auth drizzleAdapter 需要整个 schema 命名空间
import * as schema from "@my-all-friends/db/schema/auth";
import { env } from "@my-all-friends/env/server";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { phoneNumber } from "better-auth/plugins";

import { sendSms } from "./sms";

// 验证码长度与有效期（需求 1-3/1-4：5 分钟过期）
const OTP_LENGTH = 6;
const OTP_EXPIRES_IN_SECONDS = 300;

export function createAuth() {
	const db = createDb();

	return betterAuth({
		database: drizzleAdapter(db, {
			provider: "pg",

			schema,
		}),
		trustedOrigins: [env.CORS_ORIGIN],
		emailAndPassword: {
			enabled: true,
		},
		secret: env.BETTER_AUTH_SECRET,
		baseURL: env.BETTER_AUTH_URL,
		advanced: {
			defaultCookieAttributes: {
				sameSite: "none",
				secure: true,
				httpOnly: true,
			},
		},
		plugins: [
			phoneNumber({
				otpLength: OTP_LENGTH,
				expiresIn: OTP_EXPIRES_IN_SECONDS,
				// 发送登录/验证用验证码。Mock 通道见 ./sms。
				sendOTP: ({ phoneNumber: phone, code }) => {
					sendSms(phone, code);
				},
				// 发送找回密码验证码（需求 1-3），与登录验证码同一 Mock 通道。
				sendPasswordResetOTP: ({ phoneNumber: phone, code }) => {
					sendSms(phone, code);
				},
				// 验证手机号即可登录；首次验证时自动建号（手机号场景无邮箱）。
				signUpOnVerification: {
					getTempEmail: (phone) => `${phone}@phone.local`,
					getTempName: (phone) => phone,
				},
			}),
		],
	});
}

export const auth = createAuth();
