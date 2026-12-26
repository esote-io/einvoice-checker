/**
 * Turns an issue from the validator into plain words: a title, what it means,
 * and how to fix it, in English, German or French.
 *
 * Curated texts cover the rules that fail most often. Every other rule gets a
 * text built from its category and the business terms it names, and the
 * official rule text is always shown next to it, so nothing is hidden.
 */
import type { Issue } from '../validate.js';
import { termName, type Lang } from './terms.js';
import { DE_RULES } from './de-rules.js';
import { FR_GENERIC, FR_RULES, frRuleKey } from './fr-rules.js';

export interface Explanation {
  title: string;
  plain: string;
  fix: string;
  /** The official message, cleaned of its "[ID]-" prefix */
  official: string;
  /** Short code shown next to the title, e.g. "BR-CO-10" or "PDF" */
  code: string;
}

type L = Record<Lang, string>;
interface Curated {
  title: L;
  plain: L;
  fix: L;
}

const FIX_IN_SOFTWARE: L = {
  en: 'Correct it in your invoicing software (or its customer/company settings) and export the invoice again.',
  de: 'Korrigieren Sie das in Ihrer Rechnungssoftware (bzw. in den Kunden- oder Firmenstammdaten) und exportieren Sie die Rechnung erneut.',
  fr: 'Corrigez-le dans votre logiciel de facturation (ou dans la fiche client ou société) puis exportez à nouveau la facture.',
};

