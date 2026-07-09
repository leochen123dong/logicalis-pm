# Logicalis 客户门户（apps/portal）

客户专属的轻量级 Web 入口：查看项目进度、下载交付文档、提交服务工单。

## 技术栈

- **Next.js 15** App Router（React 19）
- **shadcn/ui** 风格组件（Radix UI + Tailwind CSS）
- **Clerk** 身份认证（与员工 web 共用租户，按 `customer` 角色路由）
- **TanStack Query** 客户端数据请求
- **react-hook-form + zod** 表单与校验
- **Tailwind CSS**（品牌主色 #0050B3 / PingFang SC）

## 本地开发

```bash
# 在 monorepo 根目录
pnpm install
pnpm --filter @logicalis/portal dev          # 启动 :3001
```

环境变量见 `.env.local`（已提供模板）。`apps/api` 需在 `:4000` 运行。

## 目录结构

```
src/
  app/                # App Router 路由
    (auth)/           # Clerk 登录 / 注册
    (portal)/         # 客户已登录后的所有页面
      projects/       # 项目列表 + 详情 + 子页面
      tickets/        # 工单列表、新建、详情
      billing/        # 发票（只读）
      account/        # 账户设置
    api/webhooks/     # Clerk webhook
  components/
    ui/               # shadcn 原语（button, card, table, ...）
    layout/           # PortalNav / PortalHeader / UserMenu
    project/          # 项目相关业务组件
    ticket/           # 工单相关业务组件
    common/           # PageHeader / EmptyState / LoadingSpinner
  lib/
    api-client.ts     # 包装 @logicalis/shared-types 的 ApiResponse
    auth.ts           # Clerk 服务端工具
    env.ts            # 类型安全的环境变量
    format.ts         # 日期 / 货币 / 百分比格式化
    utils.ts          # cn() 合并工具
  hooks/
    useAuth.ts        # 客户端 Clerk 包装
    useApi.ts         # TanStack Query 绑定
```

## 角色与权限

所有 `/projects/*`、`/tickets/*`、`/billing/*`、`/account/*` 路由都受
两层保护：

1. **Clerk middleware**（`middleware.ts`）— 未登录用户被重定向到 `/sign-in`。
2. **`ensureCustomerRole()`**（`lib/auth.ts`）— 在 `(portal)` 布局层校验
   用户的 `publicMetadata.roles` 中是否包含 `customer`，否则跳转到员工 web。

业务层（项目/工单/账单）则由 API 端基于 `customer_id` 做行级隔离，
客户只能看到与自己 `boundCustomerId` 关联的资源。

## 设计语言

- 主色：Logicalis 品牌蓝 `#0050B3`（仅在强调 CTA / 进度条 / 头像背景使用）
- 字号：`text-2xl` 页面标题、`text-sm` 正文、`text-xs` 辅助信息
- 间距：大量留白（卡片 `p-6`、区块间距 `space-y-6`），
  比员工 web 更宽松，降低客户认知负担
- 字体：PingFang SC / Microsoft YaHei 优先
- 暗色模式：MVP 关闭（`html { color-scheme: light }`），保持简洁