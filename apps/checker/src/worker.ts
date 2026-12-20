/// <reference lib="webworker" />
/**
 * Runs the validation off the main thread. Rules are fetched from /rules/ on first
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

self.onmessage = async (e: MessageEvent<{ id: number; name: string; bytes: ArrayBuffer; rulesBase: string }>) => {
  const { id, name, bytes, rulesBase } = e.data;
  base = new URL(rulesBase);
  try {
    const report = await validateFile(env, name, new Uint8Array(bytes));
    (self as unknown as Worker).postMessage({ id, report });
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: (err as Error).message ?? String(err) });
  }
};
