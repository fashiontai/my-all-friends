/**
 * 短信发送（开发期 Mock）。
 *
 * ⚠️ 本期为 Mock 实现：验证码仅打印到服务端控制台，不接真实短信通道。
 * 生产前替换 `deliver` 的实现为真实短信服务（阿里云 / 腾讯云 / Twilio 等），
 * 其余调用方（better-auth phoneNumber 插件的 sendOTP）无需改动。
 */

// 同一手机号最短发送间隔（防刷）：60s
const SEND_INTERVAL_MS = 60_000;
const lastSentAt = new Map<string, number>();

export class SmsRateLimitError extends Error {
	readonly retryAfterMs: number;

	constructor(retryAfterMs: number) {
		super("验证码发送过于频繁，请稍后再试");
		this.name = "SmsRateLimitError";
		this.retryAfterMs = retryAfterMs;
	}
}

function assertNotThrottled(phone: string): void {
	const now = Date.now();
	const last = lastSentAt.get(phone);
	if (last !== undefined && now - last < SEND_INTERVAL_MS) {
		throw new SmsRateLimitError(SEND_INTERVAL_MS - (now - last));
	}
	lastSentAt.set(phone, now);
}

// TODO(prod): 替换为真实短信服务商 SDK 调用。
function deliver(phone: string, message: string): void {
	console.log(`[MOCK SMS] -> ${phone}: ${message}`);
}

/** 发送验证码短信（带 60s 频控）。 */
export function sendSms(phone: string, code: string): void {
	assertNotThrottled(phone);
	deliver(phone, `您的验证码是 ${code}，5 分钟内有效。`);
}
