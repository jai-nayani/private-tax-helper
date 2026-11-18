// The scope guard (BLUEPRINT 6.7, SCOPE.md) runs before the engine and decides what may be
// computed. T-ENG-07 builds it from SCOPE.md as data. Until then this one refuses every input,
// so no amount is ever produced for a return nobody has checked against the scope (AGENTS.md
// Never 8; T-ENG-10, D-104).
import type { Finding, TaxInput } from '../../contracts/src/types.ts';

export interface GuardResult {
  refusals: Finding[];
  notices: Finding[];
}

export type Guard = (input: TaxInput) => GuardResult;

export const GUARD_PENDING: Readonly<Finding> = Object.freeze({
  code: 'SCOPE-GUARD-PENDING',
  class: 'refuse',
  where: '/',
  what: 'This version cannot yet check whether your return is one it covers.',
  why: 'The check that decides which returns this version covers is not built yet, and no amount is shown for a return that has not passed it.',
});

export const scopeGuard: Guard = () => ({ refusals: [{ ...GUARD_PENDING }], notices: [] });
