/**
 * Compiles the official rule artefacts in ./artefacts into JSON bundles in ./rules,
 * which the browser loads on demand. Run: npm run build:rules
 */
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { compileSchematron } from '../src/schematron/compile.js';
import { RULE_SETS, SCHEMAS } from '../src/catalog.js';

const root = new URL('..', import.meta.url).pathname;
const A = join(root, 'artefacts');
const OUT = join(root, 'rules');
mkdirSync(OUT, { recursive: true });

for (const rs of Object.values(RULE_SETS)) {
  const compiled = compileSchematron(join(A, rs.source), { id: rs.id });
  const checks = compiled.patterns.reduce((n, p) => n + p.rules.reduce((m, r) => m + r.checks.length, 0), 0);
  const notice = { licence: rs.licence, source: rs.source, derivedFrom: rs.label, note: 'Compiled from the official artefact; see /licenses/ for the licence text.' };
  writeFileSync(join(OUT, `${rs.id}.json`), JSON.stringify({ _notice: notice, ...compiled }));
  console.log(`${rs.id}: ${checks} checks`);
}

for (const s of Object.values(SCHEMAS)) {
  const files: Record<string, string> = {};
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (p.endsWith('.xsd')) files[relative(A, p)] = readFileSync(p, 'utf8');
    }
  };
  walk(join(A, s.dir));
  if (!files[s.entry]) throw new Error(`Missing schema entry ${s.entry}`);
  const top = s.dir.split('/')[0]!;
  const licence = top.startsWith('facturx') ? 'Apache-2.0' : top.startsWith('ubl') ? 'OASIS IPR Policy' : 'UN/CEFACT';
  writeFileSync(join(OUT, `${s.id}.json`), JSON.stringify({ _notice: { licence, source: s.dir, derivedFrom: s.label }, entry: s.entry, files }));
  console.log(`${s.id}: ${Object.keys(files).length} files`);
}
