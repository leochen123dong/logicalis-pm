# Opportunities API

商机管理，从 `lead` 到 `won/lost` 的全阶段跟踪。

源码：`apps/api/src/modules/opportunities/{opportunities.controller.ts,opportunities.service.ts,dto/opportunity.dto.ts}`。

## 端点

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/opportunities` | `opportunity:read` |
| GET | `/opportunities/{id}` | `opportunity:read` |
| POST | `/opportunities` | `opportunity:create` |
| PATCH | `/opportunities/{id}` | `opportunity:update` |
| POST | `/opportunities/{id}/stage` | `opportunity:update` |

## Schema

```yaml
Opportunity:
  id:                uuid
  tenantId:          uuid
  customerId:        uuid
  name:              string(1..200)
  stage:             enum(lead|qualified|proposal|negotiation|won|lost)
  amountCents:       bigint(default 0)
  currency:          string(3)             # ISO 4217
  expectedCloseDate: date?
  ownerUserId:       uuid?
  source:            string?
  lostReason:        string?
  customFields:      jsonb
  createdAt, updatedAt: timestamptz
  deletedAt:         timestamptz?
```

`CreateOpportunityInput` 必填 `customerId` 与 `name`。

## 阶段转换

`POST /opportunities/{id}/stage` 请求：

```json
{ "stage": "qualified", "note": "需求已对齐" }
```

合法转换（其它转换返回 400）：

| from | allowed to |
| --- | --- |
| `lead` | `qualified`, `lost` |
| `qualified` | `proposal`, `lost` |
| `proposal` | `negotiation`, `lost` |
| `negotiation` | `won`, `lost` |
| `won` | （终态） |
| `lost` | （终态） |

**重要**：当转换为 `won` 时，`OpportunitiesService::transitionStage`
会自动调用 `G1HandoffService::onOpportunityWon(opp.id, tenantId)`：

1. 创建 `Contract`（status=draft）。
2. 创建 `Project`（status=initiating），从 lifecycle 模板种子化 phases。
3. 创建 `Milestone G1`，`required_artifacts` 含任命书、联络单、沟通纪要、SOW、Contract。
4. 派单给 PM，触发 Feishu/DingTalk 通知。

详见 [`workflows.md`](./workflows.md)。

## 示例

```bash
# 创建
curl -X POST http://localhost:4000/api/opportunities \
  -H "Authorization: Bearer $JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "customerId":"<uuid>",
    "name":"ACME Network Refresh 2026",
    "amountCents":120000000,
    "currency":"CNY",
    "expectedCloseDate":"2026-09-30"
  }'

# 推进至 won
curl -X POST http://localhost:4000/api/opportunities/<id>/stage \
  -H "Authorization: Bearer $JWT" \
  -H "Content-Type: application/json" \
  -d '{"stage":"won","note":"客户已签合同"}'
```

## 详情字段

`GET /opportunities/{id}` 在 `Prisma::findFirst` 中额外 `include`：
`customer`、`quotes`。前端可直接渲染关联信息而无需二次查询。

## Edge cases

- **跨租户 bug**：升级务必保留 `tenantId` 条件。
- **stage=won 后再调用 stage 推进**：返回 400，因为 `won` 无 outgoing 转换。
- **自动 G1 触发失败**：`runWithTenant` 会抛出，整个 stage 调用失败回滚，
  数据库保持原 stage。前端应提示重试。
- **`amountCents` 不存小数**：使用 `BigInt` 字段，分是整数最小单位。
- **列表分页默认 20 / 上限 200**。
