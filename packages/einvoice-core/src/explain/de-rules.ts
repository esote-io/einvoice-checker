/**
 * Plain texts for the XRechnung (BR-DE) rules whose official text is German
 * only and isn't a simple "this field is missing", plus two common EN 16931
 * rules whose wording names several fields.
 */
import type { Lang } from './terms.js';

type L = Record<Lang, string>;
export interface RuleText {
  title: L;
  plain: L;
  fix: L;
}

const SOFTWARE: L = {
  en: 'Correct it in your invoicing software and export the invoice again.',
  de: 'Korrigieren Sie das in Ihrer Rechnungssoftware und exportieren Sie die Rechnung erneut.',
  fr: 'Corrigez-le dans votre logiciel de facturation puis exportez à nouveau la facture.',
};

const r = (title: L, plain: L, fix: L = SOFTWARE): RuleText => ({ title, plain, fix });

const PAY_GROUP: L = {
  en: 'XRechnung asks for the payment details that match the payment method code (BT-81): bank transfer (30, 58) needs the bank account, card (48, 54, 55) the card details, direct debit (59) the debit mandate, and no other payment group.',
  de: 'XRechnung verlangt die Zahlungsangaben passend zum Zahlungsartcode (BT-81): Überweisung (30, 58) die Bankverbindung, Karte (48, 54, 55) die Kartendaten, Lastschrift (59) das Mandat, und keine andere Zahlungsgruppe.',
  fr: 'XRechnung exige les informations de paiement correspondant au code du moyen de paiement (BT-81) : virement (30, 58) le compte bancaire, carte (48, 54, 55) la carte, prélèvement (59) le mandat, et aucun autre groupe de paiement.',
};
const PAY_FIX: L = {
  en: 'Choose one payment method in your software and fill in only its details.',
  de: 'Wählen Sie in Ihrer Software eine Zahlungsart und füllen Sie nur deren Angaben aus.',
  fr: 'Choisissez un seul moyen de paiement dans votre logiciel et ne remplissez que ses informations.',
};
const payTitle: L = { en: 'Payment details don’t match the payment method', de: 'Zahlungsangaben passen nicht zur Zahlungsart', fr: 'Les informations de paiement ne correspondent pas au moyen de paiement' };

