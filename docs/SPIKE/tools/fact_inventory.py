#!/usr/bin/env python3
"""Inventory and dependency analysis of an IRS Fact Graph dictionary (directory of XML modules).

Usage: python3 fact_inventory.py <facts_dir> <out_dir>
Writes: fact_inventory.json, fact_inventory.csv, closure_report.md, liability_inputs.md,
        tax_year_tagged_facts.md, module_summary.md
Only uses the Python standard library. Reads XML as data; executes nothing from the input directory.
"""
import sys, json, csv, pathlib, re
import xml.etree.ElementTree as ET

facts_dir = pathlib.Path(sys.argv[1]); out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)

def text(el):
    return re.sub(r'\s+', ' ', (el.text or '')).strip() if el is not None else ''

def resolve(base, dep):
    """Resolve a dependency path relative to the fact that uses it."""
    if dep.startswith('/'):
        return dep
    parts = base.split('/')[:-1]  # directory of the fact
    for seg in dep.split('/'):
        if seg == '..':
            if parts: parts = parts[:-1]
        elif seg == '.' or seg == '':
            continue
        else:
            parts.append(seg)
    p = '/'.join(parts)
    return p if p.startswith('/') else '/' + p

facts = {}
for f in sorted(facts_dir.glob('*.xml')):
    root = ET.parse(f).getroot()
    for fact in root.iter('Fact'):
        path = fact.get('path')
        writable = fact.find('Writable'); derived = fact.find('Derived'); placeholder = fact.find('Placeholder')
        kind = 'writable' if writable is not None else ('derived' if derived is not None else 'other')
        wtype = ''
        if writable is not None and len(writable):
            w = writable[0]
            wtype = w.tag + (('(' + w.get('optionsPath') + ')') if w.get('optionsPath') else '')
        deps = set()
        for d in fact.iter('Dependency'):
            p = d.get('path')
            if p: deps.add(resolve(path, p))
        # enum option paths and collection item references also create edges
        for d in fact.iter():
            op = d.get('optionsPath')
            if op: deps.add(op)
        consts = [ (c.tag, text(c)) for c in fact.iter() if c.tag in ('Dollar', 'Int', 'Rational', 'Day') and text(c) ]
        facts[path] = {
            'path': path, 'module': f.name, 'kind': kind, 'writableType': wtype,
            'name': text(fact.find('Name')), 'description': text(fact.find('Description')),
            'taxYear': text(fact.find('TaxYear')), 'deps': sorted(deps),
            'hasPlaceholder': placeholder is not None,
            'constants': consts[:40],
        }

# normalise collection-item references: '/jobs/*/x' is how members are declared
def norm(p):
    return re.sub(r'/#[^/]+', '/*', p)

json.dump(facts, open(out / 'fact_inventory.json', 'w'), indent=1)
with open(out / 'fact_inventory.csv', 'w', newline='') as fh:
    w = csv.writer(fh); w.writerow(['path', 'module', 'kind', 'writableType', 'taxYear', 'name', 'description', 'dependencies'])
    for p, v in sorted(facts.items()):
        w.writerow([p, v['module'], v['kind'], v['writableType'], v['taxYear'], v['name'], v['description'], ' '.join(v['deps'])])

ALIASES = {  # filtered views of a collection declared in the dictionary; members live on the base collection
    '/jobsAssignedToSelf': '/jobs', '/jobsAssignedToSpouse': '/jobs',
    '/pensionsAssignedToSelf': '/pensions', '/pensionsAssignedToSpouse': '/pensions',
    '/selfEmploymentSourcesAssignedToSelf': '/selfEmploymentSources', '/selfEmploymentSourcesAssignedToSpouse': '/selfEmploymentSources',
}

def canonical(p):
    """Map alias collections and vector references onto the declared member path."""
    p = norm(p)
    if p in facts: return p
    # Day facts expose /day, /month, /year and /ordinal sub-paths; the dependency is on the Day fact itself
    for part in ('/day', '/month', '/year', '/ordinal'):
        if p.endswith(part):
            return canonical(p[: -len(part)])
    for a, b in ALIASES.items():
        if p.startswith(a + '/'):
            q = b + p[len(a):]
            if q in facts: return q
    parts = p.split('/')
    if len(parts) == 3:  # '/collection/member' used as a vector over all items
        q = f'/{parts[1]}/*/{parts[2]}'
        if q in facts: return q
    return p

def closure(targets):
    seen = set(); stack = list(targets); missing = set()
    while stack:
        p = canonical(stack.pop())
        if p in seen: continue
        if p not in facts:
            missing.add(p); continue
        seen.add(p)
        stack.extend(facts[p]['deps'])
    return seen, missing

ESTIMATOR_MODULES = {'payPeriodCalculations.xml', 'withholdingCalculations.xml', 'splitWithholdingCalculations.xml',
                     'pensionPayPeriodCalculations.xml', 'pensionForms.xml', 'w4.xml'}
TARGETS = ['/totalTax', '/totalOwed', '/totalRefund', '/totalPayments', '/agi', '/taxableIncome', '/standardDeduction']

