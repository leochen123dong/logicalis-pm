# Risks API

风险登记。

源码：`apps/api/src/modules/risks/{risks.controller.ts,risks.service.ts,dto/risk.dto.ts}`。

## 端点

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/risks?projectId=…` | `risk:read` |
| GET | `/risks/{id}` | `risk:read` |
| POST | `/risks` | `risk:create` |
| PATCH | `/risks/{id}` | `risk:update` |

## Schema

```yaml
Risk:
  id:            uuid
  tenantId:      uuid
  projectId:     uuid
  title:         string(1..200)
  description:   text?
  category:      string?
  probability:   int(1..5, default 3)        # 可能性
  impact:        int(1..5, default 3)        # 影响度
  mitigationMd:  text?
  ownerUserId:   uuid?
  status:        enum(open|mitigating|closed|accepted)
  createdAt, updatedAt: timestamptz
```

## 排序与矩阵

风险分数 `= probability × impact`（1–25）。前端应渲染 5×5 矩阵。

DTO 内的 `severity`（枚举 `low|medium|high|critical`）可选；schema 列中无此字段，
仅 service 层用于 risk 转换时的辅助记忆。

## 示例

```bash
curl -X POST http://localhost:4000/api/risks \
  -H "Authorization: Bearer $JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "projectId":"<uuid>",
    "title":"核心交换机供货延迟",
    "description":"厂商预计推迟 2 周",
    "severity":"high",
    "probability":4,
    "impact":4,
    "ownerUserId":"<uuid>",
    "status":"open"
  }'
```

## Edge cases

- **`projectId` 必传**：listQuerySchema 强制。
- **`PATCH` 不能改 `projectId`**。
- **状态机可由 service 扩展**：MVP 不校验 `open → closed` 跳跃，由 UI 提示。
- **失败的风险**：`status='accepted'` 表示"接受风险不再追踪"。
