# Logicalis API 参考

## 概览

Logicalis 项目管理平台 REST API：从售前商机到售后运维的全生命周期。
NestJS 10 + Prisma + PostgreSQL，所有控制器在 `apps/api/src/modules/` 下，`/api`
全局前缀由 `apps/api/src/main.ts` 注入。

完整的契约定义见 [`apps/api/openapi.yaml`](../../apps/api/openapi.yaml)。
本文档侧重于上手所需的认证、错误处理、SSE 用法与各模块的深入说明。

## 认证

所有 endpoints（`/api/*`）默认需要 Clerk JWT（**除下列三个公开端点**）：

- `GET /api/health`、`GET /api/health/live`、`GET /api/health/ready`
- `POST /api/webhooks/clerk`（使用 Svix 签名校验）

请求示例：

```bash
curl http://localhost:4000/api/customers \
  -H "Authorization: Bearer <clerk_jwt>"
```

`ClerkGuard` 负责：解码 JWT → 用 `clerkUserId` 在 `users` 表中查找 →
`internalUserId`（数据库 User.id）→ 自动注入 `req.auth = { userId, tenantId, internalUserId, roles }`。
随后 `RbacGuard` 校验 `@RequirePermission('resource', 'action')` 元数据。

权限矩阵与角色见 [`packages/rbac/policies/rbac_with_domains.conf`](../../packages/rbac/policies/rbac_with_domains.conf)。

## 多租户（RLS）

数据库层面已启用 Postgres Row Level Security：

- `packages/db/prisma/rls-policies.sql` 定义所有带 `tenant_id` 表的策略。
- 每个请求在 `apps/api/src/common/tenant-context/` 中调用
  `runWithTenant(user.tenantId, () => svc.x())`，内部设置
  `SET LOCAL app.tenant_id = '<uuid>'`，RLS 立即生效。
- 即使是单租户部署，所有领域读/写都被强制收敛到当前 `tenantId`。

> 跨租户访问会被 Prisma 的 `tenantId` 过滤与 RLS 双重阻断，返回 404。

## 错误码

所有错误由 `apps/api/src/common/filters/all-exceptions.filter.ts` 统一包装：

```json
{
  "statusCode": 422,
  "error": "UNPROCESSABLE_ENTITY",
  "message": "Validation failed",
  "details": { "fieldErrors": { "name": ["Required"] } },
  "requestId": "req_abc123",
  "timestamp": "2026-07-08T08:30:00.000Z"
}
```

| Status | 含义 | 触发条件 |
| --- | --- | --- |
| 400 | `BadRequestException` | 状态机非法（如机会无法 lead→won） |
| 401 | 未携带 / JWT 无效 | `ClerkGuard` 拒绝 |
| 403 | 缺权限 | `RequirePermission` 元数据校验失败 |
| 404 | 资源不存在或被 RLS 隐藏 | `findFirst({ tenantId, id })` 返回空 |
| 422 | 校验失败 | Zod pipe 拒绝 body / query |
| 500 | 未捕获异常 | 进入 Sentry（若 `SENTRY_DSN` 已配置） |

成功响应**没有**统一 envelope，列表返回 `{ data, total, page, pageSize }`，
单资源直接返回实体字段。

## Rate Limiting

MVP 阶段**未启用**全局 rate limit。计划：

- Next.js / portal 前端：5xx 失败时由前端 TanStack Query 自动退避。
- 反爬虫：在 NGINX（部署层）配合 fail2ban。
- Phase 3 引入 token-bucket 中间件，按 `tenantId` 限速 200 RPS。

## Endpoints by Module

> 完整定义见 [`apps/api/openapi.yaml`](../../apps/api/openapi.yaml)。

### 健康检查

#### `GET /health`

简易存活探测。返回 `{ status: 'ok', timestamp }`。

```bash
curl http://localhost:4000/api/health
```

#### `GET /health/live`

Kubernetes liveness 探针。返回 `{ status: 'live' }`。

#### `GET /health/ready`

