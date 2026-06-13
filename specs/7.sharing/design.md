# sharing — 技术设计

## 设计版本

| 日期       | 版本 | 说明     |
| ---------- | ---- | -------- |
| 2026-06-14 | v1   | 初始设计 |

## 项目架构

- 架构类型: Turborepo monorepo（Better-T-Stack）
- 涉及层: 数据库（`packages/db`）、后端 tRPC（`packages/api`）、前端（`apps/web`）

## 功能模块设计

### 模块 1: 数据模型

- `posts` 表（心得）：`id`、`user_id`(FK→user, cascade)、`title`、`content`、`image_url`(可空)、`created_at`、`updated_at`；`user_id` 建索引。
- `shares` 表（分享记录）：`id`、`user_id`(分享人, FK→user)、`post_id`(FK→posts, 可空)、`video_id`(可空，支持分享视频)、`created_at`；`(user_id, post_id)` 唯一（加分去重维度）。
- 新增 `schema/share.ts`，汇总到 `schema/index.ts`，配套 migration。

### 模块 2: 发布心得

- tRPC `post.create({ title, content, imageUrl? })`（`protectedProcedure`）；图片上传复用现有上传机制得到 URL。
- zod 校验；错误 `TRPCError`。

### 模块 3: 心得列表 / 详情

- `post.list({ cursor? })`：分页返回心得卡片。
- `post.get({ id })`：详情。

### 模块 4: 分享与积分

- `share.create({ postId?, videoId? })`（`protectedProcedure`）：写 `shares` 记录；首次分享（`(user_id, post_id)` 唯一未命中）调用 `6.profile` 的 `awardPoints({ userId, delta: POINTS_SHARE, reason:'share', refId: shareKey })`。
- `POINTS_SHARE = 5`（默认常量，可调）。
- 去重：唯一约束保证同一用户对同一心得重复分享不重复加分。
- 生成可分享链接（指向心得/视频详情路由）。

### 模块 5: 前端 UI

- 发布心得 UI（标题 + 富文本/纯文本 + 图片上传，TanStack Form + zod）。
- 心得列表 / 详情页。
- 分享按钮（复制链接 / 触发 share.create），分享成功提示 + 积分反馈。

## 接口契约

- `post.create({ title, content, imageUrl? })` → `{ id }`
- `post.list({ cursor? })` → `{ items, nextCursor? }`
- `post.get({ id })` → `Post`
- `share.create({ postId?, videoId? })` → `{ id, awarded: boolean }`

## 数据模型

```
posts(id, user_id, title, content, image_url?, created_at, updated_at)
shares(id, user_id, post_id?, video_id?, created_at)  -- unique(user_id, post_id)
```

## 安全考虑

- 发布/分享均 `protectedProcedure`；分享加分服务端去重防刷（唯一约束 + 幂等 `awardPoints`）。
- 图片上传类型/大小校验；文案展示不使用 `dangerouslySetInnerHTML`。
- 分享链接指向受权限控制的详情页（视频仍受 `4.video-playback` 可见性约束）。

## 技术决策

| 决策       | 选项                              | 理由                               |
| ---------- | --------------------------------- | ---------------------------------- |
| 加分去重   | `shares` 唯一约束 + `awardPoints` 幂等 | 防止刷分，复用积分服务              |
| 分享对象   | post 为主，预留 video_id          | 满足 4-2，并可扩展分享视频          |
| 心得内容   | 图文（title+content+image）       | 满足 4-1，结构简单可扩展富文本      |
