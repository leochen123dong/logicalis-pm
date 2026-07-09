# 0009. 业务状态机方案（手写状态类 MVP → Temporal Phase 3）

- **Status**: Accepted
- **Date**: 2026-07-09
- **Deciders**: 架构组

## Context and Problem Statement

罗卓尼斯平台的业务流程有明确的"状态流转"需求：

### 1. 工单生命周期
```
DRAFT → ASSIGNED → IN_PROGRESS → PENDING_REVIEW → APPROVED → CLOSED
        ↘ CANCELLED    ↘ BLOCKED ↗
                     ↘ REJECTED ↗
```

### 2. G1-G8 交付门
项目从立项到验收需通过 8 个质量门：
- G1 立项评审 → G2 方案确认 → G3 设备到货 → G4 安装完成 → G5 联调通过 → G6 试运行 → G7 验收 → G8 归档
- 每个 Gate 有进入条件、退出条件、责任人、SLA

### 3. 商机阶段
线索 → 商机 → 方案 → 谈判 → 合同 → 交付 → 回款

### 4. SLA 与超时
- 工单 24 小时未响应 → 黄色告警
- 48 小时未响应 → 红色告警
- 跨日、跨周、跨月任务（SLA 计算）

我们的设计约束：
1. **状态流转必须校验**：不允许 `DRAFT → CLOSED`（跳过中间步骤）
2. **每个状态有权限**：只有特定角色可执行特定转换
3. **转换需记录审计日志**：谁、何时、为什么
4. **长时间任务（Gate 等待客户签字可能 7 天）需要持久化**
5. **可视化合规**：状态图需可被 PMO 审查

## Decision Drivers

- **DR-1**：状态流转校验必须 100% 准确（业务合规）
- **DR-2**：状态转换代码必须易读、可单元测试
- **DR-3**：可视化（状态图、当前状态、历史）必须对业务友好
- **DR-4**：跨日任务（SLA）必须可靠（重启不丢）
- **DR-5**：MVP 阶段不过度工程化
- **DR-6**：未来 Phase 3 引入复杂跨天工作流时有清晰演进路径

## Considered Options

1. **手写状态类（NestJS Service + Transition Validation）** ← MVP 当前选择
2. **XState（成熟状态机库）**
3. **BullMQ delayed jobs（无状态机库）**
4. **Temporal workflows（企业级工作流）**
5. **DB 触发器（PostgreSQL Trigger）**
6. **自研 DSL 状态机引擎**

## Decision Outcome

Chosen option: **"Hand-coded state classes in MVP (NestJS services with transition validation), plan Temporal for cross-day workflows (gates, SLA) in Phase 3"**

具体落地：

### MVP 实现（手写状态类）

#### 状态定义
```typescript
// apps/api/src/tickets/state/ticket-state.ts
export enum TicketStatus {
  DRAFT = 'DRAFT',
  ASSIGNED = 'ASSIGNED',
  IN_PROGRESS = 'IN_PROGRESS',
  PENDING_REVIEW = 'PENDING_REVIEW',
  BLOCKED = 'BLOCKED',
  REJECTED = 'REJECTED',
  APPROVED = 'APPROVED',
  CLOSED = 'CLOSED',
  CANCELLED = 'CANCELLED',
}

// 转换表（白名单）
export const TICKET_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  [TicketStatus.DRAFT]: [TicketStatus.ASSIGNED, TicketStatus.CANCELLED],
  [TicketStatus.ASSIGNED]: [TicketStatus.IN_PROGRESS, TicketStatus.CANCELLED],
  [TicketStatus.IN_PROGRESS]: [
    TicketStatus.PENDING_REVIEW,
    TicketStatus.BLOCKED,
    TicketStatus.CANCELLED,
  ],
  [TicketStatus.BLOCKED]: [TicketStatus.IN_PROGRESS, TicketStatus.CANCELLED],
  [TicketStatus.PENDING_REVIEW]: [
    TicketStatus.APPROVED,
    TicketStatus.REJECTED,
  ],
  [TicketStatus.REJECTED]: [TicketStatus.IN_PROGRESS, TicketStatus.CANCELLED],
  [TicketStatus.APPROVED]: [TicketStatus.CLOSED],
  [TicketStatus.CLOSED]: [],
  [TicketStatus.CANCELLED]: [],
};
```

#### 转换服务
```typescript
// apps/api/src/tickets/state/ticket-state.service.ts
@Injectable()
export class TicketStateService {
  async transition(ticketId: string, target: TicketStatus, actor: User, reason?: string) {
    return this.prisma.$transaction(async (tx) => {
      const ticket = await tx.ticket.findUniqueOrThrow({ where: { id: ticketId } });
      
      // 1. 校验当前状态
      const current = ticket.status as TicketStatus;
      if (!TICKET_TRANSITIONS[current].includes(target)) {
        throw new IllegalTransitionError(current, target);
      }
      
      // 2. 校验权限（Casbin）
      const allowed = await this.casbin.enforce(
        actor.id, 'ticket', `transition:${current}->${target}`, ticket.projectId
      );
      if (!allowed) throw new ForbiddenTransitionError(actor.id, current, target);
      
      // 3. 执行转换
      const updated = await tx.ticket.update({
        where: { id: ticketId },
        data: { status: target, status_changed_at: new Date() },
      });
      
      // 4. 写审计
      await tx.ticketStateLog.create({
        data: {
          ticketId, fromStatus: current, toStatus: target,
          actorId: actor.id, reason,
        },
      });
      
      // 5. 触发副作用（通知、Webhook 等）
      await this.eventBus.emit('ticket.state.changed', { ticket: updated, from: current, to: target });
      
      return updated;
    });
  }
}
```

