# auth-account — 技术设计

## 设计版本

| 日期       | 版本 | 说明     |
| ---------- | ---- | -------- |
| 2026-06-14 | v1   | 初始设计 |

## 项目架构

- 架构类型: Turborepo monorepo（Better-T-Stack）
- 涉及层: 认证（`packages/auth`，已就绪）、后端 tRPC（`packages/api`）、前端（`apps/web`）

## 功能模块设计

### 模块 1: 认证后端（复用现有）

Better-Auth 邮箱密码已在 `packages/auth/src/index.ts` 启用（`emailAndPassword.enabled = true`），`apps/server` 已挂载 `/api/auth/*` handler。本 feature **不改动 auth 配置**，仅在前端接入。

- session 解析见 `packages/api/src/context.ts`（`createContext` 从请求头解析 Better-Auth session）。
- 受保护接口统一用 `protectedProcedure`（已抛 `UNAUTHORIZED`）。

### 模块 2: 前端认证 client 与 session

- 在 `apps/web/src/lib` 新增 Better-Auth React client（`createAuthClient`，`baseURL` 指向 server `/api/auth`，`credentials: 'include'`）。
- 提供 `useSession` hook 供路由守卫与 UI 使用。
- 遵循前端规范：受保护数据走 `protectedProcedure`，前端处理未登录态。

### 模块 3: 注册 / 登录 UI

- 单页 `routes/auth`（或 `login`）含 Tab：登录 / 注册。
- 表单用 **TanStack Form + zod** 校验（邮箱格式、密码长度）。
- 调用 auth client 的 `signUp.email` / `signIn.email`，错误以可读文案展示。
- 共享 UI 原语来自 `@my-all-friends/ui`（Button / Input / Tabs / Card）。

### 模块 4: 受保护路由守卫

- 在受保护路由 loader / 组件入口检查 `useSession`，未登录 `redirect` 到登录页并带 `from` 回跳参数；登录成功后跳回 `from`。

## 接口契约

- 认证接口由 Better-Auth 提供，前端经 auth client 调用，不新增 tRPC 认证 procedure：
  - `signUp.email({ email, password, name })`
  - `signIn.email({ email, password })`
  - `signOut()`
  - `getSession()`

## 数据模型

复用 `packages/db/src/schema/auth.ts` 现有 `user` / `session` / `account` / `verification` 表，本 feature **不新增表**。

## 安全考虑

- 不在业务层手写会话判断，统一经 Better-Auth + `protectedProcedure`（见 `.claude/rules/security.md`）。
- 跨域保持 Cookie `secure: true`、`credentials: true`，CORS 白名单经 `env.CORS_ORIGIN`。
- 前端禁止 `dangerouslySetInnerHTML` / 直接写 `document.cookie`。

## 技术决策

| 决策             | 选项                                | 理由                                       |
| ---------------- | ----------------------------------- | ------------------------------------------ |
| 认证方案         | 复用 Better-Auth 邮箱密码           | 项目已内置，避免重复造轮子                  |
| 表单库           | TanStack Form + zod                 | 符合前端规范，端到端类型安全                |
| 登录注册同页 Tab | 单路由 + Tabs 组件                  | 体验连续，便于 `2.auth-phone` 扩展手机号 Tab |
