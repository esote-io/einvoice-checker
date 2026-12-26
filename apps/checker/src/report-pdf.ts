/** Builds a printable PDF of the check result, in the browser. */
import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFPage } from '@cantoo/pdf-lib';
import { explain } from '@esote/einvoice-core/explain';
import type { Lang, Report } from '@esote/einvoice-core/types';
import { STRINGS, fmt, amount, invoiceLine } from './i18n';

const INK = rgb(0.086, 0.094, 0.102);
const MARK = rgb(0xe8 / 255, 0x59 / 255, 0x0c / 255);
const MUTED = rgb(0.353, 0.373, 0.4);
const RED = rgb(0.706, 0.137, 0.094);
const AMBER = rgb(0.71, 0.33, 0.04);
const GREEN = rgb(0.1, 0.45, 0.24);

/** Standard PDF fonts only cover WinAnsi; replace what they can't draw. */
function safe(s: string, font: PDFFont): string {
  const mapped = s
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u03A3/g, 'Sum of')
    .replace(/\u00D7/g, 'x')
    .replace(/[\u00A0\u202F]/g, ' ');
  let out = '';
  for (const ch of mapped) {
    try {
      font.encodeText(ch);
      out += ch;
    } catch {
      out += '?';
    }
  }
  return out;
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      const tryLine = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(tryLine, size) <= width) line = tryLine;
      else {
        if (line) lines.push(line);
        // hard-break very long tokens (paths)
        let w = word;
        while (font.widthOfTextAtSize(w, size) > width) {
          let k = w.length;
          while (k > 1 && font.widthOfTextAtSize(w.slice(0, k), size) > width) k--;
          lines.push(w.slice(0, k));
          w = w.slice(k);
        }
        line = w;
      }
    }
    lines.push(line);
  }
  return lines;
}

export async function buildReportPdf(r: Report, lang: Lang): Promise<Uint8Array> {
  const t = STRINGS[lang];
  const doc = await PDFDocument.create();
  doc.setTitle(`${t.downloadReport.replace(/\s*\(PDF\)$/, '')}: ${r.fileName}`);
  doc.setProducer('ESOTE e-invoice checker');
  doc.setCreator('ESOTE');
  doc.setLanguage(lang);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const mono = await doc.embedFont(StandardFonts.Courier);

  const W = 595.28,
    H = 841.89,
    M = 50,
    CW = W - 2 * M;
  let page: PDFPage = doc.addPage([W, H]);
  let y = H - M;
  const newPageIfNeeded = (need: number) => {
    if (y - need < M) {
      page = doc.addPage([W, H]);
      y = H - M;
    }
  };
  const text = (s: string, font: PDFFont, size: number, color = INK, indent = 0, gap = 4) => {
    for (const line of wrap(safe(s, font), font, size, CW - indent)) {
      newPageIfNeeded(size + gap);
      page.drawText(line, { x: M + indent, y: y - size, size, font, color });
      y -= size + gap;
    }
  };

  // Wordmark: the bar over the last E rises 35° to the right, as on esote.io.
  {
    const size = 14;
    const base = y - size;
    page.drawText('ESOTE', { x: M, y: base, size, font: bold, color: INK });
    const eX = M + bold.widthOfTextAtSize('ESOT', size);
    page.drawRectangle({ x: eX + 0.18 * size, y: base + 0.8 * size, width: 0.36 * size, height: 0.14 * size, color: MARK, rotate: degrees(35) });
    y -= size + 4 + 6;
  }
  const nErr = r.issues.filter((i) => i.severity === 'error').length;
  const nWarn = r.issues.filter((i) => i.severity === 'warning').length;
  const tone = r.verdict === 'invalid' || r.verdict === 'no-invoice-data' ? RED : r.verdict === 'valid-with-warnings' ? AMBER : GREEN;
  const incomplete = r.verdict === 'valid-with-warnings' && r.skippedRules.length > 0;
  text(incomplete ? fmt(t.verdict.incomplete, { n: r.skippedRules.length }) : fmt(t.verdict[r.verdict], { n: r.verdict === 'invalid' ? nErr : nWarn }), bold, 18, tone, 0, 6);
  const when = new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date());
  text(`${fmt(t.summaryFile, { file: r.fileName })}  ${fmt(t.checkedAt, { when })}`.replace(/[\u00a0\u202f]/g, ' '), regular, 10, MUTED);
  const inv = invoiceLine(t, r.summary, lang);
  if (inv) text(inv.replace(/[\u00a0\u202f]/g, ' '), regular, 10, INK);
  y -= 8;
  text(`${t.formatFound}: ${r.profile?.name ?? (r.fileType === 'pdf' ? t.plainPdf : '-')}`, regular, 10);
  text(`${t.rulesUsed}: ${r.checkedWith.join('; ') || '-'}`, regular, 10);
  y -= 10;

  let n = 1;
  for (const [title, sev] of [
    [t.errorsHeading, 'error'],
    [t.warningsHeading, 'warning'],
    [t.infoHeading, 'info'],
  ] as const) {
    const group = r.issues.filter((i) => i.severity === sev);
    if (!group.length) continue;
    newPageIfNeeded(40);
    text(title, bold, 13, INK, 0, 8);
    for (const issue of group) {
      const x = explain(issue, lang);
      newPageIfNeeded(60);
      text(`${String(n++).padStart(2, '0')}  ${x.title}   [${x.code}]`, bold, 11, INK, 0, 4);
      if (x.plain && x.plain !== x.official) text(x.plain, regular, 10, INK, 22);
      if (issue.evidence) {
        const ev = issue.evidence;
        const line = fmt(t.evidence, { found: amount(ev.found, ev.currency, lang), expected: amount(ev.expected, ev.currency, lang) });
        text(line.replace(/[\u00a0\u202f]/g, ' '), bold, 10, INK, 22);
      }
      text(`${t.howToFix} ${x.fix}`, regular, 10, INK, 22);
      if (x.official) text(`${t.officialRule}: ${x.official}`, regular, 8.5, MUTED, 22);
      if (issue.location) text(issue.location, mono, 7.5, MUTED, 22);
      y -= 8;
    }
  }
  y -= 10;
  text(t.privacyFoot, regular, 8.5, MUTED);
  text(t.enNotice, regular, 8.5, MUTED);
  text(t.backLink, regular, 8.5, MUTED);
  // Page numbers, once the page count is known.
  const pages = doc.getPages();
  pages.forEach((p, k) => {
    const label = fmt(t.pageOf, { n: k + 1, total: pages.length });
    p.drawText(label, { x: p.getWidth() - M - regular.widthOfTextAtSize(label, 8), y: 24, size: 8, font: regular, color: MUTED });
  });
  return doc.save();
}
