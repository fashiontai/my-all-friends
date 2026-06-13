import { serveStatic } from "@hono/node-server/serve-static";
import { trpcServer } from "@hono/trpc-server";
import { createContext } from "@my-all-friends/api/context";
import { appRouter } from "@my-all-friends/api/routers/index";
import { canWatchVideoFile } from "@my-all-friends/api/routers/video";
import { auth } from "@my-all-friends/auth";
import { env } from "@my-all-friends/env/server";
import { type Context, Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";

import { saveImageFile, saveVideoFile } from "./upload";

const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_BAD_REQUEST = 400;
const UPLOADS_PREFIX = /^\/uploads\//;

const app = new Hono();

app.use(logger());
app.use(
	"/*",
	cors({
		origin: env.CORS_ORIGIN,
		allowMethods: ["GET", "POST", "OPTIONS"],
		allowHeaders: ["Content-Type", "Authorization"],
		credentials: true,
	})
);

app.on(["POST", "GET"], "/api/auth/*", (c) => auth.handler(c.req.raw));

// 视频文件鉴权：视频字节也必须遵守可见性（否则拿到 /uploads URL 即可绕过权限）。
// 图片（头像 / 心得配图）属公开内容，不拦截。
app.use("/uploads/videos/*", async (c, next) => {
	const session = await auth.api.getSession({ headers: c.req.raw.headers });
	if (!session) {
		return c.json({ error: "需要登录" }, HTTP_UNAUTHORIZED);
	}
	const filePath = c.req.path.replace(UPLOADS_PREFIX, "");
	const allowed = await canWatchVideoFile(session.user.id, filePath);
	if (!allowed) {
		return c.json({ error: "无权访问" }, HTTP_FORBIDDEN);
	}
	await next();
});

// 静态服务已上传的文件（简化存储）。生产应改为对象存储 + 签名 URL。
app.use(
	"/uploads/*",
	serveStatic({
		root: `./${env.UPLOAD_DIR}`,
		rewriteRequestPath: (p) => p.replace(UPLOADS_PREFIX, ""),
	})
);

// 文件上传（multipart）。仅登录用户；类型/大小校验在 saver 内。
type FileSaver = (file: File) => Promise<{ filePath: string; url: string }>;

function uploadHandler(saver: FileSaver) {
	return async (c: Context) => {
		const session = await auth.api.getSession({ headers: c.req.raw.headers });
		if (!session) {
			return c.json({ error: "需要登录" }, HTTP_UNAUTHORIZED);
		}
		const body = await c.req.parseBody();
		const file = body.file;
		if (!(file instanceof File)) {
			return c.json({ error: "缺少文件" }, HTTP_BAD_REQUEST);
		}
		try {
			return c.json(await saver(file));
		} catch (error) {
			return c.json(
				{ error: error instanceof Error ? error.message : "上传失败" },
				HTTP_BAD_REQUEST
			);
		}
	};
}

app.post("/upload", uploadHandler(saveVideoFile));
app.post("/upload-image", uploadHandler(saveImageFile));

app.use(
	"/trpc/*",
	trpcServer({
		router: appRouter,
		createContext: (_opts, context) => createContext({ context }),
	})
);

app.get("/", (c) => c.text("OK"));

import { serve } from "@hono/node-server";

serve(
	{
		fetch: app.fetch,
		port: 3000,
	},
	(info) => {
		console.log(`Server is running on http://localhost:${info.port}`);
	}
);
