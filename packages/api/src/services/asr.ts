/**
 * ASR 语音转写（需求 2-5 前置）。
 *
 * 决策：AI 总结基于「语音转写文本」生成（见 specs/PLAN.md）。
 * TODO(provider): 选定并接入 ASR 服务商（阿里云 / 腾讯云 / Whisper 等），
 * 读取 `join(env.UPLOAD_DIR, filePath)` 的音轨转文字。当前未接入，调用即抛错。
 */
export function transcribe(filePath: string): Promise<string> {
	return Promise.reject(
		new Error(
			`ASR 服务尚未接入，无法转写 ${filePath}。请在 packages/api/src/services/asr.ts 接入服务商。`
		)
	);
}
