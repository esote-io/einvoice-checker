// CLI: tsx scripts/check.ts [--json] files...
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { validateFile } from '../src/validate.js';
import { nodeEnv } from '../src/node-env.js';
const args = process.argv.slice(2);
const json = args[0] === '--json' ? args.shift() : null;
const env = nodeEnv();
for (const f of args) {
  const r = await validateFile(env, basename(f), new Uint8Array(readFileSync(f)));
  if (json) { console.log(JSON.stringify(r)); continue; }
  const errs = r.issues.filter((i) => i.severity === 'error');
  console.log(`${basename(f)} | ${r.verdict} | ${r.profile?.name ?? '-'} | ${r.durationMs}ms | errors: ${errs.map((i) => i.id).join(',')} | warnings: ${r.issues.filter((i) => i.severity === 'warning').map((i) => i.id).join(',')}${r.skippedRules.length ? ' | skipped ' + r.skippedRules.join(',') : ''}`);
}
