import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-sans/700.css';
import '@fontsource/ibm-plex-mono/400.css';
import './style.css';
import './ui/theme.css';
import './ui/scene.css';
import { mountScenes } from './ui/scene.js';
import { explain } from '@esote/einvoice-core/explain';
import type { Issue, Lang, Report } from '@esote/einvoice-core/types';
import { STRINGS, LANGS, pickLang, fmt, amount, invoiceLine } from './i18n';

mountScenes();
const buildReportPdf = async (r: Report, l: Lang) => (await import('./report-pdf')).buildReportPdf(r, l);

const MAX_BYTES = 25 * 1024 * 1024;
const API_BASE: string | undefined = import.meta.env.VITE_API_BASE;
/** Cloudflare Turnstile site key (public), widget "ESOTE forms". The API checks the token for every sign-up. */
const TURNSTILE_SITEKEY: string = import.meta.env.VITE_TURNSTILE_SITEKEY ?? '0x4AAAAAAG_aCP1cH3EQGc_-';

type Turnstile = { render: (el: HTMLElement, o: Record<string, unknown>) => string; getResponse: (id?: string) => string | undefined; reset: (id?: string) => void };
let turnstileId: string | undefined;
/** Loads the Turnstile widget only once someone starts on the form, so a plain check loads nothing from Cloudflare. */
function loadTurnstile(): void {
  if (document.querySelector('script[data-turnstile]')) return;
  (window as unknown as { onTurnstileLoad: () => void }).onTurnstileLoad = () => {
    const ts = (window as unknown as { turnstile: Turnstile }).turnstile;
    turnstileId = ts.render(document.getElementById('turnstile')!, { sitekey: TURNSTILE_SITEKEY, size: 'flexible', language: lang });
  };
  const s = document.createElement('script');
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTurnstileLoad&render=explicit';
  s.async = true;
  s.dataset.turnstile = '1';
  document.head.append(s);
}
const PREVIEW_LIMIT = 8;

let lang: Lang = pickLang();
let t = STRINGS[lang];
let lastReport: Report | null = null;

/** A check that runs longer than this is stopped; normal invoices take a few seconds. */
const CHECK_TIMEOUT_MS = 60_000;

class CheckStopped extends Error {
  constructor(public readonly reason: 'timeout' | 'cancel' | 'crash') {
    super(reason);
  }
}

let worker: Worker;
let nextId = 1;
const pending = new Map<number, { resolve: (r: Report) => void; reject: (e: Error) => void }>();

function startWorker(): void {
  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (e: MessageEvent<{ id: number; report?: Report; error?: string }>) => {
    const p = pending.get(e.data.id);
    if (!p) return;
    pending.delete(e.data.id);
    if (e.data.report) p.resolve(e.data.report);
    else p.reject(new Error(e.data.error ?? 'unknown error'));
  };
  // Out of memory, a wasm abort or a failed chunk load: fail every open check and start fresh.
  worker.onerror = (e) => {
    e.preventDefault();
    stopWorker('crash');
  };
  worker.onmessageerror = () => stopWorker('crash');
}

/** Kills the worker (the only way to stop a running check) and rejects what was waiting. */
function stopWorker(reason: CheckStopped['reason']): void {
  worker.terminate();
  for (const p of pending.values()) p.reject(new CheckStopped(reason));
  pending.clear();
  startWorker();
}

function runCheck(name: string, bytes: ArrayBuffer): Promise<Report> {
  const id = nextId++;
  return new Promise<Report>((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker.postMessage({ id, name, bytes, rulesBase: new URL('rules/', document.baseURI).href }, [bytes]);
  });
}

