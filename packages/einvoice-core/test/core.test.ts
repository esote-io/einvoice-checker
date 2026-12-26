import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PDFDocument, PDFName, AFRelationship } from '@cantoo/pdf-lib';
import { validateFile } from '../src/validate.js';
import { nodeEnv } from '../src/node-env.js';
import { detectProfile, detectSyntax, compareVersions } from '../src/catalog.js';
import { deflateSync } from 'node:zlib';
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

describe('hostile and odd input', () => {
  const enc = (x: string) => new TextEncoder().encode(x);
  it('rejects empty files, DTDs and absurd nesting quickly', async () => {
    expect((await validateFile(env, 'a.xml', new Uint8Array())).issues[0]?.id).toBe('FILE-EMPTY');
    const valid = new TextDecoder().decode(fixture('esote-sample-valid.xml'));
    const withDtd = valid.replace('?>', '?><!DOCTYPE x [<!ENTITY co "Co">]>');
    expect((await validateFile(env, 'a.xml', enc(withDtd))).issues[0]?.id).toBe('FILE-XML-DOCTYPE');
    const deep = '<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100">' + '<a>'.repeat(300) + '</a>'.repeat(300) + '</rsm:CrossIndustryInvoice>';
    const t0 = Date.now();
    expect((await validateFile(env, 'a.xml', enc(deep))).issues[0]?.id).toBe('FILE-XML-TOO-COMPLEX');
    expect(Date.now() - t0).toBeLessThan(2000);
  });
  it('treats an XML file mentioning %PDF- as XML', async () => {
    const valid = new TextDecoder().decode(fixture('esote-sample-valid.xml')).replace('?>', '?><!-- %PDF-1.7 -->');
    expect((await validateFile(env, 'a.xml', enc(valid))).fileType).toBe('xml');
  });
  it('stops a compressed bomb in an attachment', async () => {
    const doc = await PDFDocument.create();
    doc.addPage();
    const huge = deflateSync(new Uint8Array(30 * 1024 * 1024)); // 30 MB of zeros, ~30 KB compressed
    const raw = doc.context.stream(huge, { Filter: 'FlateDecode', Type: 'EmbeddedFile' });
    const ref = doc.context.register(raw);
    const spec = doc.context.obj({ Type: 'Filespec', F: 'factur-x.xml', UF: 'factur-x.xml', EF: { F: ref }, AFRelationship: 'Data' });
    const specRef = doc.context.register(spec);
    doc.catalog.set(PDFName.of('Names'), doc.context.obj({ EmbeddedFiles: { Names: ['factur-x.xml', specRef] } }));
    const r = await validateFile(env, 'bomb.pdf', new Uint8Array(await doc.save({ useObjectStreams: false })));
    expect(r.issues.map((i) => i.id)).toContain('FILE-PDF-TOO-LARGE');
  });
  it('reads Factur-X XMP with any prefix', async () => {
    const pdf = await makePdf(fixture('cen/CII_business_example_01.xml'));
    const custom = new TextDecoder('latin1').decode(pdf).replaceAll('xmlns:fx=', 'xmlns:abc=').replaceAll('<fx:', '<abc:').replaceAll('</fx:', '</abc:');
    const bytes = Uint8Array.from(custom, (c) => c.charCodeAt(0));
    const r = await validateFile(env, 'inv.pdf', bytes);
    expect(r.pdf?.fxConformanceLevel).toBe('EN 16931');
  });
  it('compares versions numerically', () => {
    expect(compareVersions('10.0', '3.0')).toBe(1);
    expect(compareVersions('2.3', '3.0')).toBe(-1);
    expect(compareVersions('3.0', '3.0')).toBe(0);
    expect(detectProfile('CII', 'urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_10.0', false).notes).toContain('note.xrechnungNewer');
    expect(detectProfile('UBL-Invoice', 'urn:cen.eu:en16931:2017#conformant#urn:xeinkauf.de:kosit:extension:xrechnung_3.0', false).kind).toBe('xrechnung');
  });
});

