# auth-phone — 任务清单

## 任务版本

| 日期       | 版本 | 说明     |
| ---------- | ---- | -------- |
| 2026-06-14 | v1   | 初始任务 |

## 项目信息

- 项目名: my-all-friends
- 架构类型: Turborepo monorepo（Better-T-Stack）
- specs 路径: specs/2.auth-phone/

## 任务列表

### 功能 1: 数据与插件

- [x] T-001: db schema 扩展 `user.phoneNumber` / `phoneNumberVerified`（+ OTP 存储）并生成 migration ~30min
- [x] T-002: `packages/auth` 启用 phoneNumber 插件 + Mock SMS sender（控制台输出验证码，抽 `sendSms` 留替换 TODO）~30min

### 功能 2: 发码与频控

- [x] T-003: 发码接入 + 频控（同号 60s 一次，zod 校验手机号，超频抛 `TOO_MANY_REQUESTS`）~30min

### 功能 3: 手机号登录

- [x] T-004: 手机号登录 Tab 组件（手机号 + 发码倒计时 + 验证码登录，并入登录页）~30min

### 功能 4: 找回密码

- [x] T-005: 找回密码后端流程（手机号验证码校验 → 重置密码 procedure）~30min
- [x] T-006: 找回密码 UI（手机号 → 收码 → 校验 → 设新密码 → 跳登录）~30min

### 集成与测试

- [x] T-007: 手机登录与找回密码联调测试（发码/频控/过期/重置后登录）~30min `[待环境验证: 需 DB+server 运行]`

## 依赖关系

- T-002 依赖 T-001
- T-003 依赖 T-002
- T-004 依赖 T-003、`1.T-003`（登录页 Tab 容器）
- T-005 依赖 T-003；T-006 依赖 T-005
- T-007 依赖 T-004、T-006
- 跨 feature：本 feature 复用 `1.auth-account` 的 auth client（`1.T-001`）

## 风险点

- phoneNumber 插件的 OTP 存储模型需与 Better-Auth 版本匹配，schema 字段以插件文档为准，避免 migration 返工。
- 找回密码若插件未直接支持「手机号重置密码」，需用 `protectedProcedure` 自行包装重置逻辑。