startWorker();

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
  const lookup = (key: string) => (t as unknown as Record<string, unknown>)[key];
  for (const el of document.querySelectorAll<HTMLElement>('[data-t-aria]')) {
    const v = lookup(el.dataset.tAria!);
    if (typeof v === 'string') el.setAttribute('aria-label', v);
  }
  for (const el of document.querySelectorAll<HTMLInputElement>('[data-t-ph]')) {
    const v = lookup(el.dataset.tPh!);
    if (typeof v === 'string') el.placeholder = v;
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


/** Files that aren't invoices at all are shown as a short error on the start screen. */
const START_SCREEN_ERRORS = new Set(['FILE-EMPTY', 'FILE-TYPE']);

function startError(msg: string): void {
  show('start');
  $('#start-error').textContent = msg;
  $<HTMLButtonElement>('#choose-btn').focus();
}

async function handleFile(name: string, bytes: ArrayBuffer): Promise<void> {
  $('#start-error').textContent = '';
  if (bytes.byteLength > MAX_BYTES) return startError(t.tooBig);
  show('busy');
  $('#busy-text').textContent = fmt(t.checking, { file: name });
  $('#busy-text').focus();
  const slow = setTimeout(() => ($('#busy-sub').textContent = t.loadingRules), 600);
  const timeout = setTimeout(() => stopWorker('timeout'), CHECK_TIMEOUT_MS);
  try {
    const report = await runCheck(name, bytes);
    const first = report.issues[0];
    if (report.verdict === 'no-invoice-data' && report.issues.length === 1 && first && START_SCREEN_ERRORS.has(first.id)) {
      const x = explain(first, lang);
      return startError(`${x.title}. ${x.plain} ${x.fix}`);
    }
    lastReport = report;
    renderReport(report);
    show('result');
    $<HTMLHeadingElement>('#result-h1').focus();
  } catch (e) {
    if (e instanceof CheckStopped && e.reason === 'cancel') {
      show('start');
      $<HTMLButtonElement>('#choose-btn').focus();
      return;
    }
    console.error(e);
    startError(e instanceof CheckStopped && e.reason === 'timeout' ? t.timedOut : t.crashed);
  } finally {
    clearTimeout(slow);
    clearTimeout(timeout);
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
  // Official rule texts stay in their source language: German for XRechnung (BR-DE), English otherwise.
  if (x.official) details.append(h('p', { lang: issue.ruleSet?.startsWith('xr-') || issue.id.startsWith('BR-DE') ? 'de' : 'en' }, x.official));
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
      issue.evidence ? h('p', { class: 'issue-evidence' }, fmt(t.evidence, { found: amount(issue.evidence.found, issue.evidence.currency, lang), expected: amount(issue.evidence.expected, issue.evidence.currency, lang) })) : null,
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
  // Rules that couldn't run never read as a pass (audit 2026-12-26 low).
  const incomplete = r.verdict === 'valid-with-warnings' && r.skippedRules.length > 0;
  h1.textContent = incomplete ? fmt(t.verdict.incomplete, { n: r.skippedRules.length }) : fmt(t.verdict[r.verdict], { n: r.verdict === 'invalid' ? nErr : warnings.length });
  $('#result').dataset.verdict = r.verdict;
  $('#result-lead').textContent = [fmt(t.summaryFile, { file: r.fileName }), invoiceLine(t, r.summary, lang), t.summaryLocal].filter(Boolean).join(' ');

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
  $('#upsell').hidden = r.verdict === 'no-invoice-data' && r.fileType !== 'pdf';
  if (r.fileType === 'pdf' && r.verdict !== 'no-invoice-data' && !r.issues.some((i) => i.id.startsWith('FILE-PDF-'))) list.append(h('p', { class: 'note' }, t.pdfaNote));

}

function fact(label: string, value: string, title?: string, tone?: string): HTMLElement {
  return h('div', { class: 'fact' }, h('div', { class: 'fact-label mono' }, label), h('div', { class: `fact-value ${tone ? `tone-${tone}` : ''}`, ...(title ? { title } : {}) }, value));
}

// ---------- wiring ----------
function readAndCheck(file: File): void {
  $('#start-error').textContent = '';
  if (file.size > MAX_BYTES) return startError(t.tooBig);
  file
    .arrayBuffer()
    .then((buf) => handleFile(file.name, buf))
    .catch((e) => {
      console.error(e);
      startError(t.crashed);
    });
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
      try {
        const res = await fetch(new URL(`samples/${name}`, document.baseURI));
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await handleFile(name, await res.arrayBuffer());
      } catch (e) {
        console.error(e);
        startError(t.sampleFailed);
      }
    });
  }

  $('#again').addEventListener('click', () => {
    lastReport = null;
    show('start');
    $<HTMLButtonElement>('#choose-btn').focus();
  });
  $('#choose-btn').addEventListener('click', () => input.click());
  $('#cancel').addEventListener('click', () => stopWorker('cancel'));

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
  emailForm.addEventListener('focusin', loadTurnstile);
  let sending = false;
  emailForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    // A token works once: a second press while one send is running would only be refused.
    if (!API_BASE || sending) return;
    sending = true;
    try {
      await sendSignUp();
    } finally {
      sending = false;
    }
  });
  async function sendSignUp(): Promise<void> {
    const status = $('#email-status');
    const email = String(new FormData(emailForm).get('email') ?? '');
    loadTurnstile();
    // The check can still be running when someone presses Send: wait for its token (up to 15 s).
    let turnstileToken = '';
    for (let i = 0; i < 60 && !turnstileToken; i++) {
      turnstileToken = (window as unknown as { turnstile?: Turnstile }).turnstile?.getResponse(turnstileId) ?? '';
      if (!turnstileToken) {
        status.textContent = t.emailChecking;
        await new Promise((r) => setTimeout(r, 250));
      }
    }
    if (!turnstileToken) {
      status.textContent = t.emailNoToken;
      return;
    }
    const ts = (window as unknown as { turnstile?: Turnstile }).turnstile;
    try {
      // Only the address and language are sent: never the invoice or the report.
      const res = await fetch(`${API_BASE}/v1/newsletter/subscribe`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, lang, turnstileToken }),
      });
      status.textContent = res.ok ? t.emailSent : t.emailFailed;
    } catch {
      status.textContent = t.emailFailed;
    }
    // A token works once: a retry needs a fresh one.
    ts?.reset(turnstileId);
  }

  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-lang]')) b.addEventListener('click', () => setLang(b.dataset.lang as Lang));
  void LANGS;
}

setup();
