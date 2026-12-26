/**
 * The validation pipeline: file in, plain report out.
 * PDF → embedded XML + container checks; XML → profile → schema → business rules.
 */
import { evidenceFor, invoiceSummary, type Evidence, type InvoiceSummary } from './evidence.js';
import { detectProfile, detectSyntax, RULE_SETS, SCHEMAS, type Profile, type RuleSetId, type SchemaId, type Syntax } from './catalog.js';
import { readPdf, findInvoiceFile, PdfReadError, type PdfFacts } from './pdf.js';
import { prepare, runRuleSet, type PreparedRuleSet } from './schematron/runtime.js';
import type { CompiledRuleSet, Finding } from './schematron/types.js';
import { validateAgainstSchema, type SchemaBundle, type SchemaIssue } from './xsd.js';

/** Platform services: how to load compiled rules and how to parse XML into a DOM. */
export interface Env {
  loadRuleSet(id: RuleSetId): Promise<CompiledRuleSet>;
  loadSchema(id: SchemaId): Promise<SchemaBundle>;
  /** Parse XML into a DOM Document (DOMParser in browsers, slimdom in Node). Throws on malformed XML. */
  parseXml(xml: string): unknown;
}

export type Severity = 'error' | 'warning' | 'info';

export interface Issue {
  /** Where the issue comes from */
  source: 'file' | 'pdf' | 'schema' | 'rules';
  /** Rule id, e.g. "BR-CO-10", or our own id for file/pdf checks */
  id: string;
  severity: Severity;
  /** Message from the official rule set (English or German as published) or our own message key */
  message: string;
  /** XPath of the element, or line number for schema issues */
  location?: string;
  line?: number;
  /** Rule set id the finding came from */
  ruleSet?: string;
  /** For calculation rules: the stated and the expected amount. */
  evidence?: Evidence;
}

export type Verdict = 'valid' | 'valid-with-warnings' | 'invalid' | 'no-invoice-data';

export interface Report {
  fileName: string;
  fileType: 'pdf' | 'xml' | 'unknown';
  verdict: Verdict;
  profile: Profile | null;
  pdf: Omit<PdfFacts, 'files' | 'xmp'> & { attachments: { name: string; relationship: string | null; size: number }[] } | null;
  embeddedFileName: string | null;
  issues: Issue[];
  /** Rule sets and schema that were applied, with versions */
  checkedWith: string[];
  /** Rules that could not be evaluated (usually caused by schema errors) */
  skippedRules: string[];
  durationMs: number;
  /** Number, date, parties and total of the invoice, when it could be read. */
  summary: InvoiceSummary | null;
}

const FLAG_TO_SEVERITY: Record<string, Severity> = {
  fatal: 'error',
  error: 'error',
  warning: 'warning',
  information: 'info',
  info: 'info',
};

const preparedCache = new Map<string, PreparedRuleSet>();

async function getPrepared(env: Env, id: RuleSetId): Promise<PreparedRuleSet> {
  let p = preparedCache.get(id);
  if (!p) {
    p = prepare(await env.loadRuleSet(id), (xml) => env.parseXml(xml));
    preparedCache.set(id, p);
  }
  return p;
}

const XMP_LEVELS: Record<string, Profile['kind'][]> = {
  MINIMUM: ['facturx-minimum'],
  'BASIC WL': ['facturx-basicwl'],
  BASIC: ['facturx-basic'],
  'EN 16931': ['facturx-en16931', 'en16931'],
  COMFORT: ['facturx-en16931', 'en16931'],
  EXTENDED: ['facturx-extended'],
  XRECHNUNG: ['xrechnung'],
};

