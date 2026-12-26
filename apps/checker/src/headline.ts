import type { Report } from '@esote/einvoice-core/types';
import { fmt, type Strings } from './i18n';

/**
 * The result headline. A file with no errors reads as a pass only when every rule ran and the
 * profile was recognised (audit 2026-12-26): skipped rules and an unknown profile get their own line.
 */
export function headline(t: Strings, r: Report): string {
  const nErr = r.issues.filter((i) => i.severity === 'error').length;
  const nWarn = r.issues.filter((i) => i.severity === 'warning').length;
  if (r.verdict === 'valid-with-warnings' && r.skippedRules.length > 0) return fmt(t.verdict.incomplete, { n: r.skippedRules.length });
  if (r.verdict === 'valid-with-warnings' && r.profile?.kind === 'unknown') return t.verdict.unknownProfile;
  return fmt(t.verdict[r.verdict], { n: r.verdict === 'invalid' ? nErr : nWarn });
}
