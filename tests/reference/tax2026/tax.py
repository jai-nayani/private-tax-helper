"""Independent federal income tax function: Tax Table, Tax Computation Worksheet, and the
Qualified Dividends and Capital Gain Tax Worksheet. Tax year 2026 (draft-based), with tax
year 2025 (final) alongside so the construction rule can be checked against a final table.

Python port of tax.mjs. Standard library only. Integers only: all money is integer cents and
there is no floating-point arithmetic anywhere in this file. Written from the same IRS
primary sources as tax.mjs (tests/sources/SOURCES.md), not from any engine.

Source ids and pages used in the comments (full list: tests/sources/SOURCES.md):
  RP-2025-32        Rev. Proc. 2025-32 (2026 inflation adjustments), final.
  RP-2024-40        Rev. Proc. 2024-40 (2025 inflation adjustments), final.
  PUB1040-2026-DFT  Publication 1040 (2026) "Tax and Earned Income Credit Tables", DRAFT.
                    "p.N" is the printed page; the PDF page is N + 1.
  I1040-2025        Instructions for Form 1040 (2025), final, Feb 25, 2026.
  PUB550-2025       Publication 550 (2025), final.

Rules implemented (also listed with sources in README.md):
  R1  Below $100,000 of taxable income the Tax Table is used; at or above, the Tax
      Computation Worksheet. I1040-2025 p.36; PUB1040-2026-DFT p.13 and p.14.
  R2  Tax Table rows: narrow at the bottom ($0-5, 5-15, 15-25, 25-50), then $25 wide to
      $3,000, then $50 wide to $100,000. "At least" inclusive, "but less than" exclusive.
      PUB1040-2026-DFT pp.2-13; I1040-2025 pp.68-79.
  R3  The tax shown for a row is the section 1 rate-table tax at the MIDPOINT of the row,
      rounded half up to a whole dollar. No fetched IRS document states this sentence; it is
      the rule that reproduces all 2,062 rows x 4 columns of the 2026 draft table and of the
      2025 final table. 26 U.S.C. 3(a)(1) (USC26-S3) says only "computed on the basis of
      the rates prescribed by section 1".
  R4  Round to whole dollars: drop under 50 cents, raise 50 to 99 cents to the next dollar.
      I1040-2025 p.23.
  R5  Qualified Dividends and Capital Gain Tax Worksheet, lines 1 to 25: I1040-2025 p.38
      (final 2025). 2026: same layout, lines 6 and 13 from RP-2025-32 p.13 (DRAFT-BASED).
"""

FILING_STATUSES = ("single", "marriedFilingJointly", "headOfHousehold")

# Most the functions accept: $100 billion. (Python integers are unbounded; the limit keeps
# this port identical to tax.mjs.)
MAX_CENTS = 10_000_000_000_000

# The Tax Table is used below this amount; the worksheet from this amount up. R1.
# I1040-2025 p.36; PUB1040-2026-DFT p.13, p.14.
TABLE_LIMIT_CENTS = 10_000_000

