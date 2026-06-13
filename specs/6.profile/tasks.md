# profile — 任务清单

## 任务版本

| 日期       | 版本 | 说明     |
| ---------- | ---- | -------- |
| 2026-06-14 | v1   | 初始任务 |

## 项目信息

- 项目名: my-all-friends
- 架构类型: Turborepo monorepo（Better-T-Stack）
- specs 路径: specs/6.profile/

## 任务列表

### 功能 1: 数据模型

- [x] T-001: `user` 增 `points` 字段 + 新增 `schema/points.ts`（`points_log`，唯一 `(reason, ref_id)`）+ migration ~30min

### 功能 2: 资料修改

- [x] T-002: tRPC `profile.update`（头像 URL + 昵称，仅当前用户）+ 头像上传接入 ~30min
- [x] T-003: 资料编辑 UI（头像上传 + 昵称表单）~30min

### 功能 3: 积分与活跃度

- [x] T-004: 积分服务 `awardPoints`（事务写 points_log + 累加 user.points，幂等）并在 `3.video-upload` createVideo 成功后调用（reason=video_upload）~30min
- [x] T-005: 活跃度纯函数 `activityLevel` + tRPC `profile.me`（返回 points + level）~15min

### 功能 4: 个人主页与测试

- [x] T-006: 个人主页 UI（头像/昵称/积分/活跃度展示）~30min
- [x] T-007: 资料修改 + 上传加分（幂等）+ 活跃度联调测试 ~30min `[待环境验证: 需 DB+server]`

## 依赖关系

- T-002~T-005 依赖 T-001
- T-004 依赖 `3.T-003`（createVideo，集成加分调用点）
- T-003 依赖 T-002；T-006 依赖 T-005
- T-007 依赖 T-003、T-004、T-006
- 跨 feature：`awardPoints`（T-004）被 `7.sharing` 复用；资料/积分基于 `1.auth-account` 的 user

## 风险点

- 加分幂等依赖 `(reason, ref_id)` 唯一约束，集成到 createVideo 时须在同一事务或可靠回调中调用，避免「上传成功但漏加分」或「重复加分」。
- 头像上传若复用视频上传目录，需区分子目录与体积限制。
