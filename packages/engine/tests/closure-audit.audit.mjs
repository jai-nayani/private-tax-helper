// T-ENG-04 (gate G1b), dynamic part: 300 seeded synthetic households through the unmodified
// rules. Run with `corepack pnpm test:audit`. Offline and deterministic.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AMOUNTS, CLASSES, runAudit } from '../../../tools/audit/audit.mjs';
import { repoRoot } from '../../../tools/audit/dictionary-graph.mjs';

describe('classification (gate G1b)', () => {
  const audit = runAudit({ sensitivity: false });
  const committed = JSON.parse(readFileSync(join(repoRoot, 'docs/RESEARCH/generated/v1_closure_audit.json'), 'utf8'));

  it('covers every closure input with the plan and nothing else', () => {
    expect(audit.coverage).toEqual({ missing: [], extra: [] });
  });

  it('runs every household complete, with job income equal to box 1 and no amount failing', () => {
    expect([...audit.incomplete]).toEqual([]);
    expect(audit.jobIncomeMismatches).toEqual([]);
    expect([...audit.erroring.keys()].filter((p) => AMOUNTS.includes(p))).toEqual([]);
  });

  it('finds no varying fact outside the static live set', () => {
    expect([...audit.varying].filter((p) => !audit.staticLive.has(p))).toEqual([]);
  });

  it('has a manual class for every effective fact, gate, hard-coded zero and non-2026 tag', () => {
    expect(audit.manualErrors).toEqual([]);
    expect(audit.unclassifiedManual).toEqual([]);
  });

  it('gives every closure fact one of the five classes', () => {
    expect(audit.rows.length).toBe(741);
    expect(audit.rows.filter((r) => !CLASSES.includes(r.class)).map((r) => r.path)).toEqual([]);
  });

  it('matches the committed audit file (rerun `corepack pnpm audit:closure` after any change)', () => {
    const now = audit.rows.map(({ path, status, class: klass }) => ({ path, status, class: klass }));
    expect(now).toEqual(committed.facts.map(({ path, status, class: klass }) => ({ path, status, class: klass })));
  });

  it('knows the patch count and the overlay', () => {
    expect(audit.rows.filter((r) => r.class === 'needs patch').map((r) => r.path).sort())
      .toEqual(['/jobs/*/deductibleOvertimeCompensation', '/medicareTaxesWithheld', '/minimumStandardDeduction', '/socialSecurityTaxesWithheld', '/withheldFICA']);
    expect(audit.rows.filter((r) => r.class === 'needs overlay').map((r) => r.path).sort())
      .toEqual(['/totalOwed', '/totalPayments', '/totalRefund']);
  });
}, 120000);
