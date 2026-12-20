/**
 * Differential test: mutate sample invoices, validate each with our runtime and
 * with Saxon-HE running the official XSLT, and compare the fired rule ids.
 * Usage: tsx scripts/fuzz.ts <rules.sch> <rules.xslt> <mutantsPerFile> <seed> <files...>
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { parseXmlDocument, serializeToWellFormedString, type Element, type Document } from 'slimdom';
import { compileSchematron } from '../src/schematron/compile.js';
import { prepare, runRuleSet } from '../src/schematron/runtime.js';

const [sch, xslt, perFileS, seedS, ...files] = process.argv.slice(2);
const perFile = Number(perFileS);
let seed = Number(seedS);
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = <T,>(a: T[]): T => a[Math.floor(rnd() * a.length)]!;

const prepared = prepare(compileSchematron(sch!, { id: 'x' }), parseXmlDocument);
const V = '/home/user/vendor';
const dir = '/tmp/fuzz-in', out = '/tmp/fuzz-out';
rmSync(dir, { recursive: true, force: true }); rmSync(out, { recursive: true, force: true });
mkdirSync(dir); mkdirSync(out);

function elements(doc: Document): Element[] {
  const all: Element[] = [];
  const walk = (e: Element) => { all.push(e); for (const c of e.children) walk(c); };
  walk(doc.documentElement!);
  return all;
}
const CODES = ['S', 'Z', 'E', 'AE', 'K', 'G', 'O', 'L', 'M', 'VAT', 'XX', '380', '381', '58', '30', 'EUR', 'USD', 'DE', 'FR', '', 'true', 'false', '0', '19', '20.00'];
function mutate(doc: Document): string {
  const els = elements(doc).slice(1);
  const kind = Math.floor(rnd() * 6);
  const e = pick(els);
  const leaf = e.children.length === 0;
  switch (kind) {
    case 0: e.parentNode!.removeChild(e); return `remove ${e.nodeName}`;
    case 1: if (leaf) { const t = e.textContent ?? ''; const n = Number(t); e.textContent = isNaN(n) || t === '' ? pick(CODES) : String(+(n + (rnd() < 0.5 ? 0.01 : -1.1) * Math.ceil(rnd() * 3)).toFixed(rnd() < 0.3 ? 3 : 2)); return `value ${e.nodeName}`; } // fallthrough
    case 2: if (leaf) { e.textContent = pick(CODES); return `code ${e.nodeName}`; }
    case 3: e.parentNode!.insertBefore(e.cloneNode(true), e.nextSibling); return `dup ${e.nodeName}`;
    case 4: if (e.attributes.length) { const a = pick([...e.attributes]); if (rnd() < 0.5) e.removeAttribute(a.name); else e.setAttribute(a.name, pick(CODES)); return `attr ${e.nodeName}@${a.name}`; } // fallthrough
    default: if (leaf) { e.textContent = ''; return `empty ${e.nodeName}`; } e.parentNode!.removeChild(e); return `remove ${e.nodeName}`;
  }
}

const meta: Record<string, string> = {};
let n = 0;
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  { const name = `o${String(n++).padStart(5, '0')}.xml`; writeFileSync(`${dir}/${name}`, src); meta[name] = `${f.split('/').pop()}: original`; }
  for (let i = 0; i < perFile; i++) {
    const doc = parseXmlDocument(src);
    const muts = 1 + Math.floor(rnd() * 3);
    const desc: string[] = [];
    for (let m = 0; m < muts; m++) desc.push(mutate(doc));
    const name = `m${String(n++).padStart(5, '0')}.xml`;
    writeFileSync(`${dir}/${name}`, serializeToWellFormedString(doc));
    meta[name] = `${f.split('/').pop()}: ${desc.join(', ')}`;
  }
}
try {
  execFileSync('java', ['-cp', `${V}/saxon.jar:${V}/xmlresolver.jar`, 'net.sf.saxon.Transform', `-s:${dir}`, `-o:${out}`, `-xsl:${xslt}`], { stdio: ['ignore', 'ignore', 'ignore'] });
} catch { /* some mutants raise dynamic errors in the reference too */ }
let refErrors = 0, bothErrors = 0;
const refFailed = (name: string) => !existsSync(`${out}/${name}`) || statSync(`${out}/${name}`).size === 0;

let diffs = 0, totalFindings = 0; const ids = new Set<string>(); let ms = 0;
for (const name of readdirSync(dir).sort()) {
  const t0 = Date.now();
  let ours: string[];
  try {
    ours = runRuleSet(prepared, parseXmlDocument(readFileSync(`${dir}/${name}`, 'utf8'))).findings.map((x) => `${x.id}|${x.flag}|${x.location}`).sort();
  } catch (e) {
    if (refFailed(name)) { bothErrors++; continue; }
    console.log(`ERROR ${name} (${meta[name]}): ${(e as Error).message.slice(0, 300)}`); diffs++; continue;
  }
  ms += Date.now() - t0;
  if (refFailed(name)) { refErrors++; console.log(`REFERR ${name} (${meta[name]}) ours=${ours.length}`); continue; }
  const svrl = readFileSync(`${out}/${name}`, 'utf8');
  const ref: string[] = [];
  for (const m of svrl.matchAll(/<svrl:(failed-assert|successful-report)\b([^>]*)>/g)) {
    const id = /\bid="([^"]*)"/.exec(m[2]!)?.[1] ?? '';
    const flag = /\bflag="([^"]*)"/.exec(m[2]!)?.[1] ?? '';
    ref.push(`${id}|${flag}`);
  }
  ref.sort();
  const oursIds = ours.map((x) => x.split('|').slice(0, 2).join('|'));
  totalFindings += ref.length; ref.forEach((r) => ids.add(r.split('|')[0]!));
  if (oursIds.join() !== ref.join()) {
    diffs++;
    const c = new Map<string, number>(); for (const x of oursIds) c.set(x, (c.get(x) ?? 0) + 1); for (const x of ref) c.set(x, (c.get(x) ?? 0) - 1);
    console.log(`DIFF ${name} (${meta[name]}): ${[...c].filter(([, v]) => v).map(([k, v]) => `${v > 0 ? '+' : '-'}${k}`).join(' ')}`);
  }
}
console.log(`files=${n} diffs=${diffs} bothErrors=${bothErrors} refOnlyErrors=${refErrors} refFindings=${totalFindings} distinctRules=${ids.size} avgMs=${(ms / n).toFixed(1)}`);
process.exit(diffs ? 1 : 0);
