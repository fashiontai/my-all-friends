---
description: 测试约定与提交前校验
---

# 测试

测试框架为 **Vitest**，经 Turborepo 的 `test` 任务编排。`pnpm test` 在 Husky pre-commit 中执行。

## 运行

- 全部测试: `pnpm test`（= `turbo test`；Husky pre-commit 会自动运行）
- 单包测试: `turbo -F @my-all-friends/api test`
- 类型检查视为第一道测试: `pnpm run check-types`

## 配置

- 每个需要测试的包自带 `vitest` devDep、`"test": "vitest run"` 脚本，并可有 `vitest.config.ts`。
- 涉及 `@my-all-friends/env` 的包，测试环境用 `SKIP_ENV_VALIDATION=true` 跳过运行时 env 校验（见 `packages/api/vitest.config.ts`），避免单测依赖真实数据库/密钥。
- 参考样例：`packages/api/src/routers/index.test.ts` 用 `appRouter.createCaller()` 直接测 procedure。

## 约定

- 断言写在 `it()` / `test()` 块内部。
- 异步测试用 `async/await`，不用 done 回调。
- 提交代码中禁止 `.only` / `.skip`。
- `describe` 嵌套保持扁平，避免过度分层。
- 测试文件与被测文件同级或邻近，命名 `*.test.ts` / `*.test.tsx`。

## 重点覆盖

- tRPC procedure 的鉴权分支（`protectedProcedure` 未登录应抛 `UNAUTHORIZED`）。
- Drizzle schema 变更后的 migration 正确性。
- 前端关键交互与表单校验（TanStack Form + zod）。