function pdfIssues(facts: PdfFacts, fileName: string | null, profile: Profile | null): Issue[] {
  const out: Issue[] = [];
  const add = (id: string, severity: Severity, message: string) => out.push({ source: 'pdf', id, severity, message });
  if (facts.pdfaPart !== '3') add('PDF-A3', 'error', facts.pdfaPart ? 'pdf.notPdfA3' : 'pdf.noPdfA');
  if (!facts.xmp) {
    add('PDF-XMP', 'error', 'pdf.noXmp');
    return out;
  }
  if (!facts.fxConformanceLevel && !facts.fxDocumentType && !facts.fxVersion && !facts.fxDocumentFileName) {
    add('PDF-XMP-FX', 'error', 'pdf.xmpNoFx');
    return out;
  }
  if (!facts.fxConformanceLevel) add('PDF-XMP-LEVEL', 'error', 'pdf.xmpLevelMissing');
  else {
    const kinds = XMP_LEVELS[facts.fxConformanceLevel.toUpperCase()];
    if (!kinds) add('PDF-XMP-LEVEL', 'error', 'pdf.xmpLevelInvalid');
    else if (profile && profile.kind !== 'unknown' && !kinds.includes(profile.kind)) add('PDF-XMP-LEVEL-MISMATCH', 'error', 'pdf.xmpLevelMismatch');
  }
  if (!facts.fxDocumentType) add('PDF-XMP-TYPE', 'error', 'pdf.xmpTypeMissing');
  else if (!['INVOICE', 'ORDER', 'ORDER_RESPONSE', 'ORDER_CHANGE'].includes(facts.fxDocumentType.toUpperCase()))
    add('PDF-XMP-TYPE', 'error', 'pdf.xmpTypeInvalid');
  if (!facts.fxVersion) add('PDF-XMP-VERSION', 'error', 'pdf.xmpVersionMissing');
  if (!facts.fxDocumentFileName) add('PDF-XMP-FILENAME', 'error', 'pdf.xmpFileNameMissing');
  else if (fileName && facts.fxDocumentFileName !== fileName) add('PDF-XMP-FILENAME', 'error', 'pdf.xmpFileNameMismatch');
  return out;
}

function attachmentIssues(facts: PdfFacts, att: { name: string; relationship: string | null; inCatalogAF: boolean }, profile: Profile | null): Issue[] {
  const out: Issue[] = [];
  const add = (id: string, severity: Severity, message: string) => out.push({ source: 'pdf', id, severity, message });
  const expected = profile?.kind === 'xrechnung' ? ['xrechnung.xml', 'factur-x.xml'] : ['factur-x.xml', 'zugferd-invoice.xml'];
  if (!expected.includes(att.name.toLowerCase())) add('PDF-ATTACHMENT-NAME', 'warning', 'pdf.attachmentName');
  if (!att.relationship || !['Data', 'Alternative', 'Source'].includes(att.relationship)) add('PDF-AF-RELATIONSHIP', 'error', 'pdf.afRelationship');
  if (!att.inCatalogAF) add('PDF-AF-ARRAY', 'error', 'pdf.notInAF');
  return out;
}

const NOTE_SEVERITY: Record<string, Severity> = {
  'note.unknownSpecification': 'warning',
  'note.xrechnungOutdated': 'warning',
  'note.facturxOldId': 'warning',
  'note.peppolCoreOnly': 'warning',
};

/** Limits that keep a check within seconds. libxml2 itself stops at depth 256. */
const MAX_DEPTH = 256;
const MAX_ELEMENTS = 100_000;

function measure(root: unknown): { depth: number; elements: number } {
  type El = { children?: ArrayLike<El> };
  let depth = 0;
  let elements = 0;
  const stack: [El, number][] = [[root as El, 1]];
  while (stack.length) {
    const [el, d] = stack.pop()!;
    elements++;
    if (d > depth) depth = d;
    if (depth > MAX_DEPTH || elements > MAX_ELEMENTS) break;
    const kids = el.children;
    if (kids) for (let i = 0; i < kids.length; i++) stack.push([kids[i]!, d + 1]);
  }
  return { depth, elements };
}

