# Assets API

资产/设备台账（CMDB 一部分）。

源码：`apps/api/src/modules/assets/{assets.controller.ts,assets.service.ts,dto/asset.dto.ts}`。

## 端点

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/assets` | `asset:read` |
| GET | `/assets/{id}` | `asset:read` |
| POST | `/assets` | `asset:create` |
| PATCH | `/assets/{id}` | `asset:update` |

## Schema

```yaml
Asset:
  id:              uuid
  tenantId:        uuid
  projectId:       uuid?
  customerId:      uuid?
  vendor:          string
  model:           string
  serialNumber:    string                 # 租户内唯一
  macAddress:      string?(<=40)
  assetTag:        string?
  siteCode:        string?
  firmwareVersion: string?(<=80)
  installDate:     date?
  warrantyEnd:     date?
  status:          enum(ordered|received|in_stock|installed|retired)
  metadata:        jsonb
  createdAt, updatedAt: timestamptz
```

## 示例

```bash
curl -X POST http://localhost:4000/api/assets \
  -H "Authorization: Bearer $JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "projectId":"<uuid>",
    "customerId":"<uuid>",
    "vendor":"Cisco",
    "model":"Catalyst 9300-48P",
    "serialNumber":"FOC1234ABCD",
    "macAddress":"00:1B:0D:00:00:01",
    "site":"BJ-DC1",
    "firmware":"17.09.04a",
    "warrantyEnd":"2029-08-30"
  }'
```

## Edge cases

- **`serialNumber` 唯一**：跨 tenant 仍然唯一索引 `(tenantId, serialNumber)`，
  重复直接 500。
- **DTO `vendor / model` 可选**：schema 中两列都非空；service 层在
  save 前用默认值兜底，**强烈建议** UI 校验必填。
- **状态机**：`ordered → received → in_stock → installed → retired`，
  MVP 不限制任意方向，PATCH 直接覆盖。
- **关联工单 / 合同**：`assetId` 反向由工单侧维护。