const CURATED: Record<string, Curated> = {
  'BR-CO-10': {
    title: { en: 'Line amounts don’t add up to the subtotal', de: 'Positionsbeträge ergeben nicht die Zwischensumme', fr: 'Les montants des lignes ne donnent pas le sous-total' },
    plain: {
      en: 'The “sum of line net amounts” must equal the line amounts added together, to the cent. This usually happens when lines are rounded differently from the total.',
      de: 'Die „Summe der Nettobeträge aller Positionen“ muss centgenau der Summe der einzelnen Positionen entsprechen. Meist liegt es an unterschiedlicher Rundung.',
      fr: 'La « somme des montants nets des lignes » doit être exactement égale à l’addition des lignes, au centime près. Cela vient souvent d’un arrondi différent.',
    },
    fix: {
      en: 'Round each line to 2 decimals first, then add the rounded lines to get the subtotal.',
      de: 'Runden Sie zuerst jede Position auf 2 Nachkommastellen und addieren Sie dann die gerundeten Beträge.',
      fr: 'Arrondissez d’abord chaque ligne à 2 décimales, puis additionnez les lignes arrondies.',
    },
  },
  'BR-CO-13': {
    title: { en: 'Total without VAT doesn’t match', de: 'Nettogesamtbetrag stimmt nicht', fr: 'Le total hors TVA ne correspond pas' },
    plain: {
      en: 'Total without VAT must equal the line total, minus document discounts, plus document charges.',
      de: 'Der Gesamtbetrag ohne Umsatzsteuer muss Summe der Positionen minus Nachlässe plus Zuschläge auf Dokumentebene sein.',
      fr: 'Le total hors TVA doit être égal au total des lignes, moins les remises, plus les frais au niveau document.',
    },
    fix: { en: 'Recalculate the totals after any discount or charge on the whole invoice.', de: 'Berechnen Sie die Summen nach Nachlässen oder Zuschlägen auf die ganze Rechnung neu.', fr: 'Recalculez les totaux après toute remise ou frais sur l’ensemble de la facture.' },
  },
  'BR-CO-14': {
    title: { en: 'Total VAT doesn’t match the VAT breakdown', de: 'Steuergesamtbetrag passt nicht zur Steueraufschlüsselung', fr: 'Le total de TVA ne correspond pas à la ventilation' },
    plain: { en: 'The invoice’s total VAT must equal the VAT amounts of each rate added together.', de: 'Der Steuergesamtbetrag muss der Summe der Steuerbeträge je Steuersatz entsprechen.', fr: 'Le total de TVA doit être égal à la somme des montants de TVA de chaque taux.' },
    fix: { en: 'Compute VAT once per rate, round it to 2 decimals, then add those amounts for the total.', de: 'Berechnen Sie die Steuer je Steuersatz, runden Sie auf 2 Stellen und addieren Sie diese Beträge.', fr: 'Calculez la TVA par taux, arrondissez à 2 décimales, puis additionnez ces montants.' },
  },
  'BR-CO-15': {
    title: { en: 'Total with VAT isn’t net + VAT', de: 'Bruttobetrag ist nicht Netto + Steuer', fr: 'Le total TTC n’est pas HT + TVA' },
    plain: { en: 'Total with VAT must be exactly the total without VAT plus the total VAT.', de: 'Der Bruttobetrag muss genau Nettobetrag plus Umsatzsteuer sein.', fr: 'Le total TTC doit être exactement le total HT plus la TVA.' },
    fix: { en: 'Recalculate the gross total from the rounded net total and VAT total.', de: 'Berechnen Sie den Bruttobetrag aus den gerundeten Netto- und Steuerbeträgen neu.', fr: 'Recalculez le total TTC à partir du total HT et de la TVA arrondis.' },
  },
  'BR-CO-16': {
    title: { en: 'Amount due doesn’t add up', de: 'Zahlbetrag stimmt nicht', fr: 'Le montant à payer ne correspond pas' },
    plain: { en: 'Amount due must be the total with VAT, minus anything already paid, plus any rounding amount.', de: 'Der Zahlbetrag muss Bruttobetrag minus bereits gezahlter Betrag plus Rundungsbetrag sein.', fr: 'Le montant à payer doit être le total TTC, moins les acomptes, plus l’éventuel arrondi.' },
    fix: { en: 'Check the prepaid amount and the amount due on the invoice.', de: 'Prüfen Sie Anzahlung und Zahlbetrag auf der Rechnung.', fr: 'Vérifiez l’acompte et le montant à payer sur la facture.' },
  },
  'BR-CO-17': {
    title: { en: 'VAT amount doesn’t match the rate', de: 'Steuerbetrag passt nicht zum Steuersatz', fr: 'Le montant de TVA ne correspond pas au taux' },
    plain: { en: 'For each VAT rate, the VAT amount must be about the taxable amount times the rate (the rule allows a difference of at most 1 currency unit).', de: 'Je Steuersatz muss der Steuerbetrag ungefähr steuerpflichtiger Betrag × Satz sein (höchstens 1 Währungseinheit Abweichung).', fr: 'Pour chaque taux, la TVA doit être à peu près la base × le taux (écart maximal d’une unité monétaire).' },
    fix: { en: 'Calculate VAT on the total per rate, not line by line, and round once.', de: 'Berechnen Sie die Steuer auf die Summe je Steuersatz, nicht je Position, und runden Sie einmal.', fr: 'Calculez la TVA sur le total par taux, pas ligne par ligne, et arrondissez une seule fois.' },
  },
  'BR-CO-26': {
    title: { en: 'The seller can’t be identified', de: 'Der Verkäufer ist nicht identifizierbar', fr: 'Le vendeur ne peut pas être identifié' },
    plain: { en: 'The invoice needs at least one of: the seller’s VAT number, company registration number or another seller ID.', de: 'Die Rechnung braucht mindestens eines davon: USt-ID, Registernummer oder eine andere Kennung des Verkäufers.', fr: 'La facture doit contenir au moins un élément : numéro de TVA, SIREN ou autre identifiant du vendeur.' },
    fix: { en: 'Add your VAT number to your company settings so it appears on every invoice.', de: 'Hinterlegen Sie Ihre USt-ID in den Firmendaten, damit sie auf jeder Rechnung steht.', fr: 'Ajoutez votre numéro de TVA dans les paramètres de votre société.' },
  },
  'BR-DE-15': {
    title: { en: 'Buyer reference (Leitweg-ID) is missing', de: 'Käuferreferenz (Leitweg-ID) fehlt', fr: 'La référence acheteur (Leitweg-ID) manque' },
    plain: { en: 'XRechnung requires a buyer reference. For German public bodies this is their Leitweg-ID; for businesses, use the reference they gave you (often a PO or cost centre).', de: 'XRechnung verlangt eine Käuferreferenz. Bei Behörden ist das die Leitweg-ID, bei Unternehmen die vom Kunden genannte Referenz.', fr: 'XRechnung exige une référence acheteur : le Leitweg-ID pour les administrations allemandes, sinon la référence donnée par le client.' },
    fix: { en: 'Ask the customer for their Leitweg-ID or reference and add it to the invoice.', de: 'Fragen Sie den Kunden nach der Leitweg-ID oder Referenz und tragen Sie sie ein.', fr: 'Demandez au client son Leitweg-ID ou sa référence et ajoutez-le.' },
  },
  'BR-DE-2': {
    title: { en: 'Seller contact details are missing', de: 'Kontaktdaten des Verkäufers fehlen', fr: 'Les coordonnées du vendeur manquent' },
    plain: { en: 'XRechnung requires a contact person, phone number and email address for the seller.', de: 'XRechnung verlangt Ansprechpartner, Telefonnummer und E-Mail-Adresse des Verkäufers.', fr: 'XRechnung exige un contact, un téléphone et un e-mail pour le vendeur.' },
    fix: { en: 'Fill in contact name, phone and email in your company settings.', de: 'Tragen Sie Ansprechpartner, Telefon und E-Mail in den Firmendaten ein.', fr: 'Renseignez contact, téléphone et e-mail dans les paramètres de votre société.' },
  },
  'BR-DE-1': {
    title: { en: 'Payment instructions are missing', de: 'Zahlungsanweisungen fehlen', fr: 'Les instructions de paiement manquent' },
    plain: { en: 'XRechnung invoices must say how to pay, for example bank transfer with your IBAN.', de: 'Eine XRechnung muss angeben, wie bezahlt wird, z. B. Überweisung mit IBAN.', fr: 'Une XRechnung doit indiquer le mode de paiement, par exemple virement avec IBAN.' },
    fix: { en: 'Add a payment method and your bank details to the invoice.', de: 'Ergänzen Sie Zahlungsart und Bankverbindung.', fr: 'Ajoutez un mode de paiement et vos coordonnées bancaires.' },
  },
  'PEPPOL-EN16931-R008': {
    title: { en: 'The file contains empty fields', de: 'Die Datei enthält leere Felder', fr: 'Le fichier contient des champs vides' },
    plain: { en: 'Fields must either have a value or be left out. Empty fields are flagged by many receiving systems.', de: 'Felder müssen einen Wert haben oder weggelassen werden. Viele Empfangssysteme bemängeln leere Felder.', fr: 'Les champs doivent avoir une valeur ou être omis. Beaucoup de systèmes rejettent les champs vides.' },
    fix: { en: 'Fill in or remove the empty field shown below. In most software, an unused optional field is simply left blank in the settings.', de: 'Füllen oder entfernen Sie das unten genannte leere Feld.', fr: 'Remplissez ou supprimez le champ vide indiqué ci-dessous.' },
  },
};

