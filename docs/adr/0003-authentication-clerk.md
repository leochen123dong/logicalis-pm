# 0003. 身份认证方案（Clerk MVP → WorkOS/Keycloak 企业级演进）

- **Status**: Accepted
- **Date**: 2026-07-09
- **Deciders**: 架构组

## Context and Problem Statement

罗卓尼斯平台的认证场景具有典型的 B2B 系统集成（SI）特征：

- **多租户组织**：每个客户公司是一个独立 Organization，工程师跨客户协作但数据强隔离
- **角色多样**：内部工程师（销售/技术/管理）、客户方联系人、外包工程师，需要在同一登录入口区分
- **企业 SSO 需求**：大型客户（中信银行、国家电网）会要求对接其内部 IdP（SAML 2.0 或 OIDC）
- **邀请流程**：销售需要"通过邮件邀请客户联系人加入组织"，客户激活后自动绑定到对应角色
- **MFA 强制**：审计部门要求所有后台账号必须开启 MFA
- **审计日志**：登录、登出、密码修改、MFA 切换需要写入审计流

在 MVP 阶段（Phase 0-1），系统将服务单一组织（约 50-100 人内部团队 + 30-50 个客户联系人），但架构必须预留企业级扩展能力（Phase 3 起接入 5+ 大型客户 SSO）。我们要在"快速上线"与"未来不被锁定"之间取得平衡。

## Decision Drivers

- **DR-1**：MVP 阶段必须能在 1 周内接入完整身份流（注册、登录、邀请、MFA、组织）
- **DR-2**：未来 Phase 3 必须支持 SAML 2.0 / OIDC SSO 对接客户 IdP
- **DR-3**：必须支持 Organization 概念（原生多租户）
- **DR-4**：必须提供可替换的认证抽象层（`IAuthProvider`），未来切换 IdP 不影响业务
- **DR-5**：必须支持国内部署（数据出境合规）
- **DR-6**：运维成本低，自托管或 SaaS 均可接受

## Considered Options

1. **Clerk（SaaS，开箱即用）** ← MVP 当前选择
2. **Auth0（SaaS，成熟老牌）**
3. **WorkOS（专注 B2B SSO）**
4. **Keycloak（自托管 CNCF 项目）**
5. **Auth.js / NextAuth（开源轻量）**

## Decision Outcome

Chosen option: **"Clerk for MVP, plan migration to WorkOS or self-hosted Keycloak for enterprise tier"**

具体落地：

- **MVP 阶段（Phase 0-1）**：使用 Clerk SaaS，托管在 Clerk 的中国节点（如有）或新加坡节点
- **抽象层**：在 `@lgl/contracts` 定义 `IAuthProvider` 接口（`signIn`、`signOut`、`getUser`、`getOrganization`、`getMembership`），业务代码不直接依赖 Clerk SDK
- **Webhook 同步**：Clerk 通过 `user.created` / `organizationMembership.created` webhook 同步到本地 PostgreSQL，本地 DB 是"系统可信源"
- **企业级 Phase 3 路线**：评估迁移到 WorkOS（保留 SaaS 体验且 SAML 2.0 完整）或自托管 Keycloak（数据完全自主）

理由：Clerk 是当下 B2B SaaS 增长最快的身份服务，原生支持 Organization、Invitation、MFA、Social Login，5 分钟内即可在 Next.js 15 中集成完整登录流。但 Clerk 国内访问速度受限且 SAML SSO 是 Enterprise 套餐（~$1000/月），MVP 阶段先用免费层跑通，后续按需升级。

### Consequences

**Good:**

- **集成速度**：从 0 到登录流可运行，3 小时。Clerk 提供 React 19 兼容的 `<SignIn />` / `<SignUp />` 组件 + Middleware + Server-side `auth()` helper
- **Organization 原生**：`clerk.organizations.create()` / `getMemberships()` API 与我们的 9 角色 RBAC 直接对接
- **Webhook 可靠**：Clerk Webhook 使用 Svix 签名验证，重试机制稳定，本地 `user` 表与 Clerk 自动同步
- **抽象层隔离**：`IAuthProvider` 接口保证未来切换 IdP 不需要改业务代码（切换成本 ~2 周）
- **MFA 默认开启**：TOTP + Backup Code 全套，对审计合规友好
- **审计日志**：Clerk Dashboard 提供完整登录/MFA 事件流，本地再额外写入 `audit_log` 表双写

**Bad:**

