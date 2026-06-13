import Anthropic from "@anthropic-ai/sdk";
import { env } from "@my-all-friends/env/server";

// 统一使用最新 Claude 模型
const MODEL = "claude-opus-4-8";
const MAX_TOKENS = 1024;

export interface SummaryResult {
	model: string;
	summary: string;
}

/** 基于视频语音转写文本生成内容总结（需求 2-5）。 */
export async function summarizeTranscript(
	transcript: string
): Promise<SummaryResult> {
	if (!env.ANTHROPIC_API_KEY) {
		throw new Error("未配置 ANTHROPIC_API_KEY，无法生成 AI 总结");
	}

	const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
	const message = await client.messages.create({
		model: MODEL,
		max_tokens: MAX_TOKENS,
		messages: [
			{
				role: "user",
				content: `请用简洁的中文总结以下视频语音转写内容的要点（分条列出）：\n\n${transcript}`,
			},
		],
	});

	const summary = message.content
		.filter((block): block is Anthropic.TextBlock => block.type === "text")
		.map((block) => block.text)
		.join("\n")
		.trim();

	return { summary, model: MODEL };
}