describe('absolute path lifting (performance)', async () => {
  const { isPureAbsolutePath, liftAbsolutePaths } = await import('../src/schematron/lift.js');
  it('lifts only context-free paths', () => {
    expect(isPureAbsolutePath('//rsm:A/ram:B[ram:C = "x"]/ram:D')).toBe(true);
    expect(isPureAbsolutePath('/a/b/@unitCode')).toBe(true);
    expect(isPureAbsolutePath('//a[. = $x]')).toBe(false);
    expect(isPureAbsolutePath('//a = 1')).toBe(false);
    expect(isPureAbsolutePath('/a/count(b)')).toBe(false);
    expect(isPureAbsolutePath('ram:A/ram:B')).toBe(false);
    const reg = new Map<string, string>();
    expect(liftAbsolutePaths('not(@unitCode) or (/a/b/@unitCode)', reg)).toBe('not(@unitCode) or ($esote-abs-0?*)');
    expect(liftAbsolutePaths('count(//x) = count(ram:y)', reg)).toBe('count($esote-abs-1?*) = count(ram:y)');
    expect(liftAbsolutePaths("contains('(/a)', 'b')", reg)).toBe("contains('(/a)', 'b')");
  });
});

describe('character encoding', () => {
  const valid = () => new TextDecoder().decode(fixture('esote-sample-valid.xml'));
  it('reads the same invoice saved as UTF-16 (with or without a BOM)', async () => {
    const base = errorIds(await validateFile(env, 'v.xml', fixture('esote-sample-valid.xml')));
    const text = valid().replace(/encoding="UTF-8"/i, 'encoding="UTF-16"');
    const le = new Uint8Array([0xff, 0xfe, ...new Uint8Array(new Uint16Array([...text].flatMap((c) => { const cp = c.codePointAt(0)!; return cp > 0xffff ? [0xd800 + ((cp - 0x10000) >> 10), 0xdc00 + ((cp - 0x10000) & 0x3ff)] : [cp]; })).buffer)]);
    expect(errorIds(await validateFile(env, 'le.xml', le))).toEqual(base);
    expect(errorIds(await validateFile(env, 'le-nobom.xml', le.subarray(2)))).toEqual(base);
  });
  it('refuses bytes that are not valid in the encoding', async () => {
    const bytes = fixture('esote-sample-valid.xml').slice();
    const at = new TextDecoder('latin1').decode(bytes).indexOf('</ram:Name>');
    bytes[at - 1] = 0xe4; // a lone Latin-1 "ä" inside UTF-8
    const r = await validateFile(env, 'bad.xml', bytes);
    expect(errorIds(r)).toEqual(['FILE-XML-ENCODING']);
    expect(explain(r.issues.find((i) => i.id === 'FILE-XML-ENCODING')!, 'de').title).toContain('Zeichen');
  });
});

describe('audit 2026-12-26: explanations name the field the rule asks for (H5)', () => {
  const ex = (id: string, message: string, lang: 'en' | 'de' | 'fr' = 'en') => explain({ source: 'rules', id, severity: 'error', message }, lang);
  it('names the asked-for field, not the first one in the rule', () => {
    expect(ex('BR-25', '[BR-25]-Each Invoice line (BG-25) shall contain the Item name (BT-153).').title.toLowerCase()).toContain('item name');
    expect(ex('BR-26', '[BR-26]-Each Invoice line (BG-25) shall contain the Item net price (BT-146).').title.toLowerCase()).toContain('price');
    expect(ex('BR-22', '[BR-22]-Each Invoice line (BG-25) shall have an Invoiced quantity (BT-129).').title.toLowerCase()).toContain('quantity');
    expect(ex('BR-61', '[BR-61]-If the Payment means type code (BT-81) means SEPA credit transfer, Local credit transfer or Non-SEPA international credit transfer, the Payment account identifier (BT-84) shall be present.').title).not.toMatch(/means.*code/i);
    expect(ex('BR-36', '[BR-36]-Each Document level charge (BG-21) shall have a Document level charge amount (BT-99).').title).not.toContain('Each');
  });
  it('explains the VAT prefix and due date rules', () => {
    expect(ex('BR-CO-09', '[BR-CO-09]-The Seller VAT identifier (BT-31) … shall have a prefix').title).toMatch(/country prefix/);
    expect(ex('BR-CO-25', '[BR-CO-25]-In case the Amount due for payment (BT-115) is positive, either the Payment due date (BT-9) or the Payment terms (BT-20) shall be present.').title).toMatch(/due date/i);
  });
  it('gives English and French text for the German-only XRechnung rules', () => {
    const m = '[BR-DE-19] "Payment account identifier" (BT-84) soll eine korrekte IBAN enthalten, wenn in "Payment means type code" (BT-81) mit dem Code 58 SEPA als Zahlungsmittel gefordert wird.';
    expect(ex('BR-DE-19', m).title).toBe('The IBAN isn’t valid');
    expect(ex('BR-DE-19', m, 'fr').title).toBe('L’IBAN n’est pas valide');
    const city = ex('BR-DE-3', '[BR-DE-3] Das Element "Seller city" (BT-37) muss übermittelt werden.');
    expect(city.title.startsWith('Missing:')).toBe(true);
    expect(city.plain).not.toMatch(/übermittelt/);
    const dt = ex('BR-DE-10', '[BR-DE-10] Das Element "Deliver to city" (BT-77) muss übermittelt werden, wenn die Gruppe "DELIVER TO ADDRESS" (BG-15) übermittelt wird.');
    expect(dt.title.toLowerCase()).toContain('city');
    expect(dt.title).toBe('Missing: deliver-to city');
    expect(ex('BR-DE-11', '[BR-DE-11] Das Element "Deliver to post code" (BT-78) muss übermittelt werden, wenn die Gruppe "DELIVER TO ADDRESS" (BG-15) übermittelt wird.', 'fr').title).toBe('Manquant : code postal de livraison');
  });
});

