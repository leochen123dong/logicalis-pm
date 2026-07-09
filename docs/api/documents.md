# Documents API

文档注册、版本与审批。

源码：`apps/api/src/modules/documents/{documents.controller.ts,documents.service.ts,dto/document.dto.ts}`。

## 端点

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| GET | `/documents` | `document:read` |
| GET | `/documents/{id}` | `document:read` |
| POST | `/documents/presign` | `document:create` |
| POST | `/documents` | `document:create` |
| POST | `/documents/{id}/decision` | `document:approve` |

## 上传三步走

1. **拿上传凭证**

   ```bash
   POST /api/documents/presign
   { "filename": "任命书 v1.docx" }
   # => { "uploadUrl": "https://minio.../documents/<uuid>?X-Amz-Signature=...",
   #      "storageKey": "documents/<tenantId>/<uuid>-任命书-v1.docx" }
   ```

2. **客户端 PUT 文件到 `uploadUrl`**（不走 API）。

3. **注册文档元数据**

   ```bash
   POST /api/documents
   {
     "projectId":"<uuid>",
     "milestoneId":"<uuid>",
     "templateCode":"HT-JL-01-1",
     "version":1,
     "name":"任命书 v1.docx",
     "mimeType":"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
     "size":12345,
     "storageKey":"documents/<...>",
     "sha256":"<64-hex>"
   }
   ```

注册后会触发 ClamAV 异步扫描（`pending_scan` → `clean` 或 `infected`）。
`infected` 状态文档必须删除。

## Schema

```yaml
Document:
  id:               uuid
  tenantId:         uuid
  projectId:        uuid?
  milestoneId:      uuid?
  templateCode:     string?(<=80)
  name:             string(1..300)
  version:          int(>=1, default 1)
  status:           enum(draft|in_review|approved|archived|rejected)   # DB enum
  ownerUserId:      uuid?
  storageKey:       string?
  sha256:           string?(64)
  sizeBytes:        bigint?
  mimeType:         string?(<=120)
  parentDocumentId: uuid?
  metadata:         jsonb
  createdAt, updatedAt: timestamptz
  deletedAt:        timestamptz?
```

> **两种状态字符串**：
> - DB 列（`DocumentStatus` 枚举）：`draft|in_review|approved|archived|rejected`
> - Controller DTO 使用：`pending_scan|clean|infected|pending_approval|approved|rejected`
>
> 服务层负责两者映射。文档主数据返回 DB enum，
> 上传流水线的中间状态由 service 内部追踪。

## 审批

```bash
POST /api/documents/<id>/decision
{
  "decision": "approve",  # or "reject"
  "note": "内容合规"
}
```

决策后写入 `DocumentApproval` 记录。若 `decision='approve'`，
其所属 milestone 的 `requiredArtifacts` 计数 +1，触发相应 gating 逻辑。

## Edge cases

- **`sha256` 必填且为 64 位十六进制**：用作去重键。
- **版本号**：`parentDocumentId` 指向父版本，构成版本链。
- **多模板同 milestone**：同名但 `templateCode` 不同允许共存。
- **删除**：无 DELETE 端点；软删通过 `deletedAt` 由 service 内部维护。
- **ClamAV 扫描失败**：返回 `infected` 时前端应提示"文件被反病毒引擎拦截"。
