/**
 * Native replacements for xsl:functions that need arithmetic beyond what
 * JavaScript numbers can hold (fontoxpath stores xs:integer as a double).
 * Each one reproduces the XSLT definition exactly, using BigInt.
 */
// @ts-expect-error vendored ESM bundle without type declarations
import { registerCustomXPathFunction } from '../../vendor/fontoxpath/fontoxpath.js';

/** xr:checkIBAN from the XRechnung Schematron (common to CII and UBL). */
export function checkIBAN(iban: string): boolean {
  const normalized = iban.replace(/\s/g, '').replace(/^\s+|\s+$/g, '');
  if (!/^[A-Z]{2}[0-9]{2}[a-zA-Z0-9]{0,30}$/.test(normalized)) return false;
  const rearranged = normalized.slice(4) + normalized.slice(0, 2).toUpperCase() + normalized.slice(2, 4);
  let digits = '';
  for (const ch of rearranged) {
    const cp = ch.codePointAt(0)!;
    digits += String(cp > 64 ? cp - 55 : cp - 48);
  }
  if (!/^-?\d+$/.test(digits)) return false;
  return BigInt(digits) % 97n === 1n;
}

/** Functions (by "{namespace}local-name") that the compiler leaves to native code. */
export const NATIVE_FUNCTIONS: Record<string, { params: string[]; returns: string; fn: (...args: never[]) => unknown }> = {
  '{xrechnung}checkIBAN': { params: ['xs:string'], returns: 'xs:boolean', fn: ((_: unknown, iban: string) => checkIBAN(iban)) as never },
};

let registered = false;
export function registerNativeFunctions(): void {
  if (registered) return;
  registered = true;
  for (const [key, def] of Object.entries(NATIVE_FUNCTIONS)) {
    const m = /^\{(.*)\}(.*)$/.exec(key)!;
    registerCustomXPathFunction({ namespaceURI: m[1], localName: m[2] }, def.params, def.returns, def.fn);
  }
}
