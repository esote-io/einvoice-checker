// Dev aid: tsx scripts/profile.ts <ruleSetId> <file.xml> — prints the slowest checks.
import { readFileSync } from 'node:fs';
import { parseXmlDocument } from 'slimdom';
import { prepare, runRuleSet } from '../src/schematron/runtime.js';
const [id, file] = process.argv.slice(2);
const set = JSON.parse(readFileSync(new URL(`../rules/${id}.json`, import.meta.url), 'utf8'));
const prepared = prepare(set, (x) => parseXmlDocument(x));
const doc = parseXmlDocument(readFileSync(file!, 'utf8'));
const profile = new Map<string, number>();
const t0 = performance.now();
runRuleSet(prepared, doc, { collectErrors: true, profile });
console.log(`total ${(performance.now() - t0).toFixed(0)} ms`);
for (const [k, v] of [...profile].sort((a, b) => b[1] - a[1]).slice(0, 15)) console.log(k.padEnd(20), v.toFixed(0));
