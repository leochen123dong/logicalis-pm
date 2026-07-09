# 0005. 数据库与多租户策略（PostgreSQL 16 + 共享 Schema + RLS）

- **Status**: Accepted
- **Date**: 2026-07-09
- **Deciders**: 架构组

## Context and Problem Statement

罗卓尼斯平台需要持久化 30+ 实体（Project、Ticket、Device、Customer、Contract、Document、SLA、AuditLog 等），覆盖工单全生命周期。当前阶段（Phase 0-2）服务单一组织（约 50-100 人内部 + 30-50 客户），但系统集成业务的客户天然多租户——每个客户公司应视为独立租户。

我们面临的核心问题是：**如何在 Day 1 就建立可演进的租户隔离架构？** 三种典型路径：

| 方案 | 隔离强度 | 运维成本 | 跨租户分析 |
|------|---------|---------|----------|
| **DB-per-tenant** | 最强 | 极高 | 困难 |
| **Schema-per-tenant** | 强 | 中 | 困难 |
| **共享 Schema + `tenant_id` 列 + RLS** | 中（DB 层强） | 低 | 容易 |
| **共享 Schema + `tenant_id` 列（无 RLS）** | 弱（仅应用层） | 低 | 容易 |

行业案例：
- **Salesforce**：DB-per-tenant（极端隔离）
- **Slack**：Schema-per-tenant（早期）/ 共享 Schema + tenant_id（后期）
- **GitHub**：共享 Schema + `repository_id` 列 + RLS 风格
- **Linear**：共享 Schema + RLS
- **ByteBase**：共享 Schema + tenant_id + RLS（性能已验证）

我们要：在 Phase 0-2 单组织场景下使用**共享 Schema + `tenant_id` + RLS**，但 schema 设计要为 Phase 3 的 Schema-per-tenant 演进留余地。

## Decision Drivers

- **DR-1**：MVP 阶段必须能在 1 周内完成 schema 设计与 migration 流程跑通
- **DR-2**：所有租户数据必须有 DB 层强制隔离（即使应用层漏检也不泄露）
- **DR-3**：跨租户聚合查询（如平台运营 Dashboard）必须简单
- **DR-4**：未来 Phase 3 接入企业级客户时支持 Schema-per-tenant 演进
- **DR-5**：30+ 实体的 Migration 流程必须可控、可回滚
- **DR-6**：连接池必须能承载 100 并发而不耗尽 PostgreSQL max_connections

## Considered Options

1. **共享 Schema + `tenant_id` 列 + PostgreSQL Row-Level Security** ← 当前选择
2. **Schema-per-tenant（`tenant_<id>` schema）**
3. **DB-per-tenant**
4. **共享 Schema + `tenant_id` 列（无 RLS）**

## Decision Outcome

Chosen option: **"共享 Schema + tenant_id 列 + PostgreSQL Row-Level Security"**

具体落地：

### Schema 设计原则
- **每张业务表必带**：`id UUID PRIMARY KEY`、`tenant_id UUID NOT NULL`、`created_at TIMESTAMPTZ`、`updated_at TIMESTAMPTZ`、`deleted_at TIMESTAMPTZ NULL`（软删）
- **`tenant_id` 必有索引**：`CREATE INDEX idx_ticket_tenant ON ticket(tenant_id, created_at DESC);`
- **复合主键策略**：`id` 单一主键，`tenant_id` 不进主键（避免 cascade 复杂化）
- **外键统一跨租户**：业务表外键不限定租户，依赖 RLS 强制隔离

### 启用 RLS
```sql
ALTER TABLE ticket ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_select ON ticket
  FOR SELECT USING (tenant_id = current_setting('app.current_tenant')::UUID);
CREATE POLICY tenant_isolation_modify ON ticket
  FOR ALL USING (tenant_id = current_setting('app.current_tenant')::UUID);
```

### 连接池与 GUC
- 使用 **PgBouncer**（transaction pooling mode）作为连接池
- 每次请求由 NestJS `TenantInterceptor` 在 transaction 开头执行：
  ```sql
  SET LOCAL app.current_tenant = '<tenant_uuid>';
  ```
- `SET LOCAL` 在 transaction 结束后自动失效，避免连接复用泄漏

### Migration 工具
- 使用 **Prisma Migrate**（`prisma migrate dev` / `prisma migrate deploy`）
- 所有 migration 文件存放在 `apps/api/prisma/migrations/`，按时间排序
- CI 中 `prisma migrate status` 强制与生产对齐
- 重大 schema 变更使用 expand-contract 模式（先加列 → 写双写 → 切读 → 删旧列）

### 跨租户分析
- 平台管理员（PLATFORM_ADMIN）需要"看所有租户"的能力
- 实现方式：`SET app.bypass_rls = 'true';`（仅 PLATFORM_ADMIN 角色可触发）
- 报表 ETL 走专用 service account，绕过 RLS

