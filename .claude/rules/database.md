---
description: 数据库规范（Drizzle ORM + PostgreSQL）
globs: packages/db/**
---

# 数据库

## 结构

- 包：`@my-all-friends/db`（`packages/db`）。
- `src/schema/`：表定义，每个领域一个文件（如 `auth.ts`、`todo.ts`），在 `schema/index.ts` 汇总。
- `src/migrations/`：drizzle-kit 生成的迁移（`out` 目标）。
- `src/index.ts`：导出 `createDb()` 客户端（PostgreSQL via `pg`）。
- dialect：`postgresql`；连接串来自 `DATABASE_URL`（读 `apps/server/.env`）。

## 工作流

- 修改 schema 后：
  - 快速同步开发库：`pnpm run db:push`
  - 生成迁移文件：`pnpm run db:generate`（提交到仓库）
  - 应用迁移：`pnpm run db:migrate`
  - 可视化检查：`pnpm run db:studio`
- schema 变更必须配套 migration 并随 PR 提交，禁止只 push 不生成迁移。

## 约定

- 表名 / 列名用 snake_case 字符串，TS 标识符用 camelCase（见 `todo.ts`）。
- 用 Drizzle 列构造器声明约束（`.notNull()`、`.default()`、`.primaryKey()`），不要靠应用层兜底必填。
- 一律参数化查询，禁止拼接 SQL。
- Better-Auth 相关表定义在 `schema/auth.ts`，由 auth 包的 drizzleAdapter 使用，改动需与 Better-Auth 版本兼容。
