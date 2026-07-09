/**
 * Document renderer — merges a context JSON into a .docx template
 * using docxtemplater + PizZip and returns the resulting buffer.
 *
 * The renderer does NOT touch the database or object storage. It only
 * transforms bytes. Persistence is the caller's responsibility
 * (apps/api uploads to MinIO and writes the `documents` row).
 */

import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getTemplate, assertRequiredFields } from './registry.js';
import type { DocumentContext, RenderResult, TemplateInfo } from './types.js';

// Resolve the package root regardless of whether the caller is using
// the source (tsx) or the dist build.
const __dirname = dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = resolve(__dirname, '..');

export interface RenderOptions {
  /** When false, skip the required-field check (advanced; default true). */
  skipValidation?: boolean;
}

/**
 * Render a .docx template by code + context.
 *
 *   const result = renderTemplate('HT-JL-01-1', {
 *     projectCode: 'PRJ-2026-001',
 *     projectName: 'ACME Network Refresh',
 *     pmName: 'Carol Zhang',
 *     pmEmail: 'carol@logicalis.com',
 *     effectiveDate: '2026-03-01',
 *   });
 *   await uploadToMinIO(result.buffer, result.sha256);
 */
export function renderTemplate(
  templateCode: string,
  context: DocumentContext,
  options: RenderOptions = {}
): RenderResult {
  const info = getTemplate(templateCode);
  if (!info) {
    throw new Error(`Unknown template code: ${templateCode}`);
  }

  if (!options.skipValidation) {
    assertRequiredFields(info, context as Record<string, unknown>);
  }

  const content = loadTemplate(info);
  const zip = new PizZip(content);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    nullGetter: () => '',
    delimiters: { start: '{', end: '}' },
  });

  doc.render(context);

  const buf = doc.getZip().generate({
    type: 'nodebuffer',
    compression: 'DEFLATE',
  }) as Buffer;

  return {
    buffer: buf,
    templateCode,
    sha256: createHash('sha256').update(buf).digest('hex'),
    sizeBytes: buf.length,
    usedKeys: extractUsedKeys(context),
  };
}

/**
 * Render a template from raw .docx bytes (instead of reading from disk).
 * Useful for tests and for callers that already have the template in
 * memory (e.g. fetched from MinIO).
 */
export function renderFromBuffer(
  templateCode: string,
  templateBytes: Buffer,
  context: DocumentContext,
  options: RenderOptions = {}
): RenderResult {
  const info = getTemplate(templateCode);
  if (!info) {
    throw new Error(`Unknown template code: ${templateCode}`);
  }
  if (!options.skipValidation) {
    assertRequiredFields(info, context as Record<string, unknown>);
  }

  const zip = new PizZip(templateBytes);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    nullGetter: () => '',
  });
  doc.render(context);
  const buf = doc.getZip().generate({ type: 'nodebuffer', compression: 'DEFLATE' }) as Buffer;

  return {
    buffer: buf,
    templateCode,
    sha256: createHash('sha256').update(buf).digest('hex'),
    sizeBytes: buf.length,
    usedKeys: extractUsedKeys(context),
  };
}

function loadTemplate(info: TemplateInfo): Buffer {
  const absolutePath = resolve(PACKAGE_ROOT, info.filePath);
  return readFileSync(absolutePath);
}

function extractUsedKeys(context: DocumentContext): string[] {
  return Object.keys(context);
}