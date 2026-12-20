/**
 * Finds absolute path expressions (starting with "/" or "//") inside a check's test
 * that don't depend on the context node, so they can be evaluated once per document
 * instead of once per context node. Official rules such as BR-CO-18 test
 * `//rsm:SupplyChainTradeTransaction/...` for every invoice line, which otherwise makes
 * checking quadratic in the number of lines.
 *
 * Only "pure" paths are lifted: no variables, no current(), no top-level operators, and
 * ending in a node step, so the lifted value is a node sequence (no numeric conversion).
 */

const NAME = /[\w.\-*:@]/;

/** Is `s` a single absolute location path that only uses names, steps and predicates? */
export function isPureAbsolutePath(s: string): boolean {
  const e = s.trim();
  if (!e.startsWith('/') || e.includes('$') || /current\s*\(/.test(e)) return false;
  let depth = 0;
  let quote: string | null = null;
  let lastTopLevelStep = '';
  for (let i = 0; i < e.length; i++) {
    const c = e[i]!;
    if (quote) {
      if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") {
      if (depth === 0) return false;
      quote = c;
      continue;
    }
    if (c === '[' || c === '(') {
      // A "(" at top level is only allowed for node tests like text() or node().
      if (c === '(' && depth === 0 && !/(text|node)$/.test(lastTopLevelStep)) return false;
      depth++;
      continue;
    }
    if (c === ']' || c === ')') {
      depth--;
      if (depth < 0) return false;
      continue;
    }
    if (depth > 0) continue;
    if (c === '/') {
      lastTopLevelStep = '';
      continue;
    }
    if (!NAME.test(c)) return false; // whitespace or an operator at top level
    lastTopLevelStep += c;
  }
  if (depth !== 0 || quote) return false;
  // Must end in a node step (a name, @name, *, text() or node()), possibly with predicates.
  const last = e.replace(/(\[[^\]]*\])+$/, '').split('/').pop() ?? '';
  return /^(@?[\w.\-*]+(:[\w.\-*]+)?|text\(\)|node\(\))$/.test(last);
}

export interface Lifted {
  expr: string;
  paths: string[];
}

/**
 * Replaces lifted paths with `$esote-abs-N` references. `registry` maps path text to
 * variable names and is shared across a rule set so each path is evaluated once.
 */
export function liftAbsolutePaths(test: string, registry: Map<string, string>): string {
  const name = (path: string) => {
    let v = registry.get(path);
    if (!v) {
      v = `esote-abs-${registry.size}`;
      registry.set(path, v);
    }
    // Bound from JavaScript as an array of nodes, which fontoxpath turns into an XQuery
    // array; "?*" unwraps it back into the node sequence the path would have returned.
    return `($${v}?*)`;
  };
  const whole = test.trim();
  if (isPureAbsolutePath(whole)) return name(whole);
  let out = '';
  let i = 0;
  while (i < test.length) {
    const c = test[i]!;
    if (c === '"' || c === "'") {
      const j = test.indexOf(c, i + 1);
      if (j < 0) return test;
      out += test.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    // Grouping parentheses and single-argument calls alike: "(path)" is the same node
    // sequence wherever it appears, so it can be replaced by its value.
    if (c === '(') {
      const j = matchParen(test, i);
      if (j > 0) {
        const inner = test.slice(i + 1, j);
        if (isPureAbsolutePath(inner)) {
          out += name(inner.trim());
          i = j + 1;
          continue;
        }
      }
    }
    out += c;
    i++;
  }
  return out;
}

function matchParen(s: string, open: number): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = open; i < s.length; i++) {
    const c = s[i]!;
    if (quote) {
      if (c === quote) quote = null;
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '(') depth++;
    else if (c === ')' && --depth === 0) return i;
  }
  return -1;
}
