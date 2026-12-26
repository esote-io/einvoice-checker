/**
 * Build-time compiler: turns an ISO Schematron file (queryBinding xslt2) into a
 * JSON rule set that the browser runtime evaluates with fontoxpath.
 *
 * Supported: <ns>, <let> (global, pattern and rule level), <pattern>, <rule>,
 * <assert>, <report>, <include>, <value-of>/<name> in messages, and simple
 * <xsl:function> definitions (xsl:param, xsl:variable, xsl:sequence).
 * Anything else makes compilation fail loudly so rules are never silently dropped.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { parseXmlDocument, type Element, type Node } from 'slimdom';
import type { CompiledRuleSet, CompiledRule, CompiledCheck, CompiledLet, MessagePart } from './types.js';

const SCH = 'http://purl.oclc.org/dsdl/schematron';
const XSL = 'http://www.w3.org/1999/XSL/Transform';

function elementChildren(el: Element): Element[] {
  return el.childNodes.filter((n): n is Element => n.nodeType === 1);
}

function loadIncluding(file: string): Element {
  const doc = parseXmlDocument(readFileSync(file, 'utf8'));
  const root = doc.documentElement!;
  expandIncludes(root, dirname(file));
  return root;
}

function expandIncludes(el: Element, base: string): void {
  for (const child of elementChildren(el)) {
    if (child.namespaceURI === SCH && child.localName === 'include') {
      const target = resolve(base, child.getAttribute('href')!);
      const included = loadIncluding(target);
      const imported = el.ownerDocument!.importNode(included, true) as Element;
      el.replaceChild(imported, child);
    } else {
      expandIncludes(child, base);
    }
  }
}

function messageParts(el: Element): MessagePart[] {
  const parts: MessagePart[] = [];
  const walk = (n: Node) => {
    for (const c of n.childNodes) {
      if (c.nodeType === 3 || c.nodeType === 4) parts.push({ text: (c as unknown as { data: string }).data });
      else if (c.nodeType === 1) {
        const e = c as Element;
        if (e.namespaceURI === SCH && e.localName === 'value-of') parts.push({ select: e.getAttribute('select')! });
        else if (e.namespaceURI === SCH && e.localName === 'name') parts.push({ select: `name(${e.getAttribute('path') ?? '.'})` });
        else walk(e); // emph, span, dir: keep text
      }
    }
  };
  walk(el);
  // collapse whitespace in literal text
  return parts.map((p) => ('text' in p ? { text: p.text.replace(/\s+/g, ' ') } : p));
}

function readLet(el: Element): CompiledLet {
  const value = el.getAttribute('value');
  if (value === null) throw new Error(`<let name="${el.getAttribute('name')}"> without @value is not supported`);
  return { name: el.getAttribute('name')!, value };
}

/** Translate a simple xsl:function into an XQuery function declaration. */
function compileFunction(el: Element): string {
  const name = el.getAttribute('name')!;
  const as = el.getAttribute('as');
  const isParam = (c: Element) => c.namespaceURI === XSL && c.localName === 'param';
  const kids = elementChildren(el);
  const params = kids.filter(isParam).map((c) => {
    const pas = c.getAttribute('as');
    return `$${c.getAttribute('name')}${pas ? ` as ${pas}` : ''}`;
  });
  const body = compileConstructor(kids.filter((c) => !isParam(c)), `xsl:function ${name}`);
  return unprefixLocals(el, `declare function ${name}(${params.join(', ')})${as ? ` as ${as}` : ''} { ${body} };`);
}

/**
 * fontoxpath can't bind a prefixed name in a let ("let $custom:codes := ..."), which the French
 * rules use inside their functions. Those names are local to the function, so rename them
 * ($custom:codes becomes $custom_codes) in its declaration.
 */
function unprefixLocals(fn: Element, code: string): string {
  const names = new Set<string>();
  const walk = (e: Element) => {
    for (const c of elementChildren(e)) {
      if (c.namespaceURI === XSL && (c.localName === 'variable' || c.localName === 'param')) {
        const n = c.getAttribute('name') ?? '';
        if (n.includes(':')) names.add(n);
      }
      walk(c);
    }
  };
  walk(fn);
  for (const n of names) {
    const escaped = n.replace(/[.\-]/g, (m) => `\\${m}`);
    code = code.replace(new RegExp(`\\$${escaped}(?![\\w.\\-])`, 'g'), `$${n.replace(':', '_')}`);
  }
  return code;
}

/**
 * Translate an XSLT sequence constructor (xsl:variable, xsl:sequence, xsl:choose)
 * into a single XQuery expression.
 */
function compileConstructor(children: Element[], where: string): string {
  const lets: string[] = [];
  const items: string[] = [];
  for (const c of children) {
    if (c.namespaceURI !== XSL) throw new Error(`Unsupported element in ${where}: ${c.nodeName}`);
    switch (c.localName) {
      case 'variable': {
        const vas = c.getAttribute('as');
        let value: string;
        if (c.hasAttribute('select')) value = c.getAttribute('select')!;
        else if (elementChildren(c).length) value = compileConstructor(elementChildren(c), where);
        else value = `'${(c.textContent ?? '').replace(/'/g, "''")}'`;
        lets.push(`let $${c.getAttribute('name')}${vas ? ` as ${vas}` : ''} := (${value})`);
        break;
      }
      case 'sequence':
        items.push(`(${c.getAttribute('select')})`);
        break;
      case 'choose': {
        const branches = elementChildren(c);
        let expr = '()';
        for (let i = branches.length - 1; i >= 0; i--) {
          const b = branches[i]!;
          const inner = compileConstructor(elementChildren(b), where);
          if (b.localName === 'otherwise') expr = inner;
          else if (b.localName === 'when') expr = `if (${b.getAttribute('test')}) then ${inner} else ${expr}`;
          else throw new Error(`Unsupported xsl:${b.localName} in xsl:choose (${where})`);
        }
        items.push(`(${expr})`);
        break;
      }
      default:
        throw new Error(`Unsupported xsl:${c.localName} in ${where}`);
    }
  }
  const body = items.length === 0 ? '()' : items.length === 1 ? items[0]! : `(${items.join(', ')})`;
  return lets.length ? `(${lets.join(' ')} return ${body})` : body;
}