### Phase 3 演进路径
- 当某客户达到 500 GB+ 数据或合规要求时，将其迁出到独立 Schema：
  1. `CREATE SCHEMA tenant_<id>;`
  2. `ALTER TABLE ticket SET SCHEMA tenant_<id>;`（含数据迁移）
  3. 应用层通过 `search_path` 路由
- ORM 层抽象：`PrismaClient` 的 `$extends` 允许按 tenant 切换 schema

### Consequences

**Good:**

- **DB 层强制隔离**：即使 Prisma query 忘记加 `where: { tenant_id }`，PostgreSQL 也只返回当前 tenant 的行
- **运维简单**：单库单 schema，备份/恢复/监控统一
- **跨租户分析容易**：运营 Dashboard、ETL、报表无需特殊处理
- **性能验证充分**：ByteBase 在其 2024 年技术博客中公布，10 万租户共享 Schema + RLS 性能开销 < 5%
- **未来演进路径清晰**：Schema-per-tenant 是渐进式迁移，不需要重写应用
- **连接池友好**：transaction pooling 让 100 并发只占用 ~10 个 PostgreSQL 连接

**Bad:**

- **索引膨胀**：每张表的索引都包含 `tenant_id`，索引体积略大。**Mitigation**：把 `tenant_id` 作为复合索引前缀（`idx(tenant_id, created_at)`）
- **RLS 调试心智**：忘记 `SET app.current_tenant` 时查询返回空集而非报错，需要监控告警。**Mitigation**：`TenantInterceptor` 强制设置，未设置时直接 401
- **跨租户事务困难**：需要跨 tenant 写时需绕开 RLS（用 PLATFORM_ADMIN 角色）。**Mitigation**：尽量避免跨租户事务
- **Schema-per-tenant 迁移复杂**：Phase 3 升级时数据迁移需停机或双写窗口。**Mitigation**：expand-contract migration 模式

## Pros and Cons of the Options

### 共享 Schema + tenant_id 列 + PostgreSQL RLS

主流 B2B SaaS 选型。ByteBase 2024 年技术博客验证：10 万租户 + 1 亿行/表的规模，RLS 性能开销 < 5%。PostgreSQL RLS 自 9.5 起 GA，稳定可靠。

**Pros:**

- DB 层强制隔离（应用层漏检也无妨）
- 运维成本最低（单库）
- 跨租户分析简单
- 未来可演进到 Schema-per-tenant

**Cons:**

- 单库单点（高可用需 streaming replication）
- 巨型租户可能拖慢整体（noisy neighbor）
- RLS 调试需心智模型

### Schema-per-tenant

PostgreSQL 原生支持 schema 隔离。隔离强度高，介于 DB-per-tenant 与共享 Schema 之间。

**Pros:**

- 隔离强度高（DDL 也能隔离）
- 备份/恢复可按 schema 拆分
- 适合合规要求严格的客户

**Cons:**

- 跨租户查询需要 `UNION ALL` 多个 schema，极慢
- Migration 需在所有 schema 重复执行（Prisma migrate 支持但运维复杂）
- 连接数与 schema 数线性增长
- 监控/告警需要 schema 维度统计

### DB-per-tenant

极端隔离，每个客户一个独立 PostgreSQL 实例。

**Pros:**

- 隔离强度最高
- 单租户故障不影响其他
- 适合金融/医疗合规

**Cons:**

- 运维成本极高（10+ 数据库实例）
- 跨租户分析几乎不可能
- Migration 需在所有实例执行
- 连接池资源消耗大

### 共享 Schema + tenant_id 列（无 RLS）

最简单，但依赖应用层 100% 正确。

**Pros:**

- 极简
- 应用层控制最灵活

**Cons:**

- 单点错误即泄露（Prisma query 漏写 `where` 即返回所有 tenant 数据）
- 不符合审计级要求
- 不可接受（DR-3 不达标）

## References

- PostgreSQL 16 官方文档 — [https://www.postgresql.org/docs/16/](https://www.postgresql.org/docs/16/)
- PostgreSQL Row-Level Security — [https://www.postgresql.org/docs/16/ddl-rowsecurity.html](https://www.postgresql.org/docs/16/ddl-rowsecurity.html)
- Prisma Migrate 文档 — [https://www.prisma.io/docs/orm/prisma-migrate](https://www.prisma.io/docs/orm/prisma-migrate)
- PgBouncer 文档 — [https://www.pgbouncer.org/](https://www.pgbouncer.org/)
- ByteBase 多租户 RLS 实践 — [https://www.bytebase.com/blog/multi-tenant-database-with-postgresql-row-level-security-and-tenant-id/](https://www.bytebase.com/blog/multi-tenant-database-with-postgresql-row-level-security-and-tenant-id/)
- Crunchy Data 多租户 RLS 教程 — [https://www.crunchydata.com/blog/multi-tenant-rls](https://www.crunchydata.com/blog/multi-tenant-rls)
- Supabase RLS 文档 — [https://supabase.com/docs/guides/auth/row-level-security](https://supabase.com/docs/guides/auth/row-level-security)