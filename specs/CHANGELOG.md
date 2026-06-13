# specs CHANGELOG

## 2026-06-14 — my-all-frineds 首期需求落地（feature 1–7）

依据 `docs/my-all-frineds.md` 切分为 7 个 feature 并完成开发（feature 1 完整验证；2–7 经用户确认采用「先写代码、运行期验证延后」模式，已通过 lint + 全量 typecheck + migration 生成等静态校验）。

| 序号 | feature | 内容 | 状态 |
| ---- | ------- | ---- | ---- |
| 1 | auth-account | 注册、邮箱登录、登录/注册 Tab、`useRequireAuth` 受保护路由 + `from` 回跳（防开放重定向）| ✅ 已验证 |
| 2 | auth-phone | 手机号验证码登录、手机号找回密码（better-auth phoneNumber 插件）、Mock 短信通道（控制台输出 + 60s 频控）| ✅ 代码完成（待环境验证）|
| 3 | video-upload | 视频上传（简化本地存储）、标题/描述、三态可见性（全部/指定人/仅自己）、指定人搜索 | ✅ 代码完成（待环境验证）|
| 4 | video-playback | 可见性过滤的视频列表（游标分页）+ 播放页、二次鉴权、清晰度/线路占位（预留多源契约）| ✅ 代码完成（待环境验证）|
| 5 | video-comment | 评论与楼中楼回复、ASR 语音转写（占位待接入）、Claude（claude-opus-4-8）AI 总结 + 缓存 | ✅ 代码完成（待 DB/ASR/Key）|
| 6 | profile | 改头像/昵称、上传视频获积分、`awardPoints` 幂等积分服务、积分→活跃度等级 | ✅ 代码完成（待环境验证）|
| 7 | sharing | 发布图文心得、心得列表/详情、分享获积分（按 user+post 去重防刷）| ✅ 代码完成（待环境验证）|

### 数据库

- 新增初始迁移 `packages/db/src/migrations/0000_grey_microbe.sql`（共 13 张表）。
- `user` 扩展 `phone_number` / `phone_number_verified` / `points`。
- 新增表：`video`、`video_viewer`、`comment`、`video_transcript`、`video_summary`、`points_log`、`post`、`share`。

### 后端（packages/api + apps/server）

- 新增 tRPC 路由：`video`（含 transcribe/summarize）、`comment`、`profile`、`sharing`。
- 新增服务：`services/asr.ts`（ASR 占位）、`services/summarize.ts`（Claude）、`services/points.ts`（幂等积分 + 活跃度）。
- apps/server 新增 `/upload`、`/upload-image`（multipart）与受鉴权的 `/uploads/videos/*` 静态访问（视频字节遵守可见性，图片公开）。
- 新增依赖：`@anthropic-ai/sdk`。新增 env：`UPLOAD_DIR`、`ANTHROPIC_API_KEY`（可选）。

### 前端（apps/web）

- 新增路由：`login`（含手机号 Tab）、`forgot-password`、`videos`（列表/上传/详情）、`posts`（列表/发布/详情）、`profile`。
- 新增组件：手机登录表单、视频上传、清晰度/线路控件、评论、AI 总结。
- `biome.json` 为 `apps/web/src/routes/**` 关闭 `useFilenamingConvention`（适配 React Router flat-routes 文件名）。

### 待环境验证（运行期）

填好 `apps/server/.env` → `pnpm db:migrate` → `pnpm dev`，逐 feature 跑运行期 QA 核验各 AC；AI 总结需接入 ASR provider 并配置 `ANTHROPIC_API_KEY`。详见 `specs/LESSONS.md`。