const FILE_AND_PDF: Record<string, Curated> = {
  'file.pdf.noInvoiceData': {
    title: { en: 'This PDF has no e-invoice data inside', de: 'Dieses PDF enthält keine E-Rechnungsdaten', fr: 'Ce PDF ne contient pas de données de facture électronique' },
    plain: {
      en: 'It shows the invoice to a person, but there is nothing a computer can read. A plain PDF is not an e-invoice in Germany (from 2025 for receiving, from 2027–2028 for sending) or in France (from September 2026 for receiving, from 2026–2027 for sending).',
      de: 'Es zeigt die Rechnung für Menschen an, enthält aber keine maschinenlesbaren Daten. Ein reines PDF ist in Deutschland keine E-Rechnung (Empfang seit 2025, Versand ab 2027/2028).',
      fr: 'Il affiche la facture pour un humain mais ne contient aucune donnée lisible par un ordinateur. En France, un simple PDF n’est pas une facture électronique (réception obligatoire depuis septembre 2026, émission 2026–2027).',
    },
    fix: {
      en: 'Export the invoice as Factur-X / ZUGFeRD or XRechnung from your invoicing software, or convert it with our batch converter.',
      de: 'Exportieren Sie die Rechnung aus Ihrer Software als ZUGFeRD/Factur-X oder XRechnung, oder wandeln Sie sie mit unserem Konverter um.',
      fr: 'Exportez la facture en Factur-X depuis votre logiciel, ou convertissez-la avec notre convertisseur.',
    },
  },
  'file.unsupportedType': {
    title: { en: 'This file type can’t be checked', de: 'Dieser Dateityp kann nicht geprüft werden', fr: 'Ce type de fichier ne peut pas être vérifié' },
    plain: { en: 'We check PDF files and XML files (XRechnung, UBL, CII, Factur-X, ZUGFeRD).', de: 'Geprüft werden PDF- und XML-Dateien (XRechnung, UBL, CII, Factur-X, ZUGFeRD).', fr: 'Nous vérifions les fichiers PDF et XML (UBL, CII, Factur-X, ZUGFeRD, XRechnung).' },
    fix: { en: 'Choose the PDF or XML file your software exported.', de: 'Wählen Sie die PDF- oder XML-Datei aus Ihrer Software.', fr: 'Choisissez le fichier PDF ou XML exporté par votre logiciel.' },
  },
  'file.xml.encoding': {
    title: { en: 'The XML file has broken characters', de: 'Die XML-Datei enthält fehlerhafte Zeichen', fr: 'Le fichier XML contient des caractères erronés' },
    plain: { en: 'Some bytes don’t fit the file’s character encoding (usually UTF-8), so names, addresses or amounts could be read wrongly.', de: 'Einige Bytes passen nicht zur Zeichenkodierung der Datei (meist UTF-8). Namen, Anschriften oder Beträge könnten falsch gelesen werden.', fr: 'Certains octets ne correspondent pas à l’encodage du fichier (en général UTF-8) : noms, adresses ou montants pourraient être mal lus.' },
    fix: { en: 'Export it again as UTF-8. If it keeps happening, report it to your software vendor.', de: 'Exportieren Sie die Datei erneut als UTF-8. Tritt das wiederholt auf, melden Sie es dem Softwarehersteller.', fr: 'Exportez-le à nouveau en UTF-8. Si le problème persiste, signalez-le à l’éditeur.' },
  },
  'file.xml.malformed': {
    title: { en: 'The XML file is damaged', de: 'Die XML-Datei ist beschädigt', fr: 'Le fichier XML est endommagé' },
    plain: { en: 'The file is not well-formed XML, so no system can read it.', de: 'Die Datei ist kein wohlgeformtes XML und kann von keinem System gelesen werden.', fr: 'Le fichier n’est pas un XML bien formé ; aucun système ne peut le lire.' },
    fix: { en: 'Export it again. If it keeps happening, report it to your software vendor.', de: 'Exportieren Sie erneut. Tritt das wiederholt auf, melden Sie es dem Softwarehersteller.', fr: 'Exportez-le à nouveau. Si le problème persiste, signalez-le à l’éditeur.' },
  },
  'file.xml.notInvoice': {
    title: { en: 'This XML isn’t an invoice', de: 'Dieses XML ist keine Rechnung', fr: 'Ce XML n’est pas une facture' },
    plain: { en: 'We recognise CII (Factur-X, ZUGFeRD, XRechnung) and UBL invoices and credit notes.', de: 'Erkannt werden CII- (ZUGFeRD, Factur-X, XRechnung) und UBL-Rechnungen und -Gutschriften.', fr: 'Nous reconnaissons les factures et avoirs CII (Factur-X, ZUGFeRD, XRechnung) et UBL.' },
    fix: { en: 'Check that you picked the invoice file, not another export.', de: 'Prüfen Sie, ob Sie die Rechnungsdatei gewählt haben.', fr: 'Vérifiez que vous avez choisi le fichier de facture.' },
  },
  'file.xml.zugferd1': {
    title: { en: 'This is ZUGFeRD 1.0, which is outdated', de: 'Das ist ZUGFeRD 1.0 und veraltet', fr: 'C’est du ZUGFeRD 1.0, format obsolète' },
    plain: { en: 'ZUGFeRD 1.0 does not meet the European standard EN 16931, so it doesn’t count as an e-invoice under current rules.', de: 'ZUGFeRD 1.0 erfüllt die europäische Norm EN 16931 nicht und gilt nach heutigen Regeln nicht als E-Rechnung.', fr: 'ZUGFeRD 1.0 ne respecte pas la norme européenne EN 16931 ; ce n’est pas une facture électronique au sens des règles actuelles.' },
    fix: { en: 'Switch your software’s export to ZUGFeRD 2.x / Factur-X (profile EN 16931 or higher), or use our converter.', de: 'Stellen Sie den Export auf ZUGFeRD 2.x / Factur-X um (Profil EN 16931 oder höher) oder nutzen Sie unseren Konverter.', fr: 'Exportez en Factur-X / ZUGFeRD 2.x (profil EN 16931 ou supérieur), ou utilisez notre convertisseur.' },
  },
  'file.xml.order': {
    title: { en: 'This is an order, not an invoice', de: 'Das ist eine Bestellung, keine Rechnung', fr: 'C’est une commande, pas une facture' },
    plain: { en: 'The file is an Order-X / CII order document. This checker tests invoices and credit notes.', de: 'Die Datei ist ein Order-X-/CII-Bestelldokument. Hier werden Rechnungen und Gutschriften geprüft.', fr: 'Le fichier est une commande Order-X / CII. Ce vérificateur teste les factures et avoirs.' },
    fix: { en: 'Upload the invoice instead.', de: 'Laden Sie stattdessen die Rechnung hoch.', fr: 'Déposez plutôt la facture.' },
  },
  'file.empty': {
    title: { en: 'This file is empty', de: 'Diese Datei ist leer', fr: 'Ce fichier est vide' },
    plain: { en: 'The file has 0 bytes, so there is nothing to check.', de: 'Die Datei hat 0 Byte und enthält nichts zum Prüfen.', fr: 'Le fichier fait 0 octet ; il n’y a rien à vérifier.' },
    fix: { en: 'Export the invoice again and choose the new file.', de: 'Exportieren Sie die Rechnung erneut und wählen Sie die neue Datei.', fr: 'Exportez à nouveau la facture et choisissez le nouveau fichier.' },
  },
  'file.pdf.encrypted': {
    title: { en: 'The PDF is encrypted', de: 'Das PDF ist verschlüsselt', fr: 'Le PDF est chiffré' },
    plain: { en: 'Factur-X and ZUGFeRD invoices must not be encrypted or password-protected, and receiving systems can’t read the data inside.', de: 'ZUGFeRD- und Factur-X-Rechnungen dürfen nicht verschlüsselt oder passwortgeschützt sein; Empfangssysteme können die Daten sonst nicht lesen.', fr: 'Les factures Factur-X ne doivent pas être chiffrées ni protégées par mot de passe ; les systèmes destinataires ne peuvent pas lire les données.' },
    fix: { en: 'Turn off PDF security or password protection in your software and export again.', de: 'Schalten Sie den PDF-Schutz bzw. das Passwort in Ihrer Software ab und exportieren Sie erneut.', fr: 'Désactivez la protection du PDF dans votre logiciel et exportez à nouveau.' },
  },
  'file.pdf.too-large': {
    title: { en: 'An attachment in the PDF is too large', de: 'Ein Anhang im PDF ist zu groß', fr: 'Une pièce jointe du PDF est trop volumineuse' },
    plain: { en: 'Once unpacked, the attached data is over 20 MB. Real invoice data is far smaller, so the file is probably damaged.', de: 'Entpackt ist der Anhang größer als 20 MB. Echte Rechnungsdaten sind viel kleiner; die Datei ist vermutlich beschädigt.', fr: 'Une fois décompressée, la pièce jointe dépasse 20 Mo. Les vraies données de facture sont bien plus petites ; le fichier est sans doute endommagé.' },
    fix: { en: 'Export the PDF again from your invoicing software.', de: 'Exportieren Sie das PDF erneut aus Ihrer Rechnungssoftware.', fr: 'Exportez à nouveau le PDF depuis votre logiciel.' },
  },
  'file.xml.doctype': {
    title: { en: 'The XML contains a DTD', de: 'Das XML enthält eine DTD', fr: 'Le XML contient une DTD' },
    plain: { en: 'E-invoices never use a document type declaration (<!DOCTYPE …>). Many receiving systems refuse such files for security reasons.', de: 'E-Rechnungen verwenden nie eine Dokumenttyp-Deklaration (<!DOCTYPE …>). Viele Empfangssysteme lehnen solche Dateien aus Sicherheitsgründen ab.', fr: 'Les factures électroniques n’utilisent jamais de déclaration <!DOCTYPE …>. Beaucoup de systèmes refusent ces fichiers par sécurité.' },
    fix: { en: 'Remove the <!DOCTYPE …> line, or ask your software vendor to stop writing it.', de: 'Entfernen Sie die Zeile <!DOCTYPE …> oder bitten Sie den Hersteller, sie nicht mehr zu schreiben.', fr: 'Supprimez la ligne <!DOCTYPE …> ou demandez à l’éditeur de ne plus l’écrire.' },
  },
  'file.xml.tooComplex': {
    title: { en: 'The file is too large or deeply nested to check here', de: 'Die Datei ist zu groß oder zu tief verschachtelt', fr: 'Le fichier est trop gros ou trop imbriqué' },
    plain: { en: 'It has more than 100,000 elements or more than 256 nesting levels. Normal invoices are far below both limits.', de: 'Sie hat mehr als 100.000 Elemente oder mehr als 256 Verschachtelungsebenen. Normale Rechnungen liegen weit darunter.', fr: 'Il compte plus de 100 000 éléments ou plus de 256 niveaux d’imbrication. Une facture normale reste bien en dessous.' },
    fix: { en: 'Check that you picked the right file. Very large invoices can be split, or checked with our batch converter.', de: 'Prüfen Sie, ob Sie die richtige Datei gewählt haben. Sehr große Rechnungen lassen sich mit unserem Konverter prüfen.', fr: 'Vérifiez le fichier choisi. Les très grosses factures peuvent être vérifiées avec notre convertisseur.' },
  },
  'rules.skipped': {
    title: { en: 'Some rules couldn’t be checked', de: 'Einige Regeln konnten nicht geprüft werden', fr: 'Certaines règles n’ont pas pu être vérifiées' },
    plain: { en: 'A few official rules couldn’t be evaluated on this file, so the result may be incomplete.', de: 'Einige offizielle Regeln ließen sich für diese Datei nicht auswerten; das Ergebnis ist möglicherweise unvollständig.', fr: 'Quelques règles officielles n’ont pas pu être évaluées ; le résultat peut être incomplet.' },
    fix: { en: 'Fix any problems listed above and check again.', de: 'Beheben Sie die oben genannten Fehler und prüfen Sie erneut.', fr: 'Corrigez les problèmes ci-dessus et vérifiez à nouveau.' },
  },
  'file.pdf.unreadable': {
    title: { en: 'The PDF can’t be read', de: 'Das PDF kann nicht gelesen werden', fr: 'Le PDF ne peut pas être lu' },
    plain: { en: 'The file seems damaged or uses a structure we can’t open.', de: 'Die Datei scheint beschädigt zu sein.', fr: 'Le fichier semble endommagé.' },
    fix: { en: 'Export the PDF again and retry.', de: 'Exportieren Sie das PDF erneut.', fr: 'Exportez à nouveau le PDF.' },
  },
  'file.pdf.not-a-pdf': {
    title: { en: 'This isn’t a valid PDF', de: 'Das ist kein gültiges PDF', fr: 'Ce n’est pas un PDF valide' },
    plain: { en: 'The file doesn’t start like a PDF.', de: 'Die Datei beginnt nicht wie ein PDF.', fr: 'Le fichier ne commence pas comme un PDF.' },
    fix: { en: 'Choose the original PDF from your software.', de: 'Wählen Sie das Original-PDF.', fr: 'Choisissez le PDF d’origine.' },
  },
  'pdf.notPdfA3': {
    title: { en: 'The PDF isn’t PDF/A-3', de: 'Das PDF ist kein PDF/A-3', fr: 'Le PDF n’est pas au format PDF/A-3' },
    plain: { en: 'Factur-X and ZUGFeRD files must be PDF/A-3, the archive format that allows an attached XML file.', de: 'ZUGFeRD- und Factur-X-Dateien müssen PDF/A-3 sein, das Archivformat mit XML-Anhang.', fr: 'Les fichiers Factur-X doivent être au format PDF/A-3, qui permet d’attacher le XML.' },
    fix: { en: 'Create the hybrid invoice with a tool that writes PDF/A-3.', de: 'Erzeugen Sie die Rechnung mit einem Werkzeug, das PDF/A-3 schreibt.', fr: 'Générez la facture avec un outil qui produit du PDF/A-3.' },
  },
  'pdf.noPdfA': {
    title: { en: 'The PDF doesn’t declare PDF/A', de: 'Das PDF ist nicht als PDF/A gekennzeichnet', fr: 'Le PDF ne se déclare pas PDF/A' },
    plain: { en: 'Factur-X and ZUGFeRD files must be PDF/A-3. This PDF doesn’t say it is.', de: 'ZUGFeRD/Factur-X erfordert PDF/A-3; dieses PDF ist nicht so gekennzeichnet.', fr: 'Factur-X exige le PDF/A-3 ; ce PDF ne le déclare pas.' },
    fix: { en: 'Create the hybrid invoice with a tool that writes PDF/A-3.', de: 'Erzeugen Sie die Rechnung mit einem Werkzeug, das PDF/A-3 schreibt.', fr: 'Générez la facture avec un outil qui produit du PDF/A-3.' },
  },
};

