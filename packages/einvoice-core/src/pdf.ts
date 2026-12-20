/**
 * Reads a hybrid e-invoice PDF (Factur-X / ZUGFeRD / XRechnung-in-PDF):
 * finds the embedded invoice XML and the facts about the PDF container that
 * Factur-X requires (XMP metadata, PDF/A-3 claim, file name, AFRelationship).
 *
 * This is not a full PDF/A conformance check (that needs veraPDF); results say so.
 */
import {
  PDFDocument,
  PDFName,
  PDFDict,
  PDFArray,
  PDFString,
  PDFHexString,
  PDFRawStream,
  PDFStream,
  decodePDFRawStream,
} from '@cantoo/pdf-lib';

export interface EmbeddedFile {
  name: string;
  data: Uint8Array;
  /** /AFRelationship value, e.g. "Alternative", "Data", "Source" */
  relationship: string | null;
  /** /Subtype mime type, if given */
  mimeType: string | null;
  /** Listed in the catalog's /AF array (required by PDF/A-3) */
  inCatalogAF: boolean;
}

export interface PdfFacts {
  encrypted: boolean;
  pdfVersion: string;
  /** XMP packet as text, if the catalog has /Metadata */
  xmp: string | null;
  /** pdfaid:part and pdfaid:conformance from XMP */
  pdfaPart: string | null;
  pdfaConformance: string | null;
  /** fx: (Factur-X) or zf: (ZUGFeRD 1) extension schema values from XMP */
  fxDocumentFileName: string | null;
  fxDocumentType: string | null;
  fxVersion: string | null;
  fxConformanceLevel: string | null;
  files: EmbeddedFile[];
  pageCount: number;
}

/** Known names of the embedded invoice file, in order of preference. */
export const INVOICE_FILE_NAMES = ['factur-x.xml', 'zugferd-invoice.xml', 'xrechnung.xml', 'ZUGFeRD-invoice.xml', 'order-x.xml'];

function text(obj: unknown): string | null {
  if (obj instanceof PDFString || obj instanceof PDFHexString) return obj.decodeText();
  if (obj instanceof PDFName) return obj.decodeText();
  return null;
}

/** Largest decoded stream we accept. Real invoice XML is well below 5 MB. */
export const MAX_STREAM_BYTES = 20 * 1024 * 1024;

/**
 * Decodes a stream, stopping at `limit` bytes so a small compressed "bomb" can't
 * inflate to gigabytes. Throws PdfReadError('too-large') when the limit is hit.
 */
function streamBytes(stream: unknown, limit = MAX_STREAM_BYTES): Uint8Array | null {
  let out: Uint8Array;
  if (stream instanceof PDFRawStream) out = decodePDFRawStream(stream).getBytes(limit + 1) as Uint8Array;
  else if (stream instanceof PDFStream) out = stream.getContents();
  else return null;
  if (out.length > limit) throw new PdfReadError('An embedded stream is too large.', 'too-large');
  return out;
}

const FX_NAMESPACES = [
  'urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#',
  'urn:zugferd:pdfa:CrossIndustryDocument:invoice:2p0#',
  'urn:factur-x:pdfa:CrossIndustryDocument:1p0#',
];

/** XMP prefixes are free to choose: find the ones bound to the given namespaces. */
function prefixesFor(xmp: string, namespaces: string[], fallback: string[]): string[] {
  const found = new Set<string>();
  for (const m of xmp.matchAll(/xmlns:([A-Za-z_][\w.-]*)\s*=\s*["']([^"']*)["']/g)) if (namespaces.includes(m[2]!)) found.add(m[1]!);
  return found.size ? [...found] : fallback;
}

/** Walks a PDF name tree (/Names, /Kids) and returns [key, value] pairs. */
function walkNameTree(doc: PDFDocument, node: PDFDict | undefined, out: [string, unknown][], depth = 0): void {
  if (!node || depth > 32) return;
  const names = node.lookupMaybe(PDFName.of('Names'), PDFArray);
  if (names) {
    for (let i = 0; i + 1 < names.size(); i += 2) {
      out.push([text(names.lookup(i)) ?? '', names.lookup(i + 1)]);
    }
  }
  const kids = node.lookupMaybe(PDFName.of('Kids'), PDFArray);
  if (kids) for (let i = 0; i < kids.size(); i++) walkNameTree(doc, kids.lookupMaybe(i, PDFDict), out, depth + 1);
}

function xmpValue(xmp: string, prefixes: string[], local: string): string | null {
  for (const p of prefixes) {
    // element form: <fx:ConformanceLevel>EN 16931</fx:ConformanceLevel>
    const el = new RegExp(`<${p}:${local}>\\s*([^<]*?)\\s*</${p}:${local}>`).exec(xmp);
    if (el) return el[1]!;
    // attribute form: fx:ConformanceLevel="EN 16931"
    const at = new RegExp(`\\b${p}:${local}\\s*=\\s*"([^"]*)"`).exec(xmp);
    if (at) return at[1]!;
  }
  return null;
}

