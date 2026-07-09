# 0007. 通知架构（自定义派发器 + BullMQ + Redis Pub/Sub + SSE）

- **Status**: Accepted
- **Date**: 2026-07-09
- **Deciders**: 架构组

## Context and Problem Statement

罗卓尼斯平台需要在多个业务节点触发通知，覆盖以下场景：

| 业务事件 | 通道 | 优先级 | 时延要求 |
|---------|------|--------|---------|
| 工单新分配 | 飞书 IM + 邮件 + 站内 SSE | 高 | < 30s |
| 工单 SLA 即将超时 | 飞书 + 钉钉 | 高 | < 1min |
| 文档上传完成 | 邮件 + 站内 SSE | 中 | < 1min |
| 客户合同到期 | 邮件 + 钉钉（客户经理） | 中 | 1 天内 |
| 系统公告 | 全员 SSE + 全员邮件 | 低 | < 5min |
| 审计异常告警 | 邮件（管理员） | 高 | 实时 |
| OCR/PDF 生成完成 | 站内 SSE | 中 | < 10s |

我们面临的关键约束：

1. **多通道异构**：飞书（自建机器人）、钉钉（开放平台）、邮件（SMTP）、站内 SSE 各自的 SDK 与协议完全不同
2. **模板化**：每个通道有不同富文本格式（飞书用 interactive card、邮件用 HTML、钉钉用 markdown）
3. **重试与去重**：飞书偶发超时、邮件 SMTP 失败、SSE 客户端断连，都需要可靠重试
4. **租户隔离**：客户 A 的通知不能发到客户 B 的钉钉群
5. **频率控制**：避免对同一用户短时间内重复推送（"通知风暴"）
6. **中国优先**：飞书、钉钉是国内 IM 主流，必须原生支持

## Decision Drivers

- **DR-1**：必须原生支持飞书、钉钉、邮件、SSE 四个通道
- **DR-2**：模板化（Handlebars / EJS 风格）必须易维护
- **DR-3**：必须支持重试、退避、去重
- **DR-4**：必须支持租户隔离（每个租户独立的飞书/钉钉凭证）
- **DR-5**：必须可扩展（未来加企业微信、Slack 等）
- **DR-6**：依赖数量最小化，避免引入庞大的 SaaS

## Considered Options

1. **自建派发器（`@lgl/notifier`）+ BullMQ + Redis Pub/Sub** ← 当前选择
2. **Temporal 工作流**
3. **Knock（多通道通知 SaaS）**
4. **OneSignal（推送为主）**
5. **Novu（开源通知基础设施）**
6. **自建 WebSocket 服务（无队列）**

## Decision Outcome

Chosen option: **"Custom dispatcher package + BullMQ workers + Redis pub/sub for SSE"**

具体落地：

### 派发器设计（`@lgl/notifier`）
- **抽象层**：`INotificationChannel` 接口（`send(channel, payload)`、`getTemplate(name)`、`render(template, context)`）
- **通道实现**：
  - `FeishuChannel`（基于飞书自建机器人 Webhook，支持 interactive card）
  - `DingtalkChannel`（基于钉钉开放平台群机器人 Webhook）
  - `EmailChannel`（基于 Nodemailer + SMTP，支持 HTML、附件）
  - `SSEChannel`（基于 Redis Pub/Sub，向客户端推送）
- **模板**：Handlebars 模板，按 `(channel, event_type)` 二维 key 存储
- **多租户凭证**：每个租户的飞书/钉钉 webhook 配置存储在 `notification_credential` 表，按 `tenant_id` 隔离

### 队列与重试（BullMQ）
- **队列**：`notification:dispatch`（按通道分队列：`notification:feishu`、`notification:email` 等）
- **Job 结构**：
  ```typescript
  {
    tenantId: 'uuid',
    channel: 'feishu',
    template: 'ticket-assigned',
    context: { ticketId, assigneeName, ... },
    retryCount: 0,
    idempotencyKey: 'uuid'
  }
  ```
- **重试策略**：指数退避（1s → 5s → 30s → 5min → 30min），最多 5 次
- **去重**：`idempotencyKey` 在 Redis 中保留 24 小时
- **失败处理**：5 次失败后写入 `notification_failed` 表，触发管理员告警

### SSE 实现
- **后端**：NestJS SSE endpoint `GET /api/v1/notifications/stream`
- **消息总线**：Redis Pub/Sub（`pubsub.channel = notification:<tenant_id>:<user_id>`）
- **认证**：通过 URL query token（短期 JWT）握手
- **重连**：客户端 `EventSource` 自动重连，服务端记录 last-event-id 实现断点续传
- **心跳**：每 15 秒发送 `:ping` 注释帧保持连接活跃

### 模板渲染
- 使用 **Handlebars** 6.x（轻量、Mustache 兼容）
- 模板文件存放在 `apps/api/src/notifications/templates/`
- 支持 `{{tenant.name}}`、`{{ticket.title}}`、`{{#if ticket.overdue}}红色{{/if}}` 语法
- 模板版本化（`templates/v1/feishu/ticket-assigned.json`、`templates/v2/...`）