const PDF_META: L = {
  en: 'The PDF’s metadata (XMP) must describe the attached invoice: its profile, type, version and file name. Receivers use it to find and trust the XML.',
  de: 'Die PDF-Metadaten (XMP) müssen den Rechnungsanhang beschreiben: Profil, Art, Version und Dateiname.',
  fr: 'Les métadonnées XMP du PDF doivent décrire la facture jointe : profil, type, version et nom de fichier.',
};
const PDF_META_FIX: L = {
  en: 'The software that builds the PDF writes this metadata. Report it to your software vendor and ask for Factur-X / ZUGFeRD-compliant output.',
  de: 'Diese Metadaten schreibt die Software, die das PDF erzeugt. Melden Sie es dem Hersteller und fragen Sie nach ZUGFeRD-/Factur-X-konformer Ausgabe.',
  fr: 'C’est le logiciel qui crée le PDF qui écrit ces métadonnées. Signalez-le à l’éditeur et demandez une sortie conforme Factur-X.',
};

const PDF_TITLES: Record<string, L> = {
  'pdf.noXmp': { en: 'The PDF has no metadata', de: 'Das PDF hat keine Metadaten', fr: 'Le PDF n’a pas de métadonnées' },
  'pdf.xmpNoFx': { en: 'The PDF metadata doesn’t describe the invoice data', de: 'Die PDF-Metadaten beschreiben die Rechnungsdaten nicht', fr: 'Les métadonnées du PDF ne décrivent pas les données de facture' },
  'pdf.xmpLevelMissing': { en: 'Metadata doesn’t name the profile', de: 'Metadaten nennen kein Profil', fr: 'Les métadonnées n’indiquent pas le profil' },
  'pdf.xmpLevelInvalid': { en: 'Metadata names an unknown profile', de: 'Metadaten nennen ein unbekanntes Profil', fr: 'Les métadonnées indiquent un profil inconnu' },
  'pdf.xmpLevelMismatch': { en: 'Metadata and invoice data name different profiles', de: 'Metadaten und Rechnungsdaten nennen verschiedene Profile', fr: 'Les métadonnées et la facture indiquent des profils différents' },
  'pdf.xmpTypeMissing': { en: 'Metadata doesn’t say this is an invoice', de: 'Metadaten geben die Dokumentart nicht an', fr: 'Les métadonnées n’indiquent pas le type de document' },
  'pdf.xmpTypeInvalid': { en: 'Metadata has an invalid document type', de: 'Metadaten enthalten eine ungültige Dokumentart', fr: 'Type de document invalide dans les métadonnées' },
  'pdf.xmpVersionMissing': { en: 'Metadata doesn’t give the version', de: 'Metadaten nennen keine Version', fr: 'Les métadonnées n’indiquent pas la version' },
  'pdf.xmpFileNameMissing': { en: 'Metadata doesn’t name the attached file', de: 'Metadaten nennen den Anhang nicht', fr: 'Les métadonnées ne nomment pas la pièce jointe' },
  'pdf.xmpFileNameMismatch': { en: 'Metadata names a different attached file', de: 'Metadaten nennen einen anderen Anhang', fr: 'Les métadonnées nomment une autre pièce jointe' },
  'pdf.attachmentName': { en: 'The attached XML has an unusual name', de: 'Der XML-Anhang hat einen ungewöhnlichen Namen', fr: 'Le XML joint a un nom inhabituel' },
  'pdf.afRelationship': { en: 'The attachment isn’t marked as the invoice data', de: 'Der Anhang ist nicht als Rechnungsdaten gekennzeichnet', fr: 'La pièce jointe n’est pas marquée comme données de facture' },
  'pdf.notInAF': { en: 'The attachment isn’t registered as required by PDF/A-3', de: 'Der Anhang ist nicht wie von PDF/A-3 verlangt registriert', fr: 'La pièce jointe n’est pas déclarée comme l’exige PDF/A-3' },
  'pdf.encrypted': { en: 'The PDF is encrypted', de: 'Das PDF ist verschlüsselt', fr: 'Le PDF est chiffré' },
};

