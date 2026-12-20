/// <reference lib="webworker" />
/**
 * Validation engine for the worker. Rules are fetched from /rules/ on first
 * use and cached by the browser; the invoice itself is never sent anywhere.
 */
import { parseXmlDocument } from 'slimdom';
import { validateFile, type Env } from '@esote/einvoice-core';

let base = new URL('/rules/', self.location.origin);
const cache = new Map<string, Promise<unknown>>();
function load(id: string): Promise<unknown> {
  let p = cache.get(id);
  if (!p) {
    p = fetch(new URL(`${id}.json`, base)).then((r) => {
      if (!r.ok) throw new Error(`rules ${id}: HTTP ${r.status}`);
      return r.json();
    });
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return p;
}

const env: Env = {
  loadRuleSet: (id) => load(id) as never,
  loadSchema: (id) => load(id) as never,
  parseXml: (xml) => parseXmlDocument(xml),
};

/** Validates one file. Exceptions are turned into an error message by the caller. */
export async function check(name: string, bytes: ArrayBuffer, rulesBase: string) {
  base = new URL(rulesBase);
  return validateFile(env, name, new Uint8Array(bytes));
}
