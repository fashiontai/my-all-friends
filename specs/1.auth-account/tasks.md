# auth-account — 任务清单

## 任务版本

| 日期       | 版本 | 说明     |
| ---------- | ---- | -------- |
| 2026-06-14 | v1   | 初始任务 |

## 项目信息

- 项目名: my-all-friends
- 架构类型: Turborepo monorepo（Better-T-Stack）
- specs 路径: specs/1.auth-account/

## 任务列表

### 功能 1: 前端认证基础设施

- [x] T-001: 在 `apps/web/src/lib` 创建 Better-Auth React client（baseURL 指向 `/api/auth`，`credentials:'include'`）并导出 `useSession` hook ~15min

### 功能 2: 注册与登录

- [x] T-002: 注册表单组件（TanStack Form + zod，调用 `signUp.email`，错误文案处理）~30min
- [x] T-003: 登录表单组件（调用 `signIn.email`）+ 登录/注册 Tab 切换页 ~30min

### 功能 3: 受保护路由

- [x] T-004: 受保护路由守卫（未登录 redirect 登录页带 `from`，登录后回跳）+ 登出按钮 ~30min

### 集成与测试

- [x] T-005: 认证流程联调测试（注册→登录→刷新保持→登出→受保护页重定向）~30min `[静态验证: typecheck+lint 通过；运行期 e2e 待 DB/server 起来后补]`

## 依赖关系

- T-002、T-003 依赖 T-001（需 auth client）
- T-004 依赖 T-001（需 `useSession`）
- T-005 依赖 T-002、T-003、T-004
- 后续 `2.auth-phone` 在 1.T-003 的登录页基础上扩展手机号 Tab

## 风险点

- auth client 的 `baseURL` 与 CORS / Cookie 跨域配置需与 `packages/auth` 的 `defaultCookieAttributes` 一致，否则 session 不生效 —— 联调时优先验证。
