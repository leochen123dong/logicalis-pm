# Customers API

客户主数据。

源码：`apps/api/src/modules/customers/{customers.controller.ts,customers.service.ts,dto/customer.dto.ts}`。

## 端点

| 方法 | 路径 | 权限 | 说明 |
| --- | --- | --- | --- |
| GET | `/customers` | `customer:read` | 分页列表 |
| GET | `/customers/{id}` | `customer:read` | 详情 |
| POST | `/customers` | `customer:create` | 创建 |
| PATCH | `/customers/{id}` | `customer:update` | 部分更新 |
| DELETE | `/customers/{id}` | `customer:delete` | 软删除 |

> 没有 `/customers/{id}/contacts` 子路由；`Contact` 模型在 schema 中保留，
> 但尚未暴露 HTTP 接口。MVP 通过 `attributes` JSON 字段暂存若干联系人信息。

## Schema

```yaml
Customer:
  id:                uuid
  tenantId:          uuid
  name:              string(1..200)
  slug:              string?            # 唯一索引 (tenantId, slug)
  industry:          string?(<=80)
  size:              enum?(sme|mid_market|enterprise|global)
  region:            string?
  ownerUserId:       uuid?
  attributes:        jsonb
  createdAt, updatedAt: timestamptz
  deletedAt:         timestamptz?
```

`CreateCustomerInput` 必填 `name`，其他字段全部可选。
`UpdateCustomerInput = CreateCustomerInput.partial()`。
`ListCustomersQuery` 支持 `q`（name 模糊，case-insensitive）、`page`、`pageSize`。

## 示例

```bash
# 创建客户
curl -X POST http://localhost:4000/api/customers \
  -H "Authorization: Bearer $JWT" \
  -H "Content-Type: application/json" \
  -d '{"name":"ACME Corp","industry":"Manufacturing","size":"enterprise"}'

# 分页查询
curl "http://localhost:4000/api/customers?q=ACME&page=1&pageSize=20" \
  -H "Authorization: Bearer $JWT"

# 软删
curl -X DELETE http://localhost:4000/api/customers/<id> \
  -H "Authorization: Bearer $JWT"
```

## 响应示例

```json
{
  "id": "9c1d...",
  "tenantId": "...",
  "name": "ACME Corp",
  "industry": "Manufacturing",
  "size": "enterprise",
  "region": null,
  "ownerUserId": null,
  "attributes": {},
  "createdAt": "2026-07-01T08:00:00Z",
  "updatedAt": "2026-07-01T08:00:00Z",
  "deletedAt": null
}
```

## Edge cases

- **同名客户**：未强制唯一，按 `name` 模糊搜索返回多结果。
- **软删除后查询**：`DELETE` 设置 `deletedAt`，所有 list / get 默认过滤 `deletedAt: null`。
- **跨租户访问**：返回 404，不会暴露资源是否存在。
- **空 attributes**：写入 `{}` 而非 `null`，与 schema 默认值一致。
