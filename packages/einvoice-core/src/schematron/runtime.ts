/**
 * Runs a compiled Schematron rule set against a DOM document with fontoxpath.
 * Works in browsers (native DOM) and in Node (slimdom).
 */
// Patched fontoxpath build with exact xs:decimal arithmetic (see vendor/fontoxpath/README.md).
// @ts-expect-error vendored ESM bundle without type declarations
import { evaluateXPath, evaluateXPathToBoolean, evaluateXPathToNodes, evaluateXPathToStrings, Language } from '../../vendor/fontoxpath/fontoxpath.js';
import { liftAbsolutePaths } from './lift.js';
import { NATIVE_FUNCTIONS, registerNativeFunctions } from './native.js';
import type { CompiledRuleSet, CompiledLet, Finding, CompiledCheck } from './types.js';

type AnyNode = { nodeType: number; nodeName: string; localName?: string | null; parentNode?: AnyNode | null; ownerElement?: AnyNode | null; previousSibling?: AnyNode | null };

/** Split an XSLT pattern on top-level "|" (outside predicates, parentheses and strings). */
export function splitUnion(pattern: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let start = 0;
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '[' || ch === '(') depth++;
    else if (ch === ']' || ch === ')') depth--;
    else if (ch === '|' && depth === 0) {
      out.push(pattern.slice(start, i).trim());
      start = i + 1;
    }
  }
  out.push(pattern.slice(start).trim());
  return out;
}

/** Convert an XSLT match pattern to an XPath that selects every matching node. */
export function patternToSelector(pattern: string): string {
  return splitUnion(pattern)
    .map((p) => (p.startsWith('/') ? p : `//${p}`))
    .map((p) => `(${p})`)
    .join(' | ');
}

function referencedVars(expr: string): Set<string> {
  const names = new Set<string>();
  for (const m of expr.matchAll(/\$([A-Za-z_][\w.\-]*)/g)) names.add(m[1]!);
  return names;
}

/** Returns the subset of `lets` needed (transitively) by `expr`, in declaration order. */
function neededLets(lets: CompiledLet[], expr: string): CompiledLet[] {
  const need = new Set<string>();
  const queue = [...referencedVars(expr)];
  const byName = new Map(lets.map((l) => [l.name, l]));
  while (queue.length) {
    const n = queue.pop()!;
    if (need.has(n) || !byName.has(n)) continue;
    need.add(n);
    queue.push(...referencedVars(byName.get(n)!.value));
  }
  return lets.filter((l) => need.has(l.name));
}

export function nodePath(node: AnyNode): string {
  const parts: string[] = [];
  let n: AnyNode | null | undefined = node;
  while (n && n.nodeType !== 9) {
    if (n.nodeType === 2) {
      parts.unshift(`@${n.nodeName}`);
      n = n.ownerElement;
      continue;
    }
    if (n.nodeType === 1) {
      let idx = 1;
      let s = n.previousSibling;
      while (s) {
        if (s.nodeType === 1 && s.nodeName === n.nodeName) idx++;
        s = s.previousSibling;
      }
      parts.unshift(`${n.nodeName}[${idx}]`);
    } else if (n.nodeType === 3) parts.unshift('text()');
    n = n.parentNode;
  }
  return '/' + parts.join('/');
}

interface PreparedCheck {
  check: CompiledCheck;
  expr: string;
  messageExprs: (string | null)[];
}

interface PreparedRule {
  selector: string;
  checks: PreparedCheck[];
}

export interface PreparedRuleSet {
  set: CompiledRuleSet;
  patterns: { id: string; rules: PreparedRule[] }[];
  options: Record<string, unknown>;
  variables: Record<string, unknown>;
  /** Context-independent paths, evaluated once per document and bound as variables. */
  absolutePaths: { name: string; expr: string }[];
}

