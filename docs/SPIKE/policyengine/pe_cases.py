"""Second-opinion check with PolicyEngine US for tax year 2026. Run with the venv python."""
import importlib.metadata as md
from policyengine_us import Simulation
Y = 2026
print('policyengine-us', md.version('policyengine-us'))
VARS = ['adjusted_gross_income', 'standard_deduction', 'taxable_income', 'income_tax_before_credits', 'ctc', 'non_refundable_ctc', 'refundable_ctc', 'income_tax']
def run(label, people, marital=None):
    members = list(people.keys())
    sit = {'people': people,
           'tax_units': {'tu': {'members': members}},
           'households': {'hh': {'members': members, 'state_name': {Y: 'TX'}}},
           'families': {'f': {'members': members}}, 'spm_units': {'s': {'members': members}},
           'marital_units': marital or {'m': {'members': members[:1]}}}
    sim = Simulation(situation=sit); out = {}
    for v in VARS:
        try: out[v] = round(float(sim.calculate(v, Y)[0]), 2)
        except Exception as e: out[v] = 'ERR ' + str(e)[:60]
    print(label); [print('  ', k.ljust(28), v) for k, v in out.items()]
run('A. Single, taxable interest 60,000', {'a': {'age': {Y: 40}, 'taxable_interest_income': {Y: 60000}}})
run('B. Single, wages 85,000', {'a': {'age': {Y: 40}, 'employment_income': {Y: 85000}}})
run('C. MFJ, wages 60,000 + 40,000, two children',
    {'a': {'age': {Y: 40}, 'employment_income': {Y: 60000}}, 'b': {'age': {Y: 38}, 'employment_income': {Y: 40000}},
     'c1': {'age': {Y: 8}}, 'c2': {'age': {Y: 5}}},
    marital={'m': {'members': ['a', 'b']}, 'm2': {'members': ['c1']}, 'm3': {'members': ['c2']}})
run('E. Single, wages 40,000 + qualified dividends 5,000', {'a': {'age': {Y: 40}, 'employment_income': {Y: 40000}, 'qualified_dividend_income': {Y: 5000}}})
