# sharing — 任务清单

## 任务版本

| 日期       | 版本 | 说明     |
| ---------- | ---- | -------- |
| 2026-06-14 | v1   | 初始任务 |

## 项目信息

- 项目名: my-all-friends
- 架构类型: Turborepo monorepo（Better-T-Stack）
- specs 路径: specs/7.sharing/

## 任务列表

### 功能 1: 数据模型

- [x] T-001: 新增 `schema/share.ts`（`posts` + `shares`，`(user_id, post_id)` 唯一）汇总 + migration ~30min

### 功能 2: 发布与浏览心得

- [x] T-002: tRPC `post.create` / `post.list` / `post.get`（图文，zod 校验，分页）~15min
- [x] T-003: 发布心得 UI（标题 + 内容 + 图片上传表单）~30min
- [x] T-004: 心得列表 / 详情 UI ~30min

### 功能 3: 分享与积分

- [x] T-005: tRPC `share.create`（写 shares + 首次分享调用 `awardPoints` reason=share，去重防刷）+ 分享链接生成 ~30min

### 集成与测试

- [x] T-006: 分享按钮 UI + 发布/分享/分享获积分（去重）联调测试 ~30min `[待环境验证: 需 DB+server]`

## 依赖关系

- T-002~T-005 依赖 T-001
- T-003、T-004 依赖 T-002
- T-005 依赖 `6.T-004`（`awardPoints` 积分服务）
- T-006 依赖 T-003、T-004、T-005
- 跨 feature：发布/分享基于 `1.auth-account` 的 user；积分复用 `6.profile`

## 风险点

- 分享去重维度（`(user, post)`）若产品想「每次分享都加分」需调整唯一约束策略，已在 requirements 开放问题标注。
- 分享视频时仍需遵守 `4.video-playback` 可见性，分享链接不得绕过权限。
