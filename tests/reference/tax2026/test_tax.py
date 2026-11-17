"""Tests for tax.py. Run: python3 -m unittest discover tests/reference/tax2026

The same cases as tax.test.mjs. Every expected value comes from one of three places, never
from tax.py:
  1. a number printed in an IRS document (Tax Table rows, worked examples, printed rate
     tables), with the document id and page beside it;
  2. a hand calculation from the worksheet lines (cases Q1 to Q12), confirmed by a separate
     calculation over the published table rows; or
  3. a re-derivation of the capital-gain stacking rule written here ("stacking cross-check").
Source ids and pages: tests/sources/SOURCES.md. "p.N" is the printed page. For
PUB1040-2026-DFT the PDF page is N + 1; for I1040-2025 they are the same.
Money is integer cents in every comparison. No floating-point arithmetic on money.
"""
import json
import pathlib
import re
import unittest

import tax

HERE = pathlib.Path(__file__).resolve().parent
STATUS = ("single", "marriedFilingJointly", "headOfHousehold")
COL = {"single": 2, "marriedFilingJointly": 3, "headOfHousehold": 5}  # columns in JSON rows


def read_json(name):
    with open(HERE / "data" / name, encoding="utf-8") as f:
        return json.load(f)


TABLE_2026 = read_json("tax_table_2026_draft.json")  # PUB1040-2026-DFT pp.2-13, extracted
TABLE_2025 = read_json("tax_table_2025_final.json")  # I1040-2025 pp.68-79, extracted


def usd(s):
    """'192,979.25' -> 19297925. String parsing only."""
    m = re.fullmatch(r"(\d[\d,]*)(?:\.(\d{1,2}))?", s)
    if not m:
        raise ValueError(f"bad amount {s}")
    dollars = int(m.group(1).replace(",", ""))
    cents = 0 if m.group(2) is None else int(m.group(2).ljust(2, "0"))
    return dollars * 100 + cents


