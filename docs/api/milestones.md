# Milestones API

里程碑 + 交接门 G1–G8。

源码：`apps/api/src/modules/milestones/{milestones.controller.ts,milestones.service.ts,dto/milestone.dto.ts}`。

## 端点

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/milestones?projectId=…` | `milestone:read` |
| GET | `/milestones/{id}` | `milestone:read` |
| POST | `/milestones` | `milestone:create` |
| PATCH | `/milestones/{id}` | `milestone:update` |
| POST | `/milestones/{id}/complete` | `milestone:complete` |

## Schema

```yaml
Milestone:
  id:                uuid
  tenantId:          uuid
  projectId:         uuid
  phaseId:           uuid?
  name:              string(1..200)
  description:       text?
  dueDate:           date?
  completedAt:       timestamptz?
  gate:              enum(G1|G2|G3|G4|G5|G6|G7|G8|NONE)
  status:            enum(pending|in_progress|completed|blocked|waived)
  requiredArtifacts: jsonb(array<{templateCode,name,ownerRole}>)
  createdAt, updatedAt: timestamptz
```

## requiredArtifacts

里程碑推进的"必交文档"占位（参考 [`workflows.md`](./workflows.md) 工作流 B）。

```json
{
  "requiredArtifacts": [
    { "templateCode": "HT-JL-01-1", "name": "项目任命书", "ownerRole": "pm" },
    { "templateCode": "HT-JL-02-1", "name": "人员联络单", "ownerRole": "pm" }
  ]
}
```

## 完成校验

`POST /milestones/{id}/complete` 服务端会校验 `requiredArtifacts`
是否全部上传并审批通过。
未满足时抛 `BadRequestException`（400）。

```bash
curl -X POST http://localhost:4000/api/milestones/<id>/complete \
  -H "Authorization: Bearer $JWT" \
  -H "Content-Type: application/json" \
  -d '{"note":"G1 全部 artifact 已审批"}'
```

成功响应：返回更新后的 `Milestone`（`status='completed'`，`completedAt=now`）。

## 示例：创建

```bash
curl -X POST http://localhost:4000/api/milestones \
  -H "Authorization: Bearer $JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "projectId":"<uuid>",
    "phaseId":"<uuid>",
    "name":"G1 立项",
    "gate":"G1",
    "status":"pending",
    "dueDate":"2026-08-15",
    "requiredArtifacts":[
      {"templateCode":"HT-JL-01-1","name":"任命书","ownerRole":"pm"}
    ]
  }'
```

## Edge cases

- **完成时所有 artifact 必须 approved**：clamscan 通过后 doc→approved 才计数。
- **gate=NONE 的里程碑**：仅作为内部检查点，无需客户电子签字。
- **`PATCH` 不能改 `projectId` / `phaseId`**：防止搬移到不同项目。
- **closed（取消）的关联任务**：完成里程碑不会自动关任务，请手动 `PATCH` 任务。
