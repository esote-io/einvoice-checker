import type { Lang } from '@esote/einvoice-core/types';

export const LANGS: Lang[] = ['en', 'de', 'fr'];

const en = {
  htmlTitle: 'Free e-invoice checker: XRechnung, ZUGFeRD, Factur-X | ESOTE',
  eyebrow: 'TOOL 01 / E-INVOICE CHECKER · FREE',
  h1: 'Check an e-invoice before you send it.',
  lead: 'Drop a PDF or XML invoice. We check it against the official German and French e-invoice rules and explain every problem in plain words. The check runs in your browser, so the file never leaves your computer.',
  dropTitle: 'Drop an invoice here',
  dropOr: 'or',
  choose: 'Choose a file',
  dropHint: 'PDF (Factur-X, ZUGFeRD, XRechnung) or XML (XRechnung, UBL, CII). Up to 25 MB.',
  sampleValid: 'Try a correct sample',
  sampleBroken: 'Try a sample with mistakes',
  checking: 'Checking {file}…',
  loadingRules: 'Loading the official rules (first time only)…',
  tooBig: 'That file is over 25 MB. E-invoices are usually far smaller; check you picked the right file.',
  crashed: 'Something went wrong while checking this file. Nothing was sent anywhere. Please try again, and if it keeps happening, tell us at contact@esote.io.',
  verdict: {
    valid: 'This e-invoice passes the official checks.',
    'valid-with-warnings': 'This e-invoice passes, with {n} {n:warning|warnings} worth a look.',
    invalid: 'This e-invoice would be rejected: {n} {n:problem|problems}.',
    'no-invoice-data': 'This file isn’t an e-invoice yet.',
  },
  summaryFile: 'We checked {file}.',
  summaryLocal: 'The check ran in your browser; the file never left your computer.',
  formatFound: 'FORMAT FOUND',
  checkedAgainst: 'CHECKED AGAINST',
  result: 'RESULT',
  plainPdf: 'Plain PDF',
  problems: '{n} {n:problem|problems}',
  warnings: '{n} {n:warning|warnings}',
  passes: 'Passes',
  errorsHeading: 'Problems to fix',
  warningsHeading: 'Warnings',
  infoHeading: 'Good to know',
  howToFix: 'How to fix:',
  officialRule: 'Official rule text',
  where: 'Where in the file',
  showMore: 'Show {n} more',
  checkAnother: 'Check another invoice',
  downloadReport: 'Download this report (PDF)',
  skipped: '{n} {n:rule|rules} could not be evaluated because of the structure problems above. Fix those first, then check again.',
  pdfaNote: 'We checked the PDF’s e-invoice parts (attached XML, metadata, attachment marks). A full PDF/A conformance test is part of the converter.',
  rulesUsed: 'Rules used',
  upsellEyebrow: 'FROM €9/MO · 14-DAY TRIAL, NO CARD',
  upsellTitle: 'Fix this one and your next 49.',
  upsellText: 'The batch converter turns your PDFs or a spreadsheet into valid Factur-X, ZUGFeRD or XRechnung files.',
  upsellCta: 'See the converter',
  emailTitle: 'Email me this report',
  emailText: 'A PDF copy you can forward to whoever makes your invoices. We send nothing else unless you ask.',
  emailLabel: 'Email address',
  emailOptIn: 'Also tell me when a new tool comes out (about once a month)',
  emailSend: 'Send the report',
  emailSent: 'Sent. Check your inbox in a minute.',
  emailFailed: 'We couldn’t send it right now. You can download the report instead.',
  privacyFoot: 'This check explains why invoices get rejected. It is not tax or legal advice, and it does not send invoices anywhere.',
  codeLink: 'Read the checker’s code on GitHub',
  enNotice: 'This tool applies EN 16931-1. Rules: CEN validation artefacts 1.3.17 (EUPL-1.2), KoSIT XRechnung 2.6.0, Factur-X 1.10 / ZUGFeRD 2.5 (Apache-2.0).',
  nav: { tools: 'Tools', pricing: 'Pricing', signIn: 'Sign in' },
  language: 'Language',
};

type Strings = typeof en;

