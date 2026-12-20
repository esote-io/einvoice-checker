// Compare libxml2-wasm XSD verdicts with Java (Xerces/JAXP) on files in /tmp/fuzz-in.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { execFileSync } from 'node:child_process';
import { validateAgainstSchema } from '../src/xsd.js';
const A = new URL('../artefacts/', import.meta.url).pathname;
const [dir, entry] = process.argv.slice(2);
const files: Record<string, string> = {};
const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.xsd')) files[relative(A, p)] = readFileSync(p, 'utf8'); } };
walk(join(A, dir!));
const out = execFileSync('java', ['/home/user/vendor/javatools/XsdCheck.java', join(A, entry!), '/tmp/fuzz-in'], { encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] });
let diff = 0, n = 0, invalid = 0;
for (const line of out.trim().split('\n')) {
  const [name, verdict, ...msg] = line.split(' ');
  const ours = validateAgainstSchema(readFileSync(`/tmp/fuzz-in/${name}`, 'utf8'), { entry: entry!, files });
  n++; if (verdict !== 'OK') invalid++;
  if ((ours.length === 0) !== (verdict === 'OK')) { diff++; console.log(`DIFF ${name} java=${verdict} ${msg.join(' ').slice(0, 160)} | ours=${ours.map((o) => o.message).join(' | ').slice(0, 200)}`); }
}
console.log(`files=${n} javaInvalid=${invalid} diffs=${diff}`);
