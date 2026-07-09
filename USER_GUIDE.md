# Logicalis 项目管理平台 — 使用指南

## 🚀 一键启动

```bash
cd "/Users/leo.chen/Desktop/小助理的大别墅/Logicalis项目管理平台"

# 1. 启动基础设施（Postgres + Redis）
pnpm infra:up

# 2. 应用数据库 schema + 种子数据
pnpm db:push        # 同步 Prisma schema 到数据库
pnpm db:seed        # 加载演示数据

# 3. 启动所有应用
pnpm dev            # 同时启动 api / web / portal（mobile 用 expo start 单独启动）
```

启动后访问：
- **API**: http://localhost:4000/api
- **员工 Web** (AntD): http://localhost:3000
- **客户 Portal** (shadcn): http://localhost:3001
- **现场 App**: `pnpm --filter @logicalis/mobile start` (Expo CLI 启动)

---

## 👥 演示账号

种子数据已创建 6 个用户（密码统一为 `Demo@123`）：

| 角色 | 邮箱 | 主要界面 | 能做什么 |
|---|---|---|---|
| 销售 | alice@logicalis.demo | 员工 Web | 创建/推进商机、报价、合同 |
| 售前 | bob@logicalis.demo | 员工 Web | 上传方案文档、构建 BoQ、提交审批 |
| 项目经理 | carol@logicalis.demo | 员工 Web | 项目立项、里程碑、Gate 审批 |
| 实施工程师 | dave@logicalis.demo | 现场 App | 扫码资产、提交日志、解决工单 |
| 售后工程师 | erin@logicalis.demo | 员工 Web + 现场 App | 工单接收、解决、CSAT |
| 客户 | cust@acme.demo | 客户 Portal | 只读项目、提交工单、查看文档 |

> ⚠️ **当前 auth 是 Clerk**，上面的密码是 Clerk 账户密码。要完整登录需要 Clerk dev account + 把这些用户加到 Clerk。

---

## 🔑 绕过 auth 的两种方式（本地开发）

### 方式 1：dev-only 测试登录端点

需要在 API 加一个 `/api/test/login` 端点（模拟 Clerk JWT）。我没自动加这个，但你可以在 `apps/api/src/modules/auth/` 加：

```typescript
@Post('test/login')
@Public()
async testLogin(@Body() body: { email: string }) {
  // 查找用户，返回 mock JWT（仅 dev 环境）
  const user = await prisma.user.findUnique({ where: { email: body.email } });
  return { userId: user.id, tenantId: user.tenantId, roles: ['sales'] };
}
```

### 方式 2：直接调用 API（用 service 层）

```typescript
import { runWithTenant, prisma } from '@logicalis/db';

await runWithTenant(tenantId, async () => {
  const opportunities = await prisma.opportunity.findMany();
  return opportunities;
});
```

---

## 📊 演示数据

| 实体 | 数量 | 详情 |
|---|---|---|
| 租户 | 1 | logicalis-cn |
| 用户 | 6 | 见上表 |
| 角色 | 9 | sales/pre_sales/pm/solution_architect/implementer/after_sales/customer/tenant_admin/auditor |
| 客户 | 1 | ACME Corp |
| 项目 | 1 | ACME-NET-2026（7 个 phase L1-L7） |
| 方案库模板 | 3 | Cisco SD-WAN / Fortinet 安全 / HPE 服务器 |
| SLA 策略 | 1 | P1=15min, P2=1h, P3=4h, P4=8h 响应 |
| 工单 | 2 | 示例工单 |
| 合同 | 0 | 待创建 |
| 报价 | 0 | 待创建 |

---

## 🎬 完整业务流（15 分钟演示脚本）

### 步骤 1：销售创建商机（员工 Web）

```
Alice 登录 → 商机看板 → "新建商机"
- 客户：ACME Corp
- 名称：ACME 网络改造
- 金额：¥1,200,000
- 阶段：线索
→ 保存后商机出现在 Kanban "线索" 列
```

### 步骤 2：推进商机 + 上传方案（售前）

```
Alice 把商机拖到"资格确认"
Bob 登录 → 打开商机 → 上传：
  - 现场勘察报告.docx
  - 解决方案.docx
  - BoQ（5 行：FortiGate 400F ×2 + FortiSwitch ×12 + ...）
→ Bob 提交 BoQ 审批
```

### 步骤 3：报价审批 + 商机中标

```
Admin 登录 → 审批通过 BoQ
Alice 登录 → 商机推进到"中标"（won）
→ 自动触发 G1 交接工作流：
  - 创建 Contract
  - 创建 Project（PRJ-2026-001）
  - 种子 7 个 Phase（L1-L7）
  - 创建 G1 里程碑（5 个必交文档）
  - 通知 PM Carol（Feishu/SSE）
```

### 步骤 4：PM 完成 G1 门（员工 Web）

```
Carol 收到通知 → 打开项目 → GateChecklist 显示 5 个必交：
  [ ] HT-JL-01-1 项目经理任命书
  [ ] HT-JL-02-1 项目人员联络单
  [ ] HT-JL-03-1 客户沟通纪要
  [ ] SOW
  [ ] Contract
Carol 上传 + 审批每个 → G1 自动关闭 → L4 phase 解锁
```