mods = {}
for v in facts.values():
    m = mods.setdefault(v['module'], {'facts': 0, 'writable': 0, 'derived': 0, 'taxYearTagged': 0})
    m['facts'] += 1; m[v['kind']] = m.get(v['kind'], 0) + 1
    if v['taxYear']: m['taxYearTagged'] += 1

with open(out / 'module_summary.md', 'w') as fh:
    fh.write('# Module summary\n\nGenerated by tools/fact_inventory.py from the vendored IRS rule files.\n\n')
    fh.write(f'Total facts: {len(facts)} across {len(mods)} modules.\n\n| Module | Facts | Writable (inputs) | Derived | Tagged with a tax year |\n|---|---:|---:|---:|---:|\n')
    for m, c in sorted(mods.items()):
        fh.write(f"| {m} | {c['facts']} | {c.get('writable',0)} | {c.get('derived',0)} | {c['taxYearTagged']} |\n")

with open(out / 'closure_report.md', 'w') as fh:
    fh.write('# Dependency closure of the return totals\n\nGenerated by tools/fact_inventory.py. A closure is every fact a target depends on, directly or indirectly.\n\n')
    allc, allmissing = closure(TARGETS)
    for t in TARGETS:
        c, miss = closure([t])
        bymod = {}
        for p in c: bymod.setdefault(facts[p]['module'], []).append(p)
        est = sorted(p for p in c if facts[p]['module'] in ESTIMATOR_MODULES)
        fh.write(f'## `{t}`\n\n- Facts in closure: {len(c)}\n- Writable inputs in closure: {sum(1 for p in c if facts[p]["kind"]=="writable")}\n- Facts from estimator-only modules: {len(est)}\n- Unresolved dependency paths: {len(miss)}\n\n')
        fh.write('| Module | Facts in closure |\n|---|---:|\n')
        for m, ps in sorted(bymod.items(), key=lambda kv: -len(kv[1])): fh.write(f'| {m} | {len(ps)} |\n')
        fh.write('\n')
        if est:
            fh.write('Facts from estimator-only modules that this target reaches:\n\n')
            for p in est: fh.write(f'- `{p}` ({facts[p]["module"]})\n')
            fh.write('\n')
        if miss:
            fh.write('Unresolved paths (check relative-path resolution before trusting):\n\n')
            for p in sorted(miss): fh.write(f'- `{p}`\n')
            fh.write('\n')
    fh.write(f'## Union of all targets\n\n- Facts: {len(allc)} of {len(facts)}\n- Facts outside the union (not needed for the totals): {len(facts)-len(allc)}\n')

with open(out / 'liability_inputs.md', 'w') as fh:
    c, _ = closure(['/totalTax', '/totalOwed'])
    w = sorted((p for p in c if facts[p]['kind'] == 'writable'), key=lambda p: (facts[p]['module'], p))
    fh.write('# Every writable input that can affect `/totalTax` or `/totalOwed`\n\nGenerated by tools/fact_inventory.py. This is the complete input surface of the IRS liability calculation as vendored. '
             'An input being listed does not mean v1 exposes it; see SCOPE.md.\n\n')
    fh.write(f'Count: {len(w)}\n\n| Fact path | Type | Module | Description |\n|---|---|---|---|\n')
    for p in w:
        v = facts[p]; d = (v['description'] or v['name']).replace('|', '/')[:160]
        fh.write(f"| `{p}` | {v['writableType']} | {v['module']} | {d} |\n")

with open(out / 'tax_year_tagged_facts.md', 'w') as fh:
    t = sorted((p for p, v in facts.items() if v['taxYear']), key=lambda p: (facts[p]['module'], p))
    fh.write('# Facts tagged with a tax year\n\nGenerated by tools/fact_inventory.py. These are the year-sensitive rules and constants the IRS marked with `<TaxYear>`. '
             'They are the annual update checklist. Constants shown are the literal values found inside each fact, in document order.\n\n')
    fh.write(f'Count: {len(t)}\n\n| Fact path | Tax year tag | Module | Literal constants | Description |\n|---|---|---|---|---|\n')
    for p in t:
        v = facts[p]; cs = ', '.join(f'{a}:{b}' for a, b in v['constants'][:14])
        fh.write(f"| `{p}` | {v['taxYear']} | {v['module']} | {cs} | {(v['description'] or v['name']).replace('|','/')[:140]} |\n")

print('facts', len(facts), 'modules', len(mods))
c, miss = closure(['/totalTax'])
print('closure(/totalTax):', len(c), 'facts;', sum(1 for p in c if facts[p]['kind']=='writable'), 'writable;', 'estimator-module facts:', sum(1 for p in c if facts[p]['module'] in ESTIMATOR_MODULES), '; unresolved:', len(miss))
c2, miss2 = closure(['/totalOwed'])
print('closure(/totalOwed):', len(c2), 'facts; estimator-module facts:', sum(1 for p in c2 if facts[p]['module'] in ESTIMATOR_MODULES), '; unresolved:', len(miss2))
print('unresolved sample:', sorted(miss | miss2)[:15])
print('modules in closure(/totalTax):', sorted({facts[p]['module'] for p in c}))
print('tax-year tagged facts:', sum(1 for v in facts.values() if v['taxYear']))
