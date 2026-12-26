import type { Lang } from '@esote/einvoice-core/types';

export const LANGS: Lang[] = ['en', 'de', 'fr'];

const en = {
  htmlTitle: 'Free e-invoice checker: XRechnung, ZUGFeRD, Factur-X | ESOTE',
  eyebrow: 'E-invoice checker · Free',
  h1: 'Check an e-invoice before you send it.',
  lead: 'Drop a PDF or XML invoice. We check it against the official German and French e-invoice rules and explain every problem in plain words. The check runs in your browser, so the file never leaves your computer.',
  dropTitle: 'Drop an invoice here',
  dropOr: 'or',
  choose: 'Choose a file',
  dropHint: 'PDF (Factur-X, ZUGFeRD, XRechnung) or XML (XRechnung, UBL, CII). Up to 25 MB. Nothing is uploaded.',
  sampleValid: 'Try a correct sample',
  sampleBroken: 'Try a sample with mistakes',
  checking: 'Checking {file}…',
  loadingRules: 'Loading the official rules (first time only)…',
  tooBig: 'That file is over 25 MB. E-invoices are usually far smaller; check you picked the right file.',
  crashed: 'Something went wrong while checking this file. Nothing was sent anywhere. Please try again, and if it keeps happening, tell us at contact@esote.io.',
  verdict: {
    valid: 'This e-invoice passes the official checks.',
    'valid-with-warnings': 'This e-invoice passes, with {n} {n:warning|warnings} worth a look.',
    incomplete: 'Not fully checked: {n} {n:rule|rules} couldn’t run on this file. The rest found no errors.',
    unknownProfile: 'Profile not recognised: only the general EN 16931 rules were checked, and they found no errors.',
    invalid: 'This e-invoice would be rejected: {n} {n:problem|problems}.',
    'no-invoice-data': 'This file isn’t an e-invoice yet.',
  },
  summaryFile: 'We checked {file}.',
  invoiceLine: 'Invoice {number} of {date} from {seller} to {buyer}, total {total}.',
  checkedAt: 'Checked on {when}',
  pageOf: 'Page {n} of {total}',
  backLink: 'Check another invoice at checker.esote.io',
  summaryLocal: 'The check ran in your browser; the file never left your computer.',
  formatFound: 'Format found',
  checkedAgainst: 'Checked against',
  result: 'Result',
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
  upsellEyebrow: 'From €9/mo · 14-day trial, no card',
  upsellTitle: 'Converting many invoices?',
  upsellText: 'The batch converter turns your PDFs or a spreadsheet into valid Factur-X, ZUGFeRD or XRechnung files.',
  upsellCta: 'See the converter',
  emailTitle: 'New tools, about once a month',
  emailText: 'Email me ESOTE news about new tools, about once a month. We send a confirmation first; unsubscribe with one click any time. Your invoice is never sent.',
  emailLabel: 'Email address',
  emailOptIn: 'Also tell me when a new tool comes out (about once a month)',
  emailSend: 'Keep me posted',
  emailSent: 'Almost done: please confirm with the link we just emailed you.',
  emailFailed: 'That didn’t work right now. Please try again later.',
  emailChecking: 'One moment: checking that you’re not a robot…',
  emailNoToken: 'The robot check didn’t finish. Please complete the box above, then send again.',
  privacyFoot: 'This check explains why invoices get rejected. It is not tax or legal advice, and it does not send invoices anywhere.',
  codeLink: 'Read the checker’s code on GitHub',
  licencesLink: 'Licences and notices',
  enNotice: 'This tool applies EN 16931-1:2017+A1:2019. Rules: CEN validation artefacts 1.3.17 (EUPL-1.2), KoSIT XRechnung Schematron 2.6.0, Factur-X 1.10 / ZUGFeRD 2.6, French BR-FR rules 1.4.0.04 by FNFE-MPE (Apache-2.0). ZUGFeRD, Factur-X, XRechnung and Peppol are names of their owners; we are not affiliated with or certified by them.',
  nav: { tools: 'Tools', pricing: 'Pricing', signIn: 'Sign in' },
  language: 'Language',
  evidence: 'The invoice says {found}; from its other amounts it should be {expected}.',
  skip: 'Skip to content',
  mainNav: 'Main',
  home: 'ESOTE home',
  emailPlaceholder: 'name@company.com',
  cancel: 'Cancel',
  timedOut: 'This file took too long to check, so we stopped. It may be unusually large or complex. Nothing was sent anywhere.',
  sampleFailed: 'The sample couldn’t be loaded. Check your connection and try again.',
};

