# 0010. 部署策略（Docker Compose Phase 0-2 → Kubernetes Phase 3）

- **Status**: Accepted
- **Date**: 2026-07-09
- **Deciders**: 架构组

## Context and Problem Statement

罗卓尼斯平台的部署环境有特殊约束：

1. **必须支持客户机房 on-premise**：金融/政府客户要求系统部署在客户内网，数据不出境
2. **必须支持国内区域**：阿里云/腾讯云/华为云国内节点，ICP 备案
3. **必须支持单组织小规模**：MVP 阶段只服务 ~100 用户，5-20 QPS 峰值
4. **必须支持快速迭代**：CI/CD 部署流水线 ≤ 30 分钟
5. **必须支持零停机升级**：客户全天候作业，部署不能中断
6. **未来必须支持多客户大集群**：Phase 3 接入 5+ 大型客户，QPS 500+，需要横向扩展

这意味着我们的部署方案必须在"单 Docker Compose 一行起服务"与"生产级 K8s 集群"两端都可行。同时要考虑中国区域（无法用 Vercel/Railway 等海外 SaaS）与自托管（无法用云托管数据库）的现实约束。

## Decision Drivers

- **DR-1**：MVP 阶段（≤ 100 用户）必须在 1 天内完成首次部署
- **DR-2**：必须能 on-premise（客户机房）
- **DR-3**：必须支持国内云（阿里云/腾讯云/华为云）
- **DR-4**：CI/CD 必须支持 GitOps（Git 即真理之源）
- **DR-5**：必须支持零停机升级（滚动 / Blue-Green）
- **DR-6**：必须可演进到 Kubernetes（不重写部署配置）

## Considered Options

1. **Docker Compose（Phase 0-2）→ Kubernetes（Phase 3）** ← 当前选择
2. **直接 Kubernetes（k3s / EKS / 阿里云 ACK）**
3. **VM + systemd**
4. **Vercel + Railway + Supabase**（海外 SaaS）
5. **阿里云 SAE / 函数计算**（Serverless）

## Decision Outcome

Chosen option: **"Docker Compose for Phase 0-2, Kubernetes (k3s / EKS / 阿里云 ACK) for Phase 3 production"**

具体落地：

### Phase 0-2（Docker Compose）

#### 部署栈
- **应用**：`apps/api`、`apps/web`、`apps/portal`、`apps/onlyoffice`、`apps/notifier-worker`
- **中间件**：`postgres:16`、`redis:7`、`minio:RELEASE.2024-10`、`nginx:1.27`
- **管理工具**：`pgbouncer`、`pgadmin4`（仅 dev）、`redis-commander`（仅 dev）

#### docker-compose.yml 结构
```yaml
# /Users/leo.chen/Desktop/小助理的大别墅/Logicalis项目管理平台/infra/docker-compose.yml
version: '3.9'

services:
  postgres:
    image: postgres:16-alpine
    volumes:
      - pgdata:/var/lib/postgresql/data
    environment:
      POSTGRES_DB: lgl
      POSTGRES_USER: lgl
    ports: ['5432:5432']
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U lgl']
      interval: 10s

  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes
    volumes:
      - redisdata:/data

  minio:
    image: minio/minio:RELEASE.2024-10-13T19-34-59Z
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: ${MINIO_ROOT_USER}
      MINIO_ROOT_PASSWORD: ${MINIO_ROOT_PASSWORD}
    volumes:
      - miniodata:/data
    ports: ['9000:9000', '9001:9001']

  api:
    build: ../../apps/api
    depends_on:
      postgres: { condition: service_healthy }
      redis: { condition: service_started }
      minio: { condition: service_started }
    environment:
      DATABASE_URL: postgresql://lgl:lgl@postgres:5432/lgl
      REDIS_URL: redis://redis:6379
      S3_ENDPOINT: http://minio:9000
      CLERK_SECRET_KEY: ${CLERK_SECRET_KEY}
    ports: ['3001:3001']

  web:
    build: ../../apps/web
    ports: ['3002:3000']

  portal:
    build: ../../apps/portal
    ports: ['3003:3000']

  notifier-worker:
    build: ../../apps/api
    command: node dist/notifier-worker.js
    depends_on: [redis]

  onlyoffice:
    image: onlyoffice/documentserver:8.2
    ports: ['8080:80']
    environment:
      JWT_SECRET: ${ONLYOFFICE_JWT_SECRET}

  nginx:
    image: nginx:1.27-alpine
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
    ports: ['80:80', '443:443']
    depends_on: [api, web, portal]

volumes:
  pgdata: {}
  redisdata: {}
  miniodata: {}
```