# Rate tables, section 1(j). Each row is (over_cents, base_cents, percent): for taxable
# income x above `over`, tax = base + percent% of (x - over). First row: 10% of the income.
# Worksheet rows are (upper_cents or None, percent, subtraction_cents): the row applies when
# income is at or below `upper` (None = no limit); tax = income x percent - subtraction.
YEAR_PARAMS = {
    2026: {
        "label": "2026 (rates final; Tax Table and worksheet DRAFT)",
        "brackets": {
            # RP-2025-32 p.11, Table 3, section 1(j)(2)(C), unmarried individuals.
            "single": (
                (0, 0, 10),
                (1_240_000, 124_000, 12),  # over $12,400: $1,240 plus 12%
                (5_040_000, 580_000, 22),  # over $50,400: $5,800 plus 22%
                (10_570_000, 1_796_600, 24),  # over $105,700: $17,966 plus 24%
                (20_177_500, 4_102_400, 32),  # over $201,775: $41,024 plus 32%
                (25_622_500, 5_844_800, 35),  # over $256,225: $58,448 plus 35%
                (64_060_000, 19_297_925, 37),  # over $640,600: $192,979.25 plus 37%
            ),
            # RP-2025-32 p.10, Table 1, section 1(j)(2)(A), married filing jointly.
            "marriedFilingJointly": (
                (0, 0, 10),
                (2_480_000, 248_000, 12),  # over $24,800: $2,480 plus 12%
                (10_080_000, 1_160_000, 22),  # over $100,800: $11,600 plus 22%
                (21_140_000, 3_593_200, 24),  # over $211,400: $35,932 plus 24%
                (40_355_000, 8_204_800, 32),  # over $403,550: $82,048 plus 32%
                (51_245_000, 11_689_600, 35),  # over $512,450: $116,896 plus 35%
                (76_870_000, 20_658_350, 37),  # over $768,700: $206,583.50 plus 37%
            ),
            # RP-2025-32 pp.10-11, Table 2, section 1(j)(2)(B), heads of households.
            "headOfHousehold": (
                (0, 0, 10),
                (1_770_000, 177_000, 12),  # over $17,700: $1,770 plus 12%
                (6_745_000, 774_000, 22),  # over $67,450: $7,740 plus 22%
                (10_570_000, 1_615_500, 24),  # over $105,700: $16,155 plus 24%
                (20_175_000, 3_920_700, 32),  # over $201,750: $39,207 plus 32%
                (25_620_000, 5_663_100, 35),  # over $256,200: $56,631 plus 35%
                (64_060_000, 19_117_100, 37),  # over $640,600: $191,171 plus 37%
            ),
        },
        "worksheet": {
            # PUB1040-2026-DFT p.14 (pdf 15), 2026 Tax Computation Worksheet, Section A, Single.
            "single": (
                (10_570_000, 22, 528_800),  # at least $100,000 but not over $105,700: x 22% - $5,288.00
                (20_177_500, 24, 740_200),  # over $105,700 but not over $201,775: x 24% - $7,402.00
                (25_622_500, 32, 2_354_400),  # over $201,775 but not over $256,225: x 32% - $23,544.00
                (64_060_000, 35, 3_123_075),  # over $256,225 but not over $640,600: x 35% - $31,230.75
                (None, 37, 4_404_275),  # over $640,600: x 37% - $44,042.75
            ),
            # PUB1040-2026-DFT p.14 (pdf 15), Section B, Married filing jointly.
            "marriedFilingJointly": (
                (10_080_000, 12, 49_600),  # at least $100,000 but not over $100,800: x 12% - $496.00
                (21_140_000, 22, 1_057_600),  # over $100,800 but not over $211,400: x 22% - $10,576.00
                (40_355_000, 24, 1_480_400),  # over $211,400 but not over $403,550: x 24% - $14,804.00
                (51_245_000, 32, 4_708_800),  # over $403,550 but not over $512,450: x 32% - $47,088.00
                (76_870_000, 35, 6_246_150),  # over $512,450 but not over $768,700: x 35% - $62,461.50
                (None, 37, 7_783_550),  # over $768,700: x 37% - $77,835.50
            ),
            # PUB1040-2026-DFT p.15 (pdf 16), Section D, Head of household.
            "headOfHousehold": (
                (10_570_000, 22, 709_900),  # at least $100,000 but not over $105,700: x 22% - $7,099.00
                (20_175_000, 24, 921_300),  # over $105,700 but not over $201,750: x 24% - $9,213.00
                (25_620_000, 32, 2_535_300),  # over $201,750 but not over $256,200: x 32% - $25,353.00
                (64_060_000, 35, 3_303_900),  # over $256,200 but not over $640,600: x 35% - $33,039.00
                (None, 37, 4_585_100),  # over $640,600: x 37% - $45,851.00
            ),
        },
        # RP-2025-32 p.13, section 4.03 "Maximum Capital Gains Rate": maximum zero rate amount
        # and maximum 15% rate amount = worksheet lines 6 and 13 (mapping checked for 2025
        # below). Single = "All Other Individuals".
        "qdcg": {
            "single": (4_945_000, 54_550_000),  # $49,450 / $545,500
            "marriedFilingJointly": (9_890_000, 61_370_000),  # $98,900 / $613,700
            "headOfHousehold": (6_620_000, 57_960_000),  # $66,200 / $579,600
        },
    },
    2025: {
        "label": "2025 (final)",
        "brackets": {
            # RP-2024-40 p.6, Table 3, unmarried individuals.
            "single": (
                (0, 0, 10),
                (1_192_500, 119_250, 12),  # over $11,925: $1,192.50 plus 12%
                (4_847_500, 557_850, 22),  # over $48,475: $5,578.50 plus 22%
                (10_335_000, 1_765_100, 24),  # over $103,350: $17,651 plus 24%
                (19_730_000, 4_019_900, 32),  # over $197,300: $40,199 plus 32%
                (25_052_500, 5_723_100, 35),  # over $250,525: $57,231 plus 35%
                (62_635_000, 18_876_975, 37),  # over $626,350: $188,769.75 plus 37%
            ),
            # RP-2024-40 p.5, Table 1, married filing jointly.
            "marriedFilingJointly": (
                (0, 0, 10),
                (2_385_000, 238_500, 12),  # over $23,850: $2,385 plus 12%
                (9_695_000, 1_115_700, 22),  # over $96,950: $11,157 plus 22%
                (20_670_000, 3_530_200, 24),  # over $206,700: $35,302 plus 24%
                (39_460_000, 8_039_800, 32),  # over $394,600: $80,398 plus 32%
                (50_105_000, 11_446_200, 35),  # over $501,050: $114,462 plus 35%
                (75_160_000, 20_215_450, 37),  # over $751,600: $202,154.50 plus 37%
            ),
            # RP-2024-40 p.5, Table 2, heads of households.
            "headOfHousehold": (
                (0, 0, 10),
                (1_700_000, 170_000, 12),  # over $17,000: $1,700 plus 12%
                (6_485_000, 744_200, 22),  # over $64,850: $7,442 plus 22%
                (10_335_000, 1_591_200, 24),  # over $103,350: $15,912 plus 24%
                (19_730_000, 3_846_000, 32),  # over $197,300: $38,460 plus 32%
                (25_050_000, 5_548_400, 35),  # over $250,500: $55,484 plus 35%
                (62_635_000, 18_703_150, 37),  # over $626,350: $187,031.50 plus 37%
            ),
        },
        "worksheet": {
            # I1040-2025 p.80, 2025 Tax Computation Worksheet, Section A, Single.
            "single": (
                (10_335_000, 22, 508_600),  # at least $100,000 but not over $103,350: x 22% - $5,086.00
                (19_730_000, 24, 715_300),  # over $103,350 but not over $197,300: x 24% - $7,153.00
                (25_052_500, 32, 2_293_700),  # over $197,300 but not over $250,525: x 32% - $22,937.00
                (62_635_000, 35, 3_045_275),  # over $250,525 but not over $626,350: x 35% - $30,452.75
                (None, 37, 4_297_975),  # over $626,350: x 37% - $42,979.75
            ),
            # I1040-2025 p.80, Section B, Married filing jointly.
            "marriedFilingJointly": (
                (20_670_000, 22, 1_017_200),  # at least $100,000 but not over $206,700: x 22% - $10,172.00
                (39_460_000, 24, 1_430_600),  # over $206,700 but not over $394,600: x 24% - $14,306.00
                (50_105_000, 32, 4_587_400),  # over $394,600 but not over $501,050: x 32% - $45,874.00
                (75_160_000, 35, 6_090_550),  # over $501,050 but not over $751,600: x 35% - $60,905.50
                (None, 37, 7_593_750),  # over $751,600: x 37% - $75,937.50
            ),
            # I1040-2025 p.80, Section D, Head of household.
            "headOfHousehold": (
                (10_335_000, 22, 682_500),  # at least $100,000 but not over $103,350: x 22% - $6,825.00
                (19_730_000, 24, 889_200),  # over $103,350 but not over $197,300: x 24% - $8,892.00
                (25_050_000, 32, 2_467_600),  # over $197,300 but not over $250,500: x 32% - $24,676.00
                (62_635_000, 35, 3_219_100),  # over $250,500 but not over $626,350: x 35% - $32,191.00
                (None, 37, 4_471_800),  # over $626,350: x 37% - $44,718.00
            ),
        },
        # I1040-2025 p.38, Qualified Dividends and Capital Gain Tax Worksheet, lines 6 and 13.
        # Same amounts: RP-2024-40 p.7 section 2.03; PUB550-2025 p.103 Table 4-4.
        "qdcg": {
            "single": (4_835_000, 53_340_000),  # $48,350 / $533,400
            "marriedFilingJointly": (9_670_000, 60_005_000),  # $96,700 / $600,050
            "headOfHousehold": (6_475_000, 56_670_000),  # $64,750 / $566,700
        },
    },
}


