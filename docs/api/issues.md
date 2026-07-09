# Issues API

项目问题跟踪。

源码：`apps/api/src/modules/issues/{issues.controller.ts,issues.service.ts,dto/issue.dto.ts}`。

## 端点

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/issues?projectId=…` | `issue:read` |
| GET | `/issues/{id}` | `issue:read` |
| POST | `/issues` | `issue:create` |
| PATCH | `/issues/{id}` | `issue:update` |

## Schema

```yaml
Issue:
  id:            uuid
  tenantId:      uuid
  projectId:     uuid
  riskId:        uuid?
  title:         string(1..200)
  description:   text?
  severity:      enum(low|medium|high|critical)
  reporterUserId: uuid?
  assigneeUserId: uuid?
  status:        enum(open|investigating|fixing|resolved|closed)
  rootCauseMd:   text?
  resolution:    text?
  openedAt:      timestamptz(now)
  resolvedAt:    timestamptz?
  createdAt, updatedAt: timestamptz
```

## 与 Risk 的关系

`riskId` 字段允许 issue 由 risk 升级而来。`Risk.issues` 反向关系由 Prisma 自动管理。

## 示例

```bash
curl -X POST http://localhost:4000/api/issues \
  -H "Authorization: Bearer $JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "projectId":"<uuid>",
    "riskId":"<uuid>",
    "title":"核心交换机接口 CRC 错误率高",
    "severity":"high",
    "assigneeUserId":"<uuid>",
    "status":"investigating"
  }'
```

## Edge cases

- **`resolvedAt`** 在创建时不接受，仅在 service 层根据 `status='resolved'`
  自动设置。
- **status 状态机**：`open → investigating → fixing → resolved → closed`，
  MVP 不强校验路径，建议前端用 select 二选一。
- **`PATCH` 不能改 `projectId`**。
