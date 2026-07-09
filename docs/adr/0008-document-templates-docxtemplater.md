# 0008. 文档模板方案（docxtemplater 渲染 + OnlyOffice 在线编辑）

- **Status**: Accepted
- **Date**: 2026-07-09
- **Deciders**: 架构组

## Context and Problem Statement

罗卓尼斯（系统集成 SI 业务）的核心交付物是**结构化文档**：

- 项目方案书（HT-FA-XX）
- 实施计划书（HT-JL-XX）
- 验收报告（HT-YB-XX）
- 设备清单（HT-SB-XX）
- 巡检报告（HT-XJ-XX）
- 服务工单（HT-GD-XX）

这些文档有强烈的行业特征：
- **编号规范**：`HT-部门代码-序号-年度`，如 `HT-JL-2026-001`
- **结构化字段**：项目编号、客户名称、设备型号、工程师姓名、日期等
- **大量重复段落**：法律免责声明、SLA 条款、公司介绍等
- **需要双签**：客户方 + 罗卓尼斯工程师方签字盖章
- **需要存档**：10 年以上保留期（合同 + 验收文档）

我们的设计约束：
1. **模板必须由非工程师维护**：售前/法务/PM 需能在 Word 中直接编辑模板
2. **渲染必须高质量**：保留 Word 全部样式（表格、页眉、页脚、目录、字体）
3. **必须支持在线编辑**：客户在 Portal 中可对生成的文档做小修改（如补签字日期）
4. **必须支持合并字段**：从工单/项目上下文自动填充
5. **批量生成**：1 个项目 50 份工单，批量生成 50 份不同填充的工单

## Decision Drivers

- **DR-1**：模板可由售前/PM 在 Microsoft Word / WPS 中直接编辑
- **DR-2**：渲染输出必须保留 Word 原生格式（无失真）
- **DR-3**：必须支持条件块（`{{#if overdue}}红色{{/if}}`）与循环（`{{#each devices}}`）
- **DR-4**：必须支持在线协同编辑（客户在浏览器中修改）
- **DR-5**：必须可批量生成（N 份文档并发渲染）
- **DR-6**：模板版本化（v1、v2 历史可追溯）

## Considered Options

1. **docxtemplater 渲染 + OnlyOffice 编辑** ← 当前选择
2. **pdfkit + HTML 模板**
3. **OnlyOffice 宏（在线模板）**
4. **PptxGenJS（仅 PPT）**
5. **Apache POI + 自研 Java 服务**
6. **LaTeX + Pandoc**

## Decision Outcome

Chosen option: **"docxtemplater for server-side rendering, OnlyOffice for in-browser editing"**

具体落地：

### docxtemplater（服务端渲染）
- **库**：`docxtemplater` 3.50+ + `pizzip` 3.1+（处理 .docx ZIP 容器）
- **模板语法**：`{变量名}`、`{#条件}`、`{^条件}`、`{#each 列表}`、`{> partial}`、`{@raw}`（HTML）
- **模板文件**：以 .docx 形式存放在 MinIO `lgl-prod-templates` 桶
- **设计器工作流**：
  1. 售前/法务在 Word 中打开模板
  2. 在占位符位置插入 `{customer_name}`、`{project_code}` 等
  3. 上传到平台"模板管理"页面，填写"变量定义 JSON"（声明类型、可选值）
  4. 提交审核 → 发布为 v1
- **渲染流程**：
  ```typescript
  const zip = new PizZip(templateBuffer);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
  });
  doc.render({ customer_name: '中信银行', project_code: 'HT-JL-2026-001' });
  const buffer = doc.getZip().generate({ type: 'nodebuffer' });
  await minio.putObject('lgl-prod-documents', '...', buffer);
  ```
- **变量类型**：`string` / `number` / `date` / `image`（图像插入）/ `table`（表格循环）
- **图像插入**：使用 `docxtemplater-image-module-free`，支持从 MinIO 下载图片并嵌入

### OnlyOffice（在线编辑）
- **部署**：OnlyOffice Document Server（Docker），通过 JWT 与平台集成
- **回调**：OnlyOffice → 平台 webhook（`callbackUrl`），同步保存编辑后的文档
- **JWT**：使用 `onlyoffice-jwt` 库签发，密钥存放在环境变量
- **协作模式**：`mode: 'edit'` + `mode: 'review'`（客户审阅批注）+ `mode: 'view'`（只读归档）
- **存储集成**：OnlyOffice 通过 WebDAV 或自定义 `storage` adapter 读写 MinIO
- **PDF 导出**：用户可"导出为 PDF"作为最终交付件

### 模板管理后台
- 路由：`/admin/templates`
- 功能：上传、版本对比、变量定义、测试渲染、发布、停用
- 版本：`template_version` 表，记录 `template_id`、`version`、`file_path`、`variable_schema`、`published_at`
- 当前生效版本：`template` 表的 `current_version_id` 字段

### 批量生成
- **API**：`POST /api/v1/documents/batch-render`
- **入参**：`{ template_id, project_id, ticket_ids: [...], output_format: 'docx' | 'pdf' }`
- **流程**：
  1. 查询所有 ticket 上下文
  2. 对每条 ticket 创建 BullMQ job
  3. Worker 调用 `docxtemplater` 渲染
  4. 上传到 MinIO
  5. 写入 `document` 表
