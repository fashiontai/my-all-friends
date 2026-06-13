# video-playback — 技术设计

## 设计版本

| 日期       | 版本 | 说明     |
| ---------- | ---- | -------- |
| 2026-06-14 | v1   | 初始设计 |

## 项目架构

- 架构类型: Turborepo monorepo（Better-T-Stack）
- 涉及层: 后端 tRPC（`packages/api`）、前端（`apps/web`）。复用 `3.video-upload` 数据模型，不新增表。

## 功能模块设计

### 模块 1: 可见性过滤的列表接口

- `packages/api/src/routers/video.ts` 新增 `protectedProcedure` `listVideos({ cursor?, limit })`：
  - 过滤条件：`visibility='public'` OR（`visibility='restricted'` 且当前用户在 `video_viewers`）OR `user_id=当前用户`。
  - 分页用 cursor / limit；返回视频卡片所需字段（id、title、封面占位、作者、createdAt）。

### 模块 2: 详情/播放接口（二次鉴权）

- `getVideo({ id })`（`protectedProcedure`）：服务端按同一可见性规则校验，无权限抛 `FORBIDDEN`；返回播放 URL（单源）+ 元数据。

### 模块 3: 列表页 UI

- `apps/web/src/routes` 新增视频列表路由，TanStack Query 拉 `listVideos`，卡片网格 + 分页/加载更多。

### 模块 4: 播放器组件

- HTML5 `<video>` 播放单源 URL；基础控制（播放/暂停/进度/音量由原生控件或轻封装）。

### 模块 5: 清晰度 / 线路切换（占位）

- 清晰度下拉与线路下拉为 UI 占位：选项来自常量（如 `auto/720p/1080p`、`默认线路`），`onChange` 仅记录选择、暂不切源。
- 预留接口形状：`getVideo` 返回 `sources: { quality, url }[]` 与 `lines: { id, label }[]`（当前各 1 项），便于后续无痛接入。

## 接口契约

- `video.listVideos({ cursor?, limit })` → `{ items: VideoCard[], nextCursor? }`
- `video.getVideo({ id })` → `{ id, title, description, author, sources: {quality,url}[], lines: {id,label}[] }`（sources/lines 当前各 1 项）

## 数据模型

复用 `3.video-upload` 的 `videos` / `video_viewers`，本 feature 不新增表。

## 安全考虑

- 列表与详情均服务端过滤，禁止前端拿到无权视频；越权 `getVideo` 抛 `FORBIDDEN`（`.claude/rules/security.md`）。
- 播放 URL 对 private/restricted 视频应避免可枚举（后续可加签名 URL，本期注释 TODO）。

## 技术决策

| 决策             | 选项                          | 理由                                       |
| ---------------- | ----------------------------- | ------------------------------------------ |
| 清晰度/线路      | UI 占位 + 预留 sources/lines  | PRD 确认简化存储，先把交互与接口形状定好    |
| 权限过滤位置     | 服务端 SQL 过滤               | 防越权，前端不可信                          |
| 列表分页         | cursor 分页                   | 大列表性能稳定                              |