export const DE_RULES: Record<string, RuleText> = {
  'BR-CO-09': r(
    { en: 'VAT number needs its country prefix', de: 'USt-IdNr. braucht das Länderkürzel', fr: 'Le numéro de TVA doit commencer par le code pays' },
    { en: 'A VAT number on the invoice (seller, tax representative or buyer) doesn’t start with a two-letter country code, such as DE123456789 or FR12345678901.', de: 'Eine USt-IdNr. auf der Rechnung (Verkäufer, Steuervertreter oder Käufer) beginnt nicht mit dem zweistelligen Länderkürzel, z. B. DE123456789.', fr: 'Un numéro de TVA de la facture (vendeur, représentant fiscal ou acheteur) ne commence pas par un code pays à deux lettres, par exemple FR12345678901.' },
    { en: 'Write the VAT number with its country code in front. A tax number without a country code goes in the tax registration field instead.', de: 'Schreiben Sie die USt-IdNr. mit Länderkürzel. Eine Steuernummer ohne Kürzel gehört in das Feld Steuernummer.', fr: 'Écrivez le numéro de TVA avec son code pays. Un numéro fiscal sans code pays va dans le champ d’immatriculation fiscale.' },
  ),
  'BR-CO-25': r(
    { en: 'Due date or payment terms are missing', de: 'Fälligkeitsdatum oder Zahlungsbedingungen fehlen', fr: 'L’échéance ou les conditions de paiement manquent' },
    { en: 'When something is still to be paid, the invoice must give a due date or payment terms (for example “30 days net”).', de: 'Ist noch ein Betrag offen, muss die Rechnung ein Fälligkeitsdatum oder Zahlungsbedingungen nennen (z. B. „30 Tage netto“).', fr: 'Quand un montant reste à payer, la facture doit indiquer une date d’échéance ou des conditions de paiement (par exemple « 30 jours net »).' },
    { en: 'Add a due date or payment terms. ' + SOFTWARE.en, de: 'Ergänzen Sie ein Fälligkeitsdatum oder Zahlungsbedingungen. ' + SOFTWARE.de, fr: 'Ajoutez une échéance ou des conditions de paiement. ' + SOFTWARE.fr },
  ),
  'BR-DE-14': r(
    { en: 'The VAT rate is missing', de: 'Der Steuersatz fehlt', fr: 'Le taux de TVA manque' },
    { en: 'XRechnung wants a VAT rate in every VAT breakdown, also for exempt, reverse charge or not-subject-to-VAT amounts, where it is 0.', de: 'XRechnung verlangt in jeder Steueraufschlüsselung einen Steuersatz, auch bei befreiten, Reverse-Charge- oder nicht steuerbaren Beträgen (dann 0).', fr: 'XRechnung exige un taux dans chaque ventilation de TVA, même pour les montants exonérés, autoliquidés ou hors champ (il vaut alors 0).' },
    { en: 'Set the rate to 0 for those amounts. ' + SOFTWARE.en, de: 'Setzen Sie den Satz für diese Beträge auf 0. ' + SOFTWARE.de, fr: 'Indiquez 0 pour ces montants. ' + SOFTWARE.fr },
  ),
  'BR-DE-16': r(
    { en: 'Seller VAT number or tax number is missing', de: 'USt-IdNr. oder Steuernummer des Verkäufers fehlt', fr: 'Le numéro de TVA ou fiscal du vendeur manque' },
    { en: 'An invoice that charges or mentions VAT must give the seller’s VAT number, tax number or tax representative.', de: 'Eine Rechnung mit Umsatzsteuer muss USt-IdNr., Steuernummer oder Steuervertreter des Verkäufers nennen.', fr: 'Une facture avec TVA doit indiquer le numéro de TVA, le numéro fiscal ou le représentant fiscal du vendeur.' },
    { en: 'Add your VAT number or tax number in your company settings.', de: 'Tragen Sie USt-IdNr. oder Steuernummer in den Firmendaten ein.', fr: 'Ajoutez votre numéro de TVA ou fiscal dans les paramètres de votre société.' },
  ),
  'BR-DE-17': r(
    { en: 'Unusual invoice type', de: 'Ungewöhnliche Rechnungsart', fr: 'Type de facture inhabituel' },
    { en: 'XRechnung expects one of these invoice types: 326 partial, 380 commercial invoice, 384 corrected, 389 self-billed, 381 credit note, 875, 876 or 877.', de: 'XRechnung erwartet eine dieser Rechnungsarten: 326 Teilrechnung, 380 Handelsrechnung, 384 Korrektur, 389 Gutschrift (Selbstfakturierung), 381 Gutschrift, 875, 876 oder 877.', fr: 'XRechnung attend l’un de ces types : 326 partielle, 380 facture commerciale, 384 rectificative, 389 autofacturation, 381 avoir, 875, 876 ou 877.' },
  ),
  'BR-DE-18': r(
    { en: 'Early-payment discount text has the wrong format', de: 'Skonto-Angabe hat das falsche Format', fr: 'Le texte d’escompte n’a pas le bon format' },
    { en: 'XRechnung reads early-payment discounts from the payment terms in a fixed form, for example #SKONTO#TAGE=14#PROZENT=2.00#, one per line, ending with a line break.', de: 'XRechnung liest Skonto aus den Zahlungsbedingungen in fester Form, z. B. #SKONTO#TAGE=14#PROZENT=2.00#, je Zeile eine Angabe, mit Zeilenumbruch am Ende.', fr: 'XRechnung lit l’escompte dans les conditions de paiement sous une forme fixe, par exemple #SKONTO#TAGE=14#PROZENT=2.00#, une par ligne, terminée par un saut de ligne.' },
  ),
  'BR-DE-19': r(
    { en: 'The IBAN isn’t valid', de: 'Die IBAN ist ungültig', fr: 'L’IBAN n’est pas valide' },
    { en: 'With SEPA transfer (code 58) the account must be a correct IBAN. Its check digits don’t match, or it has the wrong length for its country.', de: 'Bei SEPA-Überweisung (Code 58) muss das Konto eine korrekte IBAN sein. Prüfziffer oder Länge stimmen nicht.', fr: 'Avec un virement SEPA (code 58), le compte doit être un IBAN correct. Sa clé de contrôle ou sa longueur est fausse.' },
    { en: 'Copy the IBAN from your bank statement, without typing it again.', de: 'Übernehmen Sie die IBAN aus dem Kontoauszug, statt sie abzutippen.', fr: 'Copiez l’IBAN depuis votre relevé bancaire au lieu de le retaper.' },
  ),
  'BR-DE-20': r(
    { en: 'The debited IBAN isn’t valid', de: 'Die IBAN für die Lastschrift ist ungültig', fr: 'L’IBAN prélevé n’est pas valide' },
    { en: 'With SEPA direct debit (code 59) the buyer’s account must be a correct IBAN.', de: 'Bei SEPA-Lastschrift (Code 59) muss das Konto des Käufers eine korrekte IBAN sein.', fr: 'Avec un prélèvement SEPA (code 59), le compte de l’acheteur doit être un IBAN correct.' },
  ),
  'BR-DE-21': r(
    { en: 'This isn’t marked as an XRechnung', de: 'Nicht als XRechnung gekennzeichnet', fr: 'Ce n’est pas marqué comme XRechnung' },
    { en: 'The specification identifier (BT-24) should be the XRechnung one, urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0.', de: 'Die Spezifikationskennung (BT-24) sollte die der XRechnung sein: urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0.', fr: 'L’identifiant de spécification (BT-24) devrait être celui de XRechnung : urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0.' },
    { en: 'Choose XRechnung 3.0 as the export format in your software.', de: 'Wählen Sie XRechnung 3.0 als Exportformat.', fr: 'Choisissez XRechnung 3.0 comme format d’export.' },
  ),
  'BR-DE-22': r(
    { en: 'Two attachments have the same file name', de: 'Zwei Anhänge haben denselben Dateinamen', fr: 'Deux pièces jointes ont le même nom' },
    { en: 'Each attached document needs its own file name.', de: 'Jeder Anhang braucht einen eigenen Dateinamen.', fr: 'Chaque pièce jointe doit avoir son propre nom de fichier.' },
    { en: 'Rename one of the attachments and export again.', de: 'Benennen Sie einen Anhang um und exportieren Sie erneut.', fr: 'Renommez l’une des pièces jointes et exportez à nouveau.' },
  ),
  'BR-DE-23-a': r(payTitle, PAY_GROUP, PAY_FIX),
  'BR-DE-23-b': r(payTitle, PAY_GROUP, PAY_FIX),
  'BR-DE-24-a': r(payTitle, PAY_GROUP, PAY_FIX),
  'BR-DE-24-b': r(payTitle, PAY_GROUP, PAY_FIX),
  'BR-DE-25-a': r(payTitle, PAY_GROUP, PAY_FIX),
  'BR-DE-25-b': r(payTitle, PAY_GROUP, PAY_FIX),
  'BR-DE-26': r(
    { en: 'A corrected invoice should name the invoice it corrects', de: 'Eine Rechnungskorrektur sollte die korrigierte Rechnung nennen', fr: 'Une facture rectificative doit citer la facture corrigée' },
    { en: 'Invoice type 384 (corrected invoice) should refer to the earlier invoice by its number.', de: 'Rechnungsart 384 (Korrektur) sollte die frühere Rechnung mit ihrer Nummer nennen.', fr: 'Le type 384 (rectificative) doit citer la facture précédente par son numéro.' },
    { en: 'Add the number of the invoice being corrected. ' + SOFTWARE.en, de: 'Ergänzen Sie die Nummer der korrigierten Rechnung. ' + SOFTWARE.de, fr: 'Ajoutez le numéro de la facture corrigée. ' + SOFTWARE.fr },
  ),
  'BR-DE-27': r(
    { en: 'The seller’s phone number looks wrong', de: 'Die Telefonnummer des Verkäufers sieht falsch aus', fr: 'Le téléphone du vendeur semble incorrect' },
    { en: 'The contact phone number should have at least three digits.', de: 'Die Telefonnummer sollte mindestens drei Ziffern enthalten.', fr: 'Le numéro de téléphone doit contenir au moins trois chiffres.' },
  ),
  'BR-DE-28': r(
    { en: 'The seller’s email address looks wrong', de: 'Die E-Mail-Adresse des Verkäufers sieht falsch aus', fr: 'L’e-mail du vendeur semble incorrect' },
    { en: 'The contact email should have exactly one @, with text on both sides and no spaces.', de: 'Die E-Mail-Adresse sollte genau ein @ enthalten, mit Text auf beiden Seiten und ohne Leerzeichen.', fr: 'L’e-mail doit contenir un seul @, avec du texte de chaque côté et sans espace.' },
  ),
  'BR-DE-30': r(
    { en: 'Missing: creditor identifier', de: 'Fehlt: Gläubiger-Identifikationsnummer', fr: 'Manquant : identifiant créancier' },
    { en: 'A direct debit needs your SEPA creditor identifier.', de: 'Eine Lastschrift braucht Ihre Gläubiger-ID.', fr: 'Un prélèvement nécessite votre identifiant créancier SEPA (ICS).' },
  ),
  'BR-DE-31': r(
    { en: 'Missing: the account to debit', de: 'Fehlt: das zu belastende Konto', fr: 'Manquant : le compte à prélever' },
    { en: 'A direct debit needs the buyer’s IBAN.', de: 'Eine Lastschrift braucht die IBAN des Käufers.', fr: 'Un prélèvement nécessite l’IBAN de l’acheteur.' },
  ),
  'BR-DE-TMP-32': r(
    { en: 'Delivery date or service period is missing', de: 'Liefer- oder Leistungsdatum fehlt', fr: 'La date de livraison ou la période manque' },
    { en: 'The invoice should give the delivery date, the service period for the whole invoice, or a period on every line.', de: 'Die Rechnung sollte das Lieferdatum, einen Leistungszeitraum für die ganze Rechnung oder einen Zeitraum je Position angeben.', fr: 'La facture doit indiquer la date de livraison, la période de la facture ou une période sur chaque ligne.' },
  ),
  'BR-DEX-15': r(
    { en: 'Sub-lines aren’t supported in XRechnung', de: 'Unterpositionen werden in XRechnung nicht unterstützt', fr: 'Les sous-lignes ne sont pas prises en charge par XRechnung' },
    { en: 'This file seems to group invoice lines under other lines. XRechnung’s CII form doesn’t support that.', de: 'Die Datei scheint Positionen unter anderen Positionen zu gruppieren. Das unterstützt XRechnung (CII) nicht.', fr: 'Ce fichier semble regrouper des lignes sous d’autres lignes, ce que XRechnung (CII) ne gère pas.' },
  ),
};
