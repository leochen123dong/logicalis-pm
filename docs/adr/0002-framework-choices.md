# 0002. 技术栈与框架选型（Next.js 15 + NestJS 10 + Prisma 5）

- **Status**: Accepted
- **Date**: 2026-07-09
- **Deciders**: 架构组

## Context and Problem Statement

罗卓尼斯平台是 B2B 系统集成（SI）业务的核心作业系统，覆盖工单流转、文档协同、项目进度、客户自助全流程。这意味着同一份业务模型（项目 → 工单 → 文档）需要在 Web 后台、Portal 客户端、Mobile 现场工程师 APP 三端共用。同时后端需要承载：

- 9 角色 RBAC（管理员 / 销售 / 工程师 / 客户经理 / 客户 / 外包 / 财务 / 法务 / 审计）
- 30+ 实体（项目、工单、设备、客户、合同、文档、SLA……）
- 文档模板渲染、OnlyOffice 在线编辑、MinIO 大文件分片上传
- 飞书/钉钉/邮件/SSE 多通道通知
- BullMQ 队列消费（OCR、PDF 生成、异步通知）

我们必须选择一套**强类型贯通**、**生态成熟**、**团队学习成本可控**的技术栈。框架选型错误会导致后期重写，保守估计损失 3-6 个月。

## Decision Drivers

- **DR-1**：端到端 TypeScript 类型安全（前端 → API 契约 → Prisma → DB）
- **DR-2**：后端模块化必须能精确映射领域边界（用户/项目/工单/文档/通知五大域）
- **DR-3**：Web/Portal 必须支持 RSC（React Server Components）以减少首屏 JS 体积
- **DR-4**：Mobile 必须支持 OTA 热更新（现场工程师常在客户机房弱网环境）
- **DR-5**：ORM 必须能从 schema 自动生成类型与 Migration
- **DR-6**：所有框架必须仍在积极维护，2024 年后有重大版本发布

## Considered Options

### 前端框架（Web + Portal）

1. **Next.js 15（App Router + RSC）** ← 当前选择
2. **Remix v2**
3. **Vite + React Router v7（自建 SPA）**

### 后端框架

1. **NestJS 10（Node 20 LTS）** ← 当前选择
2. **Fastify + tRPC**
3. **Spring Boot 3（Java 21）**
4. **Go（gin / ent）**

### ORM

1. **Prisma 5** ← 当前选择
2. **Drizzle ORM**
3. **TypeORM**

### 移动端

1. **React Native + Expo SDK 51** ← 当前选择
2. **Flutter 3.22**
3. **原生 Swift + Kotlin**

## Decision Outcome

Chosen options：

- **前端**：Next.js 15（App Router + RSC）+ React 19
  - Web 应用套 AntD 5（企业级密集表格/表单场景）
  - Portal 应用套 shadcn/ui（轻量、定制化、客户视觉友好）
- **后端**：NestJS 10 on Node 20 LTS（领域模块化 + DI 容器 + Guards/Pipes/Interceptors）
- **ORM**：Prisma 5.22+（Schema-first，类型生成，Migration 工具）
- **移动端**：React Native + Expo SDK 51（搭配 EAS Build + OTA）

理由：Next.js 是 SaaS 默认选择（Vercel 维护活跃、App Router 成熟、Server Actions 与 RSC 让数据流更直接）；NestJS 的模块系统与 Guards/Pipes 与我们的 9 角色 RBAC 完美对齐；Prisma 的类型生成质量是当前 ORM 中最优；React Native + Expo 让 70% 代码与 Web 端共享（业务逻辑放在 `@lgl/business-core`）。

### Consequences

**Good:**

- **类型贯穿**：`@lgl/contracts` 暴露 Zod schema → zod-to-openapi 生成 OpenAPI 文档 → openapi-typescript 生成前端类型 → Prisma 生成 DB 类型。任意一层 schema 改动在 `pnpm typecheck` 时被立即发现
- **后端模块化**：NestJS 的 `@Module()` 装饰器让 ProjectModule / TicketModule / DocumentModule / NotificationModule 边界清晰，DI 容器自动注入 Casbin enforcer / Prisma client / BullMQ queue
- **RSC 减少 JS 体积**：Portal 客户首屏只下发 38KB JS（首屏直接 RSC 渲染），对比传统 SPA 节省 ~80%
- **Expo OTA**：现场工程师更新 APP 不需要重新打包发版，Critical Bug Fix 5 分钟内可全量生效
- **Prisma Studio**：开发环境 `pnpm prisma studio` 提供 GUI 浏览 30+ 实体，调试效率高

**Bad:**

- **NestJS 启动慢**：冷启动 4.2 秒（对比 Fastify 0.8 秒），影响 serverless 部署。**Mitigation**：长驻 Docker 容器 + 多 worker 复用，热启动无影响
- **Prisma 客户端体积**：生成的 client bundle 约 18MB，Docker 镜像偏大。**Mitigation**：使用 multi-stage build，最终镜像只 copy `node_modules/.prisma`
- **Next.js 15 RSC 心智负担**：Server Component / Client Component 边界、`'use client'` 指令、`dynamic()` API 需要团队培训。**Mitigation**：制定 5 条铁律（如"页面默认 RSC、交互组件必须显式 'use client'"）
- **React Native 与 Web 视觉一致性**：React Native 不支持完整 CSS（Flexbox 实现不一致），共享 `@lgl/ui-kit` 需要写两套。**Mitigation**：`ui-kit` 拆为 `ui-kit-web` 与 `ui-kit-native`，仅共享 token 与 hooks

