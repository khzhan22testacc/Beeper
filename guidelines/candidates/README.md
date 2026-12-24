# Guideline candidates, by subspecialty

Long lists of high-yield guidelines to choose from, one file per subspecialty. Nothing here is in the tracker or the question banks yet: once you pick a guideline, it moves into [`../tracker/guidelines.csv`](../tracker/guidelines.csv) and its recommendations get extracted the same way as respirology.

Versions and links were checked by web search on the date in the `checked` column. Canadian guidelines are listed alongside the international ones Canadian staff use.

## Files

| Subspecialty | File | Rows | Status |
|---|---|---|---|
| Cardiology | [cardiology.csv](cardiology.csv) | 54 | Ready for your pick |
| Infectious disease | [infectious-disease.csv](infectious-disease.csv) | 48 | Ready for your pick |
| Gastroenterology and hepatology | [gastroenterology-hepatology.csv](gastroenterology-hepatology.csv) | 47 | Ready for your pick |
| Nephrology | [nephrology.csv](nephrology.csv) | 38 | Ready for your pick |
| Endocrinology | [endocrinology.csv](endocrinology.csv) | 45 | Ready for your pick |
| Hematology | [hematology.csv](hematology.csv) | 46 | Ready for your pick |
| Respirology | already in [`../tracker/`](../tracker/README.md) | | Done |

Other Royal College IM subspecialties get added here one file each, in the same format.

## How to pick

Either way works:

- **On GitHub:** open the file, press the pencil, and type `yes` (or `no`) in the `pick` column for each row. Commit.
- **Tell Claude:** list the codes you want (for example `CCSAF20, ACCACS25, ESCMP25`), or "all tier 1".

## Columns

- **pick**: blank until you choose; `yes` or `no`.
- **tier**: 1 = must-know for the exam and the wards, 2 = high-yield, 3 = useful reference (often an alternative to a tier 1 or 2 pick).
- **code**: the code it would get in the tracker. `PH22` and `CAP19` are already there. A guideline on two lists has the same code on both.
- **guideline, society, year, topic**: what it is. Rows are grouped by topic.
- **canadian**: `yes` for Canadian sources (for example CCS, Hypertension Canada, PHAC, AMMI Canada, CASL, CAG, CSN, Diabetes Canada, Osteoporosis Canada, Thrombosis Canada, Ontario Health).
- **why_high_yield**: what it changed or what it's the reference for, in a line.
- **url**: the guideline's official page (society site, journal DOI or PubMed).
- **free_full_text**: whether the full text looked free to read. `unknown` means not confirmed.
- **also_on**: other subspecialty lists the guideline belongs to.
- **notes**: what it replaced, companion documents, and anything not yet confirmed.
- **checked**: date the version and link were checked.

Some rows are practice updates, position statements or consensus statements rather than formal guidelines; the notes say so.