#### 状态历史查询
```sql
SELECT * FROM ticket_state_log
WHERE ticket_id = $1
ORDER BY created_at ASC;
```

### Phase 3 演进（Temporal）

适用场景：
- **G1-G8 门控**：每个门有 7-30 天 SLA，需自动超时升级
- **跨日 SLA 计算**：工单 48 小时响应超时自动改状态 + 通知
- **补偿事务**：文档生成失败时回滚整个工单创建流程

具体集成：
```typescript
// Phase 3 实现示例
import { proxyActivities, startChild } from '@temporalio/workflow';

export async function projectGateWorkflow(projectId: string) {
  // G1: 立项评审
  await waitForGateApproval('G1', { sla: '7d', approver: 'CUSTOMER_MANAGER' });
  
  // G2-G8 类似
  await waitForGateApproval('G2', { sla: '14d', approver: 'ENGINEER_LEAD' });
  // ...
}
```

### Consequences

**Good:**

- **零额外依赖**：MVP 不引入 XState / Temporal 等库，依赖体积小
- **代码直白**：`if (!TICKET_TRANSITIONS[current].includes(target))` 一目了然
- **强类型**：TypeScript enum + Record 提供完整 IDE 智能提示
- **事务一致性**：`prisma.$transaction` 保证"转换 + 审计 + 副作用原子化"
- **审计完整**：`ticket_state_log` 表记录所有历史
- **可视化容易**：把 `TICKET_TRANSITIONS` 导出为 mermaid 状态图
- **测试简单**：单元测试覆盖所有合法/非法转换对

**Bad:**

- **长期任务无内置支持**：G1-G8 等待客户签字 7 天需自己实现 cron。**Mitigation**：Phase 3 引入 Temporal
- **状态图分散**：多个领域（工单、项目、商机）各自维护转换表，无统一引擎。**Mitigation**：提取 `lib/state-machine` 通用基类
- **跨天 SLA 计算需额外实现**：48 小时响应超时需自己实现定时器。**Mitigation**：MVP 用 BullMQ delayed jobs 实现简单超时
- **复杂状态机难以表达**：如嵌套状态机（"工单内含子任务，子任务有独立状态"）。**Mitigation**：评估是否需要 XState
- **Phase 3 切换成本**：从手写到 Temporal 是范式转变，业务代码需重写。**Mitigation**：状态转换服务接口保持稳定（`transition(ticketId, target, actor)`），切换 Temporal 时只改实现

## Pros and Cons of the Options

### 手写状态类（NestJS Service）

最朴素、最直接的实现。在 TypeScript 强类型加持下，白名单转换表 + 服务方法已经足够。

**Pros:**

- 零依赖
- 代码直白
- 强类型
- 事务一致
- 审计完整

**Cons:**

- 长期任务需自实现
- 跨天 SLA 需 BullMQ + 定时器
- 状态图分散在多个领域

### XState

XState 是 W3C State Chart XML（SCXML）标准的 JavaScript 实现，2024 年 v5 发布。

**Pros:**

- 状态图可视化（stately.ai）
- 嵌套状态机、并行状态
- 类型安全（v5 用 TypeScript 重写）
- 可视化调试器

**Cons:**

- 学习曲线（state、event、action、guard、context 概念）
- 集成 NestJS 需手写适配
- 长期任务仍需配合 Temporal/BullMQ

### BullMQ delayed jobs（无状态机库）

直接用 BullMQ 的 `delay` 选项实现状态超时，不引入状态机库。

**Pros:**

- 简单
- 已在我们依赖中

**Cons:**

- 不表达业务状态（仅"延迟执行任务"）
- 状态流转校验需手写
- 无法建模嵌套/并行状态

### Temporal workflows

Temporal 是 workflow-as-code 的现代工作流引擎（Uber/Forked from Cadence）。

**Pros:**

- 跨天/跨月任务原生支持
- 自动重试 + 信号 + 查询
- 可视化（Temporal Web UI）
- 强类型（TypeScript SDK）

**Cons:**

- 运维复杂（Temporal Server + Cassandra/PostgreSQL + Workers）
- 学习曲线（Workflow / Activity / Signal / Query 概念）
- 引入 ~50MB 依赖
- 对 MVP 短任务 over-engineered

### DB 触发器（PostgreSQL Trigger）

在数据库层面用 Trigger 校验状态转换。

**Pros:**

- DB 层强制（即使应用层漏检也拦截）
- 性能好

**Cons:**

- 业务逻辑在 SQL 中，难以维护
- 触发器调试困难
- 不支持跨表事务（通知等副作用）

### 自研 DSL 状态机引擎

定义 `*.fsm.json` 配置，由通用引擎解析执行。

**Pros:**

- 可视化配置（PM 可编辑）
- 通用引擎复用

**Cons:**

- 自研成本高
- DSL 设计需多轮迭代
- MVP 阶段不值得

## References

- Temporal 工作流 — [https://temporal.io/blog/building-reliable-systems-temporal](https://temporal.io/blog/building-reliable-systems-temporal)
- XState v5 — [https://stately.ai/docs/xstate](https://stately.ai/docs/xstate)
- BullMQ Delayed Jobs — [https://docs.bullmq.io/guide/jobs/delayed](https://docs.bullmq.io/guide/jobs/delayed)
- 有限状态机模式 — [https://refactoring.guru/design-patterns/state](https://refactoring.guru/design-patterns/state)
- W3C SCXML 标准 — [https://www.w3.org/TR/scxml/](https://www.w3.org/TR/scxml/)
- 工单状态机最佳实践（Zendesk） — [https://support.zendesk.com/hc/en-us/articles/4408821942938](https://support.zendesk.com/hc/en-us/articles/4408821942938)