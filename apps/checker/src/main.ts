import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import './style.css';
import { explain } from '@esote/einvoice-core/explain';
import type { Issue, Lang, Report } from '@esote/einvoice-core/types';
import { STRINGS, LANGS, pickLang, fmt } from './i18n';
const buildReportPdf = async (r: Report, l: Lang) => (await import('./report-pdf')).buildReportPdf(r, l);

const MAX_BYTES = 25 * 1024 * 1024;
const API_BASE: string | undefined = import.meta.env.VITE_API_BASE;
const PREVIEW_LIMIT = 8;

let lang: Lang = pickLang();
let t = STRINGS[lang];
let lastReport: Report | null = null;

const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
let nextId = 1;
const pending = new Map<number, { resolve: (r: Report) => void; reject: (e: Error) => void }>();
worker.onmessage = (e: MessageEvent<{ id: number; report?: Report; error?: string }>) => {
  const p = pending.get(e.data.id);
  if (!p) return;
  pending.delete(e.data.id);
  if (e.data.report) p.resolve(e.data.report);
  else p.reject(new Error(e.data.error ?? 'unknown error'));
};

function runCheck(name: string, bytes: ArrayBuffer): Promise<Report> {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker.postMessage({ id, name, bytes, rulesBase: new URL('rules/', document.baseURI).href }, [bytes]);
  });
}

// ---------- tiny DOM helper: text is always set with textContent ----------
type Child = Node | string | null | undefined | false;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  for (const c of children) if (c) el.append(typeof c === 'string' ? document.createTextNode(c) : c);
  return el;
}

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;

// ---------- static text ----------
function applyStaticText(): void {
  document.documentElement.lang = lang;
  document.title = t.htmlTitle;
  for (const el of document.querySelectorAll<HTMLElement>('[data-t]')) {
    const path = el.dataset.t!.split('.');
    let v: unknown = t;
    for (const p of path) v = (v as Record<string, unknown>)[p];
    if (typeof v === 'string') el.textContent = v;
  }
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-lang]')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
}

function setLang(l: Lang): void {
  lang = l;
  t = STRINGS[l];
  localStorage.setItem('esote-lang', l);
  applyStaticText();
  if (lastReport) renderReport(lastReport);
}

// ---------- states ----------
function show(state: 'start' | 'busy' | 'result'): void {
  $('#start').hidden = state !== 'start';
  $('#busy').hidden = state !== 'busy';
  $('#result').hidden = state !== 'result';
}

function announce(msg: string): void {
  $('#live').textContent = msg;
}

async function handleFile(name: string, bytes: ArrayBuffer): Promise<void> {
  $('#start-error').textContent = '';
  if (bytes.byteLength > MAX_BYTES) {
    $('#start-error').textContent = t.tooBig;
    return;
  }
  show('busy');
  $('#busy-text').textContent = fmt(t.checking, { file: name });
  announce(fmt(t.checking, { file: name }));
  const slow = setTimeout(() => ($('#busy-sub').textContent = t.loadingRules), 600);
  try {
    const report = await runCheck(name, bytes);
    lastReport = report;
    renderReport(report);
    show('result');
    $<HTMLHeadingElement>('#result-h1').focus();
  } catch (e) {
    console.error(e);
    show('start');
    $('#start-error').textContent = t.crashed;
  } finally {
    clearTimeout(slow);
    $('#busy-sub').textContent = '';
  }
}

// ---------- result rendering ----------
function severityCount(r: Report, s: Issue['severity']): number {
  return r.issues.filter((i) => i.severity === s).length;
}

function issueItem(issue: Issue, n: number): HTMLLIElement {
  const x = explain(issue, lang);
  const details = h('details', { class: 'official' }, h('summary', {}, t.officialRule));
  if (x.official) details.append(h('p', {}, x.official));
  if (issue.location) details.append(h('p', { class: 'mono small' }, `${t.where}: `, h('code', {}, issue.location)));
  return h(
    'li',
    { class: `issue sev-${issue.severity}` },
    h('span', { class: 'issue-num mono', 'aria-hidden': 'true' }, String(n).padStart(2, '0')),
    h(
      'div',
      { class: 'issue-body' },
      h('div', { class: 'issue-head' }, h('h3', { class: 'issue-title' }, x.title), h('span', { class: 'mono small muted' }, x.code)),
      x.plain && x.plain !== x.official ? h('p', { class: 'issue-plain' }, x.plain) : null,
      h('p', { class: 'issue-fix' }, h('strong', {}, `${t.howToFix} `), x.fix),
      x.official || issue.location ? details : null,
    ),
  );
}

function issueSection(title: string, issues: Issue[], start: number): HTMLElement | null {
  if (!issues.length) return null;
  const list = h('ol', { class: 'issues' });
  issues.slice(0, PREVIEW_LIMIT).forEach((i, k) => list.append(issueItem(i, start + k)));
  const section = h('section', { class: 'issue-section' }, h('h2', {}, title), list);
  if (issues.length > PREVIEW_LIMIT) {
    const more = h('button', { type: 'button', class: 'btn-secondary' }, fmt(t.showMore, { n: issues.length - PREVIEW_LIMIT }));
    more.addEventListener('click', () => {
      issues.slice(PREVIEW_LIMIT).forEach((i, k) => list.append(issueItem(i, start + PREVIEW_LIMIT + k)));
      more.remove();
      (list.children[PREVIEW_LIMIT] as HTMLElement | undefined)?.querySelector('h3')?.setAttribute('tabindex', '-1');
      (list.children[PREVIEW_LIMIT] as HTMLElement | undefined)?.querySelector<HTMLElement>('h3')?.focus();
    });
    section.append(more);
  }
  return section;
}

