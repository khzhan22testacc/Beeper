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
| `selected.csv` | The recommendations you ticked (want_question = yes), rebuilt by `build`: the starting list for a new bank. |
| `claude_picks.csv` | Claude's first-pass "want a question?" picks (yes/no + one-line reason) for rows you have not decided. Shown on the review page as "Claude: pick" / "Claude: skip"; they never change `want_question` until you tick or accept them. |
| `question_reviews.csv` | Your marks per question (link lands right, question correct), tied to the question's current text. |
| `extracts/` | What `tools/guideline_fetch.py` found in each guideline: its recommendation statements and the link checks. |
| `extract_ignore.csv` | Statements in a guideline that aren't recommendations, so the completeness check skips them. |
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
- **link_status**: `pass` (the link's text is on the page and its first match is this recommendation; checked against the page text, since the agent's browser can't show the highlight), `page-only` (PDF: right page), `fail`, `inaccessible` (paywall), `unchecked`.
- **question_ids**: Beeper questions that test this recommendation, live or draft.
- **question_status**: `agent-checked` (a second agent confirmed the question tests this recommendation correctly), `needs-fix`, `unchecked`.
- **coverage** (worked out automatically): `Covered` (live question), `Draft` (only a draft question), `Gap`, `Gap (low-yield)`, `No rec made`, `Superseded`.
- **review_link** (`ok`/`wrong`), **review_question** (`ok`/`wrong`/`missing`), **review_note, reviewed_by, reviewed_at**: your check. Only the review page sets these; batches can't. **review_status** is worked out from them: `verified`, `flagged` or `unreviewed`.
- **want_question**: `yes` or `no`, your call on whether this recommendation deserves a Beeper question. Set only from the review page.
- **batch**: the batch file that last changed the row.

If a later batch changes a row's quote or link, your link mark resets; if it changes the row's questions, your question mark resets.

## Checking it yourself

Open https://khzhan22testacc.github.io/Beeper/guidelines/review/ (works on your phone). Two ways in:

- **By question** (start here): each live question in the bank, with its link(s) and the recommendation(s) it tests. Two taps: *Link lands on the supporting text?* ✓/✗, and *Question correct and current?* ✓/✗. When both are ✓ it moves to the next one by itself; a ✗ stays put so you can add a note.
- **Want a question?**: every recommendation (all 732, with or without a question). In the list, tick the box beside each one you want; tap a row's text to open it in full. It shows the recommendation, whether Beeper already has a question on it (tap to see it), and its link if filled. Tap **✓ Want one** or **✗ Skip** and it moves on. "Wanted, no question yet" then lists exactly what to write next. Saved to the `want_question` column.
- **By recommendation**: each tracker row. *Link lands on this recommendation?* ✓/✗, and *Question for it?* Right / Wrong / None yet. Use it to find recommendations with no question, and to check the row links once a batch has filled them.

Marks save on that device as you go. When you're done, tap **Download marks** (or **Copy marks** and paste it to Claude). Upload the file to `guidelines/tracker/reviews/` on GitHub (Add file → Upload files); the next run merges it with `python3 tools/tracker.py apply-reviews <file>`. Question marks go to `question_reviews.csv`, row marks to the review columns of `recommendations.csv`.

A mark only counts for what you saw: if the question is edited (any change to its text, options, explanation or links) or the row's link changes, the old mark stops counting and the item comes back for review.

## Proving every recommendation was captured

`guidelines.csv` holds, for each guideline, how its recommendations are counted:

- `count_method`: `grade` (each recommendation carries its strength in brackets: ATS, ERS, IDSA, CTS, AASM), `esc` (class and level tables), `bts` (BTS style), or `manual` (GOLD, GINA, Fleischner: no formal recommendations).
- `expected_recs` and `count_source`: the number the guideline itself states, and where it says so.
- `structure`: the guideline's own numbering (e.g. `Q1-Q16`); every unit needs at least one row.

`tools/guideline_fetch.py` downloads each guideline, saves every recommendation-like statement it finds to `extracts/<CODE>.json`, and tests each highlight link against the page text (the link's text must be on the page, and its first match must be the recommendation the row quotes). `python3 tools/tracker.py completeness` then lists any statement that matches no row, and writes `capture_status` (`complete`, or the gaps). Statements that aren't recommendations (e.g. a rationale sentence) can be listed in `extract_ignore.csv` with a reason.

The guideline sites can't be reached from Claude's sandbox, so this runs as a GitHub Action: **Actions → Fetch guidelines → Run workflow**, with the codes to fetch (or `--all`). It commits the results.

## Publishing draft questions

Draft questions live in `guidelines/staging/resp-guidelines-draft.json`. Once you've verified the rows they belong to and say so, they're moved into `banks/resp-guidelines.json` (same ids), and phones pick them up on the next sync.

## Commands

    python3 tools/tracker.py status CAP19         counts for one guideline
    python3 tools/tracker.py validate             check ids, statuses and that links start inside the quote
    python3 tools/tracker.py apply-batch guidelines/tracker/batches/<file>.json
    python3 tools/tracker.py apply-reviews guidelines/tracker/reviews/<file>.json
    python3 tools/tracker.py build                rebuild tracker.json and the .xlsx

Needs Python 3 and `openpyxl` (for the .xlsx).
