---
description: 前端开发规范（React Router 7 + tRPC + TanStack + shadcn/ui）
globs: apps/web/**, packages/ui/**
---

# 前端

## 技术与结构

- React 19 + **React Router 7**（framework mode，`react-router dev/build/serve`）。
- 路由位于 `apps/web/src/routes`；`routeTree.gen.ts` 为生成文件，勿手改（已在 .gitignore / biome ignore）。
- 目录：`routes/`(路由)、`components/`(组件)、`lib/`(客户端配置)、`utils/`(工具)。

## 数据获取

- 服务端数据一律经 **tRPC client + TanStack Query**（`@trpc/tanstack-react-query`），不要直接 `fetch` 后端。
- 受保护数据走 `protectedProcedure`，前端处理未登录态。
- 表单用 **TanStack Form** + zod 校验。

## UI / 组件

- 共享原语来自 `@my-all-friends/ui`（shadcn/ui）：`import { Button } from "@my-all-friends/ui/components/button"`。
- 新增共享原语：从根目录运行 `npx shadcn@latest add <name> -c packages/ui`；仅本 app 用的块在 `apps/web` 内运行 shadcn CLI。
- 设计 token / 全局样式改 `packages/ui/src/styles/globals.css`。
- 遵循 React 规范：函数组件、hooks 顶层调用、列表用稳定 `key`、不在组件内定义组件、ref 作为 prop（React 19）。
- 语义化 HTML 与无障碍（alt、label、键盘事件、ARIA）。
