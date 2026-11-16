// Verification cases for the UNMODIFIED IRS tax-year-2026 rules.
// Run: node merge-facts.mjs && node run-cases.mjs
// Every expected value below was calculated by hand from the 2026 brackets and the Tax Table
// midpoint rule (taxable income under $100,000 is taxed at the midpoint of its $50 band).
import * as fg from './vendor/irs-twe/factgraph-3.1.0.mjs'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const here = dirname(fileURLToPath(import.meta.url))
const t0 = performance.now()
const xml = readFileSync(join(here, 'build', 'twe-facts-merged.xml'), 'utf8')
const dict = fg.FactDictionaryFactory.importFromXml(xml)
const tDict = performance.now()

const J1 = 'A3006AF1-A040-4235-9D31-68C5830C55FD' // any UUID works as a collection item id
const J2 = '20B48125-6DB6-4719-8FD3-96C9DAA17E57'
const READ = ['/incomeTotal', '/agi', '/standardDeduction', '/seniorDeduction', '/qualifiedTipDeduction',
  '/overtimeCompensationDeduction', '/taxableIncome', '/roundedTaxableIncome', '/tentativeTaxFromTaxableIncome',
  '/totalNonRefundableCredits', '/totalRefundableCredits', '/totalTax', '/totalPayments', '/totalOwed']
let failures = 0

function run(name, expectTotalTax, setup, note = '') {
  const t = performance.now()
  const g = fg.GraphFactory.apply(dict)
  const set = (p, v) => { try { g.set(p, v) } catch (e) { console.log('  set', p, 'ERR', (e && e.message || String(e)).slice(0, 160)) } }
  // A W-2 is modelled here as a job that has already ended: the engine then projects nothing
  // and uses yearToDateIncome as the whole year's wages.
  const job = (id, who, wages, extra = {}) => {
    g.addToCollection('/jobs', id)
    set(`/jobs/#${id}/filerAssignment`, who)            // 'self' or 'spouse'
    set(`/jobs/#${id}/writableStartDate`, '2026-01-01')
    set(`/jobs/#${id}/writableEndDate`, '2026-12-31')
    set(`/jobs/#${id}/yearToDateIncome`, String(wages)) // money goes in as a string
    for (const [k, v] of Object.entries(extra)) set(`/jobs/#${id}/${k}`, v)
  }
  set('/overrideDate', '2026-12-31')                    // pin the engine's notion of "today"
  for (const p of ['/primaryFilerIsBlind', '/primaryFilerIsClaimedOnAnotherReturn', '/primaryFilerAge65OrOlder']) set(p, false)
  setup({ g, set, job })
  const out = {}
  for (const p of READ) {
    try { const r = g.get(p); out[p] = r.hasValue ? r.get.toString() + (r.complete ? '' : ' (incomplete)') : '-' }
    catch (e) { out[p] = 'ERR ' + (e && e.message || '').slice(0, 60) }
  }
  const got = parseFloat(out['/totalTax'])
  const ok = Math.abs(got - expectTotalTax) < 0.005
  if (!ok) failures++
  console.log(`\n${ok ? 'PASS' : 'FAIL'}  ${name}   expected /totalTax ${expectTotalTax.toFixed(2)}   (${(performance.now() - t).toFixed(0)} ms)`)
  if (note) console.log('  note: ' + note)
  for (const [k, v] of Object.entries(out)) console.log('  ' + k.padEnd(36) + v)
}

const single = (set) => { set('/filingStatus', 'single'); set('/primaryFilerIsClaimingDependents', false) }

run('A. Single, taxable interest 60,000', 5023, ({ set }) => { single(set); set('/taxableInterestIncome', '60000') })
run('B. Single, one W-2, wages 85,000', 9876, ({ set, job }) => { single(set); job(J1, 'self', 85000) })
run('C. Married filing jointly, W-2 60,000 + W-2 40,000, two Child Tax Credit children', 3243, ({ set, job }) => {
  set('/filingStatus', 'marriedFilingJointly'); set('/primaryFilerIsClaimingDependents', true)
  for (const p of ['/secondaryFilerIsBlind', '/secondaryFilerIsClaimedOnAnotherReturn', '/secondaryFilerAge65OrOlder']) set(p, false)
  job(J1, 'self', 60000); job(J2, 'spouse', 40000); set('/ctcEligibleDependents', 2); set('/odcEligibleDependents', 0)
})
run('D. Single, W-2 wages 50,000 including 10,000 qualified tips', 2623, ({ set, job }) => {
  single(set); job(J1, 'self', 50000, { qualifiedTipIncome: '10000', eligibleForNoTaxOnTips: true })
})
run('E-naive. Single, W-2 40,000 + 1099-DIV box 1a 5,000 of which box 1b 5,000 (WRONG mapping)', 3223, ({ set, job }) => {
  single(set); job(J1, 'self', 40000); set('/ordinaryDividendsIncome', '5000'); set('/qualifiedDividendsIncome', '5000')
}, 'TRAP: the engine ADDS ordinary and qualified dividends, so this double counts (income 50,000, not 45,000).')
run('E-correct. Same return, ordinary = box 1a minus box 1b = 0, qualified = box 1b = 5,000', 2623, ({ set, job }) => {
  single(set); job(J1, 'self', 40000); set('/ordinaryDividendsIncome', '0'); set('/qualifiedDividendsIncome', '5000')
}, 'Correct mapping: income 45,000; the qualified dividends fall in the 0% band.')
run('F. Single, W-2 60,000 including 6,000 total overtime pay at time-and-a-half', 4783, ({ set, job }) => {
  single(set); job(J1, 'self', 60000, { overtimeCompensationTotal: '6000', overtimeCompensationRate: 'onePointFive', eligibleForNoTaxOnOvertime: true })
}, 'The engine deducts one third of total overtime pay at 1.5x (the premium part). W-2 box 12 code TT already reports the premium.')
run('G. Single, age 65 or older, W-2 wages 40,000, senior deduction elected', 1657, ({ set, job }) => {
  single(set); set('/primaryFilerAge65OrOlder', true); set('/primaryTaxpayerElectsForSeniorDeduction', true); job(J1, 'self', 40000)
})

console.log(`\ndictionary load: ${(tDict - t0).toFixed(0)} ms   total: ${(performance.now() - t0).toFixed(0)} ms   node ${process.version}`)
console.log(failures === 0 ? 'ALL CASES PASS' : `${failures} CASE(S) FAILED`)
process.exit(failures === 0 ? 0 : 1)