- **数据出境合规风险**：Clerk 默认部署在海外，国内项目需特别评估。**Mitigation**：MVP 阶段选择 Clerk 新加坡/日本区域；Phase 3 评估迁移到 Keycloak 自托管
- **Enterprise 价格**：SAML SSO 是 Enterprise 套餐（~$1k/月/active user 100+），大型客户对接成本高。**Mitigation**：MVP 阶段不接 SAML，先用 Email+Password+OAuth；Phase 3 切到 WorkOS（按连接数计费）
- **锁定风险**：业务代码直接调用 Clerk SDK 时切换成本高。**Mitigation**：强制使用 `IAuthProvider` 抽象层，禁止业务代码 `import from '@clerk/nextjs'`
- **Webhook 故障**：如果 Svix webhook 失败，本地 `user` 表与 Clerk 不一致。**Mitigation**：定时对账任务（每日凌晨比对 Clerk Dashboard 与本地 DB）
- **国内短信/邮件**：Clerk 国内短信通道弱于阿里云/腾讯云。**Mitigation**：自定义 Email/SMS provider 接入阿里云

## Pros and Cons of the Options

### Clerk（SaaS）

Clerk 是 2023 年起增长最快的 B2B 身份服务，YC S21 出身。2024 年估值 $4B，GitHub Stars ~6k，月活跃 SDK 下载 ~200 万。

**Pros:**

- 5 分钟集成完整登录流（Next.js 15 + React 19 完美兼容）
- Organization / Invitation / MFA 原生支持
- Middleware 与 Server-side `auth()` helper 与 App Router 深度集成
- 完整 Webhook 事件流 + Svix 签名验证
- 免费层支持 10k MAU，足够 MVP

**Cons:**

- 国内访问速度不稳定
- Enterprise 价格昂贵（SAML SSO 在 Enterprise 套餐）
- 数据出境合规风险（HIPAA/SOC2 已认证，国内合规需自评）

### Auth0

Auth0 是身份认证领域的"老牌王者"，2024 年仍占据 SaaS 身份服务 ~40% 市场份额（Forrester Wave）。功能完整、企业级特性齐全（SAML、SSO、Adaptive MFA、Action Flows）。

**Pros:**

- 企业级功能最完整（SAML 2.0、ADFS、PingFederate）
- Action Flows（类似 Cloudflare Workers）支持自定义登录逻辑
- 多区域部署（包括东京）
- 长期支持稳定（被 Okta 收购后资源充足）

**Cons:**

- 价格更高（Essentials $35/月/1000 MAU，SAML 在 Enterprise）
- 与 Next.js 15 App Router 集成示例比 Clerk 少
- React 19 兼容性需要测试
- Organization 模型不如 Clerk 直观（需用 Organization + Connection 组合）

### WorkOS

WorkOS 是 B2B SSO 领域的"挑战者"，提供 AuthKit（开发者认证）+ SSO（企业 SAML/OIDC）+ Directory Sync（SCIM）。

**Pros:**

- SAML 2.0 / OIDC 完整支持，价格按 connection 计费（适合企业客户多的场景）
- SCIM 自动同步客户组织架构
- Directory Sync 支持 Okta/Azure AD

**Cons:**

- AuthKit（开发者认证）成熟度不如 Clerk
- 自托管不可选（SaaS 唯一）
- 与 Next.js 15 集成需手写 middleware

### Keycloak（自托管）

Keycloak 是 CNCF 毕业项目，Red Hat 主导，是企业自托管 SSO 的事实标准。

**Pros:**

- 完全自主可控，数据不出境
- 免费 + 开源（Apache 2.0）
- SAML 2.0 / OIDC / OAuth 2.0 全套
- Organization / Group / Role 概念齐全
- 与 LDAP / Active Directory 集成成熟

**Cons:**

- 运维成本高（Java 应用 + PostgreSQL + 集群）
- 与 Next.js 15 集成需手写适配器
- UI 默认较朴素，需要 Rebranding
- 小团队维护容易出问题（升级、备份、灾备）

### Auth.js / NextAuth

Auth.js（前身 NextAuth.js）是 Node 生态最流行的开源认证库，2024 年 v5 进入稳定。

**Pros:**

- 开源免费，社区活跃
- 与 Next.js 集成最深度（Middleware 完美）
- 支持 80+ OAuth Provider

**Cons:**

- 无原生 Organization 概念，需手写 RBAC 适配
- 无原生 MFA（需手写 TOTP）
- 无原生 Webhook（需手写用户同步）
- 企业级 SAML 需商业版（WorkOS 提供）

## References

- Clerk 官方文档 — [https://clerk.com/docs](https://clerk.com/docs)
- Auth0 文档 — [https://auth0.com/docs](https://auth0.com/docs)
- WorkOS 文档 — [https://workos.com/docs](https://workos.com/docs)
- Keycloak 文档 — [https://www.keycloak.org/documentation](https://www.keycloak.org/documentation)
- Auth.js v5 文档 — [https://authjs.dev/](https://authjs.dev/)
- Next.js 15 Middleware 文档 — [https://nextjs.org/docs/app/building-your-application/routing/middleware](https://nextjs.org/docs/app/building-your-application/routing/middleware)
- 数据出境合规白皮书 — 《个人信息出境标准合同办法》（2023）