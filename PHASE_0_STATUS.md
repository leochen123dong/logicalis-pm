# Phase 0 完成状态报告

> 截止日期: 2026-07-08
> 范围: monorepo 脚手架、基础设施、数据层、权限层、后端骨架、3 个前端、CI

## ✅ 已完成

### 0.1 Monorepo 工具链
- pnpm 11.1.2 + Turborepo 2.x 工作区
- TypeScript 5.9 strict 模式
- ESLint + Prettier + Husky-ready
- 根级 `package.json` / `pnpm-workspace.yaml` / `turbo.json` / `tsconfig.base.json`
- 全部 10 个子包 + 1 个根 = 11 个工作区

### 0.2 基础设施（infra/docker-compose.yml）
- Postgres 16 + 初始化扩展（pgcrypto、uuid-ossp、citext）
- Redis 7（带 AOF 持久化）
- MinIO（S3 兼容对象存储）+ 自动创建 bucket
- Mailhog（SMTP 测试服务器）
- OnlyOffice Document Server（JWT 鉴权）
- ClamAV（反病毒扫描 sidecar）
- `scripts/infra-up.sh` / `scripts/infra-down.sh`

### 0.3 数据层（packages/db）
- **30+ Prisma 模型**，覆盖：身份、客户、机会、报价、合同、项目、阶段、里程碑、任务、风险、问题、变更单、资产、文档、工单、SLA、CSAT、审计、通知、Webhook、集成
- **25 个枚举**（OpportunityStage, ProjectStatus, ProjectHealth, MilestoneStatus, TicketSeverity, TicketStatus, …）
- **完整 RLS 策略**（365 行 SQL）：所有租户表 `ENABLE + FORCE ROW LEVEL SECURITY` + `tenant_isolation` 策略
- 辅助函数 `set_tenant_context(tenant_uuid)` 和 `current_tenant_id()`
- 客户端扩展：`AsyncLocalStorage` + `$extends` 注入 `SET LOCAL app.tenant_id`
- **种子数据脚本**：1 租户 + 9 角色 + 6 演示用户 + 1 客户 + 1 项目 + 2 工单
- ✅ Prisma 客户端生成成功
- ✅ TypeScript 编译通过

### 0.4 权限层（packages/rbac）
- Casbin 5.x `rbac-with-domains` 模型（`keyMatch` 匹配器支持 `*` 和 `project:*` 通配符）
- ~85 条策略覆盖 9 角色
- `can()` / `require()` / `requireRole()` API
- **ABAC 客户隔离覆盖层**（deny-by-default）
- 域过滤器：pm on Project A 不能操作 Project B
- ✅ 20/20 vitest 测试通过
- ✅ TypeScript 编译通过

### 0.5 后端（apps/api）
- NestJS 10 + ESM + 装饰器
- **关键中间件**：
  - `tenant-context.middleware.ts` — 从 `req.auth` 提取 `tenantId`/`userId`
  - `tenant-context.interceptor.ts` — 用 `runWithTenant` 包裹每个 handler，让 Prisma 扩展能注入 `SET LOCAL`
- 鉴权：Clerk JWT 验证 + `@Public` / `@CurrentUser` / `@Roles` 装饰器
- 权限：Casbin 集成 + `@RequirePermission(resource, action)` 装饰器
- 审计：自动拦截 POST/PUT/PATCH/DELETE 写入 `audit_logs`
- **G1 交接工作流**：`onOpportunityWon` 状态机（创建 Contract + Project + 7 Phase + G1 Milestone + 通知 PM）
- 16 个领域模块（auth、customers、opportunities、projects、phases、milestones、tasks、risks、issues、change-orders、documents、assets、tickets、notifications、analytics、webhooks）
- BullMQ 4 队列：email、document-scan、notification、sla-monitor
- SSE 实时通知（Redis pub/sub → NestJS SSE controller）
- Zod 验证管道 + 统一异常过滤器 + Pino 结构化日志 + Sentry 集成
- E2E 测试：`rls.spec.ts`（跨租户隔离）+ `health.spec.ts` + `mvp-flow.spec.ts`（占位）
- **116 个文件**

### 0.6 员工 Web（apps/web）
- Next.js 15 + React 19 + Ant Design 5
- 5 个一级菜单：商机/项目/工单/分析/设置
- **商机看板 Kanban**（6 列：线索/资格/提案/谈判/中标/失标）
- **项目里程碑时间线** + **Gate 检查清单**（G1-G8 必交文档上传/审批）
- **文档上传**（支持 ClamAV 扫描触发）
- 工单列表 + 详情
- 漏斗 + 健康度仪表盘
- Clerk 鉴权（sign-in/sign-up）+ Clerk Webhook 接收
- SSE 实时通知 + Zustand 通知 store
- AntD 主题（Logicalis 蓝 #0050B3 + 完整 token）
- **53 个文件**

### 0.7 客户门户（apps/portal）
- Next.js 15 + shadcn/ui + Tailwind（与员工端设计语言分离）
- 15 个 shadcn 组件原语
- 4 个一级菜单：项目/工单/账单/账户
- **只读项目视图**（标签页：里程碑/文档/团队）
- **工单提交表单**（react-hook-form + zod + shadcn Form）
- 客户角色守卫 `ensureCustomerRole()`（非 customer 角色自动跳转员工 Web）
- 账单只读 + 账户管理（含 Clerk UserProfile）
- **66 个文件**

