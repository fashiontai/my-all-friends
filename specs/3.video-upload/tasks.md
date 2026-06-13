# video-upload — 任务清单

## 任务版本

| 日期       | 版本 | 说明     |
| ---------- | ---- | -------- |
| 2026-06-14 | v1   | 初始任务 |

## 项目信息

- 项目名: my-all-friends
- 架构类型: Turborepo monorepo（Better-T-Stack）
- specs 路径: specs/3.video-upload/

## 任务列表

### 功能 1: 数据模型

- [x] T-001: 新增 `schema/video.ts`（`videos` + `video_viewers` 表）汇总到 `schema/index.ts` 并生成 migration ~30min

### 功能 2: 上传与元数据（后端）

- [x] T-002: `apps/server` 视频上传路由（Hono multipart → 本地静态目录，类型/大小校验，返回 url，鉴权）~30min
- [x] T-003: tRPC `video.createVideo`（写元数据 + 可见性 + 指定人关联，zod 校验，挂 appRouter）~30min
- [x] T-004: tRPC `video.searchUsers`（指定人选择用，按 name/email 模糊）~15min

### 功能 3: 上传与可见性 UI

- [x] T-005: 视频上传组件（选文件 + 进度 + 标题/描述表单）~30min
- [x] T-006: 可见性设置 UI（全部/指定人/仅自己 Radio）+ 指定人多选（接 searchUsers）~30min

### 集成与测试

- [x] T-007: 上传 + 元数据 + 三种权限保存联调测试 ~30min `[待环境验证: 需 DB+server]`

## 依赖关系

- T-002、T-003、T-004 依赖 T-001
- T-005 依赖 T-002；T-006 依赖 T-003、T-004
- T-007 依赖 T-005、T-006
- 跨 feature：本 feature 复用 `1.auth-account` 的 `protectedProcedure`（`1.T-001` 前端 client）

## 风险点

- 本地静态目录在多实例/容器部署下不持久，仅适用单机开发期；切换对象存储时需替换 T-002 与 `file_path` 语义。
- `searchUsers` 需限制返回字段（不泄露 email/手机号给非必要场景）。
