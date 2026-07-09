# 0006. 对象存储方案（MinIO 自托管 + S3 兼容 API）

- **Status**: Accepted
- **Date**: 2026-07-09
- **Deciders**: 架构组

## Context and Problem Statement

罗卓尼斯平台需要存储以下类型的对象数据：

- **项目交付文档**：合同、方案、验收报告、PPT（10-50 MB / 文件，~5 万份/年）
- **现场工程师上传**：设备照片（5-15 MB / 张，~500 张/项目）、巡检视频（100-500 MB / 段，~200 段/月）
- **文档模板原始 .docx**：~200 份模板库
- **OnlyOffice 编辑临时文件**：每用户 1-3 个并发编辑会话
- **客户签名扫描件**：PDF（1-5 MB / 份）

总存储量预计：
- Year 1：~2 TB
- Year 3：~20 TB
- Year 5：~100 TB

我们的特殊约束：
1. **必须支持自托管**：部分大型客户（金融、政府）要求数据完全在客户机房内
2. **必须支持 S3 API**：避免 vendor lock-in，未来切换云存储无成本
3. **必须支持分片上传**：现场工程师在弱网（4G/卫星）上传大视频文件不能失败
4. **必须支持服务端加密**：合规要求"传输中 + 静态"双加密
5. **必须支持访问签名 URL**：客户在 Portal 直接下载交付物，过期时间可控

## Decision Drivers

- **DR-1**：必须支持 S3 v4 API（兼容性、可移植性）
- **DR-2**：必须能完全自托管（on-premise）
- **DR-3**：必须支持分片上传（multipart upload）
- **DR-4**：必须支持服务端加密（SSE-S3 / SSE-KMS）
- **DR-5**：单集群必须能支撑 100+ TB 数据与 1000+ req/s
- **DR-6**：部署必须简单（Docker Compose 一行命令起服务）

## Considered Options

1. **MinIO（自托管，S3 兼容）** ← 当前选择
2. **AWS S3**
3. **阿里云 OSS**
4. **腾讯云 COS**
5. **Cloudflare R2**

## Decision Outcome

Chosen option: **"MinIO for self-host, S3-compatible API for future cloud migration"**

具体落地：

### MinIO 集群
- **部署模式**：4 节点分布式 MinIO（每节点 4 盘 4 TB），提供 erasure coding 冗余
- **Docker Compose**：`docker-compose.yml` 包含 `minio` + `minio-console`
- **Kubernetes**（Phase 3）：使用 `minio/operator` 部署有状态集群
- **桶结构**：
  - `lgl-prod-documents`（项目交付文档，私有）
  - `lgl-prod-uploads`（现场上传，私有）
  - `lgl-prod-templates`（文档模板，内部读）
  - `lgl-prod-onlyoffice`（OnlyOffice 临时文件，私有）
  - `lgl-prod-signatures`（签名扫描件，私有）

### 访问模式
- **应用 → MinIO**：使用 AWS SDK v3（`@aws-sdk/client-s3`）
- **客户端 → 应用 → MinIO**：使用 Pre-signed URL（PUT 用于上传，GET 用于下载）
- **OnlyOffice → MinIO**：使用 MinIO 内置 JWT token 验证
- **Portal 直传**：客户端拿 pre-signed URL 直传 MinIO（节省 API server 带宽）

### 客户端 SDK 抽象
- 在 `@lgl/storage` 包封装 `IStorageProvider` 接口
- 实现：`S3CompatibleStorageProvider`（统一对接 MinIO / 阿里云 OSS / AWS S3）
- 通过环境变量切换 endpoint：
  ```typescript
  const endpoint = process.env.S3_ENDPOINT; // http://minio:9000
  const bucket = process.env.S3_BUCKET;     // lgl-prod-documents
  ```

### 安全配置
- **服务端加密**：所有桶启用 `MINIO_KMS_SECRET_KEY`（AES-256）
- **传输加密**：强制 HTTPS（前端通过 Nginx 反代）
- **访问控制**：每个应用使用独立 IAM user + policy（最小权限原则）
- **审计**：MinIO audit log 写入 PostgreSQL `storage_audit` 表

### 备份策略
- **每日全量**：`mc mirror` 同步到备份桶
- **跨集群复制**（Phase 3）：MinIO bucket replication 到异地灾备集群
- **保留策略**：30 天热数据 → 180 天冷数据（MinIO ILM tiering）

### Consequences

**Good:**