export class PdfReadError extends Error {
  constructor(
    message: string,
    public readonly code: 'not-a-pdf' | 'encrypted' | 'unreadable' | 'too-large',
  ) {
    super(message);
  }
}

export async function readPdf(bytes: Uint8Array): Promise<PdfFacts> {
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 1024));
  const versionMatch = /%PDF-(\d\.\d)/.exec(head);
  if (!versionMatch) throw new PdfReadError('The file does not start with a PDF header.', 'not-a-pdf');

  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false, throwOnInvalidObject: false });
  } catch (e) {
    throw new PdfReadError(`The PDF could not be read: ${(e as Error).message}`, 'unreadable');
  }
  const encrypted = doc.isEncrypted;
  // Factur-X/ZUGFeRD forbid encryption, and encrypted streams can't be read without the key.
  if (encrypted) throw new PdfReadError('The PDF is encrypted.', 'encrypted');
  const catalog = doc.catalog;

  let xmp: string | null = null;
  const meta = catalog.lookup(PDFName.of('Metadata'));
  let metaBytes: Uint8Array | null = null;
  try {
    metaBytes = streamBytes(meta, 1024 * 1024);
  } catch {
    metaBytes = null; // oversized or broken XMP is treated as missing
  }
  if (metaBytes) xmp = new TextDecoder('utf-8').decode(metaBytes);

  const afArray = catalog.lookupMaybe(PDFName.of('AF'), PDFArray);
  const afRefs = new Set<unknown>();
  if (afArray) for (let i = 0; i < afArray.size(); i++) afRefs.add(afArray.lookup(i));

  const files: EmbeddedFile[] = [];
  const namesDict = catalog.lookupMaybe(PDFName.of('Names'), PDFDict);
  const efTree = namesDict?.lookupMaybe(PDFName.of('EmbeddedFiles'), PDFDict);
  const entries: [string, unknown][] = [];
  walkNameTree(doc, efTree, entries);
  for (const [key, spec] of entries) {
    if (!(spec instanceof PDFDict)) continue;
    const name = text(spec.lookup(PDFName.of('UF'))) ?? text(spec.lookup(PDFName.of('F'))) ?? key;
    const ef = spec.lookupMaybe(PDFName.of('EF'), PDFDict);
    const stream = ef?.lookup(PDFName.of('F')) ?? ef?.lookup(PDFName.of('UF'));
    // Only XML attachments can hold the invoice; don't inflate the others at all.
    if (!name.toLowerCase().endsWith('.xml')) continue;
    let data: Uint8Array | null = null;
    try {
      data = streamBytes(stream);
    } catch (e) {
      if (e instanceof PdfReadError) throw e;
      data = null;
    }
    if (!data) continue;
    const subtype = stream instanceof PDFStream ? text(stream.dict.lookup(PDFName.of('Subtype'))) : null;
    files.push({
      name,
      data,
      relationship: text(spec.lookup(PDFName.of('AFRelationship'))),
      mimeType: subtype,
      inCatalogAF: afRefs.has(spec),
    });
  }

  const fxp = xmp ? prefixesFor(xmp, FX_NAMESPACES, ['fx', 'zf']) : [];
  const pdfa = xmp ? prefixesFor(xmp, ['http://www.aiim.org/pdfa/ns/id/'], ['pdfaid']) : [];
  return {
    encrypted,
    pdfVersion: versionMatch[1]!,
    xmp,
    pdfaPart: xmp ? xmpValue(xmp, pdfa, 'part') : null,
    pdfaConformance: xmp ? xmpValue(xmp, pdfa, 'conformance') : null,
    fxDocumentFileName: xmp ? xmpValue(xmp, fxp, 'DocumentFileName') : null,
    fxDocumentType: xmp ? xmpValue(xmp, fxp, 'DocumentType') : null,
    fxVersion: xmp ? xmpValue(xmp, fxp, 'Version') : null,
    fxConformanceLevel: xmp ? xmpValue(xmp, fxp, 'ConformanceLevel') : null,
    files,
    pageCount: doc.getPageCount(),
  };
}

/** Picks the invoice XML among the embedded files. */
export function findInvoiceFile(facts: PdfFacts): EmbeddedFile | null {
  for (const n of INVOICE_FILE_NAMES) {
    const f = facts.files.find((x) => x.name.toLowerCase() === n.toLowerCase());
    if (f) return f;
  }
  return facts.files.find((x) => x.name.toLowerCase().endsWith('.xml')) ?? null;
}
