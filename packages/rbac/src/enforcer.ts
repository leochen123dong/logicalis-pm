/**
 * Singleton Casbin enforcer factory.
 *
 * The MVP loads the model + policy files from disk and keeps the
 * resulting enforcer in module scope. Tests can call `resetEnforcer`
 * to force a re-load (e.g. after mutating the in-memory adapter).
 *
 * For production a Postgres-backed adapter will be wired in here so
 * that policy changes propagate to every API replica without a restart.
 */

import { readFileSync } from 'node:fs';

import { Enforcer, Model, newEnforcer, StringAdapter } from 'casbin';

import { MODEL_PATH, POLICY_PATH } from './paths.js';

let enforcerInstance: Enforcer | null = null;
let initPromise: Promise<Enforcer> | null = null;

/**
 * Return the process-wide Casbin enforcer, initialising it on first
 * call. Concurrent callers will receive the same in-flight promise.
 */
export async function getEnforcer(): Promise<Enforcer> {
  if (enforcerInstance) return enforcerInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const modelText = readFileSync(MODEL_PATH, 'utf-8');
    const policyText = readFileSync(POLICY_PATH, 'utf-8');

    // Casbin's `newEnforcer` overloads are: (modelPath), (modelPath, policyPath),
    // (model), (model, adapter). There is no `(modelText, adapter)` overload,
    // so we build the Model from the text first.
    const model = new Model();
    model.loadModelFromText(modelText);
    const adapter = new StringAdapter(policyText);
    const e = await newEnforcer(model, adapter);
    enforcerInstance = e;
    return e;
  })();

  return initPromise;
}

/**
 * Test-only: forget the cached enforcer. The next call to
 * `getEnforcer()` will re-read the policy file from disk.
 */
export function resetEnforcer(): void {
  enforcerInstance = null;
  initPromise = null;
}