# Guideline tracker

One row per guideline recommendation, with the guideline's own wording, a link that lands on it, the Beeper question that tests it, and two checks: an agent's and yours.

## Files

| File | What it is |
|---|---|
| `recommendations.csv` | **Source of truth.** One row per recommendation. GitHub shows it as a searchable table. |
| `guidelines.csv` | One row per guideline: code, link, whether it can be read, and link type (HTML highlight or PDF page). |
| `tracker.json` | Built from the two CSVs for the review page. Don't edit. |
| `../resp-guideline-recommendations.xlsx` | Readable spreadsheet view, rebuilt from the CSV. Don't edit; changes are overwritten. |
| `batches/` | One file per pipeline batch: what the agent filled in, the questions it wrote, and its checks. Audit trail. |
| `reviews/` | Your review marks, exported from the review page. |
| `../staging/resp-guidelines-draft.json` | New questions waiting for your OK. **Not in `banks/index.json`, so no phone sees them.** |
| `../review/` | The review page. |
| `PIPELINE.md` | Step-by-step instructions an agent follows for each batch. |

Why a CSV rather than the .xlsx: an agent can change one row at a time without rewriting a binary file, every change shows line by line in the commit history, and two batches can't silently overwrite each other. The .xlsx is still there for reading and filtering; it's rebuilt from the CSV.

## Columns

- **rec_id, topic, guideline, section, guideline_no**: where the recommendation sits. Guideline codes are in `guidelines.csv`.
- **summary**: short paraphrase for scanning.
- **quote**: the recommendation as the guideline words it, copied exactly (`…` marks a cut).
- **strength**: strength and certainty as the guideline states them.
- **type**: Recommendation, Good practice, Key statement, No recommendation, Research rec.
- **yield**: `Low-yield` for administrative points not worth a question.
- **currency**: `current`, or `superseded: <by what>` when a newer guideline replaced it.
- **link**: opens the guideline at the recommendation. HTML guidelines use a highlight link (`#:~:text=`); PDFs use `#page=N`, which opens the right page but can't highlight.
- **link_status**: `pass` (agent opened it and saw the recommendation highlighted on screen), `page-only` (PDF: right page), `fail`, `inaccessible` (paywall), `unchecked`.
- **question_ids**: Beeper questions that test this recommendation, live or draft.
- **question_status**: `agent-checked` (a second agent confirmed the question tests this recommendation correctly), `needs-fix`, `unchecked`.
- **coverage** (worked out automatically): `Covered` (live question), `Draft` (only a draft question), `Gap`, `Gap (low-yield)`, `No rec made`, `Superseded`.
- **review_status, reviewed_by, reviewed_at, review_note**: your check. `verified` or `flagged`. Only the review page sets these; batches can't.
- **batch**: the batch file that last changed the row.

If a later batch changes a row's quote, link or questions, a `verified` mark resets to `unreviewed`, so you never have a verified mark on something you didn't see.

## Checking rows yourself

1. Open https://khzhan22testacc.github.io/Beeper/guidelines/review/ (works on your phone).
2. "To review" lists rows the pipeline has filled in. Tap one, tap **Open in the guideline** and check the highlighted text matches the quote, then read the question underneath.
3. Tap **✓ Verified**, or **⚑ Flag** with a short note. It moves to the next row. Marks are saved on that device.
4. When you're done, tap **Download marks** (or **Copy marks** and paste it to Claude). Upload the file to `guidelines/tracker/reviews/` on GitHub (Add file → Upload files). The next batch run merges it with `python3 tools/tracker.py apply-reviews <file>`.

A mark only counts for the link and questions you looked at. If the row changed since, the merge skips it and says so.

## Publishing draft questions

Draft questions live in `guidelines/staging/resp-guidelines-draft.json`. Once you've verified the rows they belong to and say so, they're moved into `banks/resp-guidelines.json` (same ids), and phones pick them up on the next sync.

## Commands

    python3 tools/tracker.py status CAP19         counts for one guideline
    python3 tools/tracker.py validate             check ids, statuses and that links start inside the quote
    python3 tools/tracker.py apply-batch guidelines/tracker/batches/<file>.json
    python3 tools/tracker.py apply-reviews guidelines/tracker/reviews/<file>.json
    python3 tools/tracker.py build                rebuild tracker.json and the .xlsx

Needs Python 3 and `openpyxl` (for the .xlsx).
