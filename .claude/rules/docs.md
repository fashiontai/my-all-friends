---
description: 文档站规范（Next.js + Fumadocs）
globs: apps/fumadocs/**
---

# 文档站 (fumadocs)

## 结构

- 应用：`apps/fumadocs`，基于 **Next.js 16 + Fumadocs**（`fumadocs-core` / `fumadocs-ui` / `fumadocs-mdx`）。
- `content/docs/`：文档源（MDX）。
- `src/app/`：Next.js App Router 页面。
- `src/lib/`、`src/components/`：站点逻辑与组件。
- `.source/` 与 `source.config.ts`：Fumadocs MDX 生成产物与配置，`.source/` 为生成目录勿手改。

## 命令

- 开发: `turbo -F fumadocs dev`（端口 4000）
- 构建: `turbo -F fumadocs build`
- 类型检查: `turbo -F fumadocs types:check`（含 `fumadocs-mdx` + `next typegen`）
- `postinstall` 会运行 `fumadocs-mdx` 生成类型。

## 约定

- 新增文档在 `content/docs/` 下写 MDX；frontmatter 与导航遵循 Fumadocs 约定。
- 站点同样受 Biome 约束（本地 `biome.json`），提交前 `pnpm run fix`。
- 文档站独立于主应用，不引用 `@my-all-friends/*` 业务包；仅承载文档内容。