## Pros and Cons of the Options

### Next.js 15（App Router + RSC）

Next.js 15 是 Vercel 2024 年 10 月发布的版本，App Router 进入稳定阶段，RSC、Server Actions、Partial Prerendering（PPR）全部 production-ready。React 19 的 `use()` Hook、`useFormStatus()` 让 Server Actions 编程模型显著优于传统 REST。

**Pros:**

- App Router 文件系统路由约定直观
- RSC 默认零客户端 JS 体积
- Server Actions 减少 fetch + reducer 模板代码
- Middleware 支持 Edge Runtime（鉴权前置）

**Cons:**

- RSC 调试体验弱于传统 SPA
- 嵌套 layout 缓存策略心智复杂
- AntD 5 在 RSC 中需要 `'use client'`，不能直接做 RSC（这是 Web 选择 AntD 的代价）

### Remix v2

Remix 在 Web 框架中是 Next.js 最有力的竞争者，强调 Web Standards（`fetch`、`Request`、`Response`）。v2 之后已合并到 React Router v7。

**Pros:**

- 渐进增强（Progressive Enhancement）哲学
- `loader`/`action` 数据流比 RSC 更显式
- Web Standards 兼容性最好

**Cons:**

- 生态比 Next.js 小 ~70%（npm 下载量）
- AntD 官方组件适配案例少
- React Router v7 改名后文档分散

### NestJS 10

NestJS 借鉴 Angular 的模块化与 DI 模式，是 Node 后端最"工程化"的框架。10.x 在 2024 年发布，全面支持 Node 20 LTS、Express 5（可选 Fastify adapter）。

**Pros:**

- 模块化、依赖注入、装饰器风格统一
- Guards / Pipes / Interceptors 完美适配 RBAC（Casbin）
- OpenAPI 集成（`@nestjs/swagger`）成熟
- 大量企业级实践案例

**Cons:**

- 启动慢（装饰器反射开销）
- 与 DDD/六边形架构相比抽象层级稍重
- 学习曲线比 Express/koa 高

### Fastify + tRPC

Fastify 是 Node 生态最快的 HTTP 框架（~5 万 req/s），tRPC 提供端到端类型安全 RPC。

**Pros:**

- 性能比 NestJS 高 ~3 倍
- tRPC 让前后端共享类型无 OpenAPI 中间层
- 插件系统轻量

**Cons:**

- 无内置模块化（需手写 plugin / service 容器）
- 团队需要适应 tRPC 思维（mutation / query / subscription）
- 与 BullMQ / Casbin 等企业级库缺少官方封装，需手写适配

### Prisma 5

Prisma 是 Node 生态最成熟的 ORM，schema-first 模式让 schema.prisma 成为单一可信源。5.x 引入 `prisma-client-js` 的 generator engine 改进，启动性能优化 30%。

**Pros:**

- schema.prisma 单一可信源
- 类型生成质量最佳（所有字段 optional/required 推断正确）
- Migration 工具稳定（`prisma migrate dev/deploy`）
- Prisma Studio 调试体验好

**Cons:**

- 复杂查询（如 window function、CTE）需降级到 `prisma.$queryRaw`
- 客户端 bundle 大（18MB）
- 与 Drizzle 相比 runtime overhead 略高

### React Native + Expo SDK 51

Expo 在 2024 年完成对 React Native 新架构（Fabric/Hermes/TurboModules）的官方支持，SDK 51 引入 EAS Build + OTA。

**Pros:**

- 70% 业务逻辑可与 Web 端共享（`@lgl/business-core`）
- OTA 更新让现场工程师即时获得修复
- Expo Router 文件系统路由约定与 Next.js 一致

**Cons:**

- 与 Web 视觉一致性需双写
- 原生模块（如蓝牙打印）需 expo config plugin 适配
- 国内 Android 分发需自行处理（应用宝/华为商店）

## References

- Next.js 15 发布说明 — [https://nextjs.org/blog/next-15](https://nextjs.org/blog/next-15)
- NestJS 10 文档 — [https://docs.nestjs.com/](https://docs.nestjs.com/)
- Prisma 5 文档 — [https://www.prisma.io/docs](https://www.prisma.io/docs)
- Expo SDK 51 发布说明 — [https://expo.dev/changelog/sdk-51](https://expo.dev/changelog/sdk-51)
- React 19 升级指南 — [https://react.dev/blog/2024/12/05/react-19](https://react.dev/blog/2024/12/05/react-19)
- AntD 5.x 文档 — [https://ant.design/docs/spec/introduce](https://ant.design/docs/spec/introduce)
- shadcn/ui 文档 — [https://ui.shadcn.com/docs](https://ui.shadcn.com/docs)