Kubernetes readiness 探针。检查 PostgreSQL 连通性。
返回 `{ status: 'ready' | 'degraded', checks: { database: 'ok' | 'fail: <reason>' }, timestamp }`。

### 认证

#### `GET /auth/me`

返回当前登录用户：

```json
{
  "userId": "user_2aX…",
  "tenantId": "9c1d...-...-...-...-...",
  "internalUserId": "8b21...-...-...-...-...",
  "roles": [
    { "role": "pm", "projectId": "9c2a..." },
    { "role": "sales", "projectId": null }
  ]
}
```

#### `POST /auth/login`

仅作兼容占位，真实登录由 Clerk SDK 在前端发起。Body 可选 `{ redirectUrl }`。

### 客户管理

详见 [`customers.md`](./customers.md)。

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/customers` | `customer:read` |
| GET | `/customers/{id}` | `customer:read` |
| POST | `/customers` | `customer:create` |
| PATCH | `/customers/{id}` | `customer:update` |
| DELETE | `/customers/{id}` | `customer:delete`（软删除） |

### 商机管理

详见 [`opportunities.md`](./opportunities.md)。

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/opportunities` | `opportunity:read` |
| GET | `/opportunities/{id}` | `opportunity:read` |
| POST | `/opportunities` | `opportunity:create` |
| PATCH | `/opportunities/{id}` | `opportunity:update` |
| POST | `/opportunities/{id}/stage` | `opportunity:update` |

### 项目管理

详见 [`projects.md`](./projects.md)。

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/projects` | `project:read` |
| GET | `/projects/{id}` | `project:read` |
| POST | `/projects` | `project:create` |
| PATCH | `/projects/{id}` | `project:update` |
| POST | `/projects/{id}/status` | `project:update` |

### 项目阶段

详见 [`phases.md`](./phases.md)。

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/phases?projectId=…` | `phase:read` |
| POST | `/phases` | `phase:create` |
| GET | `/phases/{id}` | `phase:read` |
| PATCH | `/phases/{id}` | `phase:update` |

### 里程碑

详见 [`milestones.md`](./milestones.md)。

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/milestones?projectId=…` | `milestone:read` |
| POST | `/milestones` | `milestone:create` |
| GET | `/milestones/{id}` | `milestone:read` |
| PATCH | `/milestones/{id}` | `milestone:update` |
| POST | `/milestones/{id}/complete` | `milestone:complete` |

### 任务

详见 [`tasks.md`](./tasks.md)。

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/tasks` | `task:read` |
| GET | `/tasks/{id}` | `task:read` |
| POST | `/tasks` | `task:create` |
| PATCH | `/tasks/{id}` | `task:update` |

### 风险

详见 [`risks.md`](./risks.md)。`projectId` 必传，`page`/`pageSize` 默认 1/20。

### 问题

详见 [`issues.md`](./issues.md)。`projectId` 必传。

### 变更令

详见 [`change-orders.md`](./change-orders.md)。

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/change-orders?projectId=…` | `change_order:read` |
| POST | `/change-orders` | `change_order:create` |
| GET | `/change-orders/{id}` | `change_order:read` |
| PATCH | `/change-orders/{id}` | `change_order:update` |
| POST | `/change-orders/{id}/decision` | `change_order:approve` |

### 文档

详见 [`documents.md`](./documents.md)。

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/documents` | `document:read` |
| GET | `/documents/{id}` | `document:read` |
| POST | `/documents/presign` | `document:create` |
| POST | `/documents` | `document:create` |
| POST | `/documents/{id}/decision` | `document:approve` |

### 资产

详见 [`assets.md`](./assets.md)。

### 工单

详见 [`tickets.md`](./tickets.md)。

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/tickets` | `ticket:read` |
| GET | `/tickets/{id}` | `ticket:read` |
| POST | `/tickets` | `ticket:create` |
| PATCH | `/tickets/{id}` | `ticket:update` |
| POST | `/tickets/{id}/transition` | `ticket:update` |

### 通知

详见 [`notifications.md`](./notifications.md)。

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/notifications` | `notification:read` |
| POST | `/notifications/{id}/read` | `notification:update` |
| GET | `/notifications/sse` | （SSE，需 JWT） |