def _check_cents(name, v):
    # bool is a subclass of int in Python; a flag is not an amount.
    if isinstance(v, bool) or not isinstance(v, int):
        raise TypeError(f"{name} must be an integer number of cents")
    if v < 0:
        raise ValueError(f"{name} must not be negative")
    if v > MAX_CENTS:
        raise ValueError(f"{name} is above the supported limit of {MAX_CENTS} cents")


def round_to_whole_dollar_cents(cents):
    """Round a non-negative amount of cents to a whole dollar, half up (rule R4).

    I1040-2025 p.23: "drop amounts under 50 cents and increase amounts from 50 to 99 cents to
    the next dollar. For example, $1.39 becomes $1 and $2.50 becomes $3."
    """
    _check_cents("cents", cents)
    return ((cents + 50) // 100) * 100


def _year_params(year):
    year = 2026 if year is None else year
    if year not in YEAR_PARAMS:
        raise ValueError(f"tax year {year} is not supported (2025 and 2026 only)")
    return YEAR_PARAMS[year]


def _rounding_mode(rounding):
    rounding = "none" if rounding is None else rounding
    if rounding not in ("none", "dollars"):
        raise ValueError("rounding must be 'none' or 'dollars'")
    return rounding


def _check_status(status):
    if status not in FILING_STATUSES:
        raise ValueError(
            f"filing status {status!r} is not covered; v1 covers single, "
            "marriedFilingJointly, headOfHousehold only (decision D-44)"
        )
    return status


def _prepare(name, v, rounding):
    _check_cents(name, v)
    return round_to_whole_dollar_cents(v) if _rounding_mode(rounding) == "dollars" else v


def tax_table_band(taxable_income_cents):
    """The Tax Table row containing an income, as (at_least_cents, but_less_than_cents). R2.

    Narrow rows at the bottom: $0-5, $5-15, $15-25 (PUB1040-2026-DFT p.2: rows "0 5", "5 15",
    "15 25"); then $25 wide from $25 (first row "25 50") up to $3,000; then $50 wide from
    $3,000 (first row "3,000 3,050") up to $100,000 (last row "99,950 100,000",
    PUB1040-2026-DFT p.13). Same row structure in I1040-2025 pp.68-79.
    """
    x = taxable_income_cents
    if x < 500:
        return (0, 500)  # row "0 5": PUB1040-2026-DFT p.2; I1040-2025 p.68
    if x < 1_500:
        return (500, 1_500)  # row "5 15": same pages
    if x < 2_500:
        return (1_500, 2_500)  # row "15 25": same pages
    if x < 300_000:
        # From $25 (row "25 50") to $3,000 the rows are $25 wide (2_500 cents): PUB1040-2026-DFT p.2.
        low = 2_500 + ((x - 2_500) // 2_500) * 2_500
        return (low, low + 2_500)
    # From $3,000 (row "3,000 3,050") to $100,000 the rows are $50 wide (5_000 cents):
    # PUB1040-2026-DFT p.3 to p.13; I1040-2025 pp.69-79.
    low = 300_000 + ((x - 300_000) // 5_000) * 5_000
    return (low, low + 5_000)


def _schedule_tax_to_whole_dollar(brackets, mid_cents):
    """Tax from the rate table at income mid_cents, rounded half up to a whole dollar."""
    row = brackets[0]
    for r in brackets:
        if mid_cents > r[0]:
            row = r
    over, base, pct = row
    # Tax in dollars = (base_c * 100 + pct * (mid_c - over_c)) / 10000. Half up to a dollar (R3, R4:
    # the +5_000 is half of 10_000; I1040-2025 p.23).
    numerator = base * 100 + pct * (mid_cents - over)
    return ((numerator + 5_000) // 10_000) * 100


def tax_table_tax(taxable_income_cents, status, year=None, rounding=None):
    """The tax a person reads from the Tax Table. Rule R3. Raises ValueError outside the
    table: negative, or $100,000 or more. Returns cents (a whole-dollar amount, as printed)."""
    p = _year_params(year)
    st = _check_status(status)
    x = _prepare("taxable_income_cents", taxable_income_cents, rounding)
    if x >= TABLE_LIMIT_CENTS:
        raise ValueError(
            "taxable income of $100,000 or more is outside the Tax Table; "
            "use the Tax Computation Worksheet"
        )
    low, high = tax_table_band(x)
    mid = (low + high) // 2  # low and high are multiples of 500, so this is exact
    return _schedule_tax_to_whole_dollar(p["brackets"][st], mid)


def tax_computation_worksheet_tax(taxable_income_cents, status, year=None, rounding=None):
    """Tax Computation Worksheet - Line 16, for taxable income of $100,000 or more.

    First row whose upper limit is not below the income; (c) = (a) x (b); tax = (c) - (d).
    Raises ValueError below $100,000. Rounding 'none': exact to the cent (half up at the cent
    if the income itself has cents; the IRS states no rule for that case). Rounding
    'dollars': income and result are whole dollars (rule R4)."""
    p = _year_params(year)
    st = _check_status(status)
    mode = _rounding_mode(rounding)
    x = _prepare("taxable_income_cents", taxable_income_cents, rounding)
    if x < TABLE_LIMIT_CENTS:
        raise ValueError(
            "taxable income below $100,000 is outside the Tax Computation Worksheet; "
            "use the Tax Table"
        )
    rows = p["worksheet"][st]
    row = rows[-1]
    for r in rows:
        if r[0] is None or x <= r[0]:
            row = r
            break
    _, pct, subtraction_cents = row
    hundredths_of_cent = x * pct - subtraction_cents * 100
    if mode == "dollars":
        return ((hundredths_of_cent + 5_000) // 10_000) * 100
    return (hundredths_of_cent + 50) // 100


def ordinary_tax(taxable_income_cents, status, year=None, rounding=None):
    """Tax Table below $100,000, Tax Computation Worksheet at or above (rule R1). With
    rounding 'dollars' the choice is made on the rounded income."""
    x = _prepare("taxable_income_cents", taxable_income_cents, rounding)
    if x < TABLE_LIMIT_CENTS:
        return tax_table_tax(x, status, year, rounding)
    return tax_computation_worksheet_tax(x, status, year, rounding)


def _percent_of(cents, pct, mode):
    hundredths_of_cent = cents * pct
    if mode == "dollars":
        return ((hundredths_of_cent + 5_000) // 10_000) * 100
    return (hundredths_of_cent + 50) // 100


def qualified_dividends_tax(
    taxable_income_cents,
    qualified_dividends_cents,
    capital_gain_distributions_cents,
    status,
    year=None,
    rounding=None,
):
    """Qualified Dividends and Capital Gain Tax Worksheet - Line 16 (no Schedule D, no Form
    2555). Layout: I1040-2025 p.38. For 2026 only lines 6 and 13 change, to the amounts in
    RP-2025-32 p.13 (DRAFT-BASED). Returns {"tax": cents, "lines": {"line1": ..., ...}}."""
    p = _year_params(year)
    status = _check_status(status)
    mode = _rounding_mode(rounding)
    zero_max, fifteen_max = p["qdcg"][status]

    line1 = _prepare("taxable_income_cents", taxable_income_cents, rounding)  # Form 1040 line 15
    line2 = _prepare("qualified_dividends_cents", qualified_dividends_cents, rounding)  # line 3a
    line3 = _prepare("capital_gain_distributions_cents", capital_gain_distributions_cents, rounding)  # line 7a
    line4 = line2 + line3
    line5 = max(0, line1 - line4)
    line6 = zero_max  # $48,350 (2025) single; $96,700 MFJ; $64,750 HOH. 2026: RP-2025-32 p.13
    line7 = min(line1, line6)
    line8 = min(line5, line7)
    line9 = line7 - line8  # taxed at 0%
    line10 = min(line1, line4)
    line11 = line9
    line12 = line10 - line11
    line13 = fifteen_max  # $533,400 (2025) single; $600,050 MFJ; $566,700 HOH. 2026: RP-2025-32 p.13
    line14 = min(line1, line13)
    line15 = line5 + line9
    line16 = max(0, line14 - line15)
    line17 = min(line12, line16)
    line18 = _percent_of(line17, 15, mode)  # multiply line 17 by 15%: I1040-2025 p.38
    line19 = line9 + line17
    line20 = line10 - line19
    line21 = _percent_of(line20, 20, mode)  # multiply line 20 by 20%: I1040-2025 p.38
    line22 = ordinary_tax(line5, status, year, rounding)
    line23 = line18 + line21 + line22
    line24 = ordinary_tax(line1, status, year, rounding)
    line25 = min(line23, line24)

    lines = {
        "line1": line1, "line2": line2, "line3": line3, "line4": line4, "line5": line5,
        "line6": line6, "line7": line7, "line8": line8, "line9": line9, "line10": line10,
        "line11": line11, "line12": line12, "line13": line13, "line14": line14,
        "line15": line15, "line16": line16, "line17": line17, "line18": line18,
        "line19": line19, "line20": line20, "line21": line21, "line22": line22,
        "line23": line23, "line24": line24, "line25": line25,
    }
    return {"tax": line25, "lines": lines}
