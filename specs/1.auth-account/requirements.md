# auth-account — 需求规格

## 概述

用户可注册账号并使用邮箱 + 密码登录系统，登录态持久化，未登录访问受保护页面时重定向到登录页。

## 项目信息

- 项目名: my-all-friends
- 架构类型: Turborepo monorepo（Better-T-Stack：React Router 7 + Hono + tRPC + Drizzle/PostgreSQL + Better-Auth）

## 需求版本

| 日期       | 版本 | 说明     |
| ---------- | ---- | -------- |
| 2026-06-14 | v1   | 初始需求 |

## 用户故事

- 作为新访客，我想要用邮箱和密码注册账号，以便拥有自己的身份进入系统。
- 作为已注册用户，我想要用邮箱和密码登录，以便访问我的内容。
- 作为用户，我想要登录态被记住，以便不必每次操作都重新登录。

## 功能需求

1. [F-001] 邮箱 + 密码注册账号（对应需求 1-1）
2. [F-002] 邮箱 + 密码登录系统（对应需求 1-2）
3. [F-003] 登录 / 注册同页 Tab 切换
4. [F-004] 登录态持久化（session）与受保护路由：未登录访问受保护页重定向到登录页，登录后回跳

## 非功能需求

- 性能: 登录 / 注册接口 P95 < 500ms。
- 安全: 复用 Better-Auth 邮箱密码方案，密码哈希与 session 由 Better-Auth 处理；Cookie 配置集中在 `packages/auth`（`httpOnly` / `secure` / `sameSite`）。
- 兼容性: Web（桌面 + 移动浏览器），现代浏览器。

## 验收标准

- [ ] [AC-001] 使用未注册邮箱可成功注册，重复邮箱注册返回可读错误。
- [ ] [AC-002] 注册后可用同一邮箱密码登录，错误密码返回 `UNAUTHORIZED`。
- [ ] [AC-003] 登录 / 注册可在同一页通过 Tab 切换。
- [ ] [AC-004] 登录后刷新页面仍保持登录态；登出后 session 失效。
- [ ] [AC-005] 未登录访问受保护路由被重定向到登录页，登录成功后回跳原目标页。

## 依赖

- Better-Auth（`packages/auth`，邮箱密码已启用）。
- `@my-all-friends/api` tRPC（`protectedProcedure` 鉴权）。
- 后续 feature `2.auth-phone` 在本 feature 的登录页基础上扩展手机号 Tab。

## 开放问题

- 无（关键决策已在 PLAN.md 固化）。
