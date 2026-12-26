/**
 * Plain texts for the French e-invoicing rules (BR-FR, Flux 2). The official texts are in French
 * only, so every BR-FR rule gets at least a short English and German line; the common ones get
 * their own. Keyed by the rule number, the part of the id before the first "_" (BR-FR-05_BT-22_PMT
 * is BR-FR-05).
 */
import type { Lang } from './terms.js';
import type { RuleText } from './de-rules.js';

type L = Record<Lang, string>;

const SOFTWARE: L = {
  en: 'Correct it in your invoicing software and export the invoice again.',
  de: 'Korrigieren Sie das in Ihrer Rechnungssoftware und exportieren Sie die Rechnung erneut.',
  fr: 'Corrigez-le dans votre logiciel de facturation puis exportez à nouveau la facture.',
};

const NOTES: RuleText = {
  title: {
    en: 'Mandatory French invoice note {note} is missing or repeated',
    de: 'Pflichthinweis {note} für französische Rechnungen fehlt oder ist doppelt',
    fr: 'Mention obligatoire {note} absente ou répétée',
  },
  plain: {
    en: 'French invoices must carry three notes, each exactly once: the €40 fixed recovery fee (subject code PMT), the late-payment penalties (PMD) and the early-payment discount terms (AAB).',
    de: 'Französische Rechnungen brauchen drei Hinweise, je genau einmal: die Pauschale von 40 € für Beitreibungskosten (Code PMT), die Verzugszinsen (PMD) und die Skontobedingungen (AAB).',
    fr: 'La facture doit porter, une seule fois chacune, la mention de l’indemnité forfaitaire de 40 € (code PMT), des pénalités de retard (PMD) et de l’escompte (AAB).',
  },
  fix: {
    en: 'Add the notes with subject codes PMT, PMD and AAB in your software (for example “No discount for early payment.” under AAB).',
    de: 'Ergänzen Sie in Ihrer Software Hinweise mit den Codes PMT, PMD und AAB (z. B. „Kein Skonto bei vorzeitiger Zahlung.“ unter AAB).',
    fr: 'Ajoutez les notes PMT, PMD et AAB dans votre logiciel (par exemple « Pas d’escompte pour paiement anticipé. » en AAB).',
  },
};

const ENDPOINT: RuleText = {
  title: { en: 'Electronic address missing or wrong', de: 'Elektronische Adresse fehlt oder ist falsch', fr: 'Adresse électronique absente ou incorrecte' },
  plain: {
    en: 'In France each party needs an electronic address (seller BT-34, buyer BT-49), usually starting with its SIREN, so the invoice can be routed between platforms.',
    de: 'In Frankreich braucht jede Partei eine elektronische Adresse (Verkäufer BT-34, Käufer BT-49), meist beginnend mit der SIREN, damit die Rechnung zugestellt werden kann.',
    fr: 'Chaque partie doit avoir une adresse électronique (vendeur BT-34, acheteur BT-49), qui commence en général par son SIREN.',
  },
  fix: SOFTWARE,
};

export const FR_RULES: Record<string, RuleText> = {
  'BR-FR-05': NOTES,
  'BR-FR-06': NOTES,
  'BR-FR-08': {
    title: { en: 'Billing mode (BT-23) missing or not allowed', de: 'Abrechnungsart (BT-23) fehlt oder ist unzulässig', fr: 'Cadre de facturation (BT-23) absent ou non autorisé' },
    plain: {
      en: 'French invoices must state the billing mode, a code such as B1 (goods), S1 (services) or M1 (both), or the 2, 4, 7, 8 and 9 variants for paid, final and sub-contracted invoices.',
      de: 'Französische Rechnungen nennen die Abrechnungsart als Code, z. B. B1 (Waren), S1 (Dienstleistungen) oder M1 (gemischt).',
      fr: 'La facture doit indiquer le cadre de facturation : B1 (biens), S1 (services), M1 (mixte) ou leurs variantes 2, 4, 7, 8 et 9.',
    },
    fix: {
      en: 'Set the billing mode in your software. It goes in the business process field (BT-23).',
      de: 'Stellen Sie die Abrechnungsart in Ihrer Software ein (Feld BT-23, Geschäftsprozess).',
      fr: 'Renseignez le cadre de facturation dans votre logiciel (BT-23).',
    },
  },
  'BR-FR-09': {
    title: { en: 'SIRET number is wrong', de: 'SIRET-Nummer ist falsch', fr: 'SIRET incorrect' },
    plain: { en: 'A SIRET has 14 digits and starts with the company’s 9-digit SIREN.', de: 'Eine SIRET hat 14 Ziffern und beginnt mit der 9-stelligen SIREN.', fr: 'Le SIRET compte 14 chiffres et commence par le SIREN.' },
    fix: SOFTWARE,
  },
  'BR-FR-10': {
    title: { en: 'Seller’s SIREN (BT-30) missing or wrong', de: 'SIREN des Verkäufers (BT-30) fehlt oder ist falsch', fr: 'SIREN du vendeur (BT-30) absent ou incorrect' },
    plain: { en: 'The seller’s legal registration number must be its 9-digit SIREN.', de: 'Die Registernummer des Verkäufers muss seine 9-stellige SIREN sein.', fr: 'L’identifiant légal du vendeur doit être son SIREN à 9 chiffres.' },
    fix: SOFTWARE,
  },
  'BR-FR-11': {
    title: { en: 'Buyer’s SIREN (BT-47) missing or wrong', de: 'SIREN des Käufers (BT-47) fehlt oder ist falsch', fr: 'SIREN de l’acheteur (BT-47) absent ou incorrect' },
    plain: { en: 'For a sale to a French business (B2B), the buyer’s 9-digit SIREN is required.', de: 'Bei Verkäufen an französische Unternehmen (B2B) ist die 9-stellige SIREN des Käufers Pflicht.', fr: 'Pour une vente B2B, le SIREN à 9 chiffres de l’acheteur est obligatoire.' },
    fix: SOFTWARE,
  },
  'BR-FR-12': ENDPOINT,
  'BR-FR-13': ENDPOINT,
  'BR-FR-21': ENDPOINT,
  'BR-FR-22': ENDPOINT,
  'BR-FR-23': ENDPOINT,
  'BR-FR-25': ENDPOINT,
};

/** Every other BR-FR rule: say what kind of rule it is and that the official text below is French. */
export const FR_GENERIC: RuleText = {
  title: { en: 'French rule {id} not met', de: 'Französische Regel {id} nicht erfüllt', fr: 'Règle {id} non respectée' },
  plain: {
    en: 'This is one of the extra rules for French e-invoices. Its official text, below, is in French only.',
    de: 'Dies ist eine Zusatzregel für französische E-Rechnungen. Der offizielle Text unten liegt nur auf Französisch vor.',
    fr: '{official}',
  },
  fix: SOFTWARE,
};

export function frRuleKey(id: string): string | null {
  return /^BR-FR-/.test(id) ? id.split('_')[0]!.replace(/-(LEGALID|GLOBALID|Value|EXT-.*)$/, '') : null;
}
