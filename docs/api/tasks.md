# Tasks API

项目任务。

源码：`apps/api/src/modules/tasks/{tasks.controller.ts,tasks.service.ts,dto/task.dto.ts}`。

## 端点

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/tasks` | `task:read` |
| GET | `/tasks/{id}` | `task:read` |
| POST | `/tasks` | `task:create` |
| PATCH | `/tasks/{id}` | `task:update` |

## Schema

```yaml
Task:
  id:             uuid
  tenantId:       uuid
  projectId:      uuid
  milestoneId:    uuid?
  parentTaskId:   uuid?
  assigneeUserId: uuid?
  title:          string(1..200)
  descriptionMd:  text?
  status:         enum(todo|in_progress|blocked|review|done|cancelled)
  priority:       enum(low|normal|high|urgent)
  estimateHours:  decimal(8,2)?
  actualHours:    decimal(8,2)?
  dueDate:        date?
  labels:         string[]
  createdAt, updatedAt: timestamptz
```

## 列表查询

```bash
GET /api/tasks?projectId=<uuid>&status=todo&assigneeUserId=<uuid>&page=1&pageSize=20
```

按 `createdAt desc` 排序（服务默认）。前端可见字段：
`projectId`、`milestoneId`、`assigneeUserId`、`status`、`page`、`pageSize`。

## 示例：创建

```bash
curl -X POST http://localhost:4000/api/tasks \
  -H "Authorization: Bearer $JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "projectId":"<uuid>",
    "milestoneId":"<uuid>",
    "title":"完成深化设计 v2",
    "descriptionMd":"见 SOW 4.1 节",
    "status":"todo",
    "priority":"high",
    "assigneeUserId":"<uuid>",
    "dueDate":"2026-08-30",
    "estimateHours":16
  }'
```

## Edge cases

- **`PATCH` 不能改 `projectId`**。
- **自关联父子任务**：`parentTaskId` 可以指向同表的另一行，构成 tree。
- **小时数类型**：BigInt-friendly，使用 Prisma `Decimal(8, 2)`。
- **删除**：MVP 不提供 DELETE，建议改 status=`cancelled`。