const NOTES: Record<string, Curated> = {
  'note.xrechnungOutdated': {
    title: { en: 'Outdated XRechnung version', de: 'Veraltete XRechnung-Version', fr: 'Version XRechnung obsolète' },
    plain: { en: 'Public-sector portals in Germany (the federal ZRE/OZG-RE and most states) accept only the current XRechnung 3.0. Business customers may still accept older versions.', de: 'Rechnungsportale der öffentlichen Hand (ZRE/OZG-RE des Bundes und die meisten Länder) akzeptieren nur die aktuelle XRechnung 3.0. Geschäftskunden nehmen ältere Versionen ggf. noch an.', fr: 'Les portails publics allemands (ZRE/OZG-RE et la plupart des Länder) n’acceptent que la version actuelle XRechnung 3.0. Les clients privés peuvent encore accepter les anciennes.' },
    fix: { en: 'Update your software or its XRechnung export setting to 3.0.', de: 'Aktualisieren Sie Ihre Software bzw. die XRechnung-Einstellung auf 3.0.', fr: 'Mettez à jour votre logiciel pour exporter en XRechnung 3.0.' },
  },
  'note.facturxOldId': {
    title: { en: 'Outdated profile identifier', de: 'Veraltete Profilkennung', fr: 'Identifiant de profil obsolète' },
    plain: { en: 'The invoice uses the profile identifier from an early Factur-X 1.0 draft. Current receivers expect the form urn:cen.eu:en16931:2017#compliant#urn:factur-x.eu:1p0:…', de: 'Die Rechnung nutzt die Profilkennung eines frühen Factur-X-1.0-Entwurfs. Empfänger erwarten heute die Form urn:cen.eu:en16931:2017#compliant#urn:factur-x.eu:1p0:…', fr: 'La facture utilise l’identifiant d’un ancien brouillon Factur-X 1.0. Les destinataires attendent la forme urn:cen.eu:en16931:2017#compliant#urn:factur-x.eu:1p0:…' },
    fix: { en: 'Update your software, or ask its vendor for a current Factur-X / ZUGFeRD export.', de: 'Aktualisieren Sie Ihre Software oder fragen Sie den Hersteller nach einem aktuellen ZUGFeRD-Export.', fr: 'Mettez à jour votre logiciel ou demandez à l’éditeur un export Factur-X à jour.' },
  },
  'note.xrechnungNewer': {
    title: { en: 'Newer XRechnung version', de: 'Neuere XRechnung-Version', fr: 'Version XRechnung plus récente' },
    plain: { en: 'This file claims a newer XRechnung version than the official rules we check against (3.0). Results may not reflect the new rules.', de: 'Die Datei nennt eine neuere XRechnung-Version als die geprüften Regeln (3.0).', fr: 'Le fichier indique une version XRechnung plus récente que les règles vérifiées (3.0).' },
    fix: { en: 'Check with the receiver which version they accept.', de: 'Klären Sie mit dem Empfänger, welche Version er annimmt.', fr: 'Vérifiez avec le destinataire la version acceptée.' },
  },
  'note.xrechnungInPdf': {
    title: { en: 'XRechnung inside a PDF', de: 'XRechnung in einem PDF', fr: 'XRechnung dans un PDF' },
    plain: { en: 'Some German public portals only accept the XML file itself, not a PDF with XRechnung inside.', de: 'Manche Portale öffentlicher Auftraggeber akzeptieren nur die XML-Datei, kein PDF mit eingebetteter XRechnung.', fr: 'Certains portails publics allemands n’acceptent que le fichier XML seul.' },
    fix: { en: 'If a portal rejects it, send the XML file on its own.', de: 'Lehnt ein Portal ab, senden Sie die XML-Datei allein.', fr: 'Si un portail le refuse, envoyez le XML seul.' },
  },
  'note.notAFullInvoice': {
    title: { en: 'This profile isn’t a full e-invoice', de: 'Dieses Profil ist keine vollständige E-Rechnung', fr: 'Ce profil n’est pas une facture électronique complète' },
    plain: { en: 'MINIMUM and BASIC WL carry only totals, not invoice lines. They don’t meet EN 16931, so they don’t count as e-invoices in Germany, and in France BASIC WL is accepted only until 1 September 2027.', de: 'MINIMUM und BASIC WL enthalten keine Positionen und erfüllen EN 16931 nicht; in Deutschland gelten sie nicht als E-Rechnung.', fr: 'MINIMUM et BASIC WL ne contiennent pas de lignes et ne respectent pas EN 16931 ; leur usage est limité en France.' },
    fix: { en: 'Export with the EN 16931 (COMFORT) or EXTENDED profile instead.', de: 'Exportieren Sie stattdessen im Profil EN 16931 (COMFORT) oder EXTENDED.', fr: 'Exportez plutôt en profil EN 16931 ou EXTENDED.' },
  },
  'note.peppolCoreOnly': {
    title: { en: 'Peppol: not fully checked', de: 'Peppol: nicht vollständig geprüft', fr: 'Peppol : vérification partielle' },
    plain: { en: 'We checked the EN 16931 rules that Peppol builds on. Peppol-specific and country rules aren’t included yet.', de: 'Geprüft wurden die EN-16931-Regeln, auf denen Peppol aufbaut, noch nicht die Peppol-spezifischen Regeln.', fr: 'Nous avons vérifié les règles EN 16931 ; les règles spécifiques Peppol ne sont pas encore incluses.' },
    fix: { en: 'Your Peppol access point also checks the Peppol and country rules, so it may still report errors we can’t see here.', de: 'Ihr Peppol-Zugangspunkt prüft zusätzlich die Peppol- und Länderregeln und kann daher weitere Fehler melden.', fr: 'Votre point d’accès Peppol vérifie aussi les règles Peppol et nationales ; il peut signaler d’autres erreurs.' },
  },
  'note.frenchRules': {
    title: { en: 'French e-invoicing rules checked too', de: 'Auch die französischen E-Rechnungsregeln geprüft', fr: 'Règles françaises de facturation électronique vérifiées' },
    plain: { en: 'Seller and buyer are in France, so we also checked the French BR-FR rules (FNFE-MPE, version 1.4.0.04) that platforms apply to domestic invoices.', de: 'Verkäufer und Käufer sitzen in Frankreich, daher haben wir auch die französischen BR-FR-Regeln (FNFE-MPE 1.4.0.04) geprüft.', fr: 'Vendeur et acheteur sont en France : nous avons aussi vérifié les règles BR-FR (FNFE-MPE 1.4.0.04) appliquées par les plateformes.' },
    fix: { en: 'Nothing to do unless a BR-FR rule is listed.', de: 'Nichts zu tun, sofern keine BR-FR-Regel aufgeführt ist.', fr: 'Rien à faire si aucune règle BR-FR n’est listée.' },
  },
  'note.unknownSpecification': {
    title: { en: 'Unknown profile', de: 'Unbekanntes Profil', fr: 'Profil inconnu' },
    plain: { en: 'The specification identifier isn’t one we recognise, so we checked the general EN 16931 rules only. A receiver that expects a known profile may reject the file.', de: 'Die Spezifikationskennung ist unbekannt; geprüft wurden nur die allgemeinen EN-16931-Regeln.', fr: 'L’identifiant de spécification est inconnu ; seules les règles EN 16931 générales ont été vérifiées.' },
    fix: { en: 'Check the profile setting in your software.', de: 'Prüfen Sie die Profileinstellung Ihrer Software.', fr: 'Vérifiez le profil choisi dans votre logiciel.' },
  },
};

