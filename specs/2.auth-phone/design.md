# auth-phone — 技术设计

## 设计版本

| 日期       | 版本 | 说明     |
| ---------- | ---- | -------- |
| 2026-06-14 | v1   | 初始设计 |

## 项目架构

- 架构类型: Turborepo monorepo（Better-T-Stack）
- 涉及层: 数据库（`packages/db`）、认证（`packages/auth`）、后端 tRPC（`packages/api`）、前端（`apps/web`）

## 功能模块设计

### 模块 1: 数据模型（手机号 + 验证码）

- 启用 Better-Auth `phoneNumber` 插件所需字段：`user.phoneNumber`（unique，可空）、`user.phoneNumberVerified`（boolean，默认 false）。
- 验证码存储：复用 / 扩展 Better-Auth `verification` 表语义存放 OTP（`identifier=phone`，`value=hash(code)`，`expiresAt=now+5min`），或新增 `phone_otp` 表，二选一遵循插件实际要求。
- 列名 snake_case，约束用 Drizzle 列构造器声明；变更配套 migration（`db:generate` + 提交）。

### 模块 2: Better-Auth phoneNumber 插件 + Mock SMS sender

- 在 `packages/auth/src/index.ts` 的 `plugins` 加入 `phoneNumber({ sendOTP, signUpOnVerification?, ... })`。
- `sendOTP` 实现为 **Mock sender**：开发环境 `console.log` 打印 `phone + code`；抽成独立函数 `sendSms(phone, code)`，留 TODO 注释指明替换为真实通道的位置。
- OTP 长度 / 过期（5min）通过插件配置；不明文存储验证码。

### 模块 3: 发码接口与频控

- 发码经 Better-Auth phoneNumber 插件端点（auth client 调用），或封装 tRPC `publicProcedure` 转调。
- 频控：同手机号 60s 内仅允许一次（记录上次发送时间，超频抛 `TOO_MANY_REQUESTS`）。
- input 用 zod 校验手机号格式。

### 模块 4: 手机号登录 UI

- 在 `1.auth-account` 登录页新增「手机号」Tab：手机号输入 → 发码（带 60s 倒计时按钮）→ 验证码输入 → 登录。
- 调用 auth client phoneNumber 登录端点。

### 模块 5: 找回密码

- 后端 procedure / auth 端点：校验手机号 + 验证码通过后，允许设置新密码（调用 Better-Auth 重置密码能力）。
- UI 流程页：输入手机号 → 收码 → 校验 → 设新密码 → 跳登录。

## 接口契约

- 发码：`authClient.phoneNumber.sendOtp({ phoneNumber })`
- 手机号登录：`authClient.signIn.phoneNumber({ phoneNumber, code })`
- 找回密码：手机号验证码校验 + 重置密码端点（依插件能力，必要时补 tRPC `protectedProcedure` 包装）
- 错误统一 `TRPCError`（`TOO_MANY_REQUESTS` / `UNAUTHORIZED` / `BAD_REQUEST`），不抛裸字符串。

## 数据模型

- `user` 扩展：`phone_number text unique`、`phone_number_verified boolean not null default false`
- OTP 存储：`verification` 表复用或 `phone_otp(id, phone, code_hash, expires_at, created_at)`

## 安全考虑

- 验证码哈希存储、5min 过期、60s 频控防刷（`.claude/rules/security.md`）。
- Mock sender 仅开发环境打印；生产替换为真实通道前不得上线。
- 手机号格式与验证码经 zod 校验；SQL 走 Drizzle 参数化。

## 技术决策

| 决策         | 选项                          | 理由                                       |
| ------------ | ----------------------------- | ------------------------------------------ |
| 手机号认证   | Better-Auth phoneNumber 插件  | 与现有 Better-Auth 体系一致，少自研        |
| 短信通道     | Mock（控制台输出）            | PRD 确认，开发期最快跑通，sender 可一键替换 |
| 验证码存储   | 复用 verification / 专表      | 跟随插件要求，避免明文                      |