/** The bytes don't match the encoding the file declares (or UTF-8): characters would come out wrong. */
class EncodingError extends Error {}

/** UTF-16 by its BOM, or by "<?" written in UTF-16 without one. */
function utf16(bytes: Uint8Array): 'utf-16le' | 'utf-16be' | null {
  if ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0x3c && bytes[1] === 0x00 && bytes[2] === 0x3f && bytes[3] === 0x00)) return 'utf-16le';
  if ((bytes[0] === 0xfe && bytes[1] === 0xff) || (bytes[0] === 0x00 && bytes[1] === 0x3c && bytes[2] === 0x00 && bytes[3] === 0x3f)) return 'utf-16be';
  return null;
}

function decodeXml(bytes: Uint8Array): string {
  // A BOM or UTF-16 shape first; then the encoding the XML declaration names; otherwise UTF-8.
  // Bytes that aren't valid in that encoding are refused rather than read as replacement characters.
  const wide = utf16(bytes);
  if (wide) {
    try {
      return new TextDecoder(wide, { fatal: true }).decode(bytes).replace(/^\uFEFF/, '');
    } catch {
      throw new EncodingError(wide);
    }
  }
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 200));
  const enc = /encoding\s*=\s*["']([A-Za-z0-9._-]+)["']/.exec(head)?.[1]?.toLowerCase();
  let decoder: TextDecoder;
  try {
    decoder = new TextDecoder(enc && enc !== 'utf8' ? enc : 'utf-8', { fatal: true });
  } catch {
    // An encoding name no decoder knows: read as UTF-8, which still has to be valid.
    decoder = new TextDecoder('utf-8', { fatal: true });
  }
  try {
    return decoder.decode(bytes).replace(/^\uFEFF/, '');
  } catch {
    throw new EncodingError(decoder.encoding);
  }
}

function elementText(doc: { documentElement: unknown }, path: string[]): string {
  // Small namespace-agnostic walk, avoids depending on XPath for detection.
  let el = doc.documentElement as { children?: ArrayLike<{ localName: string }> } | null;
  for (const name of path) {
    if (!el?.children) return '';
    el = (Array.from(el.children).find((c) => c.localName === name) as typeof el) ?? null;
  }
  return ((el as { textContent?: string } | null)?.textContent ?? '').trim();
}

/**
 * French e-invoicing (from September 2026 for receiving, 2027 for small sellers) covers sales between
 * businesses established in France. Those invoices must also pass the BR-FR rules (Flux 2).
 */
export function isFrenchDomestic(syntax: Syntax, doc: { documentElement: unknown }): boolean {
  const country =
    syntax === 'CII'
      ? (party: string) => elementText(doc, ['SupplyChainTradeTransaction', 'ApplicableHeaderTradeAgreement', party, 'PostalTradeAddress', 'CountryID'])
      : (party: string) => elementText(doc, [party, 'Party', 'PostalAddress', 'Country', 'IdentificationCode']);
  const seller = country(syntax === 'CII' ? 'SellerTradeParty' : 'AccountingSupplierParty').toUpperCase();
  const buyer = country(syntax === 'CII' ? 'BuyerTradeParty' : 'AccountingCustomerParty').toUpperCase();
  return seller === 'FR' && (buyer === 'FR' || buyer === '');
}