### 步骤 5：客户提交工单（客户 Portal）

```
Customer 登录 → 项目列表 → "提交工单"
- 主题：Switch A1 启动不了
- 严重度：P1
→ 工单路由到 erin (after_sales) + 关联到 Cisco 设备厂商的售后小组
```

### 步骤 6：售后解决（员工 Web 或现场 App）

```
Erin 登录 → 工单列表 → 打开工单
- 添加首次响应
- 标记 in_progress
- 解决 + CSAT
→ 客户收到 SSE 通知 + email
```

### 步骤 7：现场实施（现场 App）

```
Dave 登录（移动端）→ 扫码资产 → 提交工作日志
- 拍照上传（相机）
- 工单关联
- 离线模式下排队，恢复网络后自动同步
```

---

## 🔧 实用 API 调用示例

### 直接用 curl 测试（无需认证）

```bash
# 健康检查
curl http://localhost:4000/api/health
curl http://localhost:4000/api/health/ready

# Prometheus 指标
curl http://localhost:4000/api/metrics | head -30

# 公开 webhook（Clerk）
curl -X POST http://localhost:4000/api/webhooks/clerk \
  -H "Content-Type: application/json" \
  -d '{"type":"user.created","data":{"id":"user_test_123","email_addresses":[{"email_address":"test@acme.demo"}]}}'

# 需要 auth 的端点会返回 401
curl http://localhost:4000/api/opportunities
# {"statusCode":401,"error":"UNAUTHORIZED","message":"Missing or invalid Clerk JWT"}
```

### 在代码里调用（用 Prisma 绕过 Clerk）

```typescript
import { prisma, runWithTenant } from '@logicalis/db';

const TENANT_ID = '4d9f4a18-6f8e-4d84-9858-b8ca4913659f';

await runWithTenant(TENANT_ID, async () => {
  // 创建商机
  const opp = await prisma.opportunity.create({
    data: {
      tenantId: TENANT_ID,
      customerId: '...',
      name: 'ACME 网络改造',
      amountCents: 1_200_000_00,
      currency: 'CNY',
      stage: 'lead',
      ownerUserId: '...',
    },
  });
  console.log(opp);
});
```

---

## 🐛 常见问题

### Q1: API 启动后立即退出
**A**: 检查端口 4000 是否被占用。`lsof -nP -iTCP:4000 -sTCP:LISTEN`

### Q2: 前端启动后看不到数据
**A**: Clerk auth 没有用户，或者 .env 用了 dev placeholder。检查 `apps/web/.env.local` 的 `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` 和 `CLERK_SECRET_KEY`。

### Q3: 移动 App 跑不起来
**A**: 需要 Expo CLI：`npm install -g expo-cli` 然后 `pnpm --filter @logicalis/mobile start`。

### Q4: 怎么重置数据？
```bash
docker exec logicalis-postgres psql -U logicalis -d logicalis_pm -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
cd packages/db && pnpm exec prisma db push && pnpm exec tsx prisma/seed.ts
```

### Q5: 怎么查看 SQL？
```bash
docker exec -it logicalis-postgres psql -U logicalis_app -d logicalis_pm
> SET app.tenant_id = '4d9f4a18-6f8e-4d84-9858-b8ca4913659f';
> SELECT * FROM "opportunities";
```

### Q6: 单测怎么跑？
```bash
pnpm --filter @logicalis/api test           # API 单测
pnpm --filter @logicalis/rbac test          # Casbin 单测
pnpm test                                    # 全部
```

### Q7: typecheck 怎么跑？
```bash
pnpm typecheck                               # 全部 16 包
pnpm --filter @logicalis/api typecheck      # 单包
```

---

## 📚 进阶文档

| 想了解 | 看 |
|---|---|
| 整体架构 | `/Users/leo.chen/.claude/plans/wondrous-gliding-reddy.md` |
| 11 篇架构决策 | `docs/adr/` |
| API 端点 | `apps/api/openapi.yaml` + `docs/api/` |
| 完整单测 | `apps/api/src/**/*.spec.ts`（9 套件 138 测试） |
| E2E 测试 | `e2e/` |
| Phase 状态 | `PHASE_0_STATUS.md` / `PHASE_1_STATUS.md` / `PHASE_1_FINAL.md` / `PHASE_1_5_STATUS.md` / `FINAL_REPORT.md` |

---

## 🎯 推荐的下一步

如果你想真正演示给同事看：
1. **5 分钟**：申请 Clerk dev account，把测试用户加到 Clerk
2. **10 分钟**：启动 web/portal，看到真实 UI
3. **30 分钟**：跑通完整业务流（演示脚本的 7 步）
4. **1 小时**：写一个 README 截图集发给团队

如果你想继续开发：
- 修 health/ready 503（5 分钟）
- 补 sows/licenses 模块（30 分钟）
- 写方案库前端页面（2 小时）
- Docker 化（1 天）
