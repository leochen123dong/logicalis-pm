# Logicalis 项目管理平台

> 为系统集成商 Logicalis（罗卓尼斯）打造的全生命周期项目管理平台。覆盖售前商机 → 项目立项 → 交付实施 → 验收交付 → 售后运维。参与者：销售、售前、项目经理、设计、实施、售后、客户。

## 目录

- [业务范围](#业务范围)
- [架构概览](#架构概览)
- [技术栈](#技术栈)
- [本地开发](#本地开发)
- [目录结构](#目录结构)
- [核心工作流](#核心工作流)
- [路线图](#路线图)
- [贡献](#贡献)

## 业务范围

- **网络基础设施**: Cisco、Aruba、H3C、华为等交换机、路由器、无线
- **服务器基础设施**: HPE、Dell、Lenovo 服务器与超融合
- **网络安全**: Fortinet、Palo Alto、Check Point、深信服、奇安信
- **云服务**: Azure、阿里云、华为云
- **管理与服务**: 托管服务、运维、维保

典型客户：金融、政府、能源、制造、互联网企业。

## 架构概览

```
                     ┌─────────────────────────────────────┐
                     │       客户门户 (Next.js 15 + shadcn/ui)│
                     └────────────────┬────────────────────┘
                                      │
┌────────────────┐   ┌────────────────▼────────────────────┐
│ 现场 App       │   │   API (NestJS 10 + Prisma + Postgres)│
│ (RN + Expo)    ├───┤                                      │
└────────────────┘   │   • 商机/项目/工单核心模块            │
                     │   • Casbin RBAC + Postgres RLS         │
┌────────────────┐   │   • BullMQ / Redis                     │
│ 员工 Web       ├───┤   • MinIO (S3 兼容)                   │
│ (Next.js+AntD) │   │   • OnlyOffice 文档编辑                │
└────────────────┘   └──────────────┬───────────────────────┘
                                   │
                    ┌──────────────▼───────────────┐
                    │  Postgres 16 │ Redis 7 │ MinIO │
                    │  OnlyOffice  │ ClamAV         │
                    └──────────────────────────────┘
```

## 技术栈

| 层 | 选型 |
|---|---|
| 员工 Web | Next.js 15 + React 19 + AntD 5 + TanStack Query |
| 客户门户 | Next.js 15 + React 19 + shadcn/ui + Tailwind |
| 现场 App | React Native + Expo + TanStack Query |
| 后端 | NestJS 10 + Prisma + PostgreSQL 16 |
| 认证 | Clerk (MVP) |
| 权限 | Casbin `rbac-with-domains` + Postgres RLS |
| 存储 | MinIO (S3 兼容) |
| 文档 | docxtemplater + OnlyOffice |
| 队列 | BullMQ + Redis |
| 监控 | Sentry + OpenTelemetry |
| 反病毒 | ClamAV |
| 部署 | Docker Compose → Kubernetes |

## 本地开发

### 前置环境

- Node.js >= 20.11
- pnpm >= 9
- Docker + Docker Compose

### 一键启动

```bash
# 安装依赖
pnpm install

# 启动基础设施（Postgres、Redis、MinIO、OnlyOffice、Mailhog、ClamAV）
pnpm infra:up

# 数据库迁移 + 种子
pnpm db:migrate
pnpm db:seed

# 启动开发服务器（web :3000、portal :3001、api :4000）
pnpm dev
```

### 各应用独立运行

```bash
pnpm --filter @logicalis/api dev          # 后端
pnpm --filter @logicalis/web dev          # 员工仪表盘
pnpm --filter @logicalis/portal dev       # 客户门户
pnpm --filter @logicalis/mobile dev       # 现场 App（Expo）
```

### 默认账号（seed 数据）

| 角色 | 邮箱 | 密码 |
|---|---|---|
| 销售 | alice@logicalis.demo | Demo@123 |
| 售前 | bob@logicalis.demo | Demo@123 |
| 项目经理 | carol@logicalis.demo | Demo@123 |
| 实施工程师 | dave@logicalis.demo | Demo@123 |
| 售后工程师 | erin@logicalis.demo | Demo@123 |
| 客户 | cust@acme.demo | Demo@123 |

## 目录结构

```
.
├── apps/
│   ├── api/        # NestJS 后端
│   ├── web/        # 员工仪表盘
│   ├── portal/     # 客户门户
│   └── mobile/     # 现场 App
├── packages/
│   ├── db/         # Prisma schema + migrations
│   ├── ui/         # 共用 UI 组件
│   ├── shared-types/  # Zod schemas
│   ├── rbac/       # Casbin 策略
│   ├── doc-templates/  # HT-JL-XX 模板
│   └── notifications/  # Feishu/DingTalk/SSE
├── infra/
│   └── docker-compose.yml
└── scripts/
```

## 核心工作流

### G1 — 售前 → 项目交接

销售推进商机到 `won` → 自动创建 Contract + Project + 种子化 7 阶段 → 创建 Milestone G1（含 5 个必交 artifact: HT-JL-01/02/03-1、SOW、Contract）→ 通知 PM → 全部 artifact 上传并审批 → G1 自动关闭、Phase L4 解锁。

详细文档见 `docs/workflows/`。

## 路线图

- **Phase 0** (Week 1-2): 脚手架 + 基础设施 + Auth
- **Phase 1** (Week 3-10): MVP - P0 五模块（商机/项目/里程碑/文档/风险）
- **Phase 2** (Month 3-6): 方案库 + 投标 + 采购 + 实施 + 验收 + 财务 + 客户门户完整
- **Phase 3** (Month 6-9): ITSM + CMDB + SLA + Analytics + AI SOW drafter

详细规划见 `/Users/leo.chen/.claude/plans/wondrous-gliding-reddy.md`。

## 贡献

- Conventional Commits
- PR 必须 CI 全绿 + 至少一位 reviewer
- 架构决策写入 `docs/adr/NNNN-name.md`
- 测试覆盖：service 单测 ≥ 70%，关键业务流 e2e

## 许可

内部使用，未经授权禁止外发。