def round_dollar(cents):
    """Half up to a whole dollar, in cents (rule R4), written here independently."""
    return ((cents + 50) // 100) * 100


def make_rng(seed):
    """Deterministic integer generator (linear congruential), identical to tax.test.mjs."""
    state = [seed % 4294967296]

    def rng(n):
        state[0] = (state[0] * 1664525 + 1013904223) % 4294967296
        s = state[0]
        return ((s - (s % 256)) // 256) % n

    return rng


# The rate tables as printed, typed again here. Each row is (over, base, percent):
# "Over $12,400 ... $1,240 plus 12% of the excess over $12,400".
# RP-2025-32 pp.10-11, Tables 3, 1 and 2.
RP_2026 = {
    "single": [("0", "0", 10), ("12,400", "1,240", 12), ("50,400", "5,800", 22), ("105,700", "17,966", 24), ("201,775", "41,024", 32), ("256,225", "58,448", 35), ("640,600", "192,979.25", 37)],
    "marriedFilingJointly": [("0", "0", 10), ("24,800", "2,480", 12), ("100,800", "11,600", 22), ("211,400", "35,932", 24), ("403,550", "82,048", 32), ("512,450", "116,896", 35), ("768,700", "206,583.50", 37)],
    "headOfHousehold": [("0", "0", 10), ("17,700", "1,770", 12), ("67,450", "7,740", 22), ("105,700", "16,155", 24), ("201,750", "39,207", 32), ("256,200", "56,631", 35), ("640,600", "191,171", 37)],
}
# RP-2024-40 pp.5-6, Tables 3, 1 and 2.
RP_2025 = {
    "single": [("0", "0", 10), ("11,925", "1,192.50", 12), ("48,475", "5,578.50", 22), ("103,350", "17,651", 24), ("197,300", "40,199", 32), ("250,525", "57,231", 35), ("626,350", "188,769.75", 37)],
    "marriedFilingJointly": [("0", "0", 10), ("23,850", "2,385", 12), ("96,950", "11,157", 22), ("206,700", "35,302", 24), ("394,600", "80,398", 32), ("501,050", "114,462", 35), ("751,600", "202,154.50", 37)],
    "headOfHousehold": [("0", "0", 10), ("17,000", "1,700", 12), ("64,850", "7,442", 22), ("103,350", "15,912", 24), ("197,300", "38,460", 32), ("250,500", "55,484", 35), ("626,350", "187,031.50", 37)],
}
RP = {2026: RP_2026, 2025: RP_2025}


def ref_schedule_cents(year, status, x):
    """Exact tax in cents from the printed rate table, for a WHOLE-DOLLAR income in cents."""
    assert x % 100 == 0, "exact only for whole-dollar incomes"
    row = RP[year][status][0]
    for r in RP[year][status]:
        if x > usd(r[0]):
            row = r
    over, base, pct = usd(row[0]), usd(row[1]), row[2]
    return base + ((x - over) // 100) * pct


def ref_table_cents(year, status, x):
    """Tax from the published table (JSON) for an income in cents below $100,000."""
    rows = (TABLE_2026 if year == 2026 else TABLE_2025)["rows"]
    lo, hi = 0, len(rows) - 1
    while lo <= hi:
        m = (lo + hi) // 2
        r = rows[m]
        if x < r[0] * 100:
            hi = m - 1
        elif x >= r[1] * 100:
            lo = m + 1
        else:
            return r[COL[status]] * 100
    raise AssertionError(f"no published row for {x}")


def ref_ordinary(year, status, x, mode):
    if x < 10_000_000:
        return ref_table_cents(year, status, x)
    t = ref_schedule_cents(year, status, x)
    return round_dollar(t) if mode == "dollars" else t


# ---------------------------------------------------------------------------------------
# Published rows, copied with their pages
# ---------------------------------------------------------------------------------------

# 2026 Tax Table, PUB1040-2026-DFT (DRAFT). Row: (at least, but less than, single, married
# filing jointly, head of household, PDF page). Printed page = PDF page - 1 (pages 2 to 13).
# Groups: the first rows; narrow rows; the change from $25 to $50 rows (2,975 | 3,000); the
# sample rows; both sides of every bracket edge below $100,000 (single 12,400 and 50,400;
# joint 24,800; head of household 17,700 and 67,450); the last rows; rows spread across.
PUBLISHED_2026 = [
    (0, 5, 0, 0, 0, 2),
    (5, 15, 1, 1, 1, 2),
    (15, 25, 2, 2, 2, 2),
    (25, 50, 4, 4, 4, 2),
    (50, 75, 6, 6, 6, 2),
    (75, 100, 9, 9, 9, 2),
    (100, 125, 11, 11, 11, 2),
    (1000, 1025, 101, 101, 101, 2),
    (1975, 2000, 199, 199, 199, 2),
    (2000, 2025, 201, 201, 201, 2),
    (2975, 3000, 299, 299, 299, 2),
    (3000, 3050, 303, 303, 303, 3),
    (3050, 3100, 308, 308, 308, 3),
    (5000, 5050, 503, 503, 503, 3),
    (7500, 7550, 753, 753, 753, 3),
    (10000, 10050, 1003, 1003, 1003, 3),
    (12350, 12400, 1238, 1238, 1238, 4),
    (12400, 12450, 1243, 1243, 1243, 4),
    (17650, 17700, 1873, 1768, 1768, 4),
    (17700, 17750, 1879, 1773, 1773, 4),
    (20000, 20050, 2155, 2003, 2049, 4),
    (24750, 24800, 2725, 2478, 2619, 5),
    (24800, 24850, 2731, 2483, 2625, 5),
    (25200, 25250, 2779, 2531, 2673, 5),
    (25250, 25300, 2785, 2537, 2679, 5),
    (25300, 25350, 2791, 2543, 2685, 5),
    (25350, 25400, 2797, 2549, 2691, 5),
    (30000, 30050, 3355, 3107, 3249, 6),
    (40000, 40050, 4555, 4307, 4449, 7),
    (50350, 50400, 5797, 5549, 5691, 8),
    (50400, 50450, 5806, 5555, 5697, 8),
    (60000, 60050, 7918, 6707, 6849, 9),
    (67400, 67450, 9546, 7595, 7737, 10),
    (67450, 67500, 9557, 7601, 7746, 10),
    (70000, 70050, 10118, 7907, 8307, 10),
    (80000, 80050, 12318, 9107, 10507, 11),
    (90000, 90050, 14518, 10307, 12707, 12),
    (95000, 95050, 15618, 10907, 13807, 13),
    (99900, 99950, 16696, 11495, 14885, 13),
    (99950, 100000, 16707, 11501, 14896, 13),
]

# 2025 Tax Table, I1040-2025 (FINAL). PDF page = printed page (pages 68 to 79). Includes both
# sides of the 2025 edges (single 11,925 and 48,475 fall in the middle of a row; joint 23,850;
# head of household 17,000 and 64,850).
PUBLISHED_2025 = [
    (0, 5, 0, 0, 0, 68),
    (5, 15, 1, 1, 1, 68),
    (15, 25, 2, 2, 2, 68),
    (25, 50, 4, 4, 4, 68),
    (50, 75, 6, 6, 6, 68),
    (75, 100, 9, 9, 9, 68),
    (1000, 1025, 101, 101, 101, 68),
    (2975, 3000, 299, 299, 299, 68),
    (3000, 3050, 303, 303, 303, 69),
    (11900, 11950, 1193, 1193, 1193, 69),
    (11950, 12000, 1199, 1198, 1198, 69),
    (16950, 17000, 1799, 1698, 1698, 70),
    (17000, 17050, 1805, 1703, 1703, 70),
    (23800, 23850, 2621, 2383, 2519, 71),
    (23850, 23900, 2627, 2388, 2525, 71),
    (25300, 25350, 2801, 2562, 2699, 71),
    (48450, 48500, 5579, 5340, 5477, 74),
    (48500, 48550, 5590, 5346, 5483, 74),
    (64800, 64850, 9176, 7302, 7439, 75),
    (64850, 64900, 9187, 7308, 7448, 75),
    (70000, 70050, 10320, 7926, 8581, 76),
    (90000, 90050, 14720, 10326, 12981, 78),
    (99950, 100000, 16909, 11823, 15170, 79),
]

# Hand-worked worksheet cases, tax year 2026. Dollars in the case, cents in the lines. Each is
# the worksheet of I1040-2025 p.38 with the 2026 amounts in lines 6 and 13 (RP-2025-32 p.13:
# single 49,450 / 545,500; joint 98,900 / 613,700; head of household 66,200 / 579,600). Lines
# 22 and 24 come from the published Tax Table below $100,000 and the printed worksheet at or
# above. "none" is the exact worksheet; "dollars" rounds every product and tax half up to a
# whole dollar. Lines: [line1, ..., line25]. Q2 in full: line 5 = 60,000 - 20,000 = 40,000;
# line 7 = min(60,000; 49,450) = 49,450; line 8 = 40,000; line 9 = 9,450 (taxed at 0%);
# line 10 = 20,000; line 12 = 10,550; line 14 = 60,000; line 15 = 49,450; line 16 = 10,550;
# line 17 = 10,550; line 18 = 15% = 1,582.50 (1,583 rounded); line 20 = 0; line 22 = Tax Table
# at 40,000 = 4,555; line 23 = 6,137.50 (6,138); line 24 = Tax Table at 60,000 = 7,918;
# line 25 = the smaller, 6,137.50 (6,138).
QD_CASES_2026 = [
    {
        "name": "Q1 single, qualified dividends entirely in the 0% band",
        "status": "single",
        "taxable_income": 40000, "qualified_dividends": 5000, "capital_gain_distributions": 0,  # dollars
        "none": [4000000, 500000, 0, 500000, 3500000, 4945000, 4000000, 3500000, 500000, 500000, 500000, 0, 54550000, 4000000, 4000000, 0, 0, 0, 500000, 0, 0, 395500, 395500, 455500, 395500],
        "dollars": [4000000, 500000, 0, 500000, 3500000, 4945000, 4000000, 3500000, 500000, 500000, 500000, 0, 54550000, 4000000, 4000000, 0, 0, 0, 500000, 0, 0, 395500, 395500, 455500, 395500],
    },
    {
        "name": "Q2 single, qualified dividends straddle 0% and 15% (half-dollar line 18)",
        "status": "single",
        "taxable_income": 60000, "qualified_dividends": 20000, "capital_gain_distributions": 0,  # dollars
        "none": [6000000, 2000000, 0, 2000000, 4000000, 4945000, 4945000, 4000000, 945000, 2000000, 945000, 1055000, 54550000, 6000000, 4945000, 1055000, 1055000, 158250, 2000000, 0, 0, 455500, 613750, 791800, 613750],
        "dollars": [6000000, 2000000, 0, 2000000, 4000000, 4945000, 4945000, 4000000, 945000, 2000000, 945000, 1055000, 54550000, 6000000, 4945000, 1055000, 1055000, 158300, 2000000, 0, 0, 455500, 613800, 791800, 613800],
    },
    {
        "name": "Q3 married filing jointly, all preferential income at 15%, ordinary part above 100,000",
        "status": "marriedFilingJointly",
        "taxable_income": 200000, "qualified_dividends": 30000, "capital_gain_distributions": 10000,  # dollars
        "none": [20000000, 3000000, 1000000, 4000000, 16000000, 9890000, 9890000, 9890000, 0, 4000000, 0, 4000000, 61370000, 20000000, 16000000, 4000000, 4000000, 600000, 4000000, 0, 0, 2462400, 3062400, 3342400, 3062400],
        "dollars": [20000000, 3000000, 1000000, 4000000, 16000000, 9890000, 9890000, 9890000, 0, 4000000, 0, 4000000, 61370000, 20000000, 16000000, 4000000, 4000000, 600000, 4000000, 0, 0, 2462400, 3062400, 3342400, 3062400],
    },
    {
        "name": "Q4 single, preferential income straddles 15% and 20%",
        "status": "single",
        "taxable_income": 600000, "qualified_dividends": 100000, "capital_gain_distributions": 0,  # dollars
        "none": [60000000, 10000000, 0, 10000000, 50000000, 4945000, 4945000, 4945000, 0, 10000000, 0, 10000000, 54550000, 54550000, 50000000, 4550000, 4550000, 682500, 4550000, 5450000, 1090000, 14376925, 16149425, 17876925, 16149425],
        "dollars": [60000000, 10000000, 0, 10000000, 50000000, 4945000, 4945000, 4945000, 0, 10000000, 0, 10000000, 54550000, 54550000, 50000000, 4550000, 4550000, 682500, 4550000, 5450000, 1090000, 14376900, 16149400, 17876900, 16149400],
    },
    {
        "name": "Q5 head of household, capital gain distributions straddle 0% and 15%",
        "status": "headOfHousehold",
        "taxable_income": 90000, "qualified_dividends": 0, "capital_gain_distributions": 30000,  # dollars
        "none": [9000000, 0, 3000000, 3000000, 6000000, 6620000, 6620000, 6000000, 620000, 3000000, 620000, 2380000, 57960000, 9000000, 6620000, 2380000, 2380000, 357000, 3000000, 0, 0, 684900, 1041900, 1270700, 1041900],
        "dollars": [9000000, 0, 3000000, 3000000, 6000000, 6620000, 6620000, 6000000, 620000, 3000000, 620000, 2380000, 57960000, 9000000, 6620000, 2380000, 2380000, 357000, 3000000, 0, 0, 684900, 1041900, 1270700, 1041900],
    },
    {
        "name": "Q6 single, qualified dividends larger than taxable income",
        "status": "single",
        "taxable_income": 10000, "qualified_dividends": 15000, "capital_gain_distributions": 0,  # dollars
        "none": [1000000, 1500000, 0, 1500000, 0, 4945000, 1000000, 0, 1000000, 1000000, 1000000, 0, 54550000, 1000000, 1000000, 0, 0, 0, 1000000, 0, 0, 0, 0, 100300, 0],
        "dollars": [1000000, 1500000, 0, 1500000, 0, 4945000, 1000000, 0, 1000000, 1000000, 1000000, 0, 54550000, 1000000, 1000000, 0, 0, 0, 1000000, 0, 0, 0, 0, 100300, 0],
    },
    {
        "name": "Q7 single, zero taxable income",
        "status": "single",
        "taxable_income": 0, "qualified_dividends": 0, "capital_gain_distributions": 0,  # dollars
        "none": [0, 0, 0, 0, 0, 4945000, 0, 0, 0, 0, 0, 0, 54550000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        "dollars": [0, 0, 0, 0, 0, 4945000, 0, 0, 0, 0, 0, 0, 54550000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    },
    {
        "name": "Q8 single, no qualified dividends or capital gain distributions",
        "status": "single",
        "taxable_income": 75000, "qualified_dividends": 0, "capital_gain_distributions": 0,  # dollars
        "none": [7500000, 0, 0, 0, 7500000, 4945000, 4945000, 4945000, 0, 0, 0, 0, 54550000, 7500000, 7500000, 0, 0, 0, 0, 0, 0, 1121800, 1121800, 1121800, 1121800],
        "dollars": [7500000, 0, 0, 0, 7500000, 4945000, 4945000, 4945000, 0, 0, 0, 0, 54550000, 7500000, 7500000, 0, 0, 0, 0, 0, 0, 1121800, 1121800, 1121800, 1121800],
    },
    {
        "name": "Q9 married filing jointly, dividends straddle 0% and 15%, line 24 uses the worksheet",
        "status": "marriedFilingJointly",
        "taxable_income": 130000, "qualified_dividends": 40000, "capital_gain_distributions": 0,  # dollars
        "none": [13000000, 4000000, 0, 4000000, 9000000, 9890000, 9890000, 9000000, 890000, 4000000, 890000, 3110000, 61370000, 13000000, 9890000, 3110000, 3110000, 466500, 4000000, 0, 0, 1030700, 1497200, 1802400, 1497200],
        "dollars": [13000000, 4000000, 0, 4000000, 9000000, 9890000, 9890000, 9000000, 890000, 4000000, 890000, 3110000, 61370000, 13000000, 9890000, 3110000, 3110000, 466500, 4000000, 0, 0, 1030700, 1497200, 1802400, 1497200],
    },
    {
        "name": "Q10 head of household, preferential income wholly in the 20% band",
        "status": "headOfHousehold",
        "taxable_income": 700000, "qualified_dividends": 50000, "capital_gain_distributions": 25000,  # dollars
        "none": [70000000, 5000000, 2500000, 7500000, 62500000, 6620000, 6620000, 6620000, 0, 7500000, 0, 7500000, 57960000, 57960000, 62500000, 0, 0, 0, 0, 7500000, 1500000, 18571100, 20071100, 21314900, 20071100],
        "dollars": [70000000, 5000000, 2500000, 7500000, 62500000, 6620000, 6620000, 6620000, 0, 7500000, 0, 7500000, 57960000, 57960000, 62500000, 0, 0, 0, 0, 7500000, 1500000, 18571100, 20071100, 21314900, 20071100],
    },
    {
        "name": "Q11 single, taxable income exactly at the 0% limit (row 39,450-39,500 for line 22)",
        "status": "single",
        "taxable_income": 49450, "qualified_dividends": 10000, "capital_gain_distributions": 0,  # dollars
        "none": [4945000, 1000000, 0, 1000000, 3945000, 4945000, 4945000, 3945000, 1000000, 1000000, 1000000, 0, 54550000, 4945000, 4945000, 0, 0, 0, 1000000, 0, 0, 448900, 448900, 568900, 448900],
        "dollars": [4945000, 1000000, 0, 1000000, 3945000, 4945000, 4945000, 3945000, 1000000, 1000000, 1000000, 0, 54550000, 4945000, 4945000, 0, 0, 0, 1000000, 0, 0, 448900, 448900, 568900, 448900],
    },
    {
        "name": "Q12 married filing jointly, capital gain distributions only, ordinary part above 100,000",
        "status": "marriedFilingJointly",
        "taxable_income": 250000, "qualified_dividends": 0, "capital_gain_distributions": 100000,  # dollars
        "none": [25000000, 0, 10000000, 10000000, 15000000, 9890000, 9890000, 9890000, 0, 10000000, 0, 10000000, 61370000, 25000000, 15000000, 10000000, 10000000, 1500000, 10000000, 0, 0, 2242400, 3742400, 4519600, 3742400],
        "dollars": [25000000, 0, 10000000, 10000000, 15000000, 9890000, 9890000, 9890000, 0, 10000000, 0, 10000000, 61370000, 25000000, 15000000, 10000000, 10000000, 1500000, 10000000, 0, 0, 2242400, 3742400, 4519600, 3742400],
    },
    {
        "name": "Q13 single, taxable income just above the 0% limit: line 23 exceeds line 24, so line 25 is line 24",
        "status": "single",
        "taxable_income": 50000, "qualified_dividends": 500, "capital_gain_distributions": 0,  # dollars
        "none": [5000000, 50000, 0, 50000, 4950000, 4945000, 4945000, 4945000, 0, 50000, 0, 50000, 54550000, 5000000, 4950000, 50000, 50000, 7500, 50000, 0, 0, 569500, 577000, 575500, 575500],
        "dollars": [5000000, 50000, 0, 50000, 4950000, 4945000, 4945000, 4945000, 0, 50000, 0, 50000, 54550000, 5000000, 4950000, 50000, 50000, 7500, 50000, 0, 0, 569500, 577000, 575500, 575500],
    },
    {
        "name": "Q14 married filing jointly, line 23 exceeds line 24 (both from the Tax Table), line 25 is line 24",
        "status": "marriedFilingJointly",
        "taxable_income": 99500, "qualified_dividends": 400, "capital_gain_distributions": 0,  # dollars
        "none": [9950000, 40000, 0, 40000, 9910000, 9890000, 9890000, 9890000, 0, 40000, 0, 40000, 61370000, 9950000, 9910000, 40000, 40000, 6000, 40000, 0, 0, 1139900, 1145900, 1144700, 1144700],
        "dollars": [9950000, 40000, 0, 40000, 9910000, 9890000, 9890000, 9890000, 0, 40000, 0, 40000, 61370000, 9950000, 9910000, 40000, 40000, 6000, 40000, 0, 0, 1139900, 1145900, 1144700, 1144700],
    },
    {
        "name": "Q15 head of household, line 23 exceeds line 24, line 25 is line 24",
        "status": "headOfHousehold",
        "taxable_income": 67000, "qualified_dividends": 300, "capital_gain_distributions": 0,  # dollars
        "none": [6700000, 30000, 0, 30000, 6670000, 6620000, 6620000, 6620000, 0, 30000, 0, 30000, 57960000, 6700000, 6670000, 30000, 30000, 4500, 30000, 0, 0, 765300, 769800, 768900, 768900],
        "dollars": [6700000, 30000, 0, 30000, 6670000, 6620000, 6620000, 6620000, 0, 30000, 0, 30000, 57960000, 6700000, 6670000, 30000, 30000, 4500, 30000, 0, 0, 765300, 769800, 768900, 768900],
    },
]

LIMITS = {
    # 2026: RP-2025-32 p.13. 2025: RP-2024-40 p.7, I1040-2025 p.38 lines 6 and 13,
    # PUB550-2025 p.103 Table 4-4 (all three agree).
    2026: {
        "single": (usd("49,450"), usd("545,500")),
        "marriedFilingJointly": (usd("98,900"), usd("613,700")),
        "headOfHousehold": (usd("66,200"), usd("579,600")),
    },
    2025: {
        "single": (usd("48,350"), usd("533,400")),
        "marriedFilingJointly": (usd("96,700"), usd("600,050")),
        "headOfHousehold": (usd("64,750"), usd("566,700")),
    },
}


def stacking_tax(year, st, ti, qd, cgd, mode, limits):
    """Re-derivation of section 1(h) for qualified dividends and capital gain distributions.
    Preferential income sits on top of ordinary income: the part below the zero-rate limit is
    taxed at 0%, the part up to the 15%-rate limit at 15%, the rest at 20%; ordinary income is
    taxed as ordinary tax; the result is the smaller of that and the ordinary tax on all of
    taxable income. Written here without the worksheet's line order. Cents."""
    zero, fifteen = limits
    pref = min(ti, qd + cgd)
    ordinary = ti - pref
    in_zero = max(0, min(ti, zero) - ordinary)
    in_fifteen = max(0, min(ti, fifteen) - max(ordinary, zero))
    in_twenty = pref - in_zero - in_fifteen

    def part(cents, pct):
        h = cents * pct
        return ((h + 5000) // 10000) * 100 if mode == "dollars" else (h + 50) // 100

    with_pref = ref_ordinary(year, st, ordinary, mode) + part(in_fifteen, 15) + part(in_twenty, 20)
    return min(with_pref, ref_ordinary(year, st, ti, mode))


class WorkedExamples(unittest.TestCase):
    def test_sample_table_2026(self):
        # PUB1040-2026-DFT p.2 (pdf 3): married couple filing jointly, $25,300 -> $2,543.
        self.assertEqual(tax.tax_table_tax(2_530_000, "marriedFilingJointly"), 254_300)
        sample = [
            (25_200, 25_250, 2_779, 2_531, 2_673),
            (25_250, 25_300, 2_785, 2_537, 2_679),
            (25_300, 25_350, 2_791, 2_543, 2_685),
            (25_350, 25_400, 2_797, 2_549, 2_691),
        ]
        for lo, hi, single, mfj, hoh in sample:
            for x in (lo * 100, lo * 100 + 1, hi * 100 - 1):
                self.assertEqual(tax.tax_table_tax(x, "single"), single * 100)
                self.assertEqual(tax.tax_table_tax(x, "marriedFilingJointly"), mfj * 100)
                self.assertEqual(tax.tax_table_tax(x, "headOfHousehold"), hoh * 100)

    def test_sample_example_2025(self):
        # I1040-2025 p.68: the same couple, $25,300 -> $2,562.
        self.assertEqual(tax.tax_table_tax(2_530_000, "marriedFilingJointly", year=2025), 256_200)

    def test_rounding_rule_and_its_examples(self):
        # I1040-2025 p.23: "$1.39 becomes $1 and $2.50 becomes $3."
        self.assertEqual(tax.round_to_whole_dollar_cents(139), 100)
        self.assertEqual(tax.round_to_whole_dollar_cents(250), 300)
        for cents, want in [(0, 0), (49, 0), (50, 100), (99, 100), (100, 100), (149, 100), (150, 200), (10_049, 10_000), (10_050, 10_100)]:
            self.assertEqual(tax.round_to_whole_dollar_cents(cents), want, cents)


class PublishedRows(unittest.TestCase):
    def check_rows(self, year, rows):
        self.assertGreaterEqual(len(rows), 20)
        for lo, hi, single, mfj, hoh, page in rows:
            for st, v in (("single", single), ("marriedFilingJointly", mfj), ("headOfHousehold", hoh)):
                where = f"{year} {st} row {lo}-{hi}, pdf page {page}"
                self.assertEqual(tax.tax_table_tax(lo * 100, st, year), v * 100, f"at least: {where}")
                self.assertEqual(tax.tax_table_tax(lo * 100 + 1, st, year), v * 100, f"at least + 1 cent: {where}")
                self.assertEqual(tax.tax_table_tax((lo * 100 + hi * 100) // 2, st, year), v * 100, f"midpoint: {where}")
                self.assertEqual(tax.tax_table_tax(hi * 100 - 1, st, year), v * 100, f"but less than - 1 cent: {where}")

    def test_published_rows_2026(self):
        self.check_rows(2026, PUBLISHED_2026)

    def test_published_rows_2025(self):
        self.check_rows(2025, PUBLISHED_2025)

    def test_at_least_inclusive_but_less_than_exclusive(self):
        mfj = "marriedFilingJointly"
        self.assertEqual(tax.tax_table_tax(2_529_999, mfj), 253_700)
        self.assertEqual(tax.tax_table_tax(2_530_000, mfj), 254_300)
        self.assertEqual(tax.tax_table_tax(2_534_999, mfj), 254_300)
        self.assertEqual(tax.tax_table_tax(2_535_000, mfj), 254_900)


class FullTables(unittest.TestCase):
    def sweep(self, year, table):
        rows = table["rows"]
        self.assertEqual(len(rows), 2062)
        self.assertEqual([(r[0], r[1]) for r in rows[:5]], [(0, 5), (5, 15), (15, 25), (25, 50), (50, 75)])
        prev_hi = 0
        checked = 0
        for i, r in enumerate(rows):
            self.assertEqual(r[0], prev_hi, f"no gap or overlap at {r[0]}")
            prev_hi = r[1]
            expected = {0: 5, 5: 10, 15: 10}[r[0]] if r[0] < 25 else (25 if r[0] < 3000 else 50)
            self.assertEqual(r[1] - r[0], expected, f"row width at {r[0]}")
            for x in (r[0] * 100, r[1] * 100 - 1, (r[0] * 100 + r[1] * 100) // 2):
                self.assertEqual(tax.tax_table_band(x), (r[0] * 100, r[1] * 100))
            nxt = rows[i + 1] if i + 1 < len(rows) else None
            for st in STATUS:
                want = r[COL[st]] * 100
                where = f"{year} {st} pdf page {r[6]}"
                self.assertEqual(tax.tax_table_tax(r[0] * 100, st, year), want, f"{where} at least {r[0]}")
                self.assertEqual(tax.tax_table_tax(r[1] * 100 - 1, st, year), want, f"{where} just below {r[1]}")
                self.assertEqual(tax.tax_table_tax((r[0] * 100 + r[1] * 100) // 2, st, year), want, f"{where} midpoint")
                checked += 3
                if nxt:
                    self.assertEqual(tax.tax_table_tax(r[1] * 100, st, year), nxt[COL[st]] * 100, f"{where} at {r[1]}")
                    checked += 1
        self.assertEqual(prev_hi, 100_000)
        self.assertEqual(checked, 2062 * 3 * 3 + 2061 * 3)
        # single and married-filing-separately columns are identical in the published table
        self.assertTrue(all(r[2] == r[4] for r in rows))

    def rule_r3(self, year, table):
        # printed rate tables (typed in this file) + integer rule: midpoint, half up to a dollar
        for r in table["rows"]:
            mid = (r[0] * 100 + r[1] * 100) // 2
            for st in STATUS:
                row = RP[year][st][0]
                for q in RP[year][st]:
                    if mid > usd(q[0]):
                        row = q
                hundredths = usd(row[1]) * 100 + row[2] * (mid - usd(row[0]))
                self.assertEqual((hundredths + 5000) // 10000, r[COL[st]], f"{year} {st} row {r[0]}-{r[1]}")

    def test_2026_all_rows(self):
        self.sweep(2026, TABLE_2026)

    def test_2025_all_rows(self):
        self.sweep(2025, TABLE_2025)

    def test_2026_rule_r3(self):
        self.rule_r3(2026, TABLE_2026)

    def test_2025_rule_r3(self):
        self.rule_r3(2025, TABLE_2025)


class KnownDifference(unittest.TestCase):
    def test_table_is_not_the_exact_tax_and_the_difference_has_both_signs(self):
        # Single, row 25,300-25,350, published value $2,791 (the tax at the midpoint, $25,325).
        # Exact tax from the printed rate table (RP-2025-32 p.11: $1,240 plus 12% of the excess
        # over $12,400): $25,300 -> 2,788.00 (table $3.00 HIGHER); $25,349 -> 2,793.88 (table $2.88 LOWER).
        self.assertEqual(tax.tax_table_tax(2_530_000, "single"), 279_100)
        self.assertEqual(ref_schedule_cents(2026, "single", 2_530_000), 278_800)
        self.assertEqual(tax.tax_table_tax(2_534_900, "single"), 279_100)
        self.assertEqual(ref_schedule_cents(2026, "single", 2_534_900), 279_388)
        # At most the rate times half the row width plus 50 cents, in every row below $100,000
        # (22% x $25 + $0.50 = $6.00 at most; my arithmetic).
        for st in STATUS:
            for r in TABLE_2026["rows"]:
                x = r[0] * 100
                bound = (r[1] - r[0]) * 11 + 50  # 22% of half the row width, in cents, plus 50
                self.assertLessEqual(abs(tax.tax_table_tax(x, st) - ref_schedule_cents(2026, st, x)), bound, f"{st} {r[0]}")


class RangeLimits(unittest.TestCase):
    def test_table_refuses_outside_range(self):
        for args in ((-1, "single"), (10_000_000, "single"), (50_000_000, "headOfHousehold")):
            with self.assertRaises(ValueError):
                tax.tax_table_tax(*args)
        with self.assertRaises(ValueError):
            tax.tax_table_tax(10_000_000, "marriedFilingJointly", year=2025)
        self.assertEqual(tax.tax_table_tax(9_999_999, "single"), 1_670_700)
        self.assertEqual(tax.tax_table_tax(9_999_999, "marriedFilingJointly"), 1_150_100)
        self.assertEqual(tax.tax_table_tax(9_999_999, "headOfHousehold"), 1_489_600)
        self.assertEqual(tax.tax_table_tax(0, "single"), 0)


class Worksheet(unittest.TestCase):
    def test_hand_worked_values(self):
        # tax = income x percent - subtraction; PUB1040-2026-DFT p.14-15 printed rows.
        cases = [
            ("single", "100,000", "16,712"),  # 22,000.00 - 5,288.00
            ("single", "105,700", "17,966"),
            ("single", "201,775", "41,024"),
            ("single", "256,225", "58,448"),
            ("single", "640,600", "192,979.25"),
            ("single", "1,000,000", "325,957.25"),
            ("marriedFilingJointly", "100,000", "11,504"),  # 12,000.00 - 496.00
            ("marriedFilingJointly", "100,800", "11,600"),
            ("marriedFilingJointly", "211,400", "35,932"),
            ("marriedFilingJointly", "768,700", "206,583.50"),
            ("marriedFilingJointly", "1,000,000", "292,164.50"),
            ("headOfHousehold", "100,000", "14,901"),  # 22,000.00 - 7,099.00
            ("headOfHousehold", "105,700", "16,155"),
            ("headOfHousehold", "201,750", "39,207"),
            ("headOfHousehold", "1,000,000", "324,149"),
        ]
        for st, income, want in cases:
            self.assertEqual(tax.tax_computation_worksheet_tax(usd(income), st), usd(want), f"{st} {income}")

    def test_worksheet_agrees_with_printed_rate_tables(self):
        rng = make_rng(20261117)
        for year in (2026, 2025):
            for st in STATUS:
                edges = [usd(r[0]) for r in RP[year][st] if usd(r[0]) >= tax.TABLE_LIMIT_CENTS]
                incomes = [10_000_000, 10_000_100, 20_000_000, 100_000_000]
                for e in edges:
                    incomes += [e - 100, e, e + 100]
                incomes += [(100_000 + rng(900_000)) * 100 for _ in range(600)]
                for x in incomes:
                    self.assertEqual(
                        tax.tax_computation_worksheet_tax(x, st, year),
                        ref_schedule_cents(year, st, x),
                        f"{year} {st} {x} cents",
                    )

    def test_refuses_below_100000_and_meets_the_table_closely(self):
        for x in (9_999_999, 0):
            with self.assertRaises(ValueError):
                tax.tax_computation_worksheet_tax(x, "single")
        for st in STATUS:
            just_below = tax.tax_table_tax(9_999_999, st)
            at = tax.tax_computation_worksheet_tax(10_000_000, st)
            self.assertTrue(just_below <= at <= just_below + 600, f"{st}: {just_below} then {at}")

    def test_ordinary_tax_chooses(self):
        for st in STATUS:
            self.assertEqual(tax.ordinary_tax(9_999_999, st), tax.tax_table_tax(9_999_999, st))
            self.assertEqual(tax.ordinary_tax(10_000_000, st), tax.tax_computation_worksheet_tax(10_000_000, st))
            self.assertEqual(tax.ordinary_tax(0, st), 0)
            self.assertEqual(tax.ordinary_tax(2_530_000, st), tax.tax_table_tax(2_530_000, st))
            self.assertEqual(tax.ordinary_tax(50_000_000, st), tax.tax_computation_worksheet_tax(50_000_000, st))
        self.assertEqual(tax.ordinary_tax(2_530_000, "marriedFilingJointly"), 254_300)
        self.assertEqual(tax.ordinary_tax(10_000_000, "single"), 1_671_200)
        with self.assertRaises(ValueError):
            tax.ordinary_tax(-1, "single")


class Rounding(unittest.TestCase):
    def test_dollars_mode_rounds_income_first_at_a_table_row(self):
        mfj = "marriedFilingJointly"
        self.assertEqual(tax.tax_table_tax(2_529_950, mfj), 253_700)
        self.assertEqual(tax.tax_table_tax(2_529_950, mfj, rounding="dollars"), 254_300)
        self.assertEqual(tax.tax_table_tax(2_529_949, mfj, rounding="dollars"), 253_700)
        self.assertEqual(tax.tax_table_tax(2_530_049, mfj, rounding="dollars"), 254_300)
        self.assertEqual(tax.tax_table_tax(2_534_950, mfj, rounding="dollars"), 254_900)
        self.assertEqual(tax.ordinary_tax(9_999_950, "single", rounding="dollars"), 1_671_200)
        with self.assertRaises(ValueError):
            tax.tax_table_tax(9_999_950, "single", rounding="dollars")

    def test_worksheet_with_cents_and_dollars_mode(self):
        self.assertEqual(tax.tax_computation_worksheet_tax(usd("123,456.50"), "single"), usd("22,227.56"))
        self.assertEqual(tax.tax_computation_worksheet_tax(usd("123,456.50"), "single", rounding="dollars"), usd("22,228"))
        self.assertEqual(tax.tax_computation_worksheet_tax(usd("123,456.49"), "single", rounding="dollars"), usd("22,227"))
        self.assertEqual(tax.tax_computation_worksheet_tax(usd("640,600"), "single", rounding="dollars"), usd("192,979"))
        self.assertEqual(tax.tax_computation_worksheet_tax(usd("768,700"), "marriedFilingJointly", rounding="dollars"), usd("206,584"))


class QualifiedDividends(unittest.TestCase):
    def test_hand_worked_cases(self):
        for c in QD_CASES_2026:
            for mode in ("none", "dollars"):
                with self.subTest(case=c["name"], mode=mode):
                    got = tax.qualified_dividends_tax(
                        c["taxable_income"] * 100,
                        c["qualified_dividends"] * 100,
                        c["capital_gain_distributions"] * 100,
                        c["status"],
                        rounding=mode,
                    )
                    want = {f"line{i + 1}": v for i, v in enumerate(c[mode])}
                    self.assertEqual(got["lines"], want)
                    self.assertEqual(got["tax"], want["line25"])

    def test_line_relations(self):
        for c in QD_CASES_2026:
            L = {i + 1: v for i, v in enumerate(c["none"])}
            self.assertEqual(L[4], L[2] + L[3])
            self.assertEqual(L[5], max(0, L[1] - L[4]))
            self.assertEqual(L[9], L[7] - L[8])
            self.assertEqual(L[12], L[10] - L[11])
            self.assertEqual(L[20], L[10] - L[19])
            self.assertEqual(L[23], L[18] + L[21] + L[22])
            self.assertEqual(L[25], min(L[23], L[24]))

    def test_no_preferential_income_is_ordinary_tax(self):
        rng = make_rng(7)
        for st in STATUS:
            for i in range(100):
                ti = rng(400_000) * 100 + (0 if i == 0 else rng(100))
                r = tax.qualified_dividends_tax(ti, 0, 0, st)
                self.assertEqual(r["tax"], tax.ordinary_tax(ti, st))

    def test_equals_stacking_cross_check(self):
        rng = make_rng(424242)
        count = 0
        for year in (2026, 2025):
            for st in STATUS:
                lim = LIMITS[year][st]
                for i in range(200):
                    scale = (60_000, 150_000, 300_000, 900_000)[rng(4)]
                    ti = rng(scale) * 100
                    qd = rng(max(1, scale // 2)) * 100
                    cgd = 0 if rng(3) == 0 else rng(max(1, scale // 3)) * 100
                    if i % 5 == 1:  # just above the zero-rate limit, where line 23 can exceed line 24
                        ti = lim[0] + rng(2500) * 100
                        qd = rng(3000) * 100
                        cgd = 0
                    if i % 7 == 0:
                        qd = 0
                    if i % 11 == 0:
                        cgd = 0
                    if i % 13 == 0:
                        qd = max(0, lim[0] - 100 * rng(500))
                        cgd = 0
                    for mode in ("none", "dollars"):
                        got = tax.qualified_dividends_tax(ti, qd, cgd, st, year, mode)["tax"]
                        want = stacking_tax(year, st, ti, qd, cgd, mode, lim)
                        self.assertEqual(got, want, f"{year} {st} {mode}: ti={ti} qd={qd} cgd={cgd}")
                        count += 1
        self.assertEqual(count, 2400)

    def test_invariants(self):
        rng = make_rng(99)
        for st in STATUS:
            for _ in range(300):
                ti = rng(1_000_000) * 100 + rng(100)
                qd = rng(200_000) * 100 + rng(100)
                cgd = rng(100_000) * 100
                r = tax.qualified_dividends_tax(ti, qd, cgd, st)
                L = r["lines"]
                self.assertTrue(0 <= r["tax"] <= tax.ordinary_tax(ti, st))
                self.assertTrue(L["line9"] <= L["line7"] and L["line9"] <= L["line10"])
                self.assertTrue(L["line17"] <= L["line12"] and L["line17"] <= L["line16"])
                self.assertTrue(L["line20"] >= 0 and L["line12"] >= 0 and L["line16"] >= 0)
                self.assertEqual(L["line25"], r["tax"])

    def test_lines_6_and_13_amounts(self):
        # RP-2025-32 p.13 section 4.03 (2026) and RP-2024-40 p.7 section 2.03 (2025).
        rp2026 = {"single": ("49,450", "545,500"), "marriedFilingJointly": ("98,900", "613,700"), "headOfHousehold": ("66,200", "579,600")}
        rp2025 = {"single": ("48,350", "533,400"), "marriedFilingJointly": ("96,700", "600,050"), "headOfHousehold": ("64,750", "566,700")}
        for year, printed in ((2026, rp2026), (2025, rp2025)):
            for st in STATUS:
                self.assertEqual(tax.YEAR_PARAMS[year]["qdcg"][st], (usd(printed[st][0]), usd(printed[st][1])))
                lines = tax.qualified_dividends_tax(0, 0, 0, st, year)["lines"]
                self.assertEqual((lines["line6"], lines["line13"]), (usd(printed[st][0]), usd(printed[st][1])))


class ConstantsAndRefusals(unittest.TestCase):
    def test_rate_table_constants_equal_printed_tables(self):
        for year in (2026, 2025):
            for st in STATUS:
                got = [tuple(r) for r in tax.YEAR_PARAMS[year]["brackets"][st]]
                want = [(usd(r[0]), usd(r[1]), r[2]) for r in RP[year][st]]
                self.assertEqual(got, want, f"{year} {st}")

    def test_only_three_statuses(self):
        self.assertEqual(tax.FILING_STATUSES, ("single", "marriedFilingJointly", "headOfHousehold"))
        for bad in ("marriedFilingSeparately", "qualifiedSurvivingSpouse", "SINGLE", "", None, 3):
            with self.assertRaises(ValueError, msg=str(bad)):
                tax.tax_table_tax(100_000, bad)
            with self.assertRaises(ValueError, msg=str(bad)):
                tax.tax_computation_worksheet_tax(20_000_000, bad)
            with self.assertRaises(ValueError, msg=str(bad)):
                tax.ordinary_tax(100_000, bad)
            with self.assertRaises(ValueError, msg=str(bad)):
                tax.qualified_dividends_tax(1, 0, 0, bad)

    def test_money_must_be_whole_non_negative_cents(self):
        for bad in (1.5, float("nan"), float("inf"), "100", None, True, [1]):
            with self.assertRaises(TypeError, msg=str(bad)):
                tax.tax_table_tax(bad, "single")
            with self.assertRaises(TypeError, msg=str(bad)):
                tax.ordinary_tax(bad, "single")
        with self.assertRaises(ValueError):
            tax.tax_computation_worksheet_tax(10_000_000_000_001, "single")
        with self.assertRaises(ValueError):
            tax.qualified_dividends_tax(100, -1, 0, "single")
        with self.assertRaises(TypeError):
            tax.qualified_dividends_tax(100, 0, 0.5, "single")
        with self.assertRaises(ValueError):
            tax.tax_table_tax(100, "single", year=2024)
        with self.assertRaises(ValueError):
            tax.tax_table_tax(100, "single", rounding="cents")
        self.assertEqual(
            tax.tax_computation_worksheet_tax(10_000_000_000_000, "single"),
            usd("37,000,000,000") - usd("44,042.75"),
        )


if __name__ == "__main__":
    unittest.main()
