# 开发踩坑与决策记录

## 2026-06-14 — auth-account / 整体

- **脚手架已覆盖大量认证基建**：Better-T-Stack 已生成 `auth-client.ts`、`sign-in-form.tsx`、`sign-up-form.tsx`、`login.tsx`、`user-menu.tsx`（含登出）、`dashboard.tsx`。`packages/auth` 已启用 emailAndPassword，`packages/api` 已有 `protectedProcedure`。后续 feature 应先读现有代码再动手，避免重复造轮子。
- **开放重定向防护**：登录后 `from` 回跳参数必须校验为站内绝对路径（以单 `/` 开头、拒绝 `//host` 与 `http(s)://`），否则可被构造成跳转外站。已抽到 `apps/web/src/utils/safe-redirect.ts`，所有「登录后回跳」场景统一复用。
- **可复用受保护路由守卫**：`apps/web/src/lib/use-require-auth.ts`，返回 `{ session, isPending }` 并在未登录时 `navigate('/login?from=...', { replace:true })`。新页面需要鉴权时直接用它，不要再在每个页面内联写重定向（dashboard 已改用）。
- **Ultracite/Biome 用 Tab 缩进 + JSX 属性排序 + 强制 optional chaining**：新文件写完务必 `pnpm dlx ultracite fix`；有「Unsafe fix」（如 optional chain）不会自动改，需手动改（例：`!(to && to.startsWith)` → `!to?.startsWith`）。
- **环境阻塞（待用户/环境就绪）**：运行期 e2e、DB migration（`db:push` 需 PostgreSQL + `apps/server/.env` 的 `DATABASE_URL`）、真实短信、ASR、Claude API Key 等在对应 feature 会触发暂停。auth-account 仅做静态验证（typecheck+lint 通过）。

## 2026-06-14 — 仓库健康（非本任务引入，待处理）

- Codex review 指出脚手架引入的 `packages/api/package.json` 把 `vitest` 写成了硬编码版本，项目约定共享依赖应进 `pnpm-workspace.yaml` catalog 并用 `"catalog:"` 引用。属脚手架遗留，未在 auth-account 内改动（避免牵动依赖），留待数据库/后端 feature 顺手收敛。

## 2026-06-14 — auth-phone

- **better-auth 1.6.11 phoneNumber 插件已原生支持手机号找回密码**（从 node_modules 静态确认）：端点 `/phone-number/request-password-reset`、`/phone-number/reset-password`，客户端方法 `authClient.phoneNumber.requestPasswordReset({ phoneNumber })`、`resetPassword({ otp, phoneNumber, newPassword })`、`sendOtp({ phoneNumber })`、`verify({ phoneNumber, code })`。无需自写重置 procedure。
- **关键坑：登录验证码与找回密码验证码是两个独立 sender 回调**——必须同时配置 `sendOTP` 和 `sendPasswordResetOTP`，否则「找回密码」发不出验证码。两者都走 `packages/auth/src/sms.ts` 的 Mock。
- `signUpOnVerification.getTempEmail/getTempName`：手机号无邮箱，首次验证自动建号需提供临时 email（`{phone}@phone.local`）。
- **频控**：在 `sms.ts` 内用内存 Map 做同号 60s 节流（多实例部署会失效，生产需移到 Redis）；前端发码按钮另做 60s 倒计时。
- **lint 坑**：`packages/auth/index.ts` 的 `import * as schema`（drizzleAdapter 必需）触发 `noNamespaceImport`，加 `biome-ignore` 放行；类中不允许 parameter property（`constructor(public readonly x)`）与 `public` 修饰符，改成显式字段赋值。
- 手机号字段 + `points` 字段都加在 `schema/auth.ts` 的 `user` 表（points 服务于 profile feature，合并到一处建表）。

## 2026-06-14 — video-upload / video-playback / video-comment

