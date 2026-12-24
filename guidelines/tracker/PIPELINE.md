# Pipeline: filling the tracker one batch at a time

Instructions for the agent that fills `recommendations.csv`. One batch = one guideline (or two small ones), done end to end. Read `README.md` first for the columns.

## Ground rules

- **Never touch `banks/`.** New questions go to `guidelines/staging/resp-guidelines-draft.json` through a batch file. Kevin decides what gets published.
- **Never set the review columns** (`review_status`, `reviewed_by`, `reviewed_at`, `review_note`). They're Kevin's. `apply-batch` refuses them.
- **Quotes are copied, not remembered or summarised.** Copy from the page text itself (browser snapshot or the PDF text). Fetch tools that summarise pages are not good enough for quotes.
- **Never write a URL from memory.** Use the guideline link in `guidelines.csv`, or one a search returned.
- **Use the guideline Canadian practice actually uses** (see `guidelines/README.md`). If it can't be read (paywall, login), record that in `guidelines.csv` (`access`) and on the rows (`link_status: inaccessible`). Don't swap in a lesser-known source.
- A free copy of the same guideline is fine (PMC, the society's own page). Prefer HTML over PDF, because only HTML can highlight.

## Steps

### 0. Start

1. Pull `main`.
2. If `guidelines/tracker/reviews/` has new files, merge each with `python3 tools/tracker.py apply-reviews <file>`, then move it to `reviews/applied/`. Fix anything Kevin flagged before starting new rows.
3. Pick the next guideline (Kevin's order if he gave one; otherwise the order in `guidelines/README.md`). `python3 tools/tracker.py status <CODE>` shows where it stands.

### 1. Extract

Open the guideline. For every row of that guideline:

- `quote`: the recommendation word for word, including its strength statement if it's part of the sentence. Up to about 50 words; cut with `…` if longer.
- `strength`: as the guideline states it, e.g. `Strong; moderate quality` or `Conditional; very low certainty`.
- Recommendations the guideline makes that have no row yet: add them under `new_rows` with the next rec_id.
- A recommendation replaced by a newer guideline in the list: `currency: superseded: <guideline, what changed>`. No new question for it.
- Fix `summary` if it misstates the recommendation.

### 2. Link

- **HTML:** `<page url>#:~:text=<start>` where start is the first 6–12 words of the quote, percent-encoded (spaces `%20`, and always encode `-` `,` `&` as `%2D` `%2C` `%26`). The start must be the first place that text appears on the page; if it appears earlier (contents, summary table), either use the earlier spot if it's the recommendation itself, or add a prefix (`prefix-,start`). For a recommendation with parts, highlight the whole thing with a range: `start,end`.
- **PDF:** `<pdf url>#page=N`, where N is the PDF's page index (not the printed page number). Status can only be `page-only`.
- **Check every link:** open it in a browser and take a screenshot. `pass` only if the recommendation is highlighted and on screen. Otherwise `fail` with a `link_note`, and fix it.
- `python3 tools/tracker.py validate` warns if a link's start text isn't inside the quote.

### 3. Map existing questions

- For rows that already list `question_ids`: read each question. Keep it only if its keyed answer depends on this recommendation.
- Search `banks/resp-guidelines.json` (references, topic, explanation) for questions that test the row but aren't listed.
- Note anything wrong with a live question in `question_note` and set `question_status: needs-fix`. Don't edit live questions in a batch.

### 4. Write questions for gaps

For each `Gap` row that's worth a question (not low-yield, not superseded, not "no recommendation"):

- Match the live bank's format and style exactly (look at a few questions in `banks/resp-guidelines.json`): short stem with common abbreviations, a lead like "Most appropriate next step?", five options each with a one-line reason, `answer`, an `explanation` whose first sentence is the takeaway and which names the guideline, `references` (title, the row's `link`, `supports`), `source.book`, `system: Respirology`, `topic`, `kind`, `tags`.
- The question should only be answerable by knowing the recommendation, and test a decision a resident makes on the wards. Skip trivial points.
- One question can cover two or three closely related rows. List it on each.
- Ids: `im-YYMMDD-NN`, unique across the live and draft banks.
- If a newer guideline changes the answer (e.g. ATS 2025 vs ATS/IDSA 2019 for CAP duration), build the question on the current one or don't write it.

### 5. Second check (separate agent)

A fresh agent that didn't write anything gets the rows (quote, link) and the draft questions, and checks:

1. The quote matches the page word for word.
2. The link lands on the recommendation (opens it and takes a screenshot).
3. The keyed answer is right per the recommendation and still current, there's one best answer, each distractor is wrong for the reason given, and nothing is misleading for Canadian practice.
4. No duplicate of a live question's teaching point.

It returns keep / revise / reject per item, with exact fixes. Apply the fixes. Only rows whose questions pass get `question_status: agent-checked`, with a one-line `question_note` of what was confirmed. Put the reviewer's verdicts in the batch file under `second_check`.

### 6. Apply and push

1. Write `guidelines/tracker/batches/NNN-<codes>.json`:

       {"batch": "001-tob20-cap19", "guidelines": ["TOB20", "CAP19"], "at": "YYYY-MM-DD HH:MM",
        "rows": [{"rec_id": "...", "quote": "...", "link": "...", "link_status": "pass", ...}],
        "new_rows": [], "draft_questions": [ ...Beeper question objects... ],
        "second_check": [{"id": "...", "verdict": "keep|revise|reject", "notes": "..."}]}

2. `python3 tools/tracker.py apply-batch <file>` (validates as it goes), then `python3 tools/tracker.py build`.
3. Commit (CSV, batch file, draft bank, tracker.json, .xlsx) and push to `main`.
4. Tell Kevin: which guideline, how many rows filled, links passed or failed, questions mapped and written, what the second check changed, anything that couldn't be read, and the review page link.
