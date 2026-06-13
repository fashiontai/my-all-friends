---
description: 后端 API 规范（Hono + tRPC server + Better-Auth）
globs: apps/server/**, packages/api/**, packages/auth/**
---

# 后端 API

## 结构

- `apps/server/src/index.ts`：Hono 应用入口，挂载 CORS、logger、Better-Auth handler(`/api/auth/*`)、tRPC(`/trpc/*`)，Node `serve` 监听 3000。
- `packages/api`：tRPC 定义。
  - `index.ts`：`t`、`router`、`publicProcedure`、`protectedProcedure`。
  - `context.ts`：`createContext`，从 Hono 请求头解析 Better-Auth session。
  - `routers/`：各业务 router，在 `routers/index.ts` 聚合为 `appRouter`，导出 `AppRouter` 类型供前端复用。
- `packages/auth`：Better-Auth 配置（`createAuth`），drizzle adapter。

## 约定

- 新增接口 = 新增 router 文件并挂到 `appRouter`；不要在 server app 里写业务逻辑。
- 所有 input 用 **zod** 校验。
- 需要登录的接口用 `protectedProcedure`（已统一抛 `UNAUTHORIZED`），公共接口用 `publicProcedure`。
- 错误用 `TRPCError` 抛出并带正确 `code` 与可读 `message`，不要抛裸字符串。
- 数据访问经 `@my-all-friends/db`，不在 router 内手写连接。
- 环境变量经 `@my-all-friends/env/server` 读取（已 zod 校验）。
- 修改 CORS / allowed methods / headers 时同步评估对前端凭证（`credentials: true`）的影响。
