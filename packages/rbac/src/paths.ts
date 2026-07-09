/**
 * Centralised paths to the Casbin model + policy CSV files.
 *
 * Resolution rule:
 *   - When bundled into `dist/`, the file lives at
 *     `dist/paths.js` and the policies are at `../policies/`.
 *   - When running the source via vitest, the file lives at
 *     `src/paths.ts` and the policies are at `../policies/`.
 * In both cases the package root is the parent of the directory
 * containing this file.
 */

import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
// `paths.ts` (source) and `paths.js` (build) both sit in the same
// package directory as `../policies/`.
export const PACKAGE_ROOT = HERE;
export const MODEL_PATH = resolve(HERE, '..', 'policies', 'rbac_with_domains.conf');
export const POLICY_PATH = resolve(HERE, '..', 'policies', 'policies.csv');