- **简化存储**：文件经 `apps/server` 的 `/upload`（Hono multipart）落地到 `env.UPLOAD_DIR`（默认 `uploads/`，按 `videos/`、`images/` 分子目录），经 `serveStatic` 在 `/uploads/*` 暴露。`videos.file_path` 存相对路径，URL 由 `BETTER_AUTH_URL + /uploads/ + filePath` 拼。生产换对象存储时只改 `apps/server/src/upload.ts` 与 `fileUrl()`。
- **可见性过滤集中在 `visibleToUser(userId)`（packages/api/src/routers/video.ts，已 export）**：`public OR 自己的 OR (restricted AND exists video_viewer)`。列表/详情/评论/转写/总结全部复用它 + `loadWatchableVideo()`，禁止各处重写权限，防越权。
- **lint 约定补充**：对象类型用 `interface` 不用 `type`（useConsistentTypeDefinitions）；interface 成员要按 key 排序；正则要提到模块顶层（useTopLevelRegex）。
- **React Router flat-routes 文件名（`$id`、`_index`）违反 ultracite 的 useFilenamingConvention**——这是脚手架既有问题（`_index.tsx` 本就报错）。已在 `biome.json` 加 override：对 `apps/web/src/routes/**` 关闭该规则。不要为 lint 去重命名路由文件（会破坏路由）。
- **AI 总结链路**：ASR 转写文本 → Claude（`claude-opus-4-8`，`@anthropic-ai/sdk`）。转写/总结各有缓存表，命中直接返回省成本。**两个待环境项**：① `packages/api/src/services/asr.ts` 的 `transcribe()` 是占位，未选 ASR 服务商，调用即抛错——需接入后才能产出 transcript；② 需配 `ANTHROPIC_API_KEY`（env 已加为 optional）。
- **新增依赖 `@anthropic-ai/sdk`（packages/api）尚未 `pnpm install`**（环境离线）。环境就绪后先 `pnpm install` 再 typecheck/运行。
- `@anthropic-ai/sdk` 提取文本：`message.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map(b => b.text)`，需要类型谓词才能让 TS 认到 `.text`。

## 2026-06-14 — profile / sharing / 收尾

- **积分统一服务 `awardPoints`（packages/api/src/services/points.ts）**：事务内写 `points_log` + 累加 `user.points`，幂等键 `(reason, ref_id)`。video-upload 用 `refId=video.id`，sharing 用 `refId=${userId}:${postId}`。活跃度 `activityLevel(points)` 纯函数（新手/活跃/资深，阈值 50/200）。
- **better-auth session 缓存 vs DB 资料**：`profile.update` 改 `user.name/image` 后，better-auth 的 `useSession()` 缓存（header 用它显示名字）不会自动刷新；前端只 invalidate 了 `profile.me`。运行期若要 header 同步需 `authClient` 刷新 session（待环境验证时确认）。
- **Codex P1（已修复）：静态文件绕过可见性**。`/uploads/*` 直接 serveStatic 会让任何拿到 URL 的人下载 private/restricted 视频。修复：对 `/uploads/videos/*` 加 session + `canWatchVideoFile(userId, filePath)` 鉴权中间件再放行 serveStatic；图片（头像/心得配图）属公开内容不拦。**运行期注意**：`<video>` 跨源取受保护资源需 `crossOrigin="use-credentials"`（已加）+ better-auth cookie 跨站发送（sameSite=none + secure，dev 需 https/localhost 例外）——这条务必在环境就绪后实测。
- **静态校验结论（不依赖 DB）**：① `pnpm -F @my-all-friends/db db:generate` 成功，13 张表进 `0000_grey_microbe.sql`，证明全部 schema 自洽；② `pnpm install` 后 api / auth / db / env / server / web **typecheck 全绿**——含 tRPC `infiniteQueryOptions`/`queryKey`、better-auth phone client、Anthropic SDK 等先前不确定的 API 均确认可用；③ ultracite 全绿。
- **环境就绪后待办**：填 `apps/server/.env`（DATABASE_URL / BETTER_AUTH_SECRET≥32 / BETTER_AUTH_URL / CORS_ORIGIN，可选 ANTHROPIC_API_KEY）→ `pnpm db:migrate` → `pnpm dev` → 逐 feature 跑运行期 QA 核验各 AC；接入 ASR provider 才能产出 transcript/AI 总结。
