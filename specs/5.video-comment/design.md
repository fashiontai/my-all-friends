# video-comment — 技术设计

## 设计版本

| 日期       | 版本 | 说明     |
| ---------- | ---- | -------- |
| 2026-06-14 | v1   | 初始设计 |

## 项目架构

- 架构类型: Turborepo monorepo（Better-T-Stack）
- 涉及层: 数据库（`packages/db`）、后端 tRPC + 外部服务集成（`packages/api`）、前端（`apps/web`）

## 功能模块设计

### 模块 1: 数据模型

- `comments` 表：`id`、`video_id`(FK→videos, cascade)、`user_id`(FK→user)、`content`、`parent_id`(自引用，可空，回复用)、`created_at`；`video_id`、`parent_id` 建索引。
- `video_transcripts` 表：`video_id`(PK / FK→videos)、`text`、`created_at`（一视频一转写，作缓存）。
- `video_summaries` 表：`video_id`(PK / FK→videos)、`summary`、`model`、`created_at`（缓存 AI 总结）。
- 新增 `schema/comment.ts`，汇总到 `schema/index.ts`，配套 migration。

### 模块 2: 评论 CRUD（tRPC）

- `comment.create({ videoId, content, parentId? })`（`protectedProcedure`）：校验当前用户有权观看该视频（复用 `4.video-playback` 可见性规则）后写入。
- `comment.list({ videoId, cursor? })`：返回顶层评论 + 其回复（嵌套或扁平 + parentId 由前端组装），分页。
- zod 校验；错误 `TRPCError`。

### 模块 3: 语音转写（ASR）

- 抽象服务 `transcribe(filePath): Promise<string>`，实现封装在 `packages/api`（或独立 util），具体 ASR 实现可替换。
- `video.transcribe({ videoId })`（`protectedProcedure`）：若 `video_transcripts` 已有则直接返回（缓存），否则调用 ASR、写库、返回。

### 模块 4: AI 总结（Claude）

- `video.summarize({ videoId })`（`protectedProcedure`）：
  - 确保已有 transcript（无则先触发模块 3）。
  - 调用 Claude（模型 `claude-opus-4-8`，Key 经 `@my-all-friends/env/server`）对 transcript 生成总结。
  - 结果写 `video_summaries` 缓存；重复请求命中缓存不重复调用。

### 模块 5: 前端 UI

- 视频页（来自 `4.video-playback`）下方：评论列表（嵌套回复）、发表评论/回复表单（TanStack Form + zod）。
- 「AI 总结」区块：触发按钮 + loading + 总结展示；命中缓存直接展示。

## 接口契约

- `comment.create({ videoId, content, parentId? })` → `{ id }`
- `comment.list({ videoId, cursor? })` → `{ items: Comment[], nextCursor? }`
- `video.transcribe({ videoId })` → `{ text }`
- `video.summarize({ videoId })` → `{ summary, model, cached }`

## 数据模型

```
comments(id, video_id, user_id, content, parent_id?, created_at)
video_transcripts(video_id PK, text, created_at)
video_summaries(video_id PK, summary, model, created_at)
```

## 安全考虑

- 评论与总结均 `protectedProcedure`，且评论前校验对该视频的观看权限，防止越权评论 private 视频。
- Claude / ASR 的 Key 经 env zod 校验读取，禁止硬编码（`.claude/rules/security.md`）。
- 评论内容做基础长度/内容校验；前端展示不使用 `dangerouslySetInnerHTML`。

## 技术决策

| 决策         | 选项                                  | 理由                                   |
| ------------ | ------------------------------------- | -------------------------------------- |
| 总结输入     | ASR 转写文本 → Claude                 | PRD 确认，视频不能直接喂文本模型        |
| 转写/总结缓存 | 专表缓存（一视频一份）                | 避免重复消耗 ASR / LLM 成本            |
| 回复建模     | comments.parent_id 自引用             | 简单支持楼中楼，前端按 parentId 组装    |
| AI 模型      | claude-opus-4-8                       | 项目统一使用最新 Claude                 |
