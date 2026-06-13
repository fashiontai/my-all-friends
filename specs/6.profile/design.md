# profile — 技术设计

## 设计版本

| 日期       | 版本 | 说明     |
| ---------- | ---- | -------- |
| 2026-06-14 | v1   | 初始设计 |

## 项目架构

- 架构类型: Turborepo monorepo（Better-T-Stack）
- 涉及层: 数据库（`packages/db`）、后端 tRPC（`packages/api`）、前端（`apps/web`）

## 功能模块设计

### 模块 1: 数据模型

- `user` 扩展：`points integer not null default 0`（累计积分）。
- `points_log` 表：`id`、`user_id`(FK→user, cascade)、`delta`(integer)、`reason`(枚举/文本，如 `video_upload`/`share`)、`ref_id`(关联业务 id，可空)、`created_at`；`(user_id)` 建索引，`(reason, ref_id)` 唯一以保证幂等。
- 新增 `schema/points.ts`，汇总到 `schema/index.ts`，配套 migration。

### 模块 2: 资料修改（头像 / 昵称）

- 头像上传复用 `3.video-upload` 的上传机制（本地静态目录）或独立 image 上传路由，得到 URL。
- tRPC `profile.update({ name?, image? })`（`protectedProcedure`）：仅更新当前用户的 `user.name` / `user.image`。

### 模块 3: 积分服务（核心，可复用）

- 抽象 `awardPoints({ userId, delta, reason, refId })`（事务内：写 `points_log` + 累加 `user.points`）。
- **幂等**：`(reason, ref_id)` 唯一约束，重复发放被忽略（捕获唯一冲突或先查后写于事务内）。
- 积分规则常量：`POINTS_VIDEO_UPLOAD = 10`（默认，可调）。

### 模块 4: 上传视频获积分（与 video-upload 集成）

- 在 `3.video-upload` 的 `createVideo` 成功后调用 `awardPoints({ userId, delta: POINTS_VIDEO_UPLOAD, reason:'video_upload', refId: video.id })`。
- 同一 video.id 不重复加分（幂等保证）。

### 模块 5: 活跃度等级

- 纯函数 `activityLevel(points): Level`：按阈值映射（默认：0–49 `新手`、50–199 `活跃`、200+ `资深`，常量可调）。
- tRPC `profile.me()`：返回 `{ name, image, points, level }`（level 由 points 计算）。

### 模块 6: 个人主页 UI

- 资料编辑 UI（头像上传 + 昵称表单，TanStack Form + zod）。
- 个人主页展示头像、昵称、积分、活跃度等级（接 `profile.me`）。

## 接口契约

- `profile.update({ name?, image? })` → `{ ok: true }`
- `profile.me()` → `{ name, image, points, level }`
- 内部 `awardPoints({ userId, delta, reason, refId })`（供 video-upload / sharing 调用）

## 数据模型

```
user (+ points integer not null default 0)
points_log(id, user_id, delta, reason, ref_id?, created_at)  -- unique(reason, ref_id)
```

## 安全考虑

- 资料更新仅作用于当前 session 用户，禁止改他人（`.claude/rules/security.md`）。
- 积分发放只在服务端、事务 + 幂等，前端无法直接加分。
- 头像上传做类型/大小校验，文件名重命名防穿越。

## 技术决策

| 决策       | 选项                          | 理由                               |
| ---------- | ----------------------------- | ---------------------------------- |
| 积分发放   | 统一 `awardPoints` + 幂等约束 | 多来源复用（上传/分享），防重复加分 |
| 活跃度     | 纯函数按阈值映射              | 实时由积分推导，无需额外存储        |
| 积分规则   | 常量配置                      | 便于后续调参，不写死在多处          |