describe('audit 2026-12-26: French e-invoicing rules (C4, H1)', () => {
  const ids = (r: Awaited<ReturnType<typeof validateFile>>) => r.issues.filter((i) => i.severity === 'error').map((i) => i.id);
  it('turns the published XSLT back into Schematron with every assert and report', () => {
    const dir = fileURLToPath(new URL('../artefacts/fr-ctc-1.4.0.04/', import.meta.url));
    for (const s of ['CII', 'UBL']) {
      const xslt = readFileSync(`${dir}xslt/20260903_BR-FR-Flux2-Schematron-${s}_V1.4.0.04.xslt`, 'utf8');
      const sch = readFileSync(`${dir}BR-FR-Flux2-${s}.sch`, 'utf8');
      const want = (xslt.match(/<svrl:(failed-assert|successful-report)\b/g) ?? []).length;
      expect(want).toBeGreaterThan(150);
      expect((sch.match(/<(assert|report) test=/g) ?? []).length).toBe(want);
    }
  });
  it('runs every French rule on a French invoice, CII and UBL', async () => {
    for (const f of ['fr-b2b.xml', 'fr-b2b-ubl.xml']) {
      const r = await validateFile(env, f, fixture(f));
      expect(r.profile?.ruleSets.some((s) => s.startsWith('fr-'))).toBe(true);
      expect(r.skippedRules).toEqual([]);
      expect(r.verdict).toBe('valid');
      expect(r.issues.some((i) => i.id === 'NOTE-FRENCHRULES')).toBe(true);
    }
  });
  it('reports the missing French mentions and explains them in English', async () => {
    const r = await validateFile(env, 'x.xml', fixture('fr-b2b-missing-mentions.xml'));
    expect(ids(r)).toEqual(expect.arrayContaining(['BR-FR-05_BT-22_PMT', 'BR-FR-05_BT-22_PMD', 'BR-FR-05_BT-22_AAB', 'BR-FR-08_BT-23', 'BR-FR-12_BT-49']));
    const pmt = r.issues.find((i) => i.id === 'BR-FR-05_BT-22_PMT')!;
    expect(explain(pmt, 'en').title).toBe('Mandatory French invoice note PMT is missing or repeated');
    expect(explain(pmt, 'en').official).toMatch(/PMT/);
    expect(explain({ source: 'rules', id: 'BR-FR-CO-07_BT-9', severity: 'error', message: 'BR-FR-CO-07/BT-9 : …' }, 'en').title).toBe('French rule BR-FR-CO-07 not met');
  });
  it('leaves invoices that are not French domestic alone', async () => {
    const r = await validateFile(env, 'esote-sample-valid.xml', fixture('esote-sample-valid.xml'));
    expect(r.profile?.ruleSets.some((s) => s.startsWith('fr-'))).toBe(false);
    const toGermany = new TextDecoder().decode(fixture('fr-b2b.xml')).replace(/(<ram:BuyerTradeParty>[\s\S]*?<ram:CountryID>)FR/, '$1DE');
    const r2 = await validateFile(env, 'x.xml', new TextEncoder().encode(toGermany));
    expect(r2.profile?.ruleSets.some((s) => s.startsWith('fr-'))).toBe(false);
  });
  it('makes an unknown profile a warning, so it never reads as a plain pass', async () => {
    const xml = new TextDecoder().decode(fixture('esote-sample-valid.xml')).replace('urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0', 'urn:example:unknown');
    const r = await validateFile(env, 'x.xml', new TextEncoder().encode(xml));
    expect(r.profile?.kind).toBe('unknown');
    expect(r.issues.find((i) => i.id === 'NOTE-UNKNOWNSPECIFICATION')?.severity).toBe('warning');
    expect(r.verdict).not.toBe('valid');
  });
});