export async function validateFile(env: Env, fileName: string, bytes: Uint8Array): Promise<Report> {
  const t0 = Date.now();
  const report: Report = {
    fileName,
    fileType: 'unknown',
    verdict: 'invalid',
    profile: null,
    pdf: null,
    embeddedFileName: null,
    issues: [],
    checkedWith: [],
    skippedRules: [],
    durationMs: 0,
    summary: null,
  };
  const finish = () => {
    const errors = report.issues.some((i) => i.severity === 'error');
    const warnings = report.issues.some((i) => i.severity === 'warning');
    if (report.skippedRules.length && !errors && !report.issues.some((i) => i.id === 'RULES-SKIPPED'))
      report.issues.push({ source: 'file', id: 'RULES-SKIPPED', severity: 'warning', message: 'rules.skipped' });
    const warnings2 = warnings || report.skippedRules.length > 0;
    if (report.verdict !== 'no-invoice-data') report.verdict = errors ? 'invalid' : warnings2 ? 'valid-with-warnings' : 'valid';
    report.durationMs = Date.now() - t0;
    return report;
  };

  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 1024));
  let xmlBytes: Uint8Array;
  let fromPdf = false;
  let facts: PdfFacts | null = null;

  const wide = utf16(bytes);
  const looksXml = /^\s*(\uFEFF)?\s*</.test(new TextDecoder(wide ?? 'utf-8').decode(bytes.subarray(0, 256)));
  if (bytes.length === 0) {
    report.verdict = 'no-invoice-data';
    report.issues.push({ source: 'file', id: 'FILE-EMPTY', severity: 'error', message: 'file.empty' });
    return finish();
  }
  if (!looksXml && head.includes('%PDF-')) {
    report.fileType = 'pdf';
    try {
      facts = await readPdf(bytes);
    } catch (e) {
      const code = e instanceof PdfReadError ? e.code : 'unreadable';
      report.issues.push({ source: 'file', id: `FILE-PDF-${code.toUpperCase()}`, severity: 'error', message: `file.pdf.${code}` });
      return finish();
    }
    report.pdf = {
      encrypted: facts.encrypted,
      pdfVersion: facts.pdfVersion,
      pdfaPart: facts.pdfaPart,
      pdfaConformance: facts.pdfaConformance,
      fxDocumentFileName: facts.fxDocumentFileName,
      fxDocumentType: facts.fxDocumentType,
      fxVersion: facts.fxVersion,
      fxConformanceLevel: facts.fxConformanceLevel,
      pageCount: facts.pageCount,
      attachments: facts.files.map((f) => ({ name: f.name, relationship: f.relationship, size: f.data.length })),
    };
    const inv = findInvoiceFile(facts);
    if (!inv) {
      report.verdict = 'no-invoice-data';
      report.issues.push({ source: 'file', id: 'FILE-NO-XML', severity: 'error', message: 'file.pdf.noInvoiceData' });
      return finish();
    }
    report.embeddedFileName = inv.name;
    xmlBytes = inv.data;
    fromPdf = true;
  } else if (looksXml) {
    report.fileType = 'xml';
    xmlBytes = bytes;
  } else {
    report.verdict = 'no-invoice-data';
    report.issues.push({ source: 'file', id: 'FILE-TYPE', severity: 'error', message: 'file.unsupportedType' });
    return finish();
  }

  let xml: string;
  try {
    // The text is Unicode now: a declaration naming another encoding (UTF-16, ISO-8859-1) would
    // make the schema check read it a second time in that encoding.
    xml = decodeXml(xmlBytes).replace(/^(\s*<\?xml\b[^>]*?\bencoding\s*=\s*["'])[^"']*(["'])/, '$1UTF-8$2');
  } catch (e) {
    if (!(e instanceof EncodingError)) throw e;
    report.issues.push({ source: 'file', id: 'FILE-XML-ENCODING', severity: 'error', message: 'file.xml.encoding' });
    return finish();
  }
  // E-invoices never need a DTD; refusing them avoids entity tricks and parser crashes.
  if (/<!DOCTYPE/i.test(xml.slice(0, 4096))) {
    report.issues.push({ source: 'file', id: 'FILE-XML-DOCTYPE', severity: 'error', message: 'file.xml.doctype' });
    return finish();
  }
  let doc: { documentElement: { namespaceURI: string | null; localName: string } | null };
  try {
    doc = env.parseXml(xml) as typeof doc;
    if (!doc?.documentElement) throw new Error('no root');
  } catch {
    report.issues.push({ source: 'file', id: 'FILE-XML-MALFORMED', severity: 'error', message: 'file.xml.malformed' });
    return finish();
  }
  const root = doc.documentElement!;
  const shape = measure(root);
  if (shape.depth > MAX_DEPTH || shape.elements > MAX_ELEMENTS) {
    report.issues.push({ source: 'file', id: 'FILE-XML-TOO-COMPLEX', severity: 'error', message: 'file.xml.tooComplex' });
    return finish();
  }
  const syntax = detectSyntax(root.namespaceURI, root.localName);
  if (!syntax) {
    report.verdict = 'no-invoice-data';
    const legacy = root.namespaceURI === 'urn:ferd:CrossIndustryDocument:invoice:1p0';
    const order = /^urn:un:unece:uncefact:data:standard:SCRDM/.test(root.namespaceURI ?? '') || /Order/.test(root.localName);
    if (legacy) report.issues.push({ source: 'file', id: 'FILE-ZUGFERD1', severity: 'error', message: 'file.xml.zugferd1' });
    else if (order) report.issues.push({ source: 'file', id: 'FILE-XML-ORDER', severity: 'error', message: 'file.xml.order' });
    else report.issues.push({ source: 'file', id: 'FILE-XML-NOT-INVOICE', severity: 'error', message: 'file.xml.notInvoice' });
    return finish();
  }
  const specId =
    syntax === 'CII'
      ? elementText(doc, ['ExchangedDocumentContext', 'GuidelineSpecifiedDocumentContextParameter', 'ID'])
      : elementText(doc, ['CustomizationID']);
  const profile = detectProfile(syntax, specId, fromPdf);
  if (isFrenchDomestic(syntax, doc)) {
    profile.ruleSets.push(syntax === 'CII' ? 'fr-cii' : 'fr-ubl');
    profile.notes.push('note.frenchRules');
  }
  report.profile = profile;
  report.summary = invoiceSummary(syntax, doc);
  for (const n of profile.notes) report.issues.push({ source: 'file', id: n.replace('note.', 'NOTE-').toUpperCase(), severity: NOTE_SEVERITY[n] ?? 'info', message: n });

  if (facts) {
    report.issues.push(...pdfIssues(facts, report.embeddedFileName, profile));
    const att = facts.files.find((f) => f.name === report.embeddedFileName)!;
    report.issues.push(...attachmentIssues(facts, att, profile));
  }

  // Schema
  const schema = await env.loadSchema(profile.schema);
  report.checkedWith.push(SCHEMAS[profile.schema].label);
  const schemaIssues: SchemaIssue[] = validateAgainstSchema(xml, schema);
  for (const s of schemaIssues) report.issues.push({ source: 'schema', id: 'XSD', severity: 'error', message: s.message, line: s.line });

  // Business rules
  for (const rsId of profile.ruleSets) {
    const prepared = await getPrepared(env, rsId);
    report.checkedWith.push(`${RULE_SETS[rsId].label} (${RULE_SETS[rsId].version})`);
    const { findings, skipped } = runRuleSet(prepared, doc, { collectErrors: true });
    report.skippedRules.push(...skipped);
    for (const f of dedupe(findings)) {
      const issue = toIssue(f);
      const ev = evidenceFor(f.id, syntax, doc);
      if (ev) issue.evidence = ev;
      report.issues.push(issue);
    }
  }
  return finish();
}

function toIssue(f: Finding): Issue {
  return {
    source: 'rules',
    id: f.id,
    severity: FLAG_TO_SEVERITY[f.flag.toLowerCase()] ?? 'error',
    message: f.message,
    location: f.location,
    ruleSet: f.ruleSet,
  };
}

/** The same rule can fire on the same node once per pattern; keep one. */
function dedupe(findings: Finding[]): Finding[] {
  const seen = new Set<string>();
  return findings.filter((f) => {
    const k = `${f.id}|${f.location}|${f.message}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
