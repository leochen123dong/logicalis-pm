# Tickets API

售后工单全生命周期。

源码：`apps/api/src/modules/tickets/{tickets.controller.ts,tickets.service.ts,dto/ticket.dto.ts}`。

## 端点

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/tickets` | `ticket:read` |
| GET | `/tickets/{id}` | `ticket:read` |
| POST | `/tickets` | `ticket:create` |
| PATCH | `/tickets/{id}` | `ticket:update` |
| POST | `/tickets/{id}/transition` | `ticket:update` |

## Schema

```yaml
Ticket:
  id:               uuid
  tenantId:         uuid
  customerId:       uuid
  contractId:       uuid?
  assetId:          uuid?
  code:             string                 # 租户内唯一
  subject:          string(1..200)
  descriptionMd:    text?(1..10000)
  severity:         enum(P1|P2|P3|P4)
  status:           enum(new|triaged|in_progress|pending_customer|resolved|closed|reopened)
  source:           enum(email|phone|portal|feishu|monitor|api)
  createdByUserId:  uuid
  assignedToUserId: uuid?
  slaPolicyId:      uuid?
  tags:             string[]
  openedAt:         timestamptz(now)
  firstResponseAt:  timestamptz?
  resolvedAt:       timestamptz?
  closedAt:         timestamptz?
  metadata:         jsonb
  createdAt, updatedAt: timestamptz
  deletedAt:        timestamptz?
```

## 状态机

合法转换（其他返回 400）：

| from | allowed to |
| --- | --- |
| `new` | `triaged`, `closed` |
| `triaged` | `in_progress`, `pending_customer`, `closed` |
| `in_progress` | `pending_customer`, `resolved`, `closed` |
| `pending_customer` | `in_progress`, `resolved`, `closed` |
| `resolved` | `closed`, `reopened` |
| `closed` | `reopened` |
| `reopened` | `triaged`, `in_progress`, `closed` |

`POST /api/tickets/{id}/transition` 推荐方式：

```bash
curl -X POST http://localhost:4000/api/tickets/<id>/transition \
  -H "Authorization: Bearer $JWT" \
  -H "Content-Type: application/json" \
  -d '{"status":"in_progress","noteMd":"已联系现场，开始排障"}'
```

## 工单事件

状态变化都会写入 `TicketEvent`（审计）。
`TicketEventType` 包括 `created|status_changed|assigned|commented|attachment_added|sla_warning|sla_breach|resolved|closed|reopened`。

当前 MVC 层不暴露 `GET /tickets/{id}/events`；前端可使用工单详情字段
（`firstResponseAt`、`resolvedAt`、`closedAt`）做轻量渲染。如需时间线，
需在 Phase 2 添加事件表端点。

## 示例：创建

```bash
curl -X POST http://localhost:4000/api/tickets \
  -H "Authorization: Bearer $JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "customerId":"<uuid>",
    "assetId":"<uuid>",
    "subject":"核心交换机 A1 启动不了",
    "descriptionMd":"端口 LED 全黑，已尝试重启无效",
    "severity":"P1",
    "source":"portal"
  }'
```

## Edge cases

- **`severity` 越大越紧急**：`P1 = 4hr response`（由 SLA 策略实际决定）。
- **自动 SLA 计算**：`openedAt` 写入即开始计时，`firstResponseAt` /
  `resolvedAt` 由 `transition` 接口填充。
- **`PATCH` vs `transition`**：元数据（subject / assignee / severity）走
  PATCH；状态切换走 transition，绕开状态机校验会有副作用。
- **`source: 'feishu'` / `'monitor'` / `'api'`**：来自集成通道，前端不应手动指定。
