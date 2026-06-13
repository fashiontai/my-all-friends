import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router";

import { authClient } from "@/lib/auth-client";

/**
 * 受保护路由守卫：未登录时重定向到登录页，并带上 `from` 参数以便登录后回跳。
 * 返回当前 session 与 pending 状态，供页面在加载态/已登录态下渲染。
 */
export function useRequireAuth() {
	const navigate = useNavigate();
	const location = useLocation();
	const { data: session, isPending } = authClient.useSession();

	useEffect(() => {
		if (isPending || session) {
			return;
		}
		const from = encodeURIComponent(`${location.pathname}${location.search}`);
		navigate(`/login?from=${from}`, { replace: true });
	}, [session, isPending, navigate, location.pathname, location.search]);

	return { session, isPending };
}
