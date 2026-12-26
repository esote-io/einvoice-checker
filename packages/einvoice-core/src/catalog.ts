/**
 * Which official checks apply to which kind of invoice.
 * Mirrors what the reference validators do: KoSIT (XRechnung) runs the schema,
 * the CEN EN 16931 rules and the XRechnung rules; Mustang (Factur-X/ZUGFeRD)
 * runs the profile schema and the profile Schematron.
 */

export interface RuleSetInfo {
  id: string;
  /** Path of the Schematron source inside ./artefacts */
  source: string;
  label: string;
  version: string;
  licence: string;
}

export interface SchemaInfo {
  id: string;
  dir: string;
  entry: string;
  label: string;
}

export const RULE_SETS = {
  'cen-cii': {
    id: 'cen-cii',
    source: 'cen-en16931-1.3.17/cii/EN16931-CII-validation-preprocessed.sch',
    label: 'EN 16931 business rules (CII)',
    version: 'CEN validation artefacts 1.3.17',
    licence: 'EUPL-1.2',
  },
  'cen-ubl': {
    id: 'cen-ubl',
    source: 'cen-en16931-1.3.17/ubl/EN16931-UBL-validation-preprocessed.sch',
    label: 'EN 16931 business rules (UBL)',
    version: 'CEN validation artefacts 1.3.17',
    licence: 'EUPL-1.2',
  },
  'xr-cii': {
    id: 'xr-cii',
    source: 'xrechnung-schematron-2.6.0/schematron/cii/XRechnung-CII-validation.sch',
    label: 'XRechnung rules (CII)',
    version: 'XRechnung Schematron 2.6.0 for XRechnung 3.0',
    licence: 'Apache-2.0',
  },
  'xr-ubl': {
    id: 'xr-ubl',
    source: 'xrechnung-schematron-2.6.0/schematron/ubl/XRechnung-UBL-validation.sch',
    label: 'XRechnung rules (UBL, incl. Peppol)',
    version: 'XRechnung Schematron 2.6.0 for XRechnung 3.0',
    licence: 'Apache-2.0',
  },
  'fr-cii': {
    id: 'fr-cii',
    source: 'fr-ctc-1.4.0.04/BR-FR-Flux2-CII.sch',
    label: 'French e-invoicing rules BR-FR (CII)',
    version: 'FNFE-MPE BR-FR Flux 2 1.4.0.04',
    licence: 'Apache-2.0',
  },
  'fr-ubl': {
    id: 'fr-ubl',
    source: 'fr-ctc-1.4.0.04/BR-FR-Flux2-UBL.sch',
    label: 'French e-invoicing rules BR-FR (UBL)',
    version: 'FNFE-MPE BR-FR Flux 2 1.4.0.04',
    licence: 'Apache-2.0',
  },
  'fx-minimum': fx('MINIMUM', 'MINIMUM'),
  'fx-basicwl': fx('BASIC-WL', 'BASIC WL'),
  'fx-basic': fx('BASIC', 'BASIC'),
  'fx-en16931': fx('EN16931', 'EN 16931 (COMFORT)'),
  'fx-extended': fx('EXTENDED', 'EXTENDED'),
} satisfies Record<string, RuleSetInfo>;

function fx(file: string, name: string): RuleSetInfo {
  return {
    id: `fx-${file.toLowerCase().replace('-', '')}`,
    source: `facturx-1.10.0/schematron/FACTUR-X_${file}.sch`,
    label: `Factur-X / ZUGFeRD ${name} rules`,
    version: 'Factur-X 1.10.0 / ZUGFeRD 2.6',
    licence: 'Apache-2.0',
  };
}

export const SCHEMAS = {
  'xsd-ubl-invoice': { id: 'xsd-ubl-invoice', dir: 'ubl-2.1', entry: 'ubl-2.1/maindoc/UBL-Invoice-2.1.xsd', label: 'UBL 2.1 Invoice schema' },
  'xsd-ubl-creditnote': { id: 'xsd-ubl-creditnote', dir: 'ubl-2.1', entry: 'ubl-2.1/maindoc/UBL-CreditNote-2.1.xsd', label: 'UBL 2.1 CreditNote schema' },
  'xsd-cii': { id: 'xsd-cii', dir: 'cii-d16b', entry: 'cii-d16b/uncefact/data/standard/CrossIndustryInvoice_100pD16B.xsd', label: 'UN/CEFACT CII D16B schema' },
  'xsd-fx-minimum': fxs('MINIMUM', 'MINIMUM'),
  'xsd-fx-basicwl': fxs('BASIC-WL', 'BASICWL'),
  'xsd-fx-basic': fxs('BASIC', 'BASIC'),
  'xsd-fx-en16931': fxs('EN16931', 'EN16931'),
  'xsd-fx-extended': fxs('EXTENDED', 'EXTENDED'),
} satisfies Record<string, SchemaInfo>;