#### CI/CD（GitHub Actions + Watchtower）
- **CI**：GitHub Actions 运行 lint → typecheck → test → build → push image to GHCR
- **CD**：开发环境用 Watchtower 自动升级；生产环境手动 `docker compose pull && docker compose up -d`
- **回滚**：`docker compose down && git checkout <previous-tag> && docker compose up -d`

#### 备份策略
- **PostgreSQL**：`pg_dump` 每日 02:00 全量，保留 30 天
- **MinIO**：`mc mirror` 每日异地备份到备份桶
- **Redis**：AOF + RDB 双持久化

#### 零停机升级
- **API**：滚动重启（`docker compose up -d --no-deps --scale api=2 api` + 健康检查 + `docker compose up -d --no-deps --scale api=1 api`）
- **Web/Portal**：Next.js 支持运行时静态资源热加载
- **数据库 Migration**：`prisma migrate deploy` 配合"expand-contract"模式

### Phase 3（Kubernetes）

#### 集群选型
- **公有云**：阿里云 ACK（首选，国内节点 ICP 友好）、腾讯云 TKE、华为云 CCE
- **私有部署**：k3s（轻量级 K8s，单二进制 ~60MB，1 天可上线）
- **海外**：EKS / GKE

#### 核心组件
- **API Deployment**：3+ 副本，HPA（CPU 70%）
- **Web/Portal**：Static deployment + CDN（阿里云 CDN / Cloudflare）
- **PostgreSQL**：阿里云 RDS（多 AZ）/ 自托管 Patroni 集群
- **Redis**：阿里云 Redis 集群版 / 自托管 Redis Sentinel
- **MinIO**：Operator 模式，4+ 节点 distributed
- **BullMQ Worker**：Deployment 2+ 副本

#### GitOps（ArgoCD / Flux）
- **真理之源**：Git 仓库 `infra/k8s/`
- **同步**：ArgoCD 每 3 分钟检测 Git 变更，自动 apply
- **回滚**：`argocd app rollback lgl-prod`

#### Helm Charts
- 每个应用一份 Helm Chart（`infra/helm/lgl-api/`、`infra/helm/lgl-web/` 等）
- Chart Museum 托管私有 chart 仓库

### Consequences

**Good:**

- **快速上线**：Phase 0-2 用 Docker Compose，1 天内可在客户机房 demo
- **演进路径清晰**：所有应用打包为 Docker 镜像，从 Compose 到 K8s 是配置层切换，业务代码不变
- **生态统一**：Docker → Compose → K8s 同一套镜像
- **GitOps**：K8s 阶段用 ArgoCD 实现"Git 即真理之源"
- **国内友好**：阿里云 ACK 与 Docker Compose 在国内都合规
- **零停机**：Docker Compose 滚动 + K8s RollingUpdate 都支持
- **备份简单**：Compose 用 `pg_dump` + `mc mirror`，K8s 用 Velero
- **成本可控**：Phase 0-2 单机部署成本 ~¥500/月，Phase 3 K8s 集群按需扩展

**Bad:**