### 通知中心（数据库）
- `notification` 表：所有发送过的通知（含状态、租户、用户、模板、渲染后的 payload）
- 用户可登录 Web/Portal 查看历史
- 支持"标记已读"

### Consequences

**Good:**

- **依赖最小**：只用 `bullmq` + `nodemailer` + `ioredis` + `@larksuiteoapi/node-sdk`，无庞大 SaaS
- **通道可插拔**：新增企业微信只需实现 `INotificationChannel` 接口
- **多租户原生**：`tenant_id` 一等字段，飞书/钉钉凭证按租户隔离
- **可靠投递**：BullMQ + Redis 持久化保证至少一次投递
- **模板化**：非工程师可读懂 Handlebars 模板并维护
- **中国优先**：飞书、钉钉用官方 Webhook，无需 VPN
- **运营可见**：`notification` 表提供完整通知历史，可做漏发分析

**Bad:**

- **自建成本**：派发器、模板管理、SSE 客户端重连等需自研。**Mitigation**：抽象层清晰，新通道接入 ≤ 1 天
- **SSE 单向**：SSE 只能服务端 → 客户端，客户端 → 服务端仍需 REST。**Mitigation**：业务可接受（SSE 仅做推送）
- **客户端断连恢复复杂**：需要实现 last-event-id + resume token。**Mitigation**：使用 NestJS 内置 SSE + EventSource polyfill
- **飞书/钉钉 Webhook 偶发限流**：飞书自建机器人限流 100 次/分钟。**Mitigation**：BullMQ rate limiter + 队列分片
- **邮件投递到达率**：自建 SMTP 邮件易进垃圾箱。**Mitigation**：使用阿里云 DirectMail 或 SendGrid 作为 relay

## Pros and Cons of the Options

### 自建派发器 + BullMQ + Redis Pub/Sub

完全自研，最大灵活度。`@lgl/notifier` 包内聚所有通道适配、模板、重试、限流逻辑。

**Pros:**

- 零 SaaS 锁定
- 通道可插拔
- 多租户原生
- 中国通道优先

**Cons:**

- 开发成本（~2 人周）
- SSE 断连恢复需自研
- 邮件投递到达率需运营优化

### Temporal

Temporal 是 workflow-as-code 的现代工作流引擎，强类型、可视化、长跑任务。

**Pros:**

- 强类型工作流定义
- 跨天/跨月任务
- 自动重试 + 信号 + 查询

**Cons:**

- 学习曲线（Workflow / Activity / Signal 概念）
- 运维复杂（Temporal Server + Cassandra/PostgreSQL）
- 对于"发通知"这种短任务 over-engineered
- 与 BullMQ 生态重叠

### Knock

Knock 是云端通知基础设施 SaaS，提供统一 API + 多通道 + 模板 + 用户偏好。

**Pros:**

- 5 分钟集成多通道
- 模板与可视化编辑器
- 用户偏好管理（"不想收到邮件"）

**Cons:**

- SaaS 锁定
- 国内通道（飞书、钉钉）支持弱
- 价格按 MAU 计费（>$500/月 1 万 MAU）
- 无法 on-premise

### OneSignal

OneSignal 是推送通知（Push）领域的领导者，专注移动端。

**Pros:**

- 移动 Push 顶级体验
- iOS/Android/Web Push 完整

**Cons:**

- 国内 Push 通道弱
- 飞书/钉钉/邮件支持弱
- 我们的核心场景不是 Push

### Novu

Novu 是开源的通知基础设施（与 Knock 对标的开源版），2023 年起 GitHub Stars 快速增长（~33k）。

**Pros:**

- 开源免费
- 与 Knock 类似的多通道 + 模板 + 用户偏好
- 自托管可选

**Cons:**

- 飞书/钉钉无官方 channel adapter
- 社区文档较新
- 生态尚不成熟

### 自建 WebSocket 服务（无队列）

直接 WebSocket 双工通信，不经过队列。

**Pros:**

- 极简，零依赖

**Cons:**

- 不可靠（服务重启即丢消息）
- 无重试
- 无去重
- 无法支撑邮件/飞书等异步通道

## References

- BullMQ 官方文档 — [https://docs.bullmq.io/](https://docs.bullmq.io/)
- 飞书自定义机器人 — [https://open.feishu.cn/document/client-docs/bot-v3/add-custom-bot](https://open.feishu.cn/document/client-docs/bot-v3/add-custom-bot)
- 钉钉群机器人 — [https://open.dingtalk.com/document/orgapp/custom-robot-access](https://open.dingtalk.com/document/orgapp/custom-robot-access)
- Nodemailer — [https://nodemailer.com/](https://nodemailer.com/)
- Redis Pub/Sub — [https://redis.io/docs/manual/pubsub/](https://redis.io/docs/manual/pubsub/)
- Server-Sent Events (SSE) 规范 — [https://html.spec.whatwg.org/multipage/server-sent-events.html](https://html.spec.whatwg.org/multipage/server-sent-events.html)
- Handlebars 模板 — [https://handlebarsjs.com/](https://handlebarsjs.com/)
- Knock 文档 — [https://docs.knock.app/](https://docs.knock.app/)
- Novu 文档 — [https://docs.novu.co/](https://docs.novu.co/)