function fxs(dir: string, file: string): SchemaInfo {
  return {
    id: `xsd-fx-${dir.toLowerCase().replace('-', '')}`,
    dir: `facturx-1.10.0/schema/${dir}`,
    entry: `facturx-1.10.0/schema/${dir}/Factur-X_${file}.xsd`,
    label: `Factur-X ${dir} schema`,
  };
}

export type RuleSetId = keyof typeof RULE_SETS;
export type SchemaId = keyof typeof SCHEMAS;

export type Syntax = 'CII' | 'UBL-Invoice' | 'UBL-CreditNote';

export type ProfileKind =
  | 'xrechnung'
  | 'facturx-minimum'
  | 'facturx-basicwl'
  | 'facturx-basic'
  | 'facturx-en16931'
  | 'facturx-extended'
  | 'en16931'
  | 'peppol'
  | 'unknown';

export interface Profile {
  kind: ProfileKind;
  /** Human name, e.g. "XRechnung 3.0 (CII)" */
  name: string;
  syntax: Syntax;
  specificationId: string;
  schema: SchemaId;
  ruleSets: RuleSetId[];
  /** Notes shown with the result, as message keys */
  notes: string[];
}

const NS_CII = 'urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100';
const NS_UBL_INV = 'urn:oasis:names:specification:ubl:schema:xsd:Invoice-2';
const NS_UBL_CN = 'urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2';

export function detectSyntax(namespaceURI: string | null, localName: string): Syntax | null {
  if (namespaceURI === NS_CII && localName === 'CrossIndustryInvoice') return 'CII';
  if (namespaceURI === NS_UBL_INV && localName === 'Invoice') return 'UBL-Invoice';
  if (namespaceURI === NS_UBL_CN && localName === 'CreditNote') return 'UBL-CreditNote';
  return null;
}

const FX: Record<string, { kind: ProfileKind; name: string; key: 'minimum' | 'basicwl' | 'basic' | 'en16931' | 'extended' }> = {
  'urn:factur-x.eu:1p0:minimum': { kind: 'facturx-minimum', name: 'Factur-X MINIMUM', key: 'minimum' },
  'urn:zugferd.de:2p0:minimum': { kind: 'facturx-minimum', name: 'ZUGFeRD MINIMUM', key: 'minimum' },
  'urn:factur-x.eu:1p0:basicwl': { kind: 'facturx-basicwl', name: 'Factur-X BASIC WL', key: 'basicwl' },
  'urn:zugferd.de:2p0:basicwl': { kind: 'facturx-basicwl', name: 'ZUGFeRD BASIC WL', key: 'basicwl' },
  'urn:cen.eu:en16931:2017#compliant#urn:factur-x.eu:1p0:basic': { kind: 'facturx-basic', name: 'Factur-X BASIC', key: 'basic' },
  'urn:cen.eu:en16931:2017#compliant#urn:zugferd.de:2p0:basic': { kind: 'facturx-basic', name: 'ZUGFeRD BASIC', key: 'basic' },
  'urn:cen.eu:en16931:2017#conformant#urn:factur-x.eu:1p0:extended': { kind: 'facturx-extended', name: 'Factur-X EXTENDED', key: 'extended' },
  'urn:cen.eu:en16931:2017#conformant#urn:zugferd.de:2p0:extended': { kind: 'facturx-extended', name: 'ZUGFeRD EXTENDED', key: 'extended' },
};

const XR_PREFIX = 'urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_';
/** XRechnung extension (e.g. for invoice lines with sub-lines). */
const XR_EXT_PREFIX = 'urn:cen.eu:en16931:2017#conformant#urn:xeinkauf.de:kosit:extension:xrechnung_';

/** Compares dotted version numbers numerically ("10.0" is newer than "3.0"). */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return Math.sign(d);
  }
  return 0;
}
/** XRechnung 1.x and 2.x used this prefix; public bodies no longer accept them. */
const XR_OLD_PREFIX = 'urn:cen.eu:en16931:2017#compliant#urn:xoev-de:kosit:standard:xrechnung_';
/** Early Factur-X 1.0 drafts wrote the identifier with colons, e.g. urn:cen.eu:en16931:2017:compliant:factur-x.eu:1p0:basic. */
const FX_OLD_ID = /^urn:cen\.eu:en16931:2017:(?:compliant|conformant):factur-x\.eu:1p0:(minimum|basicwl|basic|en16931|extended)$/;
const PEPPOL = 'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0';

/**
 * Pick the profile from the specification identifier (BT-24).
 * `fromPdf` is true when the XML was embedded in a PDF (Factur-X/ZUGFeRD hybrid).
 */