- **Compose 无内置高可用**：单机故障即停机。**Mitigation**：Phase 0-2 SLA 99%（4 个 9 留给 Phase 3）
- **Compose 无内置自动扩缩**：流量峰值需手动扩容器。**Mitigation**：Phase 0-2 流量可预测，手动 + 监控告警
- **Compose 无内置服务发现**：依赖 Docker DNS（Compose v2 起原生支持）。**Mitigation**：使用服务名 `postgres:5432` 而非 IP
- **Compose 无内置配置管理**：环境变量散落在 `.env` 文件。**Mitigation**：使用 `dotenv` + 集中式 secrets 管理（Phase 2 接 Vault）
- **K3s 单二进制便利但功能裁剪**：部分 K8s 高级 CRD 不支持。**Mitigation**：评估是否需要完整 K8s 时切到 ACK/TKE
- **国内 K8s 经验要求高**：阿里云 ACK / 腾讯云 TKE 配置复杂度高于 Compose。**Mitigation**：团队提前 1 月培训 + 编写 runbook

## Pros and Cons of the Options

### Docker Compose → Kubernetes 渐进式

Phase 0-2 走 Compose 快速验证，Phase 3 切换到 K8s。**所有应用从 Day 1 就以 Docker 镜像形式打包**，业务代码与部署解耦。

**Pros:**

- Phase 0-2 1 天内上线
- 演进路径清晰
- 同一套镜像
- 国内友好
- 成本可控

**Cons:**

- Compose 无 HA
- Compose 无自动扩缩
- K8s 复杂度高

### 直接 Kubernetes（k3s / EKS / ACK）

跳过 Compose 直接上 K8s。

**Pros:**

- 高可用 + 自动扩缩原生
- GitOps 完整
- 多环境一致

**Cons:**

- Phase 0-2 阶段过度工程化（~10 人天搭建集群 + CI/CD）
- 单组织 100 用户场景下 K8s 资源利用率 < 30%
- 客户机房 on-premise 部署 K8s 复杂

### VM + systemd

直接在虚拟机上跑服务，systemd 管理进程。

**Pros:**

- 极简
- 资源利用率最高
- 老牌运维熟悉

**Cons:**

- 无服务发现（需手写）
- 无滚动升级（需自己实现）
- 备份/恢复需自建脚本
- 与 K8s 演进路径不兼容

### Vercel + Railway + Supabase

海外 SaaS 一站式。

**Pros:**

- 5 分钟部署
- 自动扩缩
- 开发者体验顶级

**Cons:**

- 国内访问不可用（被墙）
- 数据出境合规风险
- 月成本高（$500+）
- 无法 on-premise

### 阿里云 SAE / 函数计算

Serverless 方案。

**Pros:**

- 按量计费
- 自动扩缩
- 免运维

**Cons:**

- 冷启动延迟（~3s）
- 长任务（OCR、PDF 生成）不友好
- 锁定阿里云
- 客户机房不可用

## References

- Docker Compose 官方文档 — [https://docs.docker.com/compose/](https://docs.docker.com/compose/)
- Kubernetes 官方文档 — [https://kubernetes.io/docs/home/](https://kubernetes.io/docs/home/)
- k3s 轻量 K8s — [https://k3s.io/](https://k3s.io/)
- ArgoCD GitOps — [https://argo-cd.readthedocs.io/](https://argo-cd.readthedocs.io/)
- Helm Charts 最佳实践 — [https://helm.sh/docs/chart_best_practices/](https://helm.sh/docs/chart_best_practices/)
- 阿里云 ACK 文档 — [https://www.alibabacloud.com/help/zh/ack](https://www.alibabacloud.com/help/zh/ack)
- 腾讯云 TKE 文档 — [https://cloud.tencent.com/document/product/457](https://cloud.tencent.com/document/product/457)
- Docker Watchtower 自动升级 — [https://github.com/containrrr/watchtower](https://github.com/containrrr/watchtower)
- Prisma Migrate 生产部署 — [https://www.prisma.io/docs/orm/prisma-migrate/workflows/patching-and-hot-fixing](https://www.prisma.io/docs/orm/prisma-migrate/workflows/patching-and-hot-fixing)
- Velero K8s 备份 — [https://velero.io/](https://velero.io/)