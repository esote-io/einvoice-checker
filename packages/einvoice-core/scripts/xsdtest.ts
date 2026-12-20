import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { validateAgainstSchema } from '../src/xsd.js';
const A = new URL('../artefacts/', import.meta.url).pathname;
function bundle(dir: string, entry: string) {
  const files: Record<string, string> = {};
  const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.xsd')) files[relative(A, p)] = readFileSync(p, 'utf8'); } };
  walk(join(A, dir));
  return { entry, files };
}
const [which, ...files] = process.argv.slice(2);
const b = which === 'ubl' ? bundle('ubl-2.1', 'ubl-2.1/maindoc/UBL-Invoice-2.1.xsd') : which === 'cii' ? bundle('cii-d16b', 'cii-d16b/uncefact/data/standard/CrossIndustryInvoice_100pD16B.xsd') : bundle('facturx-1.10.0/schema', `facturx-1.10.0/schema/${which}`);
for (const f of files) { const t = Date.now(); const r = validateAgainstSchema(readFileSync(f, 'utf8'), b); console.log(f.split('/').pop(), r.length, Date.now() - t, 'ms', r.slice(0, 2).map((x) => x.message).join(' | ')); }
