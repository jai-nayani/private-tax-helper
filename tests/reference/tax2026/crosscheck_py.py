"""Helper for crosscheck.mjs. Reads a JSON list of jobs on stdin, runs each through tax.py,
and writes a JSON list of results on stdout, in the same order. Standard library only.

Job formats (all amounts are integer cents; year and rounding may be null for the defaults):
  ["table",    cents, status, year, rounding]
  ["tcw",      cents, status, year, rounding]
  ["ordinary", cents, status, year, rounding]
  ["qdcg",     taxable, qualified_dividends, capital_gain_distributions, status, year, rounding]
Result: {"v": <number or {"tax":..., "lines":{...}}>} or {"err": true} when tax.py raises.
"""
import json
import sys

import tax


def run(job):
    kind = job[0]
    try:
        if kind == "table":
            return {"v": tax.tax_table_tax(job[1], job[2], job[3], job[4])}
        if kind == "tcw":
            return {"v": tax.tax_computation_worksheet_tax(job[1], job[2], job[3], job[4])}
        if kind == "ordinary":
            return {"v": tax.ordinary_tax(job[1], job[2], job[3], job[4])}
        if kind == "qdcg":
            return {"v": tax.qualified_dividends_tax(job[1], job[2], job[3], job[4], job[5], job[6])}
        raise SystemExit(f"unknown job kind {kind!r}")
    except (ValueError, TypeError):
        return {"err": True}


def main():
    jobs = json.load(sys.stdin)
    json.dump([run(j) for j in jobs], sys.stdout, separators=(",", ":"))


if __name__ == "__main__":
    main()
