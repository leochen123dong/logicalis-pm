# Change Orders API

项目变更令 CRUD 与审批。

源码：`apps/api/src/modules/change-orders/{change-orders.controller.ts,change-orders.service.ts,dto/change-order.dto.ts}`。

## 端点

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/change-orders?projectId=…` | `change_order:read` |
| GET | `/change-orders/{id}` | `change_order:read` |
| POST | `/change-orders` | `change_order:create` |
| PATCH | `/change-orders/{id}` | `change_order:update` |
| POST | `/change-orders/{id}/decision` | `change_order:approve` |

## Schema

```yaml
ChangeOrder:
  id:                  uuid
  tenantId:            uuid
  projectId:           uuid
  reason:              text                  # 数据库列名为 reason
  description:         text?
  costImpactCents:     bigint(0)
  scheduleImpactDays:  int(0)
  status:              enum(draft|pending|approved|rejected|cancelled)
  requestedByUserId:   uuid
  approverUserId:      uuid?
  approvedAt:          timestamptz?
  decisionNotes:       text?
  createdAt, updatedAt: timestamptz
```

> **DTO 与 schema 的命名差异**：`CreateChangeOrderDto` 接受 `title`，
> 但 controller 在保存时会将其映射到 DB 列 `reason`。
> 详情见 [`openapi.yaml`](../../apps/api/openapi.yaml) `CreateChangeOrderInput`。

## 审批工作流

```bash
POST /api/change-orders/<id>/decision
{
  "decision": "approve",   # or "reject"
  "note": "已与客户对齐"
}
```

- 服务层把 `approverUserId` 设为当前用户，`approvedAt` 设为 now，
  `status` 切换至 `approved` 或 `rejected`，写入 `decisionNotes`。
- 只有 `draft|pending` 的 CO 可审批；其它状态返回 400。

## 示例

```bash
# 创建
curl -X POST http://localhost:4000/api/change-orders \
  -H "Authorization: Bearer $JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "projectId":"<uuid>",
    "title":"客户要求新增 DR 测试演练",
    "description":"原合同不含此工作内容",
    "scheduleImpactDays":5,
    "costImpactCents":1500000,
    "impact":"medium",
    "requestedByUserId":"<uuid>"
  }'
```

## Edge cases

- **金额单位**：分，最小单位。
- **schema `status` vs DTO**：DB enum 是 `draft|pending|approved|rejected|cancelled`，
  DTO 注释提到 `submitted|approved|rejected|implemented|draft`；
  service 层负责两者映射。MVP 推荐使用 DB enum 文本。
- **批量审批**：未来可使用 `/decision?ids=...`，MVP 仅单条审批。
