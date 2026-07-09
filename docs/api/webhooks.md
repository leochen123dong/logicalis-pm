# Webhooks API

入站 webhook 接收端（Clerk）。

源码：`apps/api/src/modules/webhooks/{webhooks.controller.ts,webhooks.service.ts}`。

## 端点

| 方法 | 路径 | 鉴权 |
| --- | --- | --- |
| POST | `/webhooks/clerk` | Svix 签名（**无 JWT**） |

> 这是当前**唯一**入站 webhook。`WebhookOutbox` 表用于出站。
> 没有 `/webhooks/{id}` 单查端点。

## 签名校验

Clerk 通过 Svix 推送 HTTP 头：

```
svix-id: msg_2aX…
svix-timestamp: 1719846000
svix-signature: v1,base64(hmacSha256(secret, "${svix-id}.${svix-timestamp}.${body}"))
```

`webhooks.service.ts::verifySignature`：

```ts
verifySignature(secret, headers, rawBody) {
  const id = headers['svix-id'];
  const ts = headers['svix-timestamp'];
  const sig = headers['svix-signature'];
  // …拼接字符串，HMAC-SHA256 比对
}
```

校验通过则进入 `handleClerk({ type, data })`：

- 验证失败：返回 `{ ok: false }`，但 HTTP **仍 200**（避免 Clerk 指数重试）。
- 验证通过：执行对应分支并返回 `{ ok: true }`。

> 若 `app.clerk.webhookSecret` 未配置，则跳过校验（仅本地开发）；
> 生产**必须**配置。

## 事件示例

```json
{
  "type": "user.created",
  "data": {
    "id": "user_2aX…",
    "email_addresses": [{"id":"idn_…","email_address":"alice@example.com"}],
    "first_name": "Alice",
    "last_name": "Wong"
  }
}
```

| `type` | 数据字段 | 后端动作 |
| --- | --- | --- |
| `user.created` | `id`、邮箱、姓名 | 在 `users` 表创建一行 |
| `user.updated` | 同上 | 同步姓名 / 头像 |
| `user.deleted` | `id` | 软删（`deletedAt = now`） |
| `organization.created` | `id`、`name` | （可选）多租户预留 |
| `organizationMembership.created` | `public_user_data`、`role` | 写 `user_roles` |

> 当前 controller 仅含最小骨架 `handleClerk({type, data})`；
> 上述每种类型的具体分支由后续 PR 填充。

## payload 格式

Controller 接受：

```typescript
{ type: string; data: Record<string, unknown> }
```

整个 body 必须能被 Svix 校验通过；`rawBody` 必须是发送端的**原始**字节串
（非重新 JSON 化的串）。Nest 默认会丢原始字节；`apps/api/src/main.ts` 通过
`rawBody` middleware 重新捕获。

## Edge cases

- **重试**：失败返回 200 让 Clerk 不重试。如果 service 内部抛错会被
  global filter 转 500，则 Clerk 会重试 — 此处请确保 handleClerk 内
  异常处理充分。
- **重复事件**：webhook_id (`svix-id`) 可用于去重（schema 待加 `webhook_inbox`
  表）。
- **本地开发**：可用 `ngrok http 4000` 把 Clerk dashboard 指向本机。
