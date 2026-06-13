---
description: 代码风格与命名规范，由 Biome/Ultracite 强制执行，外加 monorepo 约定
---

# 代码风格

格式化与 lint 由 **Biome (Ultracite preset)** 自动处理。提交前运行 `pnpm run fix`；诊断用 `pnpm dlx ultracite doctor`。

## 格式（来自 biome.json，自动执行，勿手动违反）

- 缩进: **Tab**（不是空格）
- 字符串: **双引号**
- import 自动整理（`organizeImports: on`），勿手动重排
- Tailwind class 自动排序（`clsx` / `cva` / `cn` 内）

## 强制 lint 规则

- 不重新赋值函数参数（`noParameterAssign`）
- 不可变值用 `as const`（`useAsConstAssertion`）
- 默认参数放最后（`useDefaultParameterLast`）
- enum 必须显式初始化（`useEnumInitializers`）
- 自闭合空元素（`useSelfClosingElements`）
- 每个声明单独一个变量（`useSingleVarDeclarator`）
- 不写可推断的冗余类型（`noInferrableTypes`）
- 不写无意义的 `else`（`noUselessElse`）

## Monorepo 约定

- 跨包引用用别名 `@my-all-friends/<pkg>`，不要写相对路径跨包导入。
- workspace 内部依赖在 package.json 中用 `"workspace:*"`。
- 公共依赖版本统一在 `pnpm-workspace.yaml` 的 `catalog:` 中声明，包内引用写 `"catalog:"`，不要在子包硬编码版本。
- 包内导出经由各包 `package.json` 的 `exports` 映射（如 `@my-all-friends/db/schema/auth`）。
- 全部 ESM，使用 `import`/`export`，不用 CommonJS。

---

# Ultracite 代码标准

写「可访问、高性能、类型安全、可维护」的代码，清晰与显式意图优先于简短。

## 类型安全与显式

- 函数参数/返回值在提升清晰度时显式标注类型
- 类型确实未知时用 `unknown` 而非 `any`
- 不可变值与字面量类型用 `as const`
- 优先类型收窄而非类型断言
- 用有意义的命名常量替代魔法数字

## 现代 JS/TS

- 回调与短函数用箭头函数
- 用 `for...of` 替代 `.forEach()` 与索引 `for`
- 用可选链 `?.` 与空值合并 `??`
- 用模板字符串而非拼接
- 解构对象/数组
- 默认 `const`，需要重新赋值才用 `let`，禁用 `var`

## 异步与 Promise

- async 函数内务必 `await` Promise，用上返回值
- 用 `async/await` 而非 promise 链
- 异步代码用 try-catch 妥善处理错误
- 不要把 async 函数当 Promise executor

## React 与 JSX

- 用函数组件，不用 class 组件
- hooks 只在顶层调用，不可条件调用
- hook 依赖数组写全且正确
- 列表元素用 `key`（优先稳定 ID 而非数组下标）
- children 放在标签之间，不作为 prop 传递
- 不在组件内部定义组件
- React 19+：ref 作为 prop，不用 `React.forwardRef`
- 语义化 HTML 与 ARIA：图片 alt、正确标题层级、表单 label、键盘事件与鼠标事件并存、用语义元素而非带 role 的 div

## 错误处理与调试

- 生产代码移除 `console.log` / `debugger` / `alert`
- 抛带描述信息的 `Error` 对象，不抛字符串
- try-catch 要有意义，不要捕获只为重抛
- 错误分支优先早返回，少嵌套

## 代码组织

- 函数聚焦、控制认知复杂度
- 复杂条件抽取为命名良好的布尔变量
- 早返回减少嵌套
- 优先简单条件，少用嵌套三元
- 相关代码归拢、关注点分离

## 性能

- 循环累加器内避免展开语法
- 用顶层正则字面量，不在循环里创建
- 优先具名导入而非命名空间导入
- 避免 barrel 文件（index 全量 re-export）
- 用专用图片组件而非 `<img>`

## 安全

- `target="_blank"` 链接加 `rel="noopener"`
- 非必要不用 `dangerouslySetInnerHTML`
- 不用 `eval()`、不直接赋值 `document.cookie`
- 校验并清洗用户输入

## Biome 之外需人工关注

业务逻辑正确性、有意义命名、架构决策、边界与错误态、用户体验（无障碍/性能/可用性）、复杂逻辑的文档。
