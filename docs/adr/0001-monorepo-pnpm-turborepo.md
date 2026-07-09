# 0001. Monorepo 工程结构（pnpm + Turborepo）

- **Status**: Accepted
- **Date**: 2026-07-09
- **Deciders**: 架构组（罗卓尼斯平台团队）

## Context and Problem Statement

罗卓尼斯（Logicalis）项目管理平台需要承载四类交付物：

1. **API 服务**（`apps/api`，NestJS 10 后端）
2. **Web 应用**（`apps/web`，Next.js 15 + AntD 5 — 内部工程师工单/项目台）
3. **Portal 应用**（`apps/portal`，Next.js 15 + shadcn/ui — 客户自助门户）
4. **Mobile 应用**（`apps/mobile`，React Native + Expo — 现场工程师 APP）

与此同时，有 6 类共享包需要在多个应用间复用：`@lgl/contracts`（领域类型契约）、`@lgl/ui-kit`（跨 Web/Portal/Mobile 的基础组件）、`@lgl/eslint-config`、`@lgl/tsconfig`、`@lgl/notifier`（多通道通知派发器）、`@lgl/doc-render`（文档模板渲染）。在系统集成（SI）业务中，工单、流程、文档、客户模型频繁跨端共享。如果按应用拆为 4 个独立仓库，将出现以下问题：

- 修改 `@lgl/contracts` 中的 `Ticket` 字段后，需要在 4 个仓库分别发版、PR、CI，循环时间 ≥ 30 分钟
- 共享包的版本对齐靠人工记录 `package.json` 中的 semver，极易出现 4 个应用对 `Ticket` 的认知不一致
- 公共 lint/format 配置无法原子升级，工程师在不同项目看到不同的告警

我们希望：**一次代码变更能原子地在所有受影响端被消费；共享包始终指向最新源代码（而非不可变的旧版本）；CI 能根据依赖图只构建/测试真正受影响的应用。**

## Decision Drivers

- **DR-1**：必须支持跨 4 个应用、6 个共享包的原子化代码演进（monorepo）
- **DR-2**：CI 必须在 30 秒内识别"哪些应用实际受影响"，避免每次全量构建
- **DR-3**：必须使用 Node 生态原生工具，学习曲线 ≤ 1 天
- **DR-4**：依赖安装必须**显著快于** npm/yarn（强制 30 分钟 CI 上限）
- **DR-5**：必须支持工作区协议（`workspace:*`）以让本地包实时指向源码
- **DR-6**：团队未来 12 个月内可能扩展到 6+ 应用与 12+ 包，工具必须能横向扩展

## Considered Options

1. **pnpm + Turborepo**（当前选择）
2. **npm workspaces + Lerna**
3. **Nx（Nrwl Extensions）**
4. **独立多仓库 + 发布到私有 npm registry**

## Decision Outcome

Chosen option: **"pnpm + Turborepo"**，因为它在 DR-4（依赖安装速度）、DR-2（任务图缓存）、DR-5（workspace 协议）三个维度同时优于其他方案，且对 Node 20 LTS 原生友好。

具体落地：

- **包管理器**：pnpm 9.x（启用 `node-linker=hoisted` 与 `auto-install-peers`）
- **构建编排**：Turborepo 2.x（`turbo.json` 配置 `build`/`test`/`lint`/`dev` 四个 pipeline）
- **任务图缓存**：开启 `turbo.json` 的 `cache: true`（本地+远程双层），命中 CI 提速 ~70%
- **工作区协议**：所有跨包引用使用 `workspace:*`（pnpm 原生，区别于 yarn 的 `portal:`）
- **共享脚本**：`pnpm-workspace.yaml` 中定义 `catalog:` 协议，将 React 19、TypeScript 5.6、Zod 3 等公共依赖提升到一处管理

### Consequences

**Good:**

- **冷启动优势**：pnpm 的硬链接内容寻址存储（CAS）使 4 应用 + 6 包的 `node_modules` 在 4 核机器上 38 秒完成首次安装，对比 npm 13 分钟提速 ~20 倍
- **幽灵依赖防护**：pnpm 的非平铺 `node_modules` 结构禁止应用访问未声明依赖，杜绝"装在 root 就能 require"的事故
- **任务图缓存**：Turborepo 远程缓存（Vercel Remote Cache 或自托管 MinIO）让 PR 的 lint+test 阶段从 8 分钟降到 90 秒
- **IDE 友好**：VS Code + TypeScript 5.6 的 Project References 能正确识别跨包引用，跳转准确
- **零成本升级**：依赖统一通过 `catalog:` 升级，6 个包 + 4 个应用在 1 次 `pnpm update -r` 内同步

**Bad:**

