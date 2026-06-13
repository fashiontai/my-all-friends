# video-upload — 技术设计

## 设计版本

| 日期       | 版本 | 说明     |
| ---------- | ---- | -------- |
| 2026-06-14 | v1   | 初始设计 |

## 项目架构

- 架构类型: Turborepo monorepo（Better-T-Stack）
- 涉及层: 数据库（`packages/db`）、后端文件接收（`apps/server`）、后端 tRPC（`packages/api`）、前端（`apps/web`）

## 功能模块设计

### 模块 1: 数据模型

- `videos` 表：`id`、`user_id`(FK→user, cascade)、`title`、`description`、`file_path`、`visibility`(枚举 `public`/`restricted`/`private`)、`created_at`、`updated_at`；`user_id` 建索引。
- `video_viewers` 表（指定人可见关联）：`id`、`video_id`(FK→videos, cascade)、`viewer_user_id`(FK→user)；`(video_id, viewer_user_id)` 唯一。
- 列名 snake_case、TS 标识符 camelCase；约束用 Drizzle 列构造器；新增 schema 文件 `schema/video.ts` 并在 `schema/index.ts` 汇总；配套 migration。

### 模块 2: 视频文件上传（简化存储）

- 文件上传走 `apps/server` 的 Hono 路由（multipart），接收文件写入服务器本地静态目录（如 `apps/server/uploads/`，经静态服务暴露 URL）。
- 校验：MIME 类型（video/*）、大小上限（常量配置）；返回 `filePath` / 可访问 URL。
- 路由需鉴权（复用 Better-Auth session）；上传目录路径经 env 配置，不硬编码绝对路径。

### 模块 3: 创建视频元数据（tRPC）

- `packages/api/src/routers/video.ts` 新增 `protectedProcedure`：`createVideo({ title, description, filePath, visibility, viewerUserIds? })`。
- zod 校验入参；`visibility=restricted` 时写 `video_viewers` 关联。
- 数据访问经 `@my-all-friends/db`，挂到 `appRouter`。

### 模块 4: 上传与可见性 UI

- 上传组件：选文件 + 上传进度 + 标题/描述表单（TanStack Form + zod）。
- 可见性选择 UI（Radio：全部/指定人/仅自己）；选「指定人」时展示用户多选。
- 用户搜索接口：`searchUsers({ keyword })`（`protectedProcedure`，按 name/email 模糊）供指定人选择。

## 接口契约

- `POST /upload`（Hono，multipart）→ `{ filePath, url }`
- tRPC `video.createVideo({ title, description, filePath, visibility, viewerUserIds? })` → `{ id }`
- tRPC `video.searchUsers({ keyword })` → `{ users: {id,name,image}[] }`

## 数据模型

```
videos(id, user_id, title, description, file_path, visibility['public'|'restricted'|'private'], created_at, updated_at)
video_viewers(id, video_id, viewer_user_id)  -- unique(video_id, viewer_user_id)
```

## 安全考虑

- 上传与创建均 `protectedProcedure` / 鉴权路由；可见性与归属服务端强校验。
- 文件类型 / 大小白名单校验，拒绝可执行类型；上传目录隔离，文件名重命名避免路径穿越。
- SQL 走 Drizzle 参数化；input zod 校验。

## 技术决策

| 决策       | 选项                          | 理由                               |
| ---------- | ----------------------------- | ---------------------------------- |
| 存储方式   | 服务器本地静态目录（简化）    | PRD 确认，最快落地，接口可后续替换 |
| 可见性建模 | 枚举 + 关联表                 | 三态清晰，指定人可扩展             |
| 上传通道   | Hono multipart + tRPC 写元数据 | 文件流不走 tRPC，元数据走类型安全层 |
