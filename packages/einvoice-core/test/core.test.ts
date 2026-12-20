import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PDFDocument, PDFName, AFRelationship } from '@cantoo/pdf-lib';
import { validateFile } from '../src/validate.js';
import { nodeEnv } from '../src/node-env.js';
import { detectProfile, detectSyntax } from '../src/catalog.js';
import { checkIBAN } from '../src/schematron/native.js';
import { explain } from '../src/explain/explain.js';
// @ts-expect-error vendored ESM bundle without types
import { evaluateXPathToString } from '../vendor/fontoxpath/fontoxpath.js';

const fixture = (name: string) => new Uint8Array(readFileSync(fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url))));
const env = nodeEnv();
const errorIds = (r: Awaited<ReturnType<typeof validateFile>>) => r.issues.filter((i) => i.severity === 'error').map((i) => i.id).sort();

function xmp(fx: { level?: string; type?: string; version?: string; file?: string } | null): string {
  const fxDesc = fx
    ? `<rdf:Description rdf:about="" xmlns:fx="urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#">` +
      (fx.type ? `<fx:DocumentType>${fx.type}</fx:DocumentType>` : '') +
      (fx.file ? `<fx:DocumentFileName>${fx.file}</fx:DocumentFileName>` : '') +
      (fx.version ? `<fx:Version>${fx.version}</fx:Version>` : '') +
      (fx.level ? `<fx:ConformanceLevel>${fx.level}</fx:ConformanceLevel>` : '') +
      `</rdf:Description>`
    : '';
  return `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">` +
    `<rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"><pdfaid:part>3</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance></rdf:Description>` +
    fxDesc + `</rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;
}

async function makePdf(xml: Uint8Array, opts: { name?: string; rel?: AFRelationship; fx?: Parameters<typeof xmp>[0] } = {}) {
  const doc = await PDFDocument.create();
  doc.addPage();
  await doc.attach(xml, opts.name ?? 'factur-x.xml', { mimeType: 'text/xml', afRelationship: opts.rel ?? AFRelationship.Data });
  const meta = doc.context.stream(xmp(opts.fx === undefined ? { level: 'EN 16931', type: 'INVOICE', version: '1.0', file: opts.name ?? 'factur-x.xml' } : opts.fx), {
    Type: 'Metadata',
    Subtype: 'XML',
  });
  doc.catalog.set(PDFName.of('Metadata'), doc.context.register(meta));
  return new Uint8Array(await doc.save({ useObjectStreams: false }));
}

describe('decimal arithmetic patch', () => {
  it('adds decimals exactly, like Saxon', () => {
    expect(evaluateXPathToString('xs:decimal("0.1") + xs:decimal("0.2") = xs:decimal("0.3")', null)).toBe('true');
    expect(evaluateXPathToString('string(sum((xs:decimal("279.07"), xs:decimal("0.63"))))', null)).toBe('279.7');
    expect(evaluateXPathToString('string(xs:decimal("19.99") * 3)', null)).toBe('59.97');
  });
});

describe('IBAN check', () => {
  it('accepts valid IBANs and rejects broken ones', () => {
    expect(checkIBAN('DE02120300000000202051')).toBe(true);
    expect(checkIBAN('FR7630006000011234567890189')).toBe(true);
    expect(checkIBAN('DE02120300000000202052')).toBe(false);
  });
});

describe('profile detection', () => {
  it('detects syntax from the root element', () => {
    expect(detectSyntax('urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100', 'CrossIndustryInvoice')).toBe('CII');
    expect(detectSyntax('urn:oasis:names:specification:ubl:schema:xsd:Invoice-2', 'Invoice')).toBe('UBL-Invoice');
    expect(detectSyntax('urn:example', 'Invoice')).toBeNull();
  });
  it('maps XRechnung, Factur-X and plain EN 16931 identifiers', () => {
    expect(detectProfile('CII', 'urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0', false).ruleSets).toEqual(['cen-cii', 'xr-cii']);
    expect(detectProfile('CII', 'urn:cen.eu:en16931:2017#compliant#urn:factur-x.eu:1p0:basic', true).ruleSets).toEqual(['fx-basic']);
    expect(detectProfile('CII', 'urn:cen.eu:en16931:2017', true).kind).toBe('facturx-en16931');
    expect(detectProfile('CII', 'urn:cen.eu:en16931:2017', false).ruleSets).toEqual(['cen-cii']);
  });
  it('flags outdated identifiers', () => {
    expect(detectProfile('CII', 'urn:cen.eu:en16931:2017#compliant#urn:xoev-de:kosit:standard:xrechnung_2.3', false).notes).toContain('note.xrechnungOutdated');
    expect(detectProfile('CII', 'urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_2.3', false).notes).toContain('note.xrechnungOutdated');
    const old = detectProfile('CII', 'urn:cen.eu:en16931:2017:compliant:factur-x.eu:1p0:en16931', true);
    expect(old.notes).toContain('note.facturxOldId');
    expect(old.ruleSets).toEqual(['fx-en16931']);
  });
});

describe('validateFile on XML', () => {
  it('passes the valid XRechnung sample', async () => {
    const r = await validateFile(env, 'esote-sample-valid.xml', fixture('esote-sample-valid.xml'));
    expect(r.verdict).toBe('valid');
    expect(r.profile?.kind).toBe('xrechnung');
  });
  it('finds exactly the planted mistakes (matches Saxon and Mustang)', async () => {
    const r = await validateFile(env, 'esote-sample-mistakes.xml', fixture('esote-sample-mistakes.xml'));
    expect(r.verdict).toBe('invalid');
    expect(errorIds(r)).toEqual(['BR-CO-10', 'BR-CO-13', 'BR-DE-15']);
  });
  it('passes the official CEN business example', async () => {
    const r = await validateFile(env, 'CII_business_example_01.xml', fixture('cen/CII_business_example_01.xml'));
    expect(errorIds(r)).toEqual([]);
  });
  it('reports schema errors with a line number', async () => {
    const xml = new TextDecoder().decode(fixture('esote-sample-valid.xml')).replace('<ram:TypeCode>380</ram:TypeCode>', '<ram:TypeCode>380</ram:TypeCode><ram:Bogus/>');
    const r = await validateFile(env, 'x.xml', new TextEncoder().encode(xml));
    const xsd = r.issues.find((i) => i.source === 'schema');
    expect(r.verdict).toBe('invalid');
    expect(xsd?.line).toBeGreaterThan(0);
  });
  it('handles broken and foreign files without throwing', async () => {
    expect((await validateFile(env, 'a.xml', new TextEncoder().encode('<a><b></a>'))).issues[0]?.id).toBe('FILE-XML-MALFORMED');
    expect((await validateFile(env, 'a.xml', new TextEncoder().encode('<note/>'))).verdict).toBe('no-invoice-data');
    expect((await validateFile(env, 'a.xml', new TextEncoder().encode('<r:CrossIndustryDocument xmlns:r="urn:ferd:CrossIndustryDocument:invoice:1p0"/>'))).issues[0]?.id).toBe('FILE-ZUGFERD1');
    expect((await validateFile(env, 'a.pdf', new TextEncoder().encode('%PDF-1.7 garbage'))).verdict).not.toBe('valid');
  });
});

describe('validateFile on PDF', () => {
  let xml: Uint8Array;
  beforeAll(() => {
    // Factur-X EN 16931 uses the plain EN 16931 identifier; reuse the CEN example.
    xml = fixture('cen/CII_business_example_01.xml');
  });
  it('accepts a well-formed hybrid invoice', async () => {
    const r = await validateFile(env, 'inv.pdf', await makePdf(xml));
    expect(r.embeddedFileName).toBe('factur-x.xml');
    expect(r.issues.filter((i) => i.source === 'pdf' && i.severity === 'error')).toEqual([]);
  });
  it('reports missing Factur-X metadata as one issue', async () => {
    const r = await validateFile(env, 'inv.pdf', await makePdf(xml, { fx: null }));
    expect(r.issues.filter((i) => i.source === 'pdf').map((i) => i.id)).toEqual(['PDF-XMP-FX']);
  });
  it('rejects a conformance level without the space', async () => {
    const r = await validateFile(env, 'inv.pdf', await makePdf(xml, { fx: { level: 'EN16931', type: 'INVOICE', version: '1.0', file: 'factur-x.xml' } }));
    expect(r.issues.map((i) => i.id)).toContain('PDF-XMP-LEVEL');
  });
  it('rejects AFRelationship Unspecified', async () => {
    const r = await validateFile(env, 'inv.pdf', await makePdf(xml, { rel: AFRelationship.Unspecified }));
    expect(r.issues.map((i) => i.id)).toContain('PDF-AF-RELATIONSHIP');
  });
  it('says so when a PDF has no invoice data', async () => {
    const doc = await PDFDocument.create();
    doc.addPage();
    const r = await validateFile(env, 'plain.pdf', new Uint8Array(await doc.save()));
    expect(r.verdict).toBe('no-invoice-data');
  });
});

describe('explanations', () => {
  it('has curated and generic text in all three languages', () => {
    for (const lang of ['en', 'de', 'fr'] as const) {
      const curated = explain({ source: 'rules', id: 'BR-CO-10', severity: 'error', message: 'x' }, lang);
      expect(curated.title.length).toBeGreaterThan(5);
      expect(curated.fix.length).toBeGreaterThan(5);
      const generic = explain({ source: 'rules', id: 'BR-CL-24', severity: 'error', message: '[BR-CL-24]-For Mime code in attribute use MIMEMediaType.' }, lang);
      expect(generic.title.length).toBeGreaterThan(5);
      for (const key of ['file.xml.zugferd1', 'file.xml.order', 'pdf.xmpNoFx', 'note.facturxOldId']) {
        const src = key.startsWith('note.') ? 'file' : key.startsWith('pdf.') ? 'pdf' : 'file';
        const e = explain({ source: src, id: key, severity: 'error', message: key }, lang);
        expect(e.title, `${key} ${lang}`).not.toBe(key);
      }
    }
  });
});
