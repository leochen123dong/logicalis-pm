# 架构决策记录（ADR）索引

> **Logicalis 罗卓尼斯项目管理平台** 的架构决策归档。
>
> 每份 ADR 记录一个重要的架构选型决策、上下文、备选方案与最终决定。

---

## 索引

| 编号 | 标题 | 状态 | 日期 |
|------|------|------|------|
| [0001](./0001-monorepo-pnpm-turborepo.md) | Monorepo 工程结构（pnpm + Turborepo） | Accepted | 2026-07-09 |
| [0002](./0002-framework-choices.md) | 技术栈与框架选型（Next.js 15 + NestJS 10 + Prisma 5） | Accepted | 2026-07-09 |
| [0003](./0003-authentication-clerk.md) | 身份认证方案（Clerk MVP → WorkOS/Keycloak 演进） | Accepted | 2026-07-09 |
| [0004](./0004-rbac-casbin-postgres-rls.md) | RBAC 授权模型（Casbin + PostgreSQL Row-Level Security） | Accepted | 2026-07-09 |
| [0005](./0005-database-postgresql-multi-tenant.md) | 数据库与多租户策略（PostgreSQL 16 + RLS） | Accepted | 2026-07-09 |
| [0006](./0006-file-storage-minio.md) | 对象存储方案（MinIO 自托管 + S3 兼容） | Accepted | 2026-07-09 |
| [0007](./0007-notification-architecture.md) | 通知架构（自定义派发器 + BullMQ + Redis Pub/Sub） | Accepted | 2026-07-09 |
| [0008](./0008-document-templates-docxtemplater.md) | 文档模板方案（docxtemplater + OnlyOffice） | Accepted | 2026-07-09 |
| [0009](./0009-state-machine-approach.md) | 业务状态机方案（手写状态类 → Temporal 演进） | Accepted | 2026-07-09 |
| [0010](./0010-deployment-strategy.md) | 部署策略（Docker Compose → Kubernetes） | Accepted | 2026-07-09 |

---

## 关于本目录

### 什么是 ADR？

**Architectural Decision Record（架构决策记录）** 是一种轻量级的文档形式，用于记录项目中重要的架构决策。每份 ADR 回答三个核心问题：

1. **Context（上下文）**：我们面对什么问题？有什么约束？
2. **Decision（决策）**：我们最终选择了什么方案？为什么？
3. **Consequences（后果）**：这个选择带来了哪些正面与负面影响？

ADR 的核心价值不在于"记录正确答案"，而在于：

- **保留决策背景**：6 个月后新人加入项目时，能理解"为什么当时这样选"
- **避免重复讨论**：已经在 ADR 中否决的方案，不必每次重提
- **促进评审**：决策可被团队评审、挑战、修订
- **审计与合规**：审计部门能追溯关键架构决策的演进

### 我们使用的格式：MADR

本目录采用 **MADR**（Markdown Architectural Decision Records）格式。MADR 是 ADR 社区最流行的轻量级格式之一，特点：

- 纯 Markdown，可在 GitHub/GitLab 直接渲染
- 结构清晰但不过度模板化
- 适合 5-15 分钟写完一份
- 社区广泛采用（GitHub Stars 4k+）

参考：[https://adr.github.io/madr/](https://adr.github.io/madr/)

### ADR 的生命周期

每份 ADR 有 4 种状态：

- **Proposed（提议）**：正在讨论，尚未决定
- **Accepted（接受）**：已被架构组接受，作为现行决策
- **Deprecated（弃用）**：不再适用（但仍可作为历史参考）
- **Superseded（被取代）**：被更新的 ADR 取代（需在 ADR 中链接到新版本）

当一份 ADR 被取代时，**不应删除原文件**，而是：

1. 将原文件状态改为 `Superseded by ADR-XXXX`
2. 在新 ADR 的 References 中链接旧文件
3. 保留历史可追溯性

---

## 如何写一份新 ADR

### 步骤 1：确定 ADR 编号

下一份 ADR 的编号为当前最大编号 + 1。例如当前最大编号为 `0010`，则新 ADR 编号为 `0011`。

文件名约定：`NNNN-kebab-case-title.md`，例如 `0011-event-bus-redis-streams.md`。

### 步骤 2：复制以下模板

```markdown
# NNNN. 简短标题

- **Status**: Proposed
- **Date**: YYYY-MM-DD
- **Deciders**: 决策者（架构组 / Tech Lead / 全员评审）

## Context and Problem Statement
[用 2-3 段说明背景：我们面对什么问题？有什么约束？什么力量在博弈？]

## Decision Drivers
- [驱动决策的因素 1]
- [驱动决策的因素 2]
- [驱动决策的因素 3]
- [通常 3-6 个]

## Considered Options
1. [选项 A]
2. [选项 B]
3. [选项 C]
4. [可选更多]

## Decision Outcome

Chosen option: "[X]"，因为 [核心理由]。

[详细描述落地方案：使用什么库、什么版本、如何集成。]

### Consequences

**Good:**
- [正面后果 1]
- [正面后果 2]

**Bad:**
- [负面后果 + Mitigation]

## Pros and Cons of the Options

### [Option A]
[列出该选项的优缺点]

### [Option B]
[列出该选项的优缺点]

### [Option C]
[列出该选项的优缺点]

## References
- [相关链接 1]
- [相关链接 2]
- [内部计划文档路径]
```

### 步骤 3：完成并提交 PR

1. 在 `docs/adr/` 中创建新文件
2. 在本 README.md 的索引表格中添加新行
3. 提交 Pull Request，标题格式 `[ADR-NNNN] 简短标题`
4. 至少 2 位架构组成员 Review 通过后合并
5. 合并后将状态从 `Proposed` 改为 `Accepted`

### 写 ADR 的最佳实践

1. **简短优先**：200-500 行最佳，超过 800 行应拆分
2. **决策明确**：不要写"我们评估了所有方案"，明确写出"我们选择了 X"
3. **诚实面对 Bad**：承认每个决策都有代价，不要粉饰
4. **可被挑战**：使用"驱动因素"而非"我们的偏好"，让评审者能挑战
5. **链接充分**：所有外部库/服务都应附 vendor 文档链接
6. **避免事后合理化**：记录决策当时的认知，而非事后追溯
7. **保持原子**：一份 ADR 回答一个问题，不混多个决策
8. **中文内容、英文标识符**：业务描述用简体中文，代码/库名/命令保持英文

---

## 相关文档

- **项目总计划**：`~/.claude/plans/wondrous-gliding-reddy.md`
- **架构图**：`docs/architecture/`（待补充）
- **运维 Runbook**：`docs/runbook/`（待补充）
- **API 契约**：`docs/api/openapi.yaml`（待补充）

---

## 维护说明

- 本目录由架构组维护
- 任何团队成员都可提议新 ADR（通过 PR）
- ADR 修改（即使是 Accepted 状态）也需要 PR + 评审
- 每年 1 月进行一次 ADR 审计，标记过时的决策

---

**最后更新**：2026-07-09
**维护者**：架构组（罗卓尼斯平台团队）