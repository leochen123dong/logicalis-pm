# @logicalis/mobile

Logicalis 现场工程师 App (Expo + React Native)。

> 让工程师在客户机房、地下停车场、施工现场无网络或弱网环境下，仍然
> 能查工单、扫码、拍照、提交工作记录。回到有网络的地方后自动同步。

## 技术栈

- **Expo SDK 52** + **React Native 0.76** + **React 19**
- **Expo Router 4** (file-based routing, 来自 `app/`)
- **Clerk** (`@clerk/clerk-expo`) — 认证 / 用户管理
- **TanStack Query 5** — 数据获取 / 缓存
- **Zustand 5** — 客户端 store（auth / network / offline queue）
- **expo-sqlite** + **react-native-mmkv** — 离线缓存
- **expo-camera** — 相机 / 二维码 / 条码扫描
- **expo-image-picker** — 拍照 / 相册
- **expo-location** — 工程师到场位置
- **react-native-signature-canvas** — 客户签收
- **Zod** — API payload 验证

## 目录结构

```
apps/mobile/
├── app/                    # Expo Router 路由
│   ├── _layout.tsx         # 根布局: ClerkProvider + QueryClientProvider
│   ├── index.tsx           # 入口（根据登录态重定向）
│   ├── (auth)/             # 登录 / 注册
│   ├── (tabs)/             # 底部 Tab（认证后）
│   │   ├── tickets.tsx     # 工单列表
│   │   ├── projects.tsx    # 项目列表
│   │   ├── assets.tsx      # 资产扫描
│   │   ├── profile.tsx     # 我的
│   │   └── tickets/[id].tsx # 工单详情
│   ├── asset/[code].tsx    # 资产详情（扫码后跳转）
│   └── tickets/new.tsx     # 创建工单
├── src/
│   ├── components/         # 11 个复用组件
│   ├── lib/                # api-client / auth / storage / format / db / env
│   ├── stores/             # auth / network / ticket-queue
│   ├── hooks/              # useNetworkStatus / useOfflineQueue / useApiQuery
│   └── types/              # API 类型（重导出 shared-types）
├── assets/                 # 图标 / 启动图
├── e2e/                    # 端到端测试（占位）
├── app.json                # Expo 配置
├── eas.json                # EAS Build 配置
├── metro.config.js         # Monorepo 支持
└── babel.config.js
```

## 关键设计

### 离线优先

- 任何 `POST` / `PUT` / `PATCH` 调用都可以传入 `offlineQueue: true`。
  当设备离线时，api-client 会把请求序列化进 MMKV 中的
  `useTicketQueueStore` 队列，立即返回乐观值，UI 显示"已加入离线队列"。
- `NetworkBootstrap` 组件监听 NetInfo；网络恢复时自动调用
  `useTicketQueueStore.drain()` 按 FIFO 顺序重放。
- 读取走 TanStack Query（`networkMode: 'offlineFirst'`），当 SQLite
  缓存存在 fallback 配置时，离线也能渲染。

### 与 API 的契约

- 通过 `EXPO_PUBLIC_API_URL` 指向 `apps/api`（默认 `http://localhost:4000`）。
- `tsconfig.base.json` 在 monorepo 共享；移动端继承并开启 React Native
  风格的 `jsx: 'react-native'`。
- `@logicalis/shared-types` 通过 workspace 引用——同一份 Zod schema
  服务前后端验证。

### 角色

- 工程师（`engineer` / `after_sales` / `implementer`）是主要用户。
- Tab 设计围绕工程师一天的典型工作流：现场扫设备 → 查工单 → 写日志
  → 解决 → 提交。

## 本地开发

```bash
# 1. 安装依赖（仓库根）
pnpm install

# 2. 启动 dev server
pnpm --filter @logicalis/mobile dev

# 3. 在 iOS / Android 模拟器或真机上扫码打开
```

> 提示：Clerk 需要在 `.env` 中配置 `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`。
> 没有有效 key 时应用仍会启动，但登录功能不可用。

## 构建发布

```bash
# Internal preview
pnpm --filter @logicalis/mobile build:preview

# Production
pnpm --filter @logicalis/mobile build:android
pnpm --filter @logicalis/mobile build:ios
```

`eas.json` 包含 4 个 profile：`base` / `development` / `preview` /
`production`。生产环境 `EXPO_PUBLIC_API_URL` 指向 `https://api.logicalis.cn`。

## 待办

- [ ] `metro.config.js` 的 shared-types 路径可能需要根据 monorepo
  结构调整（当前假设 packages/shared-types 是 source-only）。
- [ ] `bable.config.js` 的 `module-resolver` 需要安装
  `babel-plugin-module-resolver`。
- [ ] `e2e/` 目录下的 Maestro / Detox 配置。
- [ ] Sentry 集成（env 已预留 `EXPO_PUBLIC_SENTRY_DSN`）。
- [ ] Expo Push Notifications 注册流程。
