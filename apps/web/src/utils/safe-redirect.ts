const DEFAULT_REDIRECT = "/dashboard";

/**
 * 防开放重定向：仅接受站内绝对路径（以单个 `/` 开头），
 * 拒绝 `//host`、`https://...` 等可跳转到外站的值，回退到默认路径。
 */
export function safeRedirect(
	to: string | null | undefined,
	fallback: string = DEFAULT_REDIRECT
): string {
	if (!to?.startsWith("/") || to.startsWith("//")) {
		return fallback;
	}
	return to;
}
