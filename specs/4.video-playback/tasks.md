# video-playback — 任务清单

## 任务版本

| 日期       | 版本 | 说明     |
| ---------- | ---- | -------- |
| 2026-06-14 | v1   | 初始任务 |

## 项目信息

- 项目名: my-all-friends
- 架构类型: Turborepo monorepo（Better-T-Stack）
- specs 路径: specs/4.video-playback/

## 任务列表

### 功能 1: 列表与详情接口

- [x] T-001: tRPC `video.listVideos`（按可见性 SQL 过滤当前用户可见 + cursor 分页）~30min
- [x] T-002: tRPC `video.getVideo`（二次权限校验，返回 sources/lines 占位单项，无权抛 `FORBIDDEN`）~15min

### 功能 2: 列表与播放 UI

- [x] T-003: 视频列表页 UI（卡片网格 + 加载更多，接 listVideos）~30min
- [x] T-004: 视频播放器组件（HTML5 video 播放单源 + 详情元数据）~30min

### 功能 3: 清晰度/线路占位

- [x] T-005: 清晰度/线路切换 UI 占位（下拉，单项，onChange 记录，预留切源接口）~15min

### 集成与测试

- [x] T-006: 播放与权限过滤联调测试（public/restricted/private 各角色可见性 + 越权 getVideo 被拒）~30min `[待环境验证: 需 DB+server]`

## 依赖关系

- T-001、T-002 依赖 `3.T-001`（videos / video_viewers 表）、`3.T-003`（已有视频数据）
- T-003 依赖 T-001；T-004、T-005 依赖 T-002
- T-006 依赖 T-003、T-004、T-005
- 跨 feature：复用 `1.auth-account` session 判定当前用户

## 风险点

- 可见性 SQL 过滤涉及 OR + 关联表，需写测试覆盖三类角色，避免越权或漏看。
- 占位的 sources/lines 接口形状要一次定好，否则后续接转码会改动前端契约。
