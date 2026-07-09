# Phases API

项目的生命周期阶段（模板：L1–L7 默认）。属于项目子资源，列表接口需传 `projectId`。

源码：`apps/api/src/modules/phases/{phases.controller.ts,phases.service.ts,dto/phase.dto.ts}`。

## 端点

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/phases?projectId=…` | `phase:read` |
| GET | `/phases/{id}` | `phase:read` |
| POST | `/phases` | `phase:create` |
| PATCH | `/phases/{id}` | `phase:update` |

## Schema

```yaml
Phase:
  id:           uuid
  projectId:    uuid
  templateCode: string?(<=40)        # 与 lifecycle 模板对齐，如 L1_INITIATING
  name:         string(1..200)
  order:        int(>=1)
  plannedStart, plannedEnd:   date?
  actualStart,  actualEnd:    date?
  status:       enum(pending|in_progress|completed|skipped)
  metadata:     jsonb
  createdAt, updatedAt: timestamptz
```

## 列表行为

`GET /phases?projectId=<uuid>` 返回**数组**（不分页）。
在某个 project 中通常只有几条记录，无需分页。
按 `order` 升序自然排序由调用方决定，前端可排序。

## 示例

```bash
curl "http://localhost:4000/api/phases?projectId=<uuid>" \
  -H "Authorization: Bearer $JWT"
```

```json
[
  {
    "id": "...",
    "projectId": "...",
    "templateCode": "L1_INITIATING",
    "name": "项目立项",
    "order": 1,
    "status": "completed",
    "plannedStart": "2026-08-01",
    "plannedEnd": "2026-08-15"
  }
]
```

## Edge cases

- **不通过 `projectId` 传**：控制器层的 `listQuerySchema` 要求非空，
  缺参返回 422。
- **`update` 不能改 `projectId`**：DTO 中用 `.omit({ projectId: true })`。
- **删除**：阶段无 DELETE 接口，通过 `PATCH` 设 `status: 'skipped'` 即可。
- **`(projectId, name)` 唯一**：重复创建同名 phase 返回 500。