function renderReport(r: Report): void {
  const errors = r.issues.filter((i) => i.severity === 'error');
  const warnings = r.issues.filter((i) => i.severity === 'warning');
  const infos = r.issues.filter((i) => i.severity === 'info');
  const nErr = errors.length;

  const h1 = $('#result-h1');
  h1.textContent = fmt(t.verdict[r.verdict], { n: r.verdict === 'invalid' ? nErr : warnings.length });
  $('#result').dataset.verdict = r.verdict;
  $('#result-lead').textContent = `${fmt(t.summaryFile, { file: r.fileName })} ${t.summaryLocal}`;

  const format = r.profile?.name ?? (r.fileType === 'pdf' ? t.plainPdf : '—');
  const against = r.profile ? r.checkedWith.join(' · ') : '—';
  const resultText = nErr ? fmt(t.problems, { n: nErr }) : warnings.length ? fmt(t.warnings, { n: warnings.length }) : t.passes;
  const facts = $('#facts');
  facts.replaceChildren(
    fact(t.formatFound, format),
    fact(t.checkedAgainst, r.profile ? (r.profile.ruleSets.length > 1 ? `${r.profile.name.split(' (')[0]}, EN 16931` : r.profile.name) : '—', against),
    fact(t.result, resultText, undefined, nErr ? 'bad' : warnings.length ? 'warn' : 'good'),
  );

  const list = $('#issues');
  list.replaceChildren();
  let n = 1;
  for (const [title, group] of [
    [t.errorsHeading, errors],
    [t.warningsHeading, warnings],
    [t.infoHeading, infos],
  ] as const) {
    const s = issueSection(title, group, n);
    if (s) list.append(s);
    n += group.length;
  }
  if (r.skippedRules.length) list.append(h('p', { class: 'note' }, fmt(t.skipped, { n: r.skippedRules.length })));
  if (r.fileType === 'pdf' && r.verdict !== 'no-invoice-data') list.append(h('p', { class: 'note' }, t.pdfaNote));

  announce(h1.textContent ?? '');
}

function fact(label: string, value: string, title?: string, tone?: string): HTMLElement {
  return h('div', { class: 'fact' }, h('div', { class: 'fact-label mono' }, label), h('div', { class: `fact-value ${tone ? `tone-${tone}` : ''}`, ...(title ? { title } : {}) }, value));
}

// ---------- wiring ----------
function readAndCheck(file: File): void {
  file.arrayBuffer().then((buf) => handleFile(file.name, buf));
}

function setup(): void {
  applyStaticText();
  show('start');

  const input = $<HTMLInputElement>('#file');
  input.addEventListener('change', () => {
    const f = input.files?.[0];
    if (f) readAndCheck(f);
    input.value = '';
  });

  const zone = $('#dropzone');
  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('drag');
  });
  zone.addEventListener('dragleave', () => zone.classList.remove('drag'));
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('drag');
    const f = e.dataTransfer?.files?.[0];
    if (f) readAndCheck(f);
  });
  // Dropping a file anywhere else must not navigate away from the page.
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => e.preventDefault());

  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-sample]')) {
    b.addEventListener('click', async () => {
      const name = b.dataset.sample!;
      const res = await fetch(new URL(`samples/${name}`, document.baseURI));
      handleFile(name, await res.arrayBuffer());
    });
  }

  $('#again').addEventListener('click', () => {
    lastReport = null;
    show('start');
    $<HTMLButtonElement>('#choose-btn').focus();
  });
  $('#choose-btn').addEventListener('click', () => input.click());

  $('#download').addEventListener('click', async () => {
    if (!lastReport) return;
    const bytes = await buildReportPdf(lastReport, lang);
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }));
    const a = h('a', { href: url, download: `e-invoice-check-${lastReport.fileName.replace(/\.[^.]+$/, '')}.pdf` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  });

  const emailForm = $<HTMLFormElement>('#email-form');
  if (!API_BASE) emailForm.hidden = true;
  emailForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!lastReport || !API_BASE) return;
    const status = $('#email-status');
    const data = new FormData(emailForm);
    try {
      const pdf = await buildReportPdf(lastReport, lang);
      const body = new FormData();
      body.set('email', String(data.get('email') ?? ''));
      body.set('optIn', data.get('optIn') ? '1' : '0');
      body.set('lang', lang);
      body.set('report', new Blob([pdf as BlobPart], { type: 'application/pdf' }), 'report.pdf');
      const res = await fetch(`${API_BASE}/v1/checker/email-report`, { method: 'POST', body });
      status.textContent = res.ok ? t.emailSent : t.emailFailed;
    } catch {
      status.textContent = t.emailFailed;
    }
  });

  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-lang]')) b.addEventListener('click', () => setLang(b.dataset.lang as Lang));
  void LANGS;
}

setup();