const GENERIC = {
  missing: {
    title: { en: 'Missing: {term}', de: 'Fehlt: {term}', fr: 'Manquant : {term}' },
    plain: { en: 'The rules require the {term} on this invoice.', de: 'Die Regeln verlangen hier: {term}.', fr: 'Les règles exigent : {term}.' },
    fix: { en: 'Add the {term}. ' + FIX_IN_SOFTWARE.en, de: 'Ergänzen Sie: {term}. ' + FIX_IN_SOFTWARE.de, fr: 'Ajoutez : {term}. ' + FIX_IN_SOFTWARE.fr },
  },
  calculation: {
    title: { en: 'Amounts don’t add up: {term}', de: 'Beträge stimmen nicht: {term}', fr: 'Les montants ne concordent pas : {term}' },
    plain: { en: 'One of the invoice’s totals doesn’t match the amounts it is made of, to the cent.', de: 'Eine Summe der Rechnung passt nicht centgenau zu ihren Einzelbeträgen.', fr: 'Un total de la facture ne correspond pas au centime près à ses composantes.' },
    fix: { en: 'Round each amount to 2 decimals before adding, and let your software recalculate the totals.', de: 'Runden Sie jeden Betrag vor dem Addieren auf 2 Stellen und lassen Sie die Summen neu berechnen.', fr: 'Arrondissez chaque montant à 2 décimales avant d’additionner et recalculez les totaux.' },
  },
  decimals: {
    title: { en: 'Too many decimals: {term}', de: 'Zu viele Nachkommastellen: {term}', fr: 'Trop de décimales : {term}' },
    plain: { en: 'Amounts may have at most 2 decimals.', de: 'Beträge dürfen höchstens 2 Nachkommastellen haben.', fr: 'Les montants ont au maximum 2 décimales.' },
    fix: { en: 'Round the {term} to 2 decimals.', de: 'Runden Sie {term} auf 2 Nachkommastellen.', fr: 'Arrondissez {term} à 2 décimales.' },
  },
  vat: {
    title: { en: 'VAT details don’t fit the VAT category', de: 'Steuerangaben passen nicht zur Steuerkategorie', fr: 'Les informations de TVA ne correspondent pas à la catégorie' },
    plain: { en: 'Each VAT category (standard, zero-rated, exempt, reverse charge, …) has its own rules for rates, amounts and the VAT numbers that must be present.', de: 'Jede Steuerkategorie (Regelsatz, Nullsatz, befreit, Reverse Charge …) hat eigene Regeln für Sätze, Beträge und erforderliche USt-IDs.', fr: 'Chaque catégorie de TVA (taux normal, taux zéro, exonération, autoliquidation…) a ses propres règles.' },
    fix: { en: 'Check the VAT category and rate on each line and in the VAT breakdown. The official rule text below says exactly what is expected.', de: 'Prüfen Sie Steuerkategorie und -satz je Position und in der Aufschlüsselung. Der offizielle Regeltext unten nennt die Anforderung.', fr: 'Vérifiez la catégorie et le taux de TVA de chaque ligne et de la ventilation. Le texte officiel ci-dessous précise l’exigence.' },
  },
  code: {
    title: { en: 'Code not allowed: {term}', de: 'Unzulässiger Code: {term}', fr: 'Code non autorisé : {term}' },
    plain: { en: 'This field must use a code from an official list (for example ISO country codes or UN/ECE units).', de: 'Dieses Feld muss einen Code aus einer offiziellen Liste enthalten (z. B. ISO-Ländercodes).', fr: 'Ce champ doit utiliser un code d’une liste officielle (codes pays ISO, unités UN/ECE…).' },
    fix: { en: 'Pick the value from the list in your software instead of typing it.', de: 'Wählen Sie den Wert aus der Liste in Ihrer Software, statt ihn einzutippen.', fr: 'Choisissez la valeur dans la liste de votre logiciel au lieu de la saisir.' },
  },
  schema: {
    title: { en: 'The file’s structure is wrong', de: 'Die Struktur der Datei ist fehlerhaft', fr: 'La structure du fichier est incorrecte' },
    plain: { en: 'A field is in the wrong place, appears too often or has a value of the wrong type. Receiving systems reject such files before reading them.', de: 'Ein Feld steht an falscher Stelle, kommt zu oft vor oder hat einen falschen Werttyp. Empfänger lehnen solche Dateien sofort ab.', fr: 'Un champ est mal placé, répété ou d’un type incorrect. Les destinataires rejettent ces fichiers immédiatement.' },
    fix: { en: 'This is usually a software bug. Send this report to your software vendor.', de: 'Meist ein Softwarefehler. Senden Sie diesen Bericht an den Hersteller.', fr: 'C’est généralement un défaut du logiciel. Transmettez ce rapport à l’éditeur.' },
  },
  check: {
    title: { en: 'Check the {term}', de: 'Bitte prüfen: {term}', fr: 'À vérifier : {term}' },
    plain: { en: '{official}', de: '{official}', fr: '{official}' },
    fix: FIX_IN_SOFTWARE,
  },
  other: {
    title: { en: 'Rule {id} not met', de: 'Regel {id} nicht erfüllt', fr: 'Règle {id} non respectée' },
    plain: { en: '{official}', de: '{official}', fr: '{official}' },
    fix: FIX_IN_SOFTWARE,
  },
} satisfies Record<string, Curated>;