- **性能**：100 份并发渲染 ≤ 60 秒（BullMQ concurrency=10）

### 数字签名
- **方案 1（轻量）**：图像签名（客户上传签名扫描件，docxtemplater 插入图片）
- **方案 2（强法律效力）**：对接电子签名 SaaS（如 e签宝、法大大），插入 PDF 数字证书
- **MVP 选择方案 1**，方案 2 评估 Phase 2 接入

### Consequences

**Good:**

- **设计器友好**：售前在 Word 中编辑模板，与传统 Office 工作流一致，学习成本 0
- **格式保真**：docxtemplater 不重排版，直接替换占位符，输出与模板 100% 一致
- **图像支持**：`image-module-free` 支持二维码、签名图、设备照片嵌入
- **表格循环**：`{#each devices}` 自动展开为 N 行表格
- **变量类型校验**：模板上传时声明变量类型，运行时强制类型校验
- **OnlyOffice 协同**：客户在浏览器中打开生成的文档，直接编辑 → 平台 → MinIO 回写
- **批量生成**：BullMQ 异步处理，100 份并发 ≤ 60 秒
- **模板版本化**：v1 → v2 升级不影响历史生成的文档

**Bad:**

- **docxtemplater 是社区维护**：单一维护者（Edgar Hipp），社区贡献有限。**Mitigation**：核心逻辑稳定（15 年），且模板渲染算法已被 LibreOffice/MS Word 兼容测试广泛验证
- **Word/WPS 兼容性差异**：复杂模板在 WPS 编辑后字段可能被破坏。**Mitigation**：CI 中用 docx-validator 校验模板
- **OnlyOffice 资源消耗**：Document Server 启动需 2GB 内存，每用户 ~200MB。**Mitigation**：MVP 阶段单实例 + 资源限制，Phase 2 横向扩展
- **图像模块授权**：`docxtemplater-image-module-free` 是免费的但仅支持 PNG/JPEG；商业版支持更多格式。**Mitigation**：我们只用 PNG/JPEG，足够
- **OnlyOffice 中文支持**：中文字体需额外配置（思源黑体）。**Mitigation**：在 Docker 镜像中预装字体
- **复杂表格合并单元格**：docxtemplater 在处理 `{#each}` + 合并单元格时偶尔出错。**Mitigation**：模板设计指南中明确"避免在循环中使用合并单元格"

## Pros and Cons of the Options

### docxtemplater + OnlyOffice

组合方案：docxtemplater 服务端渲染（PHP 风格但 Node 移植）+ OnlyOffice 浏览器内编辑。这是当前主流的"Office 文档自动化"方案。

**Pros:**

- 设计器友好（Word/WPS 直接编辑）
- 格式保真（不重排版）
- 变量类型校验
- 表格/图像/条件块完整支持
- 与 OnlyOffice 协同完美

**Cons:**

- 单一维护者（社区活跃但风险存在）
- 复杂模板需精心设计
- OnlyOffice 资源消耗

### pdfkit + HTML 模板

用 HTML/CSS 描述模板，pdfkit 渲染为 PDF。

**Pros:**

- HTML 模板易维护
- PDF 输出无需二次转换
- 跨平台一致性好

**Cons:**

- 复杂版式（多列、页眉页脚、目录）实现困难
- 中文断行/标点挤压需要特殊处理
- 客户后续无法二次编辑（PDF 不可编辑）

### OnlyOffice 宏（在线模板）

直接在 OnlyOffice 中创建模板，使用其宏语言填充变量。

**Pros:**

- 单一工具搞定"编辑 + 渲染"
- 无需 docxtemplater

**Cons:**

- 模板存储在 OnlyOffice 中，难以与业务上下文（如工单字段）集成
- OnlyOffice 宏语言弱（不支持复杂逻辑）
- 模板版本管理需自建

### Apache POI + Java 服务

用 Java 的 Apache POI 处理 .docx，提供独立 Java 服务。

**Pros:**

- Apache 顶级项目，长期稳定
- 与 Microsoft Office 深度兼容

**Cons:**

- 引入 JVM 依赖（与我们的 Node 生态割裂）
- 部署复杂
- 中文社区资源少

### LaTeX + Pandoc

用 LaTeX 写模板，Pandoc 转换为 .docx。

**Pros:**

- 学术/技术文档排版质量顶级
- 数学公式支持好

**Cons:**

- 售前/法务不会 LaTeX
- 转换 .docx 后格式偶有失真
- 不适合非技术场景

## References

- docxtemplater 官方文档 — [https://docxtemplater.com/](https://docxtemplater.com/)
- docxtemplater 模块市场 — [https://docxtemplater.com/modules/](https://docxtemplater.com/modules/)
- PizZip — [https://github.com/open-xml-templating/pizzip](https://github.com/open-xml-templating/pizzip)
- OnlyOffice Document Server — [https://www.onlyoffice.com/zh/document-server.aspx](https://www.onlyoffice.com/zh/document-server.aspx)
- OnlyOffice API 文档 — [https://api.onlyoffice.com/editors/basic](https://api.onlyoffice.com/editors/basic)
- Apache POI — [https://poi.apache.org/](https://poi.apache.org/)
- Pandoc — [https://pandoc.org/](https://pandoc.org/)
- 中文 docx 字体兼容性 — [https://github.com/qax-os/excelize/issues/364](https://github.com/qax-os/excelize/issues/364)