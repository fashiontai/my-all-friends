---
description: 密钥处理、环境变量与安全禁止事项
---

# 安全

## 密钥与环境变量

- 禁止硬编码任何密钥、连接串、token。所有敏感配置走环境变量。
- 环境变量必须经 `@my-all-friends/env` 的 zod schema 校验后使用（`env/server.ts` 服务端、`env/web.ts` 客户端），不要直接裸读 `process.env`。
- 服务端 `.env` 位于 `apps/server/.env`；`.env`、`.env*.local` 已在 `.gitignore` 中，禁止提交。
- 关键密钥：`DATABASE_URL`、`BETTER_AUTH_SECRET`、`BETTER_AUTH_URL`、`CORS_ORIGIN`。

## 认证 / 会话

- 鉴权统一经 Better-Auth；受保护接口用 tRPC `protectedProcedure`，不要在业务里手写会话判断。
- Cookie 配置（`sameSite`/`secure`/`httpOnly`）集中在 `packages/auth`，跨域时保持 `secure: true`。
- CORS 白名单由 `env.CORS_ORIGIN` 控制，勿改成 `*`。

## 通用

- 校验并清洗所有外部输入（tRPC input 用 zod schema）。
- 前端禁止 `dangerouslySetInnerHTML`、`eval()`、直接写 `document.cookie`。
- `target="_blank"` 链接加 `rel="noopener"`。
- SQL 一律通过 Drizzle 参数化查询，禁止字符串拼接 SQL。
