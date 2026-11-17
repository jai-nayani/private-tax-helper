// IRS UAT scenarios (T-ENG-02, gate G1). One test per scenario; run with
//   pnpm test:irs               return-level assertions (the gate)
//   pnpm test:irs:withholding   withholding assertions (reported, not gating)
// Not part of `pnpm test`: a divergence here is a finding to report, not a broken build.
import { describe, expect, it } from 'vitest';
import { GROUPS, loadContext, runScenario } from './run.mjs';

const group = process.env.IRS_GROUP;
if (!GROUPS.includes(group)) throw new Error(`Set IRS_GROUP to one of: ${GROUPS.join(', ')}`);
const context = loadContext();

describe(`IRS UAT scenarios: ${group} assertions`, () => {
  for (const scenario of context.scenarios) {
    it(`col ${scenario.column}: ${scenario.name}`, () => {
      const run = runScenario(context, scenario, group);
      const failures = run.results.filter((result) => result.status !== 'pass');
      const first = failures[0];
      const summary = first === undefined ? '' : `${failures.length} of ${run.results.length} failed; first: line ${first.line} `
        + `${first.factPath} [${first.status}] expected ${first.expected}${first.offset ? ` offset ${first.offset}` : ''}, `
        + `actual ${first.actual}, sheet ${first.sheetCell}: ${first.message}`;
      expect(failures.length, summary).toBe(0);
    });
  }
});
