# Document Templates (HT-JL-XX)

实际 .docx 模板文件由设计团队在 Phase 1 期间创建并放入此目录。

## 当前计划

| Code | Name | Gate | Required Fields |
|---|---|---|---|
| HT-JL-01-1 | 项目经理任命书 | G1 | projectCode, projectName, pmName, pmEmail, effectiveDate |
| HT-JL-02-1 | 项目人员联络单 | G1 | projectCode, projectName, members |
| HT-JL-03-1 | 客户沟通纪要 | — | projectCode, meetingDate, attendees, summary |
| HT-JL-04-2 | 深化设计系统图 | G2 | projectCode, designVersion, diagrams |
| HT-JL-05-2 | 深化设计实施方案 | G2 | projectCode, designVersion, tasks |
| HT-JL-06-2 | 工程项目进度计划 | — | projectCode, milestones |
| HT-JL-07-3 | 设备到货验收单 | G3 | projectCode, assets |
| HT-JL-08-4 | 联调测试报告 | G4 | projectCode, testResults |
| HT-JL-09-5 | 初验报告 | G5 | projectCode, preAcceptanceDate |
| HT-JL-10-6 | 终验报告 | G6 | projectCode, finalAcceptanceDate |

## 占位符约定

- 模板中使用 `{fieldName}` 作为顶层占位符
- 列表 / 表格使用 `{fieldName}` 加 `{#fieldName}...{/fieldName}` 段标记
- 条件块使用 `{^fieldName}...{/fieldName}`
- 中文标点不强制要求 — 模板由设计团队人工制作后由本包渲染
- 详细语法参考 [docxtemplater 文档](https://docxtemplater.com/docs/)

## 添加新模板

1. 把 `.docx` 放入本目录
2. 在 `src/registry.ts` 的 `REGISTRY` 数组中追加新条目，列出所有必填字段
3. 跑 `pnpm --filter @logicalis/doc-templates typecheck` 验证
4. 在 e2e 测试中加渲染用例