export function prepare(set: CompiledRuleSet, parseXml: (xml: string) => unknown): PreparedRuleSet {
  registerNativeFunctions();
  const ns = set.namespaces;
  const nsProlog = Object.entries(ns)
    .filter(([p]) => p !== 'xs' && p !== 'fn' && p !== 'xml')
    .map(([p, u]) => `declare namespace ${p} = "${u}";`)
    .join(' ');
  // Globals referenced by functions must be visible inside them: declare them in the prolog.
  // Functions with a native (BigInt) implementation are not declared in XQuery.
  const fnText = set.functions
    .filter((f) => {
      const [prefix, local] = f.name.split(':');
      return !(`{${ns[prefix!]}}${local}` in NATIVE_FUNCTIONS);
    })
    .map((f) => f.declaration)
    .join(' ');
  const fnGlobals = neededLets(set.globalLets, fnText);
  const fnGlobalNames = new Set(fnGlobals.map((l) => l.name));
  const prologVars = fnGlobals.map((l) => `declare variable $${l.name} := (${l.value});`).join(' ');
  const prolog = `${nsProlog} ${prologVars} ${fnText}`.trim();

  const absPaths = new Map<string, string>();
  const wrap = (body: string, ruleLets: CompiledLet[]) => {
    const globals = neededLets(set.globalLets, body + ' ' + ruleLets.map((l) => l.value).join(' ')).filter(
      (l) => !fnGlobalNames.has(l.name),
    );
    const parts: string[] = [];
    // Global variables are evaluated with the document node as context, as XSLT does.
    for (const g of globals) parts.push(`let $${g.name} := (root(.) ! (${g.value}))`);
    for (const l of neededLets(ruleLets, body)) parts.push(`let $${l.name} := (${l.value})`);
    const flwor = parts.length ? `${parts.join(' ')} return (${body})` : `(${body})`;
    return `${prolog} ${flwor}`;
  };

  const prepared: PreparedRuleSet = {
    set,
    absolutePaths: [],
    variables: Object.fromEntries(Object.entries(set.resources ?? {}).map(([k, xml]) => [k, parseXml(xml)])),
    options: {
      language: Language.XQUERY_3_1_LANGUAGE,
      namespaceResolver: (prefix: string) => ns[prefix] ?? null,
    },
    patterns: set.patterns.map((p) => ({
      id: p.id,
      rules: p.rules.map((r) => ({
        selector: wrap(patternToSelector(r.context), []),
        checks: r.checks.map((c) => ({
          check: c,
          expr: wrap(liftAbsolutePaths(c.test, absPaths), r.lets),
          messageExprs: c.message.map((m) => ('select' in m ? wrap(`string-join(for $v in (${m.select}) return string($v), ' ')`, r.lets) : null)),
        })),
      })),
    })),
  };
  // Lifted paths are evaluated per document; declare them so the expressions compile.
  prepared.absolutePaths = [...absPaths].map(([path, name]) => ({ name, expr: wrap(path, []) }));
  return prepared;
}

export class RuleEvaluationError extends Error {
  constructor(
    message: string,
    public readonly ruleId: string,
    public readonly cause: unknown,
  ) {
    super(message);
  }
}

export interface RunOptions {
  /** Record rules that fail to evaluate instead of throwing (default false). */
  collectErrors?: boolean;
  /** Development aid: accumulates milliseconds spent per check id. */
  profile?: Map<string, number>;
}

export interface RunResult {
  findings: Finding[];
  /** Ids of rules that could not be evaluated (only with collectErrors) */
  skipped: string[];
}

export function runRuleSet(prepared: PreparedRuleSet, doc: unknown, runOptions: RunOptions = {}): RunResult {
  const findings: Finding[] = [];
  const skipped: string[] = [];
  const opts = prepared.options;
  const vars: Record<string, unknown> = { ...prepared.variables };
  for (const a of prepared.absolutePaths) {
    try {
      vars[a.name] = evaluateXPathToNodes(a.expr, doc, null, prepared.variables, opts);
    } catch (e) {
      // Left unbound: every check using it then fails to evaluate and is reported as skipped,
      // exactly as when the path failed inside the check itself.
      if (!runOptions.collectErrors) throw new RuleEvaluationError(`Path failed: ${a.expr.slice(-200)}`, a.name, e);
    }
  }
  for (const pattern of prepared.patterns) {
    const fired = new Set<unknown>();
    for (const rule of pattern.rules) {
      let nodes: unknown[];
      try {
        nodes = evaluateXPathToNodes(rule.selector, doc, null, vars, opts);
      } catch (e) {
        if (!runOptions.collectErrors) throw new RuleEvaluationError(`Rule context failed: ${rule.selector.slice(-200)}`, pattern.id, e);
        skipped.push(...rule.checks.map((c) => c.check.id));
        continue;
      }
      for (const node of nodes) {
        if (fired.has(node)) continue;
        fired.add(node);
        for (const pc of rule.checks) {
          let result: boolean;
          const t0 = runOptions.profile ? performance.now() : 0;
          try {
            result = evaluateXPathToBoolean(pc.expr, node, null, vars, opts);
            if (runOptions.profile) runOptions.profile.set(pc.check.id, (runOptions.profile.get(pc.check.id) ?? 0) + performance.now() - t0);
          } catch (e) {
            if (!runOptions.collectErrors) throw new RuleEvaluationError(`Rule ${pc.check.id} failed to evaluate: ${(e as Error).message}`, pc.check.id, e);
            if (!skipped.includes(pc.check.id)) skipped.push(pc.check.id);
            continue;
          }
          const failed = pc.check.kind === 'assert' ? !result : result;
          if (!failed) continue;
          const message = pc.check.message
            .map((m, i) => {
              if ('text' in m) return m.text;
              try {
                return evaluateXPathToStrings(pc.messageExprs[i]!, node, null, vars, opts).join(' ');
              } catch {
                return '';
              }
            })
            .join('')
            .trim();
          findings.push({
            ruleSet: prepared.set.id,
            id: pc.check.id,
            flag: pc.check.flag,
            location: nodePath(node as AnyNode),
            message,
            test: pc.check.test,
          });
        }
      }
    }
  }
  return { findings, skipped };
}

// re-export for callers that need raw evaluation
export { evaluateXPath };
