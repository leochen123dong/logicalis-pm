# Projects API

项目立项与生命周期推进。

源码：`apps/api/src/modules/projects/{projects.controller.ts,projects.service.ts,dto/project.dto.ts}`。

## 端点

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/projects` | `project:read` |
| GET | `/projects/{id}` | `project:read` |
| POST | `/projects` | `project:create` |
| PATCH | `/projects/{id}` | `project:update` |
| POST | `/projects/{id}/status` | `project:update` |

> 没有 `/projects/{id}/health` 端点（仪表盘聚合见 `/analytics/dashboard`）。

## Schema

```yaml
Project:
  id:           uuid
  tenantId:     uuid
  customerId:   uuid
  contractId:   uuid?
  code:         string(1..50)         # 租户内唯一
  name:         string(1..200)
  pmUserId:     uuid?
  status:       enum(initiating|designing|procuring|implementing|testing|accepted|on_hold|cancelled)
  health:       enum(on_track|at_risk|off_track)
  plannedStart: date?
  plannedEnd:   date?
  actualStart:  date?
  actualEnd:    date?
  budgetCents:  bigint(default 0)
  currency:     string
  metadata:     jsonb
  createdAt, updatedAt: timestamptz
  deletedAt:    timestamptz?
```

## 自动创建路径

通常由 `G1HandoffService::onOpportunityWon` 创建，并把 `lifecycle`
模板里的 7 个 phase 种子化。手工 `POST /projects` 主要用于运维补单 / 测试。

## 状态切换

```bash
POST /api/projects/<id>/status
{
  "status": "designing",
  "note": "G1 关闭，PM 已确认"
}
```

合法转换由 `ProjectsService::transitionStatus` 中的状态机保证。
非法转换抛出 `BadRequestException`，返回 400。

## 示例

```bash
curl -X POST http://localhost:4000/api/projects \
  -H "Authorization: Bearer $JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "customerId":"<uuid>",
    "code":"PRJ-2026-001",
    "name":"ACME Network Refresh",
    "pmUserId":"<uuid>",
    "status":"initiating",
    "health":"on_track",
    "plannedStartDate":"2026-08-01",
    "plannedEndDate":"2026-12-31"
  }'
```

## Edge cases

- **同租户 `code` 唯一**：违反时 Prisma 抛 `P2002`，被 Nest filter 转 500，
  应用层应在 UI 校验。
- **切换至 `cancelled`**：建议先 PATCH 设 `actualEnd`，再 POST `/status`。
- **更新 health**：用 PATCH，不要用 `/status`（后者只切 `status`）。
- **预算金额**：BigInt，分单位，避免浮点误差。