export type Strings = typeof en;

const de: Strings = {
  htmlTitle: 'Kostenloser E-Rechnungs-Prüfer: XRechnung, ZUGFeRD, Factur-X | ESOTE',
  eyebrow: 'E-Rechnung prüfen · Kostenlos',
  h1: 'E-Rechnung prüfen, bevor Sie sie versenden.',
  lead: 'Legen Sie eine PDF- oder XML-Rechnung ab. Wir prüfen sie gegen die offiziellen deutschen und französischen Regeln und erklären jeden Fehler verständlich. Die Prüfung läuft in Ihrem Browser; die Datei verlässt Ihren Computer nicht.',
  dropTitle: 'Rechnung hier ablegen',
  dropOr: 'oder',
  choose: 'Datei auswählen',
  dropHint: 'PDF (ZUGFeRD, Factur-X, XRechnung) oder XML (XRechnung, UBL, CII). Bis 25 MB. Es wird nichts hochgeladen.',
  sampleValid: 'Korrektes Beispiel testen',
  sampleBroken: 'Beispiel mit Fehlern testen',
  checking: '{file} wird geprüft…',
  loadingRules: 'Offizielle Regeln werden geladen (nur beim ersten Mal)…',
  tooBig: 'Die Datei ist größer als 25 MB. E-Rechnungen sind meist viel kleiner; bitte prüfen Sie die Auswahl.',
  crashed: 'Bei der Prüfung ist ein Fehler aufgetreten. Es wurde nichts übertragen. Bitte versuchen Sie es erneut; falls es wieder passiert, schreiben Sie an contact@esote.io.',
  verdict: {
    valid: 'Diese E-Rechnung besteht die offiziellen Prüfungen.',
    'valid-with-warnings': 'Diese E-Rechnung besteht, mit {n} {n:Hinweis|Hinweisen}.',
    incomplete: 'Nicht vollständig geprüft: {n} {n:Regel konnte|Regeln konnten} für diese Datei nicht laufen. Die übrigen fanden keine Fehler.',
    unknownProfile: 'Profil nicht erkannt: Geprüft wurden nur die allgemeinen EN-16931-Regeln, und sie fanden keine Fehler.',
    invalid: 'Diese E-Rechnung würde abgelehnt: {n} Fehler.',
    'no-invoice-data': 'Diese Datei ist noch keine E-Rechnung.',
  },
  summaryFile: 'Geprüft: {file}.',
  invoiceLine: 'Rechnung {number} vom {date} von {seller} an {buyer}, Gesamtbetrag {total}.',
  checkedAt: 'Geprüft am {when}',
  pageOf: 'Seite {n} von {total}',
  backLink: 'Weitere Rechnungen prüfen: checker.esote.io',
  summaryLocal: 'Die Prüfung lief in Ihrem Browser; die Datei hat Ihren Computer nicht verlassen.',
  formatFound: 'Erkanntes Format',
  checkedAgainst: 'Geprüft gegen',
  result: 'Ergebnis',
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
  upsellEyebrow: 'Ab 9 €/Monat · 14 Tage testen, ohne Karte',
  upsellTitle: 'Viele Rechnungen umzustellen?',
  upsellText: 'Der Stapel-Konverter macht aus PDFs oder einer Tabelle gültige ZUGFeRD-, Factur-X- oder XRechnung-Dateien.',
  upsellCta: 'Zum Konverter',
  emailTitle: 'Neue Werkzeuge, etwa einmal im Monat',
  emailText: 'Schicken Sie mir etwa einmal im Monat ESOTE-Neuigkeiten über neue Werkzeuge. Zuerst kommt eine Bestätigungsmail; abmelden jederzeit mit einem Klick. Ihre Rechnung wird nie gesendet.',
  emailLabel: 'E-Mail-Adresse',
  emailOptIn: 'Auch über neue Tools informieren (etwa einmal im Monat)',
  emailSend: 'Auf dem Laufenden halten',
  emailSent: 'Fast geschafft: Bitte bestätigen Sie über den Link in der E-Mail, die wir gerade gesendet haben.',
  emailFailed: 'Das hat gerade nicht geklappt. Bitte versuchen Sie es später erneut.',
  emailChecking: 'Einen Moment: Wir prüfen, dass Sie kein Roboter sind …',
  emailNoToken: 'Die Roboter-Prüfung ist nicht fertig. Bitte schließen Sie das Feld oben ab und senden Sie erneut.',
  privacyFoot: 'Diese Prüfung erklärt Ablehnungsgründe. Sie ist keine Steuer- oder Rechtsberatung und versendet keine Rechnungen.',
  codeLink: 'Quellcode auf GitHub',
  licencesLink: 'Lizenzen und Hinweise',
  enNotice: 'Dieses Werkzeug wendet EN 16931-1:2017+A1:2019 an. Regeln: CEN-Validierungsartefakte 1.3.17 (EUPL-1.2), KoSIT-XRechnung-Schematron 2.6.0, Factur-X 1.10 / ZUGFeRD 2.6, französische BR-FR-Regeln 1.4.0.04 von FNFE-MPE (Apache-2.0). ZUGFeRD, Factur-X, XRechnung und Peppol sind Namen ihrer Inhaber; wir sind mit ihnen nicht verbunden und nicht von ihnen zertifiziert.',
  nav: { tools: 'Tools', pricing: 'Preise', signIn: 'Anmelden' },
  language: 'Sprache',
  evidence: 'Die Rechnung nennt {found}; aus den übrigen Beträgen ergibt sich {expected}.',
  skip: 'Zum Inhalt springen',
  mainNav: 'Hauptmenü',
  home: 'ESOTE Startseite',
  emailPlaceholder: 'name@firma.de',
  cancel: 'Abbrechen',
  timedOut: 'Die Prüfung dieser Datei dauerte zu lange und wurde abgebrochen. Sie ist vermutlich ungewöhnlich groß oder komplex. Es wurde nichts gesendet.',
  sampleFailed: 'Das Beispiel konnte nicht geladen werden. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.',
};

