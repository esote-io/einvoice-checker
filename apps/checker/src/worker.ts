/// <reference lib="webworker" />
/**
 * Runs the validation off the main thread. The handler is registered before the
 * heavy engine module loads (it uses top-level await for wasm), so a file dropped
 * the instant the page opens is never lost. The invoice itself is never sent anywhere.
 */
const engine = import('./worker-engine');

self.onmessage = async (e: MessageEvent<{ id: number; name: string; bytes: ArrayBuffer; rulesBase: string }>) => {
  const { id, name, bytes, rulesBase } = e.data;
  try {
    const report = await (await engine).check(name, bytes, rulesBase);
    (self as unknown as Worker).postMessage({ id, report });
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: (err as Error)?.message ?? String(err) });
  }
};
