/**
 * Template registry — maps template_code → TemplateInfo.
 *
 * The registry is the canonical list of HT-JL-XX templates supported
 * by the platform. Adding a new template requires:
 *   1. Drop the .docx into `templates/<filePath>`.
 *   2. Add a new entry below.
 *   3. The `requiredFields` array MUST list every top-level placeholder
 *      used in the .docx (callers can validate via `assertRequiredFields`).
 */

import type { TemplateInfo } from './types.js';

const REGISTRY: Record<string, TemplateInfo> = {
  'HT-JL-01-1': {
    code: 'HT-JL-01-1',
    name: '项目经理任命书',
    filePath: 'templates/HT-JL-01-1.docx',
    requiredFields: ['projectCode', 'projectName', 'pmName', 'pmEmail', 'effectiveDate'],
    gateCode: 'G1',
  },
  'HT-JL-02-1': {
    code: 'HT-JL-02-1',
    name: '项目人员联络单',
    filePath: 'templates/HT-JL-02-1.docx',
    requiredFields: ['projectCode', 'projectName', 'members'],
    gateCode: 'G1',
  },
  'HT-JL-03-1': {
    code: 'HT-JL-03-1',
    name: '客户沟通纪要',
    filePath: 'templates/HT-JL-03-1.docx',
    requiredFields: ['projectCode', 'meetingDate', 'attendees', 'summary'],
  },
  'HT-JL-04-2': {
    code: 'HT-JL-04-2',
    name: '深化设计系统图',
    filePath: 'templates/HT-JL-04-2.docx',
    requiredFields: ['projectCode', 'designVersion', 'diagrams'],
    gateCode: 'G2',
  },
  'HT-JL-05-2': {
    code: 'HT-JL-05-2',
    name: '深化设计实施方案',
    filePath: 'templates/HT-JL-05-2.docx',
    requiredFields: ['projectCode', 'designVersion', 'tasks'],
    gateCode: 'G2',
  },
  'HT-JL-06-2': {
    code: 'HT-JL-06-2',
    name: '工程项目进度计划',
    filePath: 'templates/HT-JL-06-2.docx',
    requiredFields: ['projectCode', 'milestones'],
  },
  'HT-JL-07-3': {
    code: 'HT-JL-07-3',
    name: '设备到货验收单',
    filePath: 'templates/HT-JL-07-3.docx',
    requiredFields: ['projectCode', 'assets'],
    gateCode: 'G3',
  },
  'HT-JL-08-4': {
    code: 'HT-JL-08-4',
    name: '联调测试报告',
    filePath: 'templates/HT-JL-08-4.docx',
    requiredFields: ['projectCode', 'testResults'],
    gateCode: 'G4',
  },
  'HT-JL-09-5': {
    code: 'HT-JL-09-5',
    name: '初验报告',
    filePath: 'templates/HT-JL-09-5.docx',
    requiredFields: ['projectCode', 'preAcceptanceDate'],
    gateCode: 'G5',
  },
  'HT-JL-10-6': {
    code: 'HT-JL-10-6',
    name: '终验报告',
    filePath: 'templates/HT-JL-10-6.docx',
    requiredFields: ['projectCode', 'finalAcceptanceDate'],
    gateCode: 'G6',
  },
};

export function getTemplate(code: string): TemplateInfo | undefined {
  return REGISTRY[code];
}

export function listTemplates(): TemplateInfo[] {
  return Object.values(REGISTRY);
}

export function listByGate(gateCode: TemplateInfo['gateCode']): TemplateInfo[] {
  return Object.values(REGISTRY).filter((t) => t.gateCode === gateCode);
}

/**
 * Throw if the context is missing any required field for the given
 * template. Callers should invoke this BEFORE invoking the renderer
 * to give the user a clear validation error.
 */
export function assertRequiredFields(
  template: TemplateInfo,
  context: Record<string, unknown>
): void {
  const missing = template.requiredFields.filter(
    (field) => !(field in context) || context[field] === null || context[field] === undefined
  );
  if (missing.length > 0) {
    throw new Error(
      `Template ${template.code} (${template.name}) is missing required fields: ${missing.join(', ')}`
    );
  }
}