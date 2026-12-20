// Copies the compiled rule bundles into public/rules so they ship as static files.
import { cpSync, mkdirSync } from 'node:fs';
const src = new URL('../../../packages/einvoice-core/rules/', import.meta.url);
const dst = new URL('../public/rules/', import.meta.url);
mkdirSync(dst, { recursive: true });
cpSync(src, dst, { recursive: true });
console.log('rules copied');
