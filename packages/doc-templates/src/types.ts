/**
 * Document context & template-info types.
 */

/**
 * The arbitrary JSON object passed to docxtemplater at render time.
 * Templates use `{placeholders}` in their .docx files; this map provides
 * the values. `unknown` keeps the contract open — the template registry
 * documents the *required* keys for each template.
 */
export interface DocumentContext {
  [key: string]: unknown;
}

export interface TemplateInfo {
  code: string;
  /** Chinese display name shown in the UI. */
  name: string;
  /** Path (relative to the package root) of the .docx template file. */
  filePath: string;
  /** Top-level placeholder names the template requires. */
  requiredFields: string[];
  /** Optional hint about which gate this template maps to. */
  gateCode?: 'G1' | 'G2' | 'G3' | 'G4' | 'G5' | 'G6' | 'G7' | 'G8';
}

/**
 * Result returned by the renderer.
 */
export interface RenderResult {
  buffer: Buffer;
  templateCode: string;
  /** SHA-256 of the generated buffer (hex), for content-addressed storage. */
  sha256: string;
  sizeBytes: number;
  /** Names of context keys that were actually referenced by the template. */
  usedKeys: string[];
}