export interface CompileOptions {
  /** Identifier shown in reports, e.g. "EN16931-CII 1.3.17". */
  id: string;
  /** Only compile patterns active in this phase (default: all patterns). */
  phase?: string;
}

export function compileSchematron(file: string, opts: CompileOptions): CompiledRuleSet {
  const root = loadIncluding(file);
  if (root.namespaceURI !== SCH || root.localName !== 'schema') throw new Error('Not a Schematron schema');
  const qb = root.getAttribute('queryBinding') ?? 'xslt';
  if (!/^xslt2?$|^xpath2$|^xslt3$/.test(qb)) throw new Error(`Unsupported queryBinding ${qb}`);

  const namespaces: Record<string, string> = {};
  const globalLets: CompiledLet[] = [];
  const functions: CompiledRuleSet['functions'] = [];
  const patterns: CompiledRuleSet['patterns'] = [];

  let activePatterns: Set<string> | null = null;
  if (opts.phase) {
    const phase = elementChildren(root).find((e) => e.localName === 'phase' && e.getAttribute('id') === opts.phase);
    if (!phase) throw new Error(`Phase ${opts.phase} not found`);
    activePatterns = new Set(elementChildren(phase).map((a) => a.getAttribute('pattern')!));
  }

  const visit = (el: Element) => {
    for (const c of elementChildren(el)) {
      if (c.namespaceURI === XSL && c.localName === 'function') {
        functions.push({ name: c.getAttribute('name')!, declaration: compileFunction(c) });
        continue;
      }
      if (c.namespaceURI !== SCH) continue;
      switch (c.localName) {
        case 'ns':
          namespaces[c.getAttribute('prefix')!] = c.getAttribute('uri')!;
          break;
        case 'let':
          globalLets.push(readLet(c));
          break;
        case 'pattern': {
          const pid = c.getAttribute('id') ?? `pattern-${patterns.length}`;
          // Pattern-level lets behave as globals in XSLT implementations (skeleton/SchXslt).
          for (const l of elementChildren(c).filter((e) => e.localName === 'let')) globalLets.push(readLet(l));
          if (c.hasAttribute('is-a') || c.getAttribute('abstract') === 'true') throw new Error(`Abstract pattern ${pid}: use the preprocessed file`);
          if (activePatterns && !activePatterns.has(pid)) break;
          const rules: CompiledRule[] = [];
          for (const r of elementChildren(c).filter((e) => e.localName === 'rule')) {
            if (r.getAttribute('abstract') === 'true') throw new Error('Abstract rules are not supported');
            const rule: CompiledRule = { context: r.getAttribute('context')!, lets: [], checks: [] };
            for (const a of elementChildren(r)) {
              if (a.localName === 'let') rule.lets.push(readLet(a));
              else if (a.localName === 'assert' || a.localName === 'report') {
                const check: CompiledCheck = {
                  kind: a.localName,
                  id: a.getAttribute('id') ?? '',
                  flag: a.getAttribute('flag') ?? a.getAttribute('role') ?? 'error',
                  test: a.getAttribute('test')!,
                  message: messageParts(a),
                };
                rule.checks.push(check);
              } else if (a.localName === 'extends') throw new Error('rule/extends not supported: use preprocessed file');
            }
            rules.push(rule);
          }
          patterns.push({ id: pid, rules });
          break;
        }
        case 'phase':
        case 'title':
        case 'p':
        case 'diagnostics':
          break;
        default:
          throw new Error(`Unsupported Schematron element <${c.localName}>`);
      }
    }
  };
  visit(root);
  // xmlns declarations on the schema element (used by xsl:function names, e.g. xr:, u:)
  for (const attr of root.attributes) {
    if (attr.prefix === 'xmlns' && !(attr.localName in namespaces) && attr.value !== SCH && attr.value !== XSL) {
      namespaces[attr.localName] = attr.value;
    }
  }
  // document('file.xml') lookups (Factur-X code lists): inline the files as resources
  // and refer to them through variables the runtime binds to parsed documents.
  const resources: Record<string, string> = {};
  const docVars = new Map<string, string>();
  const rewrite = (expr: string) =>
    expr.replace(/document\(\s*'([^']+)'\s*\)/g, (_m, href: string) => {
      if (!docVars.has(href)) {
        const v = `esote-doc-${docVars.size}`;
        docVars.set(href, v);
        resources[v] = readFileSync(resolve(dirname(file), href), 'utf8');
      }
      return `$${docVars.get(href)}`;
    });
  for (const l of globalLets) l.value = rewrite(l.value);
  for (const p of patterns)
    for (const r of p.rules) {
      r.context = rewrite(r.context);
      for (const l of r.lets) l.value = rewrite(l.value);
      for (const c of r.checks) c.test = rewrite(c.test);
    }
  if (/\bdocument\(|\bdoc\(/.test(JSON.stringify(patterns)))
    throw new Error('Unsupported dynamic document() call in rules');
  return { id: opts.id, namespaces, globalLets, functions, patterns, resources };
}