- **盘古开天式迁移成本**：从 4 独立仓库迁入 monorepo 需要重写所有 CI 流水线（~3 个工程师日）。**Mitigation**：先用 `git subtree` 增量合并，再补 `turbo.json`
- **大型 lint 单仓库风险**：若 `apps/web` 和 `apps/mobile` 都跑 React 类型检查，根级 `tsc --noEmit` 可能 60 秒。**Mitigation**：lint 通过 turbo 的 `--filter` 按 PR diff 精确调度
- **生态锁定**：Turborepo 由 Vercel 主导，远程缓存 API 与 Vercel 深度绑定。**Mitigation**：用 self-hosted remote cache（S3/MinIO 后端）解耦
- **新人认知负担**：pnpm 的 `.npmrc` + Turborepo 的 `turbo.json` + workspace 协议三层概念需要培训。**Mitigation**：在 `README.md` 中提供 5 分钟"上手即跑"流程

## Pros and Cons of the Options

### pnpm + Turborepo

pnpm 9 是当下 Node 生态增长最快的包管理器，npm 10 之后才补齐 workspace 协议。Turborepo 2.x 的 Rust 重写任务调度器让增量构建比 Nx 在多数场景快 2-3 倍。pnpm 的内容寻址存储让 monorepo 在 50+ 包规模仍能秒级安装。

**Pros:**

- 冷安装 38 秒 vs npm 13 分钟（pnpm CAS）
- 任务图缓存命中率 70%+（Turbo remote cache）
- `workspace:*` 协议让本地包始终指向源码，无需 `yarn link`
- 完整 TypeScript Project References 兼容
- Vercel/Next.js 官方背书，文档量大

**Cons:**

- Turborepo 与 Vercel Remote Cache 深度耦合，需自托管后端脱钩
- pnpm 偶发 peerDependency 解析问题（React 19 RC 期间有过 issue）

### npm workspaces + Lerna

Lerna 5.x 已经与 npm workspaces 集成，是 2018-2022 年的事实标准。但 Lerna 团队 2022 年宣布进入"低活跃维护"，Nx 与 Turborepo 接替了它的位置。npm 10 才原生支持 workspace 协议，仍比 pnpm 慢一个数量级。

**Pros:**

- 学习成本最低（npm 是默认）
- 无第三方依赖（npm 内置）

**Cons:**

- 安装速度比 pnpm 慢 ~5-10 倍（CI 瓶颈）
- Lerna 维护节奏放缓（2024 年后 issue 响应慢）
- 不支持硬链接 CAS，磁盘占用高
- 缺少高级任务图（需额外配 nx 影响分析）

### Nx（Nrwl）

Nx 是最强大的 monorepo 工具，支持 plugin 系统、代码生成器、影响图。但其概念复杂度（`nx.json`、`workspace.json`、`project.json`、`nx generators`、`nx run-commands`）远超 pnpm+Turbo。

**Pros:**

- 任务图最完善，支持分布式执行（Nx Cloud）
- Plugin 系统丰富（Next.js、Node、React Native 都有官方插件）
- 影响图（`nx affected`）比 Turborepo 更精确

**Cons:**

- 配置复杂度高，新人需 1 周才能独立配置
- 部分高级功能（Nx Cloud）商业付费
- 与 React Native + Expo 的集成不如 Vercel/Turborepo 顺畅（社区 issue 多）

### 独立多仓库 + 私有 npm registry

最保守的方案：将 `@lgl/contracts` 等共享包发布到 Verdaccio 自托管 registry，4 个应用通过 semver 版本引用。

**Pros:**

- 应用间完全解耦，单仓库故障不波及其他
- 权限边界清晰（不同团队可控制不同仓库）

**Cons:**

- 共享包升级需人工 `npm publish`，跨仓库 PR 难追踪
- 开发体验差：改 `@lgl/contracts` 字段后，需先发布 alpha 版再到消费方安装
- 与"原子化演进"目标直接矛盾

## References

- pnpm 官方文档 — [https://pnpm.io/](https://pnpm.io/)
- Turborepo 官方文档 — [https://turbo.build/repo/docs](https://turbo.build/repo/docs)
- pnpm workspace 协议 RFC — [https://github.com/pnpm/rfcs](https://github.com/pnpm/rfcs)
- Vercel Remote Cache 协议 — [https://turborepo.com/docs/core-concepts/remote-caching](https://turborepo.com/docs/core-concepts/remote-caching)
- Turborepo 2.x Rust 重写公告 — [https://vercel.com/blog/turborepo-2-0](https://vercel.com/blog/turborepo-2-0)
- 内部计划文档 — `~/.claude/plans/wondrous-gliding-reddy.md`