// Compare our runtime against Saxon-HE running the official XSLT on the same files.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { parseXmlDocument } from 'slimdom';
import { compileSchematron } from '../src/schematron/compile.js';
import { prepare, runRuleSet } from '../src/schematron/runtime.js';

const [sch, xslt, ...files] = process.argv.slice(2);
const set = compileSchematron(sch!, { id: 'x' });
const prepared = prepare(set, parseXmlDocument);
let mismatches = 0;
const V = '/home/user/vendor';
for (const f of files) {
  const t0 = Date.now();
  const ours = runRuleSet(prepared, parseXmlDocument(readFileSync(f, 'utf8'))).findings
    .map((x) => `${x.id}|${x.flag}`).sort();
  const ms = Date.now() - t0;
  const svrl = execFileSync('java', ['-cp', `${V}/saxon.jar:${V}/xmlresolver.jar`, 'net.sf.saxon.Transform', `-s:${f}`, `-xsl:${xslt}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1e8 });
  const ref: string[] = [];
  for (const m of svrl.matchAll(/<svrl:(failed-assert|successful-report)\b([^>]*)>/g)) {
    const id = /\bid="([^"]*)"/.exec(m[2]!)?.[1] ?? '';
    const flag = /\bflag="([^"]*)"/.exec(m[2]!)?.[1] ?? '';
    ref.push(`${id}|${flag}`);
  }
  ref.sort();
  const a = ours.join('\n'), b = ref.join('\n');
  const ok = a === b;
  if (!ok) mismatches++;
  console.log(`${ok ? 'OK  ' : 'DIFF'} ${f.split('/').pop()} ours=${ours.length} ref=${ref.length} ${ms}ms`);
  if (!ok) {
    const sa = new Map<string, number>(); for (const x of ours) sa.set(x, (sa.get(x) ?? 0) + 1);
    for (const x of ref) sa.set(x, (sa.get(x) ?? 0) - 1);
    for (const [k, v] of sa) if (v) console.log(`   ${v > 0 ? 'extra' : 'missing'} ${k} x${Math.abs(v)}`);
  }
}
process.exit(mismatches ? 1 : 0);
