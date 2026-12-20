import { readFileSync } from 'node:fs';
import { readPdf, findInvoiceFile } from '../src/pdf.js';
for (const f of process.argv.slice(2)) {
  try {
    const r = await readPdf(new Uint8Array(readFileSync(f)));
    const inv = findInvoiceFile(r);
    console.log(`${f.split('/').slice(-2).join('/')} | A-${r.pdfaPart}${r.pdfaConformance} | ${r.fxConformanceLevel} v${r.fxVersion} ${r.fxDocumentFileName} | files=${r.files.map((x) => `${x.name}(${x.relationship},${x.inCatalogAF ? 'AF' : 'noAF'})`).join(',')} | inv=${inv?.name} ${inv?.data.length}`);
  } catch (e) { console.log(f.split('/').pop(), 'ERR', (e as Error).message); }
}