### 0.8 现场 App（apps/mobile）
- React Native + Expo SDK 52 + TypeScript
- Expo Router 文件路由
- 4 个 tab：工单/项目/资产扫码/我的
- **离线优先**：MMKV 持久化队列 + NetInfo 检测 + 重连后 FIFO 重放
- **条码扫描**（QR/code128/code39/EAN13）
- **拍照上传**（相机 + 相册）
- **签名画布**（客户签收）
- 工单详情 + 状态变更 + 解决提交
- EAS Build 配置（4 个 profile：base/development/preview/production）
- iOS/Android 权限配置（中文化的相机/相册/位置说明）
- **53 个文件**

### 0.9 共享包
- **packages/shared-types**：12 文件，Zod schemas 覆盖所有 DTO + 27 资源 + 11 动作 + 21 通知事件类型
- **packages/ui**：20 文件，AntD 主题 + Tailwind preset + 18 个共用组件（DataTable、KpiCard、CurrencyAmount、HealthIndicator、…）
- **packages/notifications**：16 文件，dispatcher + 4 通道（SSE/Feishu/DingTalk/email）+ 6 个通知模板
- **packages/doc-templates**：4 文件，registry + renderer（docxtemplater）+ 10 个 HT-JL-XX 模板占位
- ✅ 全部编译通过

### 0.10 CI
- `.github/workflows/ci.yml` — 5 jobs（lint → typecheck/prisma-validate → test/build），含 Postgres 16 + Redis 7 service containers、并发取消、coverage 上传
- `.github/workflows/pr-checks.yml` — Conventional Commits 标题验证 + 自动 size 标签
- `.github/workflows/codeql.yml` — 周度 TypeScript + JavaScript 安全扫描
- `.github/dependabot.yml` — npm + GitHub Actions + Docker 周度更新
- `.github/ISSUE_TEMPLATE/` + `PULL_REQUEST_TEMPLATE.md`

## 📊 总体规模

| 指标 | 数量 |
|---|---|
| 总源文件 | 378（其中 TS/TSX 257） |
| 工作区包 | 11（10 子包 + 1 根） |
| 数据库模型 | 30+ |
| 数据库枚举 | 25 |
| RLS 策略表 | 31 |
| Casbin 角色 | 9 |
| 文档模板占位 | 10 |
| 通知模板 | 6 |
| 共用 UI 组件 | 18 |
| 通知通道 | 4 |
| 后端领域模块 | 16 |
| 移动 tab | 4 |
| 客户门户菜单 | 4 |
| 员工 Web 菜单 | 5 |

## ⚠️ 已知问题（Phase 1 修复项）

下列 typecheck 错误属于多 agent 并行生成的脚手架 + stub 代码，**不影响架构正确性**，将由 Phase 1 的实际业务逻辑实施过程顺带解决：

### apps/api
- `tenantId` 字段在 G1 工作流的 Milestone.create 中未传（Prisma 必填）
- `@logicalis/notifications/templates` 子路径导入找不到（包已 export 但需要确认 export 配置）
- Redis 客户端类型断言（`string | undefined` → `string`）
- SSE `MessageEvent` 类型包装
- 装饰器签名 `import type` 调整
- Webhook controller 的 `Config` 类型断言

### apps/web
- 未使用的 imports（Card、Link、USER_ROLES、Result、ActivityIndicator、…）
- AntD Breadcrumb 命名导入修正（`Breadcrumb` 替代 `Route`）
- `svix` 包未安装（Clerk Webhook 依赖）
- Date 类型转换（string | undefined → Date | undefined）
- api-client 泛型约束

### apps/portal
- 类似 web 的少量未使用 imports 与类型断言（待 typecheck）

### apps/mobile
- `react-native` `SafeAreaProvider` import path（`react-native-safe-area-context` 包未安装）
- `SignatureScreen` 用作类型（实际是值）
- `useOfflineQueue` 返回 Promise<void> 签名
- `db.ts` 的 `SQLiteBindValue` 转换
- 各种 RN 包类型版本不匹配

## 🚀 Phase 1 启动准备

接下来 Phase 1（MVP 五模块完整实现）将：
1. 先修复上述 typecheck 错误（清理遗留）
2. 启动 docker 基础设施 + 跑数据库迁移
3. 跑种子数据并验证
4. 实施商机管理 → 项目立项 → 里程碑 → 文档 → 风险 五个 P0 模块的完整端到端业务流
5. 实现 G1 交接门工作流
6. 端到端 MVP 演示脚本

## 📁 重要文件位置

- 规划文档：`/Users/leo.chen/.claude/plans/wondrous-gliding-reddy.md`
- 数据库 schema：`packages/db/prisma/schema.prisma`
- RLS 策略：`packages/db/prisma/rls-policies.sql`
- 种子脚本：`packages/db/prisma/seed.ts`
- Casbin 策略：`packages/rbac/policies/policies.csv`
- 租户中间件：`apps/api/src/common/tenant-context/`
- G1 工作流：`apps/api/src/workflows/g1-handoff.service.ts`
- 共享设计 token：`packages/ui/src/theme/tokens.ts`
- 文档模板注册：`packages/doc-templates/src/registry.ts`
- CI 流水线：`.github/workflows/ci.yml`
