# Workflows API

业务流程手动触发入口。当前只有一个 G1 交接门。

源码：`apps/api/src/workflows/{workflows.module.ts,g1-handoff.controller.ts,g1-handoff.service.ts}`。

## 端点

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| POST | `/workflows/g1-handoff` | `project:create` |
| POST | `/workflows/g1-handoff/opportunity/{opportunityId}` | `project:create` |

> 正常路径里 G1 由 `OpportunitiesService::transitionStage` 在 `won` 时
> 自动触发；这两个端点用于：
> - 运维补单（异步失败回滚后重跑）
> - 测试 / e2e fixture 生成
> - 调试 / 演练

## G1 交接工作流

依据 [`wondrous-gliding-reddy.md`](../../.claude/plans/wondrous-gliding-reddy.md) 工作流 A：

```
[Sales] Opportunity(stage=won)
  └─ G1HandoffService::onOpportunityWon(opportunityId, tenantId)
       1. 创建 Contract (status=draft) 关联 Opportunity
       2. 创建 Project (status=initiating)
       3. 按 lifecycle 模板种子化 7 个 Phase
       4. 创建 Milestone G1 (gate='G1')
          + required_artifacts:
              任命书(HT-JL-01-1)
              人员联络单(HT-JL-02-1)
              沟通纪要(HT-JL-03-1)
              SOW
              Contract
       5. 派单给 PM，触发 Feishu/DingTalk 通知
```

全部 artifact 上传并 approved → G1 关闭 → `project.status='designing'` → Phase L4 解锁。

## 示例

### 通过 body

```bash
curl -X POST http://localhost:4000/api/workflows/g1-handoff \
  -H "Authorization: Bearer $JWT" \
  -H "Content-Type: application/json" \
  -d '{"opportunityId":"<uuid>"}'
```

### 通过路径参数

```bash
curl -X POST http://localhost:4000/api/workflows/g1-handoff/opportunity/<uuid> \
  -H "Authorization: Bearer $JWT"
```

## 响应

`G1HandoffService::onOpportunityWon` 返回一个动态结构（通常包含
`{ projectId, milestoneId, contractId }`）。前后端契约尚未固定，
建议作为内部 API 处理，外部消费者仍应查询
`GET /projects/{id}`、`GET /milestones/{id}`、`GET /contracts/{id}`。

## Edge cases

- **重复触发**：service 不去重，再次触发会创建另一份 project + phase，
  *慎用*。通常等待前一次失败重试。
- **权限**：`project:create` 是 PM / sales 中台 / 管理员方可触发。
- **跨租户**：传入的 `opportunityId` 必须属于当前 `tenantId`，否则 RLS
  阻断，service 抛 NotFoundException。
- **审计**：Workflow 调用记入 `audit_logs`（如有配置）。
- **未来工作流**：Phase 3 引入 Temporal 时，会加入
  `/workflows/{workflowName}/{jobId}/signal` 等子路径。
