import { readFileSync } from 'node:fs';
import { parseXmlDocument } from 'slimdom';
import { compileSchematron } from '../src/schematron/compile.js';
import { prepare, runRuleSet } from '../src/schematron/runtime.js';
const [sch, f] = process.argv.slice(2);
const p = prepare(compileSchematron(sch!, { id: 'x' }), parseXmlDocument);
try { console.log(runRuleSet(p, parseXmlDocument(readFileSync(f!, 'utf8'))).findings); } catch (e) { console.log((e as any).cause?.message ?? e); }