### 分析仪表盘

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/analytics/dashboard` | `opportunity:read` |
| GET | `/analytics/funnel` | `opportunity:read` |

### 工作流

详见 [`workflows.md`](./workflows.md)。

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| POST | `/workflows/g1-handoff` | `project:create` |
| POST | `/workflows/g1-handoff/opportunity/{opportunityId}` | `project:create` |

### Webhook 回调

详见 [`webhooks.md`](./webhooks.md)。`POST /webhooks/clerk` 使用 Svix 签名校验。

## Webhook 回调（Clerk）

Clerk 通过 `POST /api/webhooks/clerk` 向后端推送事件。
控制器 `apps/api/src/modules/webhooks/webhooks.controller.ts`：

```ts
@Post('clerk')
@Public()                      // 不走 ClerkGuard
async clerk(@Req() req, @Headers() headers, @Body() body) { … }
```

签名校验（`webhooks.service.ts::verifySignature`）使用 Svix 算法：

1. 必需头：`svix-id`、`svix-timestamp`、`svix-signature`。
2. 服务从配置读取 `app.clerk.webhookSecret`。
3. 根据 `svix-id.timestamp.body` 计算 HMAC-SHA256，比对头字段。
4. 校验失败返回 `{ ok: false }`，**但 HTTP 仍 200**（避免 Clerk 重试风暴）。

支持的事件样例：

| `type` | 数据字段 |
| --- | --- |
| `user.created` | `data.id`、`data.email_addresses`、`data.first_name` |
| `user.updated` | 同上 |
| `user.deleted` | `data.id` |
| `organization.created` | `data.id`、`data.name` |
| `organizationMembership.created` | `data.public_user_data`、`data.role` |

## SSE 实时通知

通过 `GET /api/notifications/sse` 订阅。协议：

```
id: <notification-uuid>
event: project.status_changed
data: {"projectId":"…","from":"initiating","to":"designing"}
```

后端管线（`apps/api/src/notifications/`）：

1. 领域事件触发（商机推进到 won、G1 完成、审批决策…）。
2. 通过 `@logicalis/notifications` 包 dispatch 到 `sse:notifications` Redis channel。
3. 每个 worker 订阅 channel，把事件推到自己 userId 的 RxJS Subject。
4. 客户端的 SSE 连接收到 `MessageEvent`。

事件类型示例（由业务决定 `eventType`）：

| Event | 含义 |
| --- | --- |
| `notification.created` | 通用入站 |
| `opportunity.stage_changed` | 阶段推进 |
| `project.status_changed` | 项目状态推进 |
| `milestone.completed` | 里程碑完成 |
| `ticket.status_changed` | 工单流转 |
| `document.approved` | 文档审批通过 |
| `change_order.decided` | 变更令决策 |

客户端推荐使用 `EventSource` 浏览器 API，并实现自动重连：

```ts
const es = new EventSource('/api/notifications/sse', { withCredentials: true });
es.addEventListener('opportunity.stage_changed', (ev) => {
  const data = JSON.parse(ev.data);
  // …更新 store / toast
});
es.onerror = () => { /* EventSource 自动重连 */ };
```

## 错误处理最佳实践

- **401 / 403**：重新登录或刷新 token；3 次后给 toast。
- **404**：用 `tenantId` 全局过滤后查不到，提示"无权限或已删除"，避免泄漏资源是否存在。
- **422**：从 `error.details.fieldErrors` 渲染表单字段级红字。
- **5xx**：把所有 5xx 上报到 Sentry（自动），用户层显示"系统繁忙，请稍后重试"。
- 客户端对所有写操作采用 idempotency key：当前实现尚未要求，后续版本将允许
  `Idempotency-Key` header 防重复。