export function detectProfile(syntax: Syntax, specificationId: string, fromPdf: boolean): Profile {
  const id = specificationId.trim();
  const ubl = syntax !== 'CII';
  const ublSchema: SchemaId = syntax === 'UBL-CreditNote' ? 'xsd-ubl-creditnote' : 'xsd-ubl-invoice';
  const notes: string[] = [];

  if (id.startsWith(XR_OLD_PREFIX)) {
    const version = /^(\d+\.\d+)/.exec(id.slice(XR_OLD_PREFIX.length))?.[1] ?? '?';
    notes.push('note.xrechnungOutdated');
    // Old XRechnung rules aren't shipped: check the EN 16931 core, which still applies.
    return { kind: 'xrechnung', name: `XRechnung ${version} (${ubl ? 'UBL' : 'CII'})`, syntax, specificationId: id, schema: ubl ? ublSchema : 'xsd-cii', ruleSets: ubl ? ['cen-ubl'] : ['cen-cii'], notes };
  }

  if (!ubl) {
    const old = FX_OLD_ID.exec(id)?.[1] as 'minimum' | 'basicwl' | 'basic' | 'en16931' | 'extended' | undefined;
    if (old) {
      notes.push('note.facturxOldId');
      const f = Object.values(FX).find((x) => x.key === old);
      const kind: ProfileKind = f?.kind ?? 'facturx-en16931';
      const name = f?.name.replace('ZUGFeRD', 'Factur-X') ?? 'Factur-X / ZUGFeRD EN 16931';
      return { kind, name, syntax, specificationId: id, schema: `xsd-fx-${old}` as SchemaId, ruleSets: [`fx-${old}` as RuleSetId], notes };
    }
  }

  const xrPrefix = [XR_PREFIX, XR_EXT_PREFIX].find((p) => id.startsWith(p));
  if (xrPrefix) {
    const rest = id.slice(xrPrefix.length);
    const version = /^(\d+\.\d+)/.exec(rest)?.[1] ?? '';
    const cmp = version ? compareVersions(version, '3.0') : 0;
    if (cmp !== 0) notes.push(cmp < 0 ? 'note.xrechnungOutdated' : 'note.xrechnungNewer');
    if (fromPdf && !ubl) notes.push('note.xrechnungInPdf');
    return {
      kind: 'xrechnung',
      name: `XRechnung ${version || '?'} (${ubl ? 'UBL' : 'CII'})`,
      syntax,
      specificationId: id,
      schema: ubl ? ublSchema : 'xsd-cii',
      ruleSets: ubl ? ['cen-ubl', 'xr-ubl'] : ['cen-cii', 'xr-cii'],
      notes,
    };
  }

  if (!ubl) {
    const f = FX[id];
    if (f) {
      if (f.kind === 'facturx-minimum' || f.kind === 'facturx-basicwl') notes.push('note.notAFullInvoice');
      return {
        kind: f.kind,
        name: f.name,
        syntax,
        specificationId: id,
        schema: `xsd-fx-${f.key}` as SchemaId,
        ruleSets: [`fx-${f.key}` as RuleSetId],
        notes,
      };
    }
    if (id === 'urn:cen.eu:en16931:2017') {
      // Inside a PDF this is the Factur-X EN 16931 (ZUGFeRD COMFORT) profile.
      if (fromPdf)
        return { kind: 'facturx-en16931', name: 'Factur-X / ZUGFeRD EN 16931', syntax, specificationId: id, schema: 'xsd-fx-en16931', ruleSets: ['fx-en16931'], notes };
      return { kind: 'en16931', name: 'EN 16931 (CII)', syntax, specificationId: id, schema: 'xsd-cii', ruleSets: ['cen-cii'], notes };
    }
    notes.push('note.unknownSpecification');
    return { kind: 'unknown', name: 'CII invoice (unknown profile)', syntax, specificationId: id, schema: 'xsd-cii', ruleSets: ['cen-cii'], notes };
  }

  if (id === PEPPOL) {
    notes.push('note.peppolCoreOnly');
    return { kind: 'peppol', name: 'Peppol BIS Billing 3.0', syntax, specificationId: id, schema: ublSchema, ruleSets: ['cen-ubl'], notes };
  }
  if (id === 'urn:cen.eu:en16931:2017')
    return { kind: 'en16931', name: 'EN 16931 (UBL)', syntax, specificationId: id, schema: ublSchema, ruleSets: ['cen-ubl'], notes };
  notes.push('note.unknownSpecification');
  return { kind: 'unknown', name: 'UBL invoice (unknown profile)', syntax, specificationId: id, schema: ublSchema, ruleSets: ['cen-ubl'], notes };
}