const VAT_PREFIX = /^BR-(S|Z|E|AE|K|G|IC|O|L|M|IG|IP|B)-\d+/;

function cleanOfficial(message: string): string {
  return message.replace(/^\[[^\]]+\]\s*-?\s*/, '').replace(/\s+/g, ' ').trim();
}

const TERM_RE = /([A-Za-z][A-Za-z ’'\-/"“”]*?)\s*\((B[TG]-\d+)\)|"([^"]+)"\s+(B[TG]-\d+)\b/g;
const NEEDS_AFTER = /\b(shall|must|should)\s+(contain|have)\b/i;
const NEEDS_BEFORE = /\b(shall be present|shall be provided|MUST be provided|is mandatory|muss übermittelt werden|muss .* übermittelt werden|soll .* enthalten)\b/i;

/**
 * The business term the rule is about. A rule often names several terms
 * ("Each Invoice line (BG-25) shall contain the Item name (BT-153)"): the one
 * it asks for comes after "shall contain", or right before "shall be present".
 */
function requiredTerm(message: string, lang: Lang): string | null {
  const found = [...message.matchAll(TERM_RE)].map((m) => ({
    at: m.index!,
    id: (m[2] ?? m[4])!,
    // A quoted name is the term itself ('Das Element "Deliver to city" (BT-77)': Deliver to city).
    label: (/["“]([^"“”]+)["”]/.exec(m[1] ?? '')?.[1] ?? m[1] ?? m[3] ?? '').replace(/^.*\b(?:contain|have|has)\s+/i, '').replace(/["“”]/g, '').replace(/^(Each|Every|An?|The|the)\s+/, '').trim(),
  }));
  if (!found.length) {
    const id = /\b(B[TG]-\d+)\b/.exec(message)?.[1];
    return id ? termName(id, lang) : null;
  }
  const after = NEEDS_AFTER.exec(message);
  const before = after ? null : NEEDS_BEFORE.exec(message);
  const pickT =
    (after && found.find((f) => f.at >= after.index)) ||
    (before && found.filter((f) => f.at < before.index).pop()) ||
    found[0]!;
  return termName(pickT.id, lang, pickT.label || undefined);
}

function fill(s: string, vars: Record<string, string>): string {
  return s.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '');
}

function capitalise(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function explain(issue: Issue, lang: Lang): Explanation {
  const official = issue.source === 'rules' || issue.source === 'schema' ? cleanOfficial(issue.message) : '';
  const pick = (c: Curated, vars: Record<string, string> = {}): Explanation => ({
    title: capitalise(fill(c.title[lang], vars)),
    plain: fill(c.plain[lang], vars),
    fix: fill(c.fix[lang], vars),
    official,
    code: issue.source === 'pdf' ? 'PDF' : issue.source === 'schema' ? 'XSD' : issue.id,
  });

  if (issue.source === 'file' || issue.source === 'pdf') {
    const key = issue.message;
    const c = FILE_AND_PDF[key] ?? NOTES[key];
    if (c) return pick(c);
    const t = PDF_TITLES[key];
    if (t) return pick({ title: t, plain: PDF_META, fix: PDF_META_FIX });
    return pick(GENERIC.other, { id: issue.id, official: key });
  }
  if (issue.source === 'schema') return { ...pick(GENERIC.schema), code: issue.line ? `XSD · line ${issue.line}` : 'XSD' };

  const curated = CURATED[issue.id];
  if (curated) return pick(curated);

  const term = requiredTerm(issue.message, lang) ?? '';
  const de = DE_RULES[issue.id];
  if (de) return pick(de);
  const id = issue.id;
  const fr = frRuleKey(id);
  if (fr) return pick(FR_RULES[fr] ?? FR_GENERIC, { id: fr, official, note: /\b(PMT|PMD|AAB)\b/.exec(issue.message)?.[1] ?? 'PMT, PMD, AAB' });
  if (/^BR-DEC-/.test(id)) return pick(GENERIC.decimals, { term });
  if (/^BR-CO-/.test(id) && /=/.test(issue.message)) return pick(GENERIC.calculation, { term });
  if (VAT_PREFIX.test(id)) return pick(GENERIC.vat);
  if (/^BR-CL-/.test(id) && term) return pick(GENERIC.code, { term });
  if (term && /\b(shall (have|contain)|must (have|contain)|muss übermittelt werden|shall be present|MUST be provided|is mandatory)\b/i.test(issue.message))
    return pick(GENERIC.missing, { term });
  if (term) return pick(GENERIC.check, { term, official });
  return pick(GENERIC.other, { id, official });
}
