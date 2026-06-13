# video-comment — 任务清单

## 任务版本

| 日期       | 版本 | 说明     |
| ---------- | ---- | -------- |
| 2026-06-14 | v1   | 初始任务 |

## 项目信息

- 项目名: my-all-friends
- 架构类型: Turborepo monorepo（Better-T-Stack）
- specs 路径: specs/5.video-comment/

## 任务列表

### 功能 1: 数据模型

- [x] T-001: 新增 `schema/comment.ts`（`comments` + `video_transcripts` + `video_summaries`）汇总 + migration ~30min

### 功能 2: 评论与回复

- [x] T-002: tRPC `comment.create` / `comment.list`（含观看权限校验、parentId 回复、分页）~30min
- [x] T-003: 评论列表与嵌套回复展示 UI ~30min
- [x] T-004: 发表评论 / 回复表单 UI（TanStack Form + zod）~15min

### 功能 3: ASR 转写

- [x] T-005: 语音转写服务 `transcribe(filePath)` + tRPC `video.transcribe`（缓存到 video_transcripts）~30min

### 功能 4: AI 总结

- [x] T-006: tRPC `video.summarize`（确保 transcript → Claude claude-opus-4-8 总结 → 写缓存）~30min
- [x] T-007: AI 总结展示 UI（触发/loading/结果）+ 评论与总结联调测试 ~30min `[待环境验证: 需 DB+ASR+ANTHROPIC_API_KEY]`

## 依赖关系

- T-002 依赖 T-001、`4.T-002`（getVideo 权限规则）
- T-003、T-004 依赖 T-002
- T-005 依赖 T-001、`3.T-002`（视频文件路径）
- T-006 依赖 T-005
- T-007 依赖 T-003、T-004、T-006
- 跨 feature：评论权限复用 `4.video-playback` 可见性；视频页承载于 `4.T-004`

## 风险点

- ASR 对长视频耗时高，`transcribe`/`summarize` 宜异步 + 缓存，避免请求超时；首版可同步小视频，注明 TODO 异步化。
- Claude 调用需处理速率/失败重试与 token 上限（transcript 过长需截断/分段总结）。