const de: Strings = {
  htmlTitle: 'Kostenloser E-Rechnungs-Prüfer: XRechnung, ZUGFeRD, Factur-X | ESOTE',
  eyebrow: 'TOOL 01 / E-RECHNUNG PRÜFEN · KOSTENLOS',
  h1: 'E-Rechnung prüfen, bevor Sie sie versenden.',
  lead: 'Legen Sie eine PDF- oder XML-Rechnung ab. Wir prüfen sie gegen die offiziellen deutschen und französischen Regeln und erklären jeden Fehler verständlich. Die Prüfung läuft in Ihrem Browser; die Datei verlässt Ihren Computer nicht.',
  dropTitle: 'Rechnung hier ablegen',
  dropOr: 'oder',
  choose: 'Datei auswählen',
  dropHint: 'PDF (ZUGFeRD, Factur-X, XRechnung) oder XML (XRechnung, UBL, CII). Bis 25 MB.',
  sampleValid: 'Korrektes Beispiel testen',
  sampleBroken: 'Beispiel mit Fehlern testen',
  checking: '{file} wird geprüft…',
  loadingRules: 'Offizielle Regeln werden geladen (nur beim ersten Mal)…',
  tooBig: 'Die Datei ist größer als 25 MB. E-Rechnungen sind meist viel kleiner; bitte prüfen Sie die Auswahl.',
  crashed: 'Bei der Prüfung ist ein Fehler aufgetreten. Es wurde nichts übertragen. Bitte versuchen Sie es erneut; falls es wieder passiert, schreiben Sie an contact@esote.io.',
  verdict: {
    valid: 'Diese E-Rechnung besteht die offiziellen Prüfungen.',
    'valid-with-warnings': 'Diese E-Rechnung besteht, mit {n} {n:Hinweis|Hinweisen}.',
    invalid: 'Diese E-Rechnung würde abgelehnt: {n} Fehler.',
    'no-invoice-data': 'Diese Datei ist noch keine E-Rechnung.',
  },
  summaryFile: 'Geprüft: {file}.',
  summaryLocal: 'Die Prüfung lief in Ihrem Browser; die Datei hat Ihren Computer nicht verlassen.',
  formatFound: 'ERKANNTES FORMAT',
  checkedAgainst: 'GEPRÜFT GEGEN',
  result: 'ERGEBNIS',
  plainPdf: 'Reines PDF',
  problems: '{n} Fehler',
  warnings: '{n} {n:Hinweis|Hinweise}',
  passes: 'Bestanden',
  errorsHeading: 'Zu behebende Fehler',
  warningsHeading: 'Hinweise',
  infoHeading: 'Gut zu wissen',
  howToFix: 'So beheben Sie es:',
  officialRule: 'Offizieller Regeltext',
  where: 'Stelle in der Datei',
  showMore: '{n} weitere anzeigen',
  checkAnother: 'Weitere Rechnung prüfen',
  downloadReport: 'Bericht herunterladen (PDF)',
  skipped: '{n} {n:Regel konnte|Regeln konnten} wegen der Strukturfehler oben nicht ausgewertet werden. Beheben Sie diese zuerst und prüfen Sie erneut.',
  pdfaNote: 'Geprüft wurden die E-Rechnungs-Bestandteile des PDFs (XML-Anhang, Metadaten, Kennzeichnung). Eine vollständige PDF/A-Prüfung ist Teil des Konverters.',
  rulesUsed: 'Verwendete Regeln',
  upsellEyebrow: 'AB 9 €/MONAT · 14 TAGE TESTEN, OHNE KARTE',
  upsellTitle: 'Diese und Ihre nächsten 49 korrigieren.',
  upsellText: 'Der Stapel-Konverter macht aus PDFs oder einer Tabelle gültige ZUGFeRD-, Factur-X- oder XRechnung-Dateien.',
  upsellCta: 'Zum Konverter',
  emailTitle: 'Bericht per E-Mail',
  emailText: 'Eine PDF-Kopie zum Weiterleiten an die Person, die Ihre Rechnungen erstellt. Sonst senden wir nichts, außer Sie wünschen es.',
  emailLabel: 'E-Mail-Adresse',
  emailOptIn: 'Auch über neue Tools informieren (etwa einmal im Monat)',
  emailSend: 'Bericht senden',
  emailSent: 'Gesendet. Schauen Sie gleich in Ihr Postfach.',
  emailFailed: 'Senden ist gerade nicht möglich. Sie können den Bericht herunterladen.',
  privacyFoot: 'Diese Prüfung erklärt Ablehnungsgründe. Sie ist keine Steuer- oder Rechtsberatung und versendet keine Rechnungen.',
  codeLink: 'Quellcode auf GitHub',
  enNotice: 'Dieses Werkzeug wendet DIN EN 16931-1 an. Regeln: CEN-Validierungsartefakte 1.3.17 (EUPL-1.2), KoSIT XRechnung 2.6.0, Factur-X 1.10 / ZUGFeRD 2.5 (Apache-2.0).',
  nav: { tools: 'Tools', pricing: 'Preise', signIn: 'Anmelden' },
  language: 'Sprache',
};