- **完全自主可控**：客户机房内可部署，满足金融/政府合规
- **S3 API 兼容**：未来切换到 AWS S3 / 阿里云 OSS 只需改 `S3_ENDPOINT` 环境变量
- **性能强劲**：MinIO 单节点读 100 GB/s、4 节点集群读 400 GB/s（NVMe 测试），完全满足 1000 req/s
- **Kubernetes Native**：Operator 模式生产级，Horizontal Scaling 简单
- **控制台完整**：`minio/minio-console` 提供 Web UI（桶管理、IAM 配置、监控）
- **服务端加密原生**：AES-256 硬件加速（NIST 认证）
- **分片上传**：5 MB 起分片，断点续传，自动重组

**Bad:**

- **运维成本**：自建 MinIO 需要监控、备份、扩容、升级。**Mitigation**：使用 MinIO Operator + Prometheus exporter + 自动化备份脚本
- **纠删码（erasure coding）资源开销**：4 节点 4 盘配置存储效率 50%（raw 16 TB → usable 8 TB）。**Mitigation**：相比三副本（33% 效率）已优化 50%
- **国内访问速度**：自托管 MinIO 在客户机房外访问延迟高。**Mitigation**：CDN 加速只读资源（文档模板、公开方案）
- **缺少 AWS S3 高级功能**：如 S3 Object Lambda、Access Analyzer。**Mitigation**：本项目 99% 场景用不到这些高级特性
- **License 变更风险**：MinIO 自 2024 年起部分模块采用 AGPL。**Mitigation**：核心 S3 API 服务仍 Apache 2.0，足够我们使用

## Pros and Cons of the Options

### MinIO（自托管）

MinIO 是 2024 年全球部署最广的开源对象存储，GitHub Stars 47k，Apache 2.0 协议（核心）。S3 API 兼容性 100%（通过 800+ 测试用例验证）。

**Pros:**

- 完全自主可控（on-premise）
- S3 API 100% 兼容
- 性能领先（NVMe 优化）
- Operator 模式 K8s 友好
- 免费 + 开源

**Cons:**

- 自建运维成本
- 纠删码存储效率 50%
- 部分高级模块转 AGPL

### AWS S3

S3 是对象存储的事实标准（2006 年发布），99.999999999% 持久性，全球 30+ 区域。

**Pros:**

- 全球基础设施
- 11 个 9 持久性
- 高级特性（Object Lambda、Access Analyzer、Batch Operations）
- 与 AWS 生态深度集成

**Cons:**

- 数据出境风险（国内项目不可接受）
- 价格高（$23/TB/月 标准存储）
- 中国区域需 ICP 备案
- 无法 on-premise

### 阿里云 OSS

阿里云对象存储，国内市场份额第一，~40%（2024 年 Gartner 数据）。与 MinIO 同样支持 S3 API。

**Pros:**

- 国内访问速度快
- 与阿里云生态集成（ECS、函数计算、CDN）
- 价格中等（~¥100/TB/月）
- ICP 合规

**Cons:**

- 阿里云锁定（部分 API 私有扩展）
- 无法 on-premise
- 跨区域复制延迟

### 腾讯云 COS

腾讯云对象存储，与 OSS 类似，国内份额第二。

**Pros:**

- 与微信生态集成
- 价格中等
- 国内访问稳定

**Cons:**

- 生态不如阿里云
- S3 API 兼容度不如 OSS

### Cloudflare R2

Cloudflare R2 是 2022 年推出的对象存储，免流量费（egress free）是核心卖点。

**Pros:**

- 零 egress 费用（其他厂商 $0.09/GB）
- S3 兼容 API
- 全球边缘节点

**Cons:**

- 中国大陆无节点（不可用）
- 无法 on-premise
- 控制台相对简单

## References

- MinIO 官方文档 — [https://min.io/docs/minio/linux/index.html](https://min.io/docs/minio/linux/index.html)
- MinIO Operator — [https://github.com/minio/operator](https://github.com/minio/operator)
- AWS S3 多部分上传 — [https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html](https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html)
- 阿里云 OSS S3 兼容 — [https://help.aliyun.com/document_detail/32196.html](https://help.aliyun.com/document_detail/32196.html)
- MinIO Erasure Coding 详解 — [https://min.io/docs/minio/linux/administration/erasure-coding.html](https://min.io/docs/minio/linux/administration/erasure-coding.html)
- AWS SDK v3 for JavaScript — [https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/)