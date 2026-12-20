/**
 * The numbers behind the most common calculation errors, so the result can say
 * "the lines add up to 279.70 but the subtotal says 279.07" instead of only naming the rule.
 * Values are computed with the same exact decimal arithmetic as the rules.
 */
// @ts-expect-error vendored ESM bundle without types
import { evaluateXPathToString, Language } from '../vendor/fontoxpath/fontoxpath.js';
import type { Syntax } from './catalog.js';

export interface Evidence {
  /** What the invoice states. */
  found: string;
  /** What it should be, given the other amounts in the invoice. */
  expected: string;
  currency: string | null;
}

const NS: Record<string, string> = {
  rsm: 'urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100',
  ram: 'urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100',
  cbc: 'urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2',
  cac: 'urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2',
};

const CII_HEAD = '//ram:ApplicableHeaderTradeSettlement/ram:SpecifiedTradeSettlementHeaderMonetarySummation';
const amount = (p: string) => `(xs:decimal((${p})[1][normalize-space(.) castable as xs:decimal]), 0)[1]`;

/** Per rule: [found, expected] expressions for each syntax. */
const RULES: Record<string, Partial<Record<'CII' | 'UBL', [string, string]>>> = {
  'BR-CO-10': {
    CII: [amount(`${CII_HEAD}/ram:LineTotalAmount`), 'sum(//ram:IncludedSupplyChainTradeLineItem/ram:SpecifiedLineTradeSettlement/ram:SpecifiedTradeSettlementLineMonetarySummation/ram:LineTotalAmount[. castable as xs:decimal] ! xs:decimal(.))'],
    UBL: [amount('/*/cac:LegalMonetaryTotal/cbc:LineExtensionAmount'), 'sum((/*/cac:InvoiceLine | /*/cac:CreditNoteLine)/cbc:LineExtensionAmount[. castable as xs:decimal] ! xs:decimal(.))'],
  },
  'BR-CO-13': {
    CII: [amount(`${CII_HEAD}/ram:TaxBasisTotalAmount`), `${amount(`${CII_HEAD}/ram:LineTotalAmount`)} - ${amount(`${CII_HEAD}/ram:AllowanceTotalAmount`)} + ${amount(`${CII_HEAD}/ram:ChargeTotalAmount`)}`],
    UBL: [amount('/*/cac:LegalMonetaryTotal/cbc:TaxExclusiveAmount'), `${amount('/*/cac:LegalMonetaryTotal/cbc:LineExtensionAmount')} - ${amount('/*/cac:LegalMonetaryTotal/cbc:AllowanceTotalAmount')} + ${amount('/*/cac:LegalMonetaryTotal/cbc:ChargeTotalAmount')}`],
  },
  'BR-CO-15': {
    CII: [amount(`${CII_HEAD}/ram:GrandTotalAmount`), `${amount(`${CII_HEAD}/ram:TaxBasisTotalAmount`)} + ${amount(`${CII_HEAD}/ram:TaxTotalAmount[@currencyID = //ram:InvoiceCurrencyCode]`)}`],
    UBL: [amount('/*/cac:LegalMonetaryTotal/cbc:TaxInclusiveAmount'), `${amount('/*/cac:LegalMonetaryTotal/cbc:TaxExclusiveAmount')} + ${amount('/*/cac:TaxTotal/cbc:TaxAmount[@currencyID = /*/cbc:DocumentCurrencyCode]')}`],
  },
};

const CURRENCY = { CII: 'string((//ram:InvoiceCurrencyCode)[1])', UBL: 'string((/*/cbc:DocumentCurrencyCode)[1])' };

const opts = { language: Language.XPATH_3_1_LANGUAGE, namespaceResolver: (p: string) => NS[p] ?? null };

/** Formats a decimal with at least two decimals: 279.7 -> 279.70. */
function money(v: string): string {
  if (!/^-?\d+(\.\d+)?$/.test(v)) return v;
  const [i, f = ''] = v.split('.');
  return `${i}.${f.padEnd(2, '0')}`;
}

export function evidenceFor(ruleId: string, syntax: Syntax, doc: unknown): Evidence | null {
  const kind = syntax === 'CII' ? 'CII' : 'UBL';
  const exprs = RULES[ruleId]?.[kind];
  if (!exprs) return null;
  try {
    const found = money(evaluateXPathToString(`string(${exprs[0]})`, doc, null, {}, opts));
    const expected = money(evaluateXPathToString(`string(${exprs[1]})`, doc, null, {}, opts));
    const currency = evaluateXPathToString(CURRENCY[kind], doc, null, {}, opts) || null;
    if (found === expected) return null; // nothing useful to show
    return { found, expected, currency };
  } catch {
    return null;
  }
}

export interface InvoiceSummary {
  number: string | null;
  issueDate: string | null;
  seller: string | null;
  buyer: string | null;
  total: string | null;
  currency: string | null;
}

const SUMMARY = {
  CII: {
    number: '//rsm:ExchangedDocument/ram:ID',
    issueDate: '//rsm:ExchangedDocument/ram:IssueDateTime/*',
    seller: '//ram:ApplicableHeaderTradeAgreement/ram:SellerTradeParty/ram:Name',
    buyer: '//ram:ApplicableHeaderTradeAgreement/ram:BuyerTradeParty/ram:Name',
    total: `${CII_HEAD}/ram:GrandTotalAmount`,
  },
  UBL: {
    number: '/*/cbc:ID',
    issueDate: '/*/cbc:IssueDate',
    seller: '/*/cac:AccountingSupplierParty/cac:Party/(cac:PartyLegalEntity/cbc:RegistrationName, cac:PartyName/cbc:Name)',
    buyer: '/*/cac:AccountingCustomerParty/cac:Party/(cac:PartyLegalEntity/cbc:RegistrationName, cac:PartyName/cbc:Name)',
    total: '/*/cac:LegalMonetaryTotal/cbc:TaxInclusiveAmount',
  },
} as const;

/** Identifies the invoice in the result and report: number, date, parties, total. */
export function invoiceSummary(syntax: Syntax, doc: unknown): InvoiceSummary {
  const kind = syntax === 'CII' ? 'CII' : 'UBL';
  const get = (p: string, max = 120): string | null => {
    try {
      const v = evaluateXPathToString(`normalize-space(string((${p})[1]))`, doc, null, {}, opts) as string;
      return v ? v.slice(0, max) : null;
    } catch {
      return null;
    }
  };
  const s = SUMMARY[kind];
  let date = get(s.issueDate, 20);
  if (date && /^\d{8}$/.test(date)) date = `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6)}`; // CII format 102
  const total = get(s.total, 30);
  return {
    number: get(s.number, 60),
    issueDate: date,
    seller: get(s.seller),
    buyer: get(s.buyer),
    total: total && /^-?\d+(\.\d+)?$/.test(total) ? money(total) : total,
    currency: get(CURRENCY[kind], 3),
  };
}