const fr: Strings = {
  htmlTitle: 'Vérificateur gratuit de factures électroniques : Factur-X, UBL, CII | ESOTE',
  eyebrow: 'OUTIL 01 / VÉRIFIER UNE FACTURE ÉLECTRONIQUE · GRATUIT',
  h1: 'Vérifiez une facture électronique avant de l’envoyer.',
  lead: 'Déposez une facture PDF ou XML. Nous la vérifions selon les règles officielles françaises et allemandes et expliquons chaque problème simplement. La vérification se fait dans votre navigateur : le fichier ne quitte pas votre ordinateur.',
  dropTitle: 'Déposez une facture ici',
  dropOr: 'ou',
  choose: 'Choisir un fichier',
  dropHint: 'PDF (Factur-X, ZUGFeRD, XRechnung) ou XML (UBL, CII, XRechnung). Jusqu’à 25 Mo.',
  sampleValid: 'Essayer un exemple correct',
  sampleBroken: 'Essayer un exemple avec erreurs',
  checking: 'Vérification de {file}…',
  loadingRules: 'Chargement des règles officielles (première fois seulement)…',
  tooBig: 'Le fichier dépasse 25 Mo. Les factures électroniques sont bien plus petites ; vérifiez votre choix.',
  crashed: 'Une erreur est survenue pendant la vérification. Rien n’a été envoyé. Réessayez ; si cela se reproduit, écrivez à contact@esote.io.',
  verdict: {
    valid: 'Cette facture électronique passe les contrôles officiels.',
    'valid-with-warnings': 'Cette facture passe, avec {n} {n:avertissement|avertissements}.',
    invalid: 'Cette facture serait rejetée : {n} {n:problème|problèmes}.',
    'no-invoice-data': 'Ce fichier n’est pas encore une facture électronique.',
  },
  summaryFile: 'Fichier vérifié : {file}.',
  summaryLocal: 'La vérification s’est faite dans votre navigateur ; le fichier n’a pas quitté votre ordinateur.',
  formatFound: 'FORMAT DÉTECTÉ',
  checkedAgainst: 'VÉRIFIÉ SELON',
  result: 'RÉSULTAT',
  plainPdf: 'PDF simple',
  problems: '{n} {n:problème|problèmes}',
  warnings: '{n} {n:avertissement|avertissements}',
  passes: 'Conforme',
  errorsHeading: 'Problèmes à corriger',
  warningsHeading: 'Avertissements',
  infoHeading: 'Bon à savoir',
  howToFix: 'Comment corriger :',
  officialRule: 'Texte officiel de la règle',
  where: 'Emplacement dans le fichier',
  showMore: 'Afficher {n} de plus',
  checkAnother: 'Vérifier une autre facture',
  downloadReport: 'Télécharger ce rapport (PDF)',
  skipped: '{n} {n:règle n’a pas pu être évaluée|règles n’ont pas pu être évaluées} à cause des erreurs de structure ci-dessus. Corrigez-les d’abord.',
  pdfaNote: 'Nous avons vérifié les éléments de facture électronique du PDF (XML joint, métadonnées, marquage). Le contrôle PDF/A complet fait partie du convertisseur.',
  rulesUsed: 'Règles utilisées',
  upsellEyebrow: 'À PARTIR DE 9 €/MOIS · ESSAI 14 JOURS SANS CARTE',
  upsellTitle: 'Corrigez celle-ci et les 49 suivantes.',
  upsellText: 'Le convertisseur par lots transforme vos PDF ou un tableur en fichiers Factur-X valides.',
  upsellCta: 'Voir le convertisseur',
  emailTitle: 'Recevoir ce rapport par e-mail',
  emailText: 'Une copie PDF à transmettre à la personne qui fait vos factures. Rien d’autre sans votre accord.',
  emailLabel: 'Adresse e-mail',
  emailOptIn: 'Me prévenir aussi des nouveaux outils (environ une fois par mois)',
  emailSend: 'Envoyer le rapport',
  emailSent: 'Envoyé. Consultez votre boîte de réception.',
  emailFailed: 'Envoi impossible pour le moment. Vous pouvez télécharger le rapport.',
  privacyFoot: 'Ce contrôle explique les motifs de rejet. Ce n’est pas un conseil fiscal ou juridique, et aucune facture n’est transmise.',
  codeLink: 'Code source sur GitHub',
  enNotice: 'Cet outil applique la norme NF EN 16931-1. Règles : artefacts de validation CEN 1.3.17 (EUPL-1.2), KoSIT XRechnung 2.6.0, Factur-X 1.10 / ZUGFeRD 2.5 (Apache-2.0).',
  nav: { tools: 'Outils', pricing: 'Tarifs', signIn: 'Connexion' },
  language: 'Langue',
};

export const STRINGS: Record<Lang, Strings> = { en, de, fr };

export function pickLang(): Lang {
  const q = new URLSearchParams(location.search).get('lang');
  if (q && (LANGS as string[]).includes(q)) return q as Lang;
  const saved = localStorage.getItem('esote-lang');
  if (saved && (LANGS as string[]).includes(saved)) return saved as Lang;
  for (const l of navigator.languages ?? [navigator.language]) {
    const base = l.slice(0, 2).toLowerCase();
    if ((LANGS as string[]).includes(base)) return base as Lang;
  }
  return 'en';
}

/** Fills {name} placeholders. {name:one|other} picks a plural form for the page language. */
export function fmt(s: string, vars: Record<string, string | number>): string {
  const lang = typeof document !== 'undefined' ? document.documentElement.lang || 'en' : 'en';
  const rules = new Intl.PluralRules(lang);
  return s
    .replace(/\{(\w+):([^|}]*)\|([^}]*)\}/g, (_, k: string, one: string, other: string) =>
      rules.select(Number(vars[k] ?? 0)) === 'one' ? one : other)
    .replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
}
