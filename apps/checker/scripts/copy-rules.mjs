// Copies the compiled rule bundles into public/rules, and the licence texts of everything
// we ship into public/licenses, so every deployment carries its notices.
import { cpSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
const core = new URL('../../../packages/einvoice-core/', import.meta.url);
const pub = new URL('../public/', import.meta.url);
mkdirSync(new URL('rules/', pub), { recursive: true });
cpSync(new URL('rules/', core), new URL('rules/', pub), { recursive: true });

const lic = new URL('licenses/', pub);
mkdirSync(lic, { recursive: true });
cpSync(new URL('../../../LICENSE', import.meta.url), new URL('LICENSE-ESOTE-MIT.txt', lic));
cpSync(new URL('../../../THIRD-PARTY-NOTICES.md', import.meta.url), new URL('THIRD-PARTY-NOTICES.md', lic));
const art = new URL('artefacts/', core);
for (const dir of readdirSync(art)) {
  for (const f of ['LICENSE', 'LICENSE.txt', 'NOTICE', 'NOTICE.md', 'NOTICE.txt']) {
    const src = new URL(`${dir}/${f}`, art);
    if (existsSync(src)) cpSync(src, new URL(`${dir}-${f.replace(/\.(txt|md)$/, '')}.txt`, lic));
  }
}
cpSync(new URL('vendor/fontoxpath/LICENSE.md', core), new URL('fontoxpath-LICENSE.txt', lic));
console.log('rules and licences copied');
