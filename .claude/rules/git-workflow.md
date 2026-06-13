---
description: 分支、commit、PR 规范与 Git 钩子
---

# Git 工作流

## 提交前

- Husky `pre-commit` 会运行 `pnpm test` 与 `ultracite fix`（自动格式化并重新 staged）。若 Ultracite 报出无法自动修复的问题，提交会被阻止 —— 先修复再提交。
- 不要用 `--no-verify` 绕过钩子。

## Commit message

- 推荐 Conventional Commits：`feat:`、`fix:`、`chore:`、`refactor:`、`docs:`、`test:`。
- 标题用祈使句、简洁；正文说明「为什么」。

## 分支

- 从最新主分支切出，命名 `feat/<简述>`、`fix/<简述>`、`chore/<简述>`。
- 不直接向主分支推送，经 PR 合并。

## PR

- PR 描述说明变更动机、影响范围、验证方式。
- 合并前确保 `pnpm run check-types` 与 `pnpm run check` 通过。
- 涉及 DB schema 变更的 PR 必须附带对应 migration 并在描述中标注。