const fr: Strings = {
  htmlTitle: 'Vérificateur gratuit de factures électroniques : Factur-X, UBL, CII | ESOTE',
  eyebrow: 'Vérifier une facture électronique · Gratuit',
  h1: 'Vérifiez une facture électronique avant de l’envoyer.',
  lead: 'Déposez une facture PDF ou XML. Nous la vérifions selon les règles officielles françaises et allemandes et expliquons chaque problème simplement. La vérification se fait dans votre navigateur : le fichier ne quitte pas votre ordinateur.',
  dropTitle: 'Déposez une facture ici',
  dropOr: 'ou',
  choose: 'Choisir un fichier',
  dropHint: 'PDF (Factur-X, ZUGFeRD, XRechnung) ou XML (UBL, CII, XRechnung). Jusqu’à 25 Mo. Rien n’est envoyé.',
  sampleValid: 'Essayer un exemple correct',
  sampleBroken: 'Essayer un exemple avec erreurs',
  checking: 'Vérification de {file}…',
  loadingRules: 'Chargement des règles officielles (première fois seulement)…',
  tooBig: 'Le fichier dépasse 25 Mo. Les factures électroniques sont bien plus petites ; vérifiez votre choix.',
  crashed: 'Une erreur est survenue pendant la vérification. Rien n’a été envoyé. Réessayez ; si cela se reproduit, écrivez à contact@esote.io.',
  verdict: {
    valid: 'Cette facture électronique passe les contrôles officiels.',
    'valid-with-warnings': 'Cette facture passe, avec {n} {n:avertissement|avertissements}.',
    incomplete: 'Vérification incomplète : {n} {n:règle n’a|règles n’ont} pas pu s’exécuter sur ce fichier. Les autres n’ont trouvé aucune erreur.',
    unknownProfile: 'Profil non reconnu : seules les règles générales EN 16931 ont été vérifiées, sans erreur.',
    invalid: 'Cette facture serait rejetée : {n} {n:problème|problèmes}.',
    'no-invoice-data': 'Ce fichier n’est pas encore une facture électronique.',
  },
  summaryFile: 'Fichier vérifié : {file}.',
  invoiceLine: 'Facture {number} du {date}, de {seller} à {buyer}, total {total}.',
  checkedAt: 'Vérifié le {when}',
  pageOf: 'Page {n} sur {total}',
  backLink: 'Vérifiez d’autres factures sur checker.esote.io',
  summaryLocal: 'La vérification s’est faite dans votre navigateur ; le fichier n’a pas quitté votre ordinateur.',
  formatFound: 'Format détecté',
  checkedAgainst: 'Vérifié selon',
  result: 'Résultat',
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
  upsellEyebrow: 'À partir de 9 €/mois · Essai 14 jours sans carte',
  upsellTitle: 'Beaucoup de factures à convertir ?',
  upsellText: 'Le convertisseur par lots transforme vos PDF ou un tableur en fichiers Factur-X valides.',
  upsellCta: 'Voir le convertisseur',
  emailTitle: 'Nouveaux outils, environ une fois par mois',
  emailText: 'Envoyez-moi environ une fois par mois les nouveautés ESOTE sur les nouveaux outils. Un e-mail de confirmation d’abord ; désinscription en un clic à tout moment. Votre facture n’est jamais envoyée.',
  emailLabel: 'Adresse e-mail',
  emailOptIn: 'Me prévenir aussi des nouveaux outils (environ une fois par mois)',
  emailSend: 'Me tenir informé',
  emailSent: 'Presque fini : confirmez avec le lien que nous venons de vous envoyer.',
  emailFailed: 'Cela n’a pas fonctionné. Réessayez plus tard.',
  emailChecking: 'Un instant : nous vérifions que vous n’êtes pas un robot…',
  emailNoToken: 'La vérification anti-robot n’est pas terminée. Complétez la case ci-dessus, puis renvoyez.',
  privacyFoot: 'Ce contrôle explique les motifs de rejet. Ce n’est pas un conseil fiscal ou juridique, et aucune facture n’est transmise.',
  codeLink: 'Code source sur GitHub',
  licencesLink: 'Licences et mentions',
  enNotice: 'Cet outil applique la norme EN 16931-1:2017+A1:2019. Règles : artefacts de validation CEN 1.3.17 (EUPL-1.2), Schematron KoSIT XRechnung 2.6.0, Factur-X 1.10 / ZUGFeRD 2.6, règles françaises BR-FR 1.4.0.04 de la FNFE-MPE (Apache-2.0). ZUGFeRD, Factur-X, XRechnung et Peppol appartiennent à leurs titulaires ; nous ne sommes ni affiliés ni certifiés par eux.',
  nav: { tools: 'Outils', pricing: 'Tarifs', signIn: 'Connexion' },
  language: 'Langue',
  evidence: 'La facture indique {found} ; d’après ses autres montants, ce devrait être {expected}.',
  skip: 'Aller au contenu',
  mainNav: 'Menu principal',
  home: 'Accueil ESOTE',
  emailPlaceholder: 'nom@entreprise.fr',
  cancel: 'Annuler',
  timedOut: 'La vérification de ce fichier a pris trop de temps et a été arrêtée. Il est sans doute très gros ou complexe. Rien n’a été envoyé.',
  sampleFailed: 'L’exemple n’a pas pu être chargé. Vérifiez votre connexion et réessayez.',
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

/** Formats an exact decimal string as money in the given language, without float rounding. */
export function amount(value: string, currency: string | null, lang: string): string {
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(value);
  if (!m) return value;
  const intPart = new Intl.NumberFormat(lang).format(BigInt(m[2]!));
  const dec = new Intl.NumberFormat(lang, { minimumFractionDigits: 1 }).format(1.5).charAt(1);
  const text = `${m[1]}${intPart}${m[3] ? dec + m[3] : ''}`;
  return currency ? `${text} ${currency}` : text;
}

/** One sentence identifying the invoice, or '' if too little could be read. */
export function invoiceLine(t: { invoiceLine: string }, s: { number: string | null; issueDate: string | null; seller: string | null; buyer: string | null; total: string | null; currency: string | null } | null, lang: string): string {
  if (!s || !s.number) return '';
  const date = s.issueDate && /^\d{4}-\d{2}-\d{2}$/.test(s.issueDate) ? new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${s.issueDate}T00:00:00Z`)) : (s.issueDate ?? '?');
  return fmt(t.invoiceLine, { number: s.number, date, seller: s.seller ?? '?', buyer: s.buyer ?? '?', total: s.total ? amount(s.total, s.currency, lang) : '?' });
}
