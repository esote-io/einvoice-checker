import { readFileSync } from 'node:fs';
import { readPdf } from '../src/pdf.js';
const r = await readPdf(new Uint8Array(readFileSync(process.argv[2]!)));
console.log(r.xmp?.length, r.xmp?.slice(0,3000));
