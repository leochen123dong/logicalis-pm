# Notifications API

通知历史 + SSE 实时流。

源码：

- 历史 REST：`apps/api/src/modules/notifications/{notifications.controller.ts,notifications.service.ts}`
- SSE：`apps/api/src/notifications/{notifications.sse.controller.ts,notifications.service.ts}`

## 端点

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/notifications` | `notification:read` |
| POST | `/notifications/{id}/read` | `notification:update` |
| GET | `/notifications/sse` | （需 JWT） |

## 列表行为

```bash
GET /api/notifications?page=1&pageSize=20
# =>
{
  "data": [
    {
      "id": "...",
      "channel": "sse",
      "eventType": "opportunity.stage_changed",
      "payload": { "from": "negotiation", "to": "won" },
      "status": "read",
      "sentAt": "2026-08-01T10:00:00Z",
      "readAt": "2026-08-01T10:05:00Z"
    }
  ],
  "total": 1, "page": 1, "pageSize": 20
}
```

`NotificationsDomainService::listForUser` 按 `tenantId + userId` 过滤，
仅返回当前登录用户的通知。

## 标记已读

```bash
POST /api/notifications/<id>/read
# =>
{ "id":"...", "readAt":"2026-08-01T10:05:00Z", ... }
```

`markRead` 只设 `readAt = now`，不删除行。

## SSE 实时流

```bash
curl -N http://localhost:4000/api/notifications/sse \
  -H "Authorization: Bearer $JWT"
```

数据流：

```
id: 9c1d...-...-...-...-...
event: opportunity.stage_changed
data: {"from":"negotiation","to":"won","projectId":"..."}

```

### 服务端管线

```
domain event
  └─ emitToUser(userId, msg)           apps/api/src/notifications.service.ts
        └─ Redis PUBLISH "sse:notifications"
              └─ subscribers → user Subject
                    └─ @Sse('sse') controller → EventSource
```

每个用户最多 1 个 Subject（`Map<userId, Subject>`）。客户端断开时
Nest 取消订阅，Subject 自然释放。

### 事件类型

| Event | 触发方 |
| --- | --- |
| `notification.created` | 通用入站 |
| `opportunity.stage_changed` | 商机阶段推进 |
| `project.status_changed` | 项目状态切换 |
| `milestone.completed` | 里程碑关闭 |
| `ticket.status_changed` | 工单状态机流转 |
| `document.approved` | 文档审批通过 |
| `change_order.decided` | 变更令审批 |

### 浏览器使用

```ts
const es = new EventSource('/api/notifications/sse', {
  withCredentials: true,   // 取决于 Cookie 策略；Phase 1 用 Authorization header 较复杂
});
es.addEventListener('opportunity.stage_changed', (ev) => {
  const data = JSON.parse((ev as MessageEvent).data);
  console.log('Opportunity', data.from, '→', data.to);
});
es.onerror = () => {
  console.warn('SSE dropped; EventSource will retry');
};
```

> 当前 SSE 控制层使用 `ClerkGuard`+`RbacGuard`，依赖 `Authorization` header
> 转发。浏览器 `EventSource` 不支持自定义 header，请改用：

```ts
fetch('/api/notifications/sse', {
  headers: { Authorization: `Bearer ${getToken()}` },
});
// 然后用 'events' npm 包或自定义 reader 解析 text/event-stream
```

## Edge cases

- **多标签页**：每个标签页独立 EventSource。Subject 仍然单播。
- **离线 buffer**：SSE 不保证消息不丢；重要业务状态以 Notification 行持久化为准。
- **Redis 重启**：Subject 仍在，PUBLISH 失败的消息丢失，依赖通知重试队列。
- **跨租户**：由 RLS + `tenantId` 强制隔离。
