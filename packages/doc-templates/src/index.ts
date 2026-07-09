/**
 * @logicalis/doc-templates — Public surface.
 */

export { renderTemplate, renderFromBuffer } from './renderer.js';
export type { RenderOptions } from './renderer.js';

export {
  getTemplate,
  listTemplates,
  listByGate,
  assertRequiredFields,
} from './registry.js';

export type {
  DocumentContext,
  TemplateInfo,
  RenderResult,
} from './types.js';