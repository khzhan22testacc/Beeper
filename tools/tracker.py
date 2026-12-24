#!/usr/bin/env python3
"""Guideline tracker for Beeper.

Source of truth: guidelines/tracker/recommendations.csv (one row per guideline recommendation).
Everything else is built from it.

Commands (run from the repo root):
  python3 tools/tracker.py validate              check the CSV, links and question ids
  python3 tools/tracker.py apply-batch FILE      merge an agent batch file (rows + draft questions)
  python3 tools/tracker.py apply-reviews FILE    merge a review export from the review page
  python3 tools/tracker.py build                 rebuild tracker.json (review page) and the .xlsx view
  python3 tools/tracker.py status [CODE]         counts per guideline (or one guideline)
  python3 tools/tracker.py import-xlsx           one-time seed from the old workbook (already done)
"""
import csv, json, sys, os, re, datetime, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = os.path.join(ROOT, 'guidelines', 'tracker')
CSV_PATH = os.path.join(T, 'recommendations.csv')
GUIDE_PATH = os.path.join(T, 'guidelines.csv')
JSON_PATH = os.path.join(T, 'tracker.json')
XLSX_PATH = os.path.join(ROOT, 'guidelines', 'resp-guideline-recommendations.xlsx')
LIVE_BANK = os.path.join(ROOT, 'banks', 'resp-guidelines.json')
DRAFT_BANK = os.path.join(ROOT, 'guidelines', 'staging', 'resp-guidelines-draft.json')

COLUMNS = [
    'rec_id', 'topic', 'guideline', 'section', 'guideline_no',
    'summary',            # short paraphrase for scanning
    'quote',              # recommendation text copied word for word from the guideline (may use … for cuts)
    'strength',           # strength / certainty as the guideline states it
    'type',               # Recommendation | Good practice | Key statement | No recommendation | Research rec | Best practice
    'yield',              # '' or Low-yield
    'currency',           # current | superseded: <by what>
    'link',               # deep link that lands on the recommendation (text fragment for HTML, #page=N for PDF)
    'link_status',        # unchecked | pass | fail | page-only | inaccessible
    'link_note',
    'question_ids',       # Beeper question ids that test this recommendation (live or draft), comma-separated
    'question_status',    # unchecked | agent-checked | needs-fix
    'question_note',
    'coverage',           # derived: Covered | Draft | Gap | Gap (low-yield) | No rec made | Superseded
    'review_status',      # unreviewed | verified | flagged  (Kevin's manual check)
    'reviewed_by', 'reviewed_at', 'review_note',
    'batch',              # batch file that last filled this row
]
STATUS_VALUES = {
    'link_status': {'unchecked', 'pass', 'fail', 'page-only', 'inaccessible'},
    'question_status': {'unchecked', 'agent-checked', 'needs-fix'},
    'review_status': {'unreviewed', 'verified', 'flagged'},
}


def load_rows():
    with open(CSV_PATH, newline='', encoding='utf-8') as f:
        return list(csv.DictReader(f))


def save_rows(rows):
    for r in rows:
        r['coverage'] = coverage(r)
    with open(CSV_PATH, 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=COLUMNS, lineterminator='\n')
        w.writeheader()
        for r in rows:
            w.writerow({c: r.get(c, '') or '' for c in COLUMNS})


def load_bank(path):
    if not os.path.exists(path):
        return {'questions': []}
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def qids(r):
    return [x.strip() for x in (r.get('question_ids') or '').split(',') if x.strip()]


_live_ids = None
_draft_ids = None


def bank_ids():
    global _live_ids, _draft_ids
    if _live_ids is None:
        _live_ids = {q['id'] for q in load_bank(LIVE_BANK)['questions']}
        _draft_ids = {q['id'] for q in load_bank(DRAFT_BANK)['questions']}
    return _live_ids, _draft_ids


def coverage(r):
    if (r.get('currency') or '').startswith('superseded'):
        return 'Superseded'
    if r.get('type') in ('No recommendation', 'Research rec'):
        return 'No rec made'
    live, draft = bank_ids()
    ids = qids(r)
    if any(i in live for i in ids):
        return 'Covered'
    if any(i in draft for i in ids):
        return 'Draft'
    return 'Gap (low-yield)' if r.get('yield') == 'Low-yield' else 'Gap'


def now():
    return datetime.datetime.now().strftime('%Y-%m-%d %H:%M')


# ---------- import from the old workbook ----------

def import_xlsx():
    import openpyxl
    wb = openpyxl.load_workbook(XLSX_PATH)
    ws = wb['Recommendations']
    rows = []
    for v in ws.iter_rows(min_row=2, values_only=True):
        if not v[0]:
            continue
        rows.append({
            'rec_id': v[0], 'topic': v[1] or '', 'guideline': v[2] or '', 'section': v[3] or '',
            'guideline_no': v[4] or '', 'summary': v[5] or '', 'quote': '', 'strength': v[6] or '',
            'type': v[7] or '', 'yield': v[9] or '', 'currency': 'current', 'link': '',
            'link_status': 'unchecked', 'link_note': '',
            'question_ids': ', '.join(x.strip() for x in (v[11] or '').split(',') if x.strip()),
            'question_status': 'unchecked', 'question_note': '',
            'review_status': 'unreviewed', 'reviewed_by': '', 'reviewed_at': '', 'review_note': '', 'batch': '',
        })
    save_rows(rows)
    src = wb['Sources & method']
    gl = []
    started = False
    for v in src.iter_rows(values_only=True):
        if v[0] == 'Code':
            started = True
            continue
        if started and v[0]:
            gl.append({'code': v[0], 'guideline': v[1], 'url': v[2], 'access': '', 'link_type': '', 'note': v[3] or ''})
    with open(GUIDE_PATH, 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=['code', 'guideline', 'url', 'access', 'link_type', 'note'], lineterminator='\n')
        w.writeheader()
        w.writerows(gl)
    print(f'imported {len(rows)} rows, {len(gl)} guidelines')


# ---------- validation ----------

def fragment_text(url):
    """Return the decoded text-fragment parts of a link, or None."""
    if '#:~:text=' not in url:
        return None
    frag = url.split('#:~:text=', 1)[1]
    parts = []
    for d in frag.split('&text='):
        parts.append([urllib.parse.unquote(p) for p in d.split(',')])
    return parts


def norm(s):
    s = (s or '').replace('\u2011', '-').replace('\u2010', '-').replace('\u00a0', ' ')
    return re.sub(r'\s+', ' ', s).strip().lower()


def validate(quiet=False):
    rows = load_rows()
    live, draft = bank_ids()
    problems = []
    seen = set()
    for r in rows:
        rid = r['rec_id']
        if rid in seen:
            problems.append(f'{rid}: duplicate rec_id')
        seen.add(rid)
        for col, ok in STATUS_VALUES.items():
            if r.get(col) and r[col] not in ok:
                problems.append(f'{rid}: {col}={r[col]!r} not one of {sorted(ok)}')
        for q in qids(r):
            if q not in live and q not in draft:
                problems.append(f'{rid}: question {q} is in neither the live nor the draft bank')
        link = r.get('link') or ''
        if link and not link.startswith('https://'):
            problems.append(f'{rid}: link is not https')
        parts = fragment_text(link)
        if parts and r.get('quote'):
            # The highlighted start text should come from the quoted recommendation, so the link lands on it.
            for p in parts:
                core = [x for x in p if not x.endswith('-') and not x.startswith('-')]
                if core and norm(core[0]) not in norm(r['quote']):
                    problems.append(f'{rid}: link start text is not in the quote ({core[0][:50]!r})')
        if r.get('link_status') == 'pass' and not link:
            problems.append(f'{rid}: link_status pass but no link')
        if r.get('question_status') == 'agent-checked' and not qids(r):
            problems.append(f'{rid}: question_status agent-checked but no question ids')
    if not quiet:
        print('\n'.join(problems) if problems else f'OK: {len(rows)} rows')
    return problems


# ---------- batches ----------

def apply_batch(path):
    """Batch file format (JSON):
    {"batch": "001-cap19-tob20", "rows": [{"rec_id": ..., <any CSV columns to set>}],
     "new_rows": [<full rows to add>], "draft_questions": [<Beeper question objects>]}
    """
    with open(path, encoding='utf-8') as f:
        b = json.load(f)
    name = b['batch']
    rows = load_rows()
    by_id = {r['rec_id']: r for r in rows}
    for nr in b.get('new_rows', []):
        if nr['rec_id'] in by_id:
            sys.exit(f"new row {nr['rec_id']} already exists")
        base = {c: '' for c in COLUMNS}
        base.update({'currency': 'current', 'link_status': 'unchecked', 'question_status': 'unchecked', 'review_status': 'unreviewed'})
        base.update(nr)
        rows.append(base)
        by_id[nr['rec_id']] = base
    changed = 0
    for upd in b.get('rows', []):
        r = by_id.get(upd['rec_id'])
        if r is None:
            sys.exit(f"unknown rec_id {upd['rec_id']}")
        for k, v in upd.items():
            if k not in COLUMNS:
                sys.exit(f'unknown column {k} in {upd["rec_id"]}')
            if k in ('review_status', 'reviewed_by', 'reviewed_at', 'review_note'):
                sys.exit('batches never set review columns: those are for the manual check')
            r[k] = v
        # A changed link or question resets the manual check, so stale verifications don't stick.
        if ('link' in upd or 'question_ids' in upd or 'quote' in upd) and r.get('review_status') == 'verified':
            r['review_status'] = 'unreviewed'
            r['review_note'] = (r.get('review_note') + ' | ' if r.get('review_note') else '') + f'reset by {name}'
        r['batch'] = name
        changed += 1
    dq = b.get('draft_questions', [])
    if dq:
        bank = load_bank(DRAFT_BANK)
        if not bank.get('id'):
            bank = {'id': 'resp-guidelines-draft', 'title': 'Respirology Guidelines (draft, not published)',
                    'version': now(), 'questions': []}
        ids = {q['id']: i for i, q in enumerate(bank['questions'])}
        live, _ = bank_ids()
        for q in dq:
            if q['id'] in live:
                sys.exit(f"draft question {q['id']} clashes with a live question id")
            if q['id'] in ids:
                bank['questions'][ids[q['id']]] = q
            else:
                bank['questions'].append(q)
        bank['version'] = now()
        with open(DRAFT_BANK, 'w', encoding='utf-8') as f:
            json.dump(bank, f, ensure_ascii=False, indent=1)
            f.write('\n')
        global _live_ids
        _live_ids = None
    save_rows(rows)
    print(f'{name}: updated {changed} rows, added {len(b.get("new_rows", []))} rows, {len(dq)} draft questions')
    validate()


def apply_reviews(path):
    """Review export from guidelines/review/: {"type": "guideline-review", "reviewer": ..., "items": [
       {"rec_id", "status": verified|flagged|unreviewed, "note", "at", "link", "question_ids"}]}.
    A mark only applies if the row's link and questions are the ones the reviewer saw."""
    with open(path, encoding='utf-8') as f:
        data = json.load(f)
    rows = load_rows()
    by_id = {r['rec_id']: r for r in rows}
    applied, stale = 0, []
    for it in data.get('items', []):
        r = by_id.get(it.get('rec_id'))
        if not r:
            continue
        if it.get('link', r['link']) != r['link'] or it.get('question_ids', r['question_ids']) != r['question_ids']:
            stale.append(it['rec_id'])
            continue
        r['review_status'] = it.get('status', 'unreviewed')
        r['review_note'] = it.get('note', '')
        r['reviewed_by'] = data.get('reviewer', '')
        r['reviewed_at'] = it.get('at', '')
        applied += 1
    save_rows(rows)
    print(f'applied {applied} review marks')
    if stale:
        print('skipped (row changed after review, check again):', ', '.join(stale))


# ---------- views ----------

def build():
    rows = load_rows()
    save_rows(rows)  # refresh coverage
    live = {q['id']: q for q in load_bank(LIVE_BANK)['questions']}
    draft = {q['id']: q for q in load_bank(DRAFT_BANK)['questions']}
    with open(GUIDE_PATH, newline='', encoding='utf-8') as f:
        guides = list(csv.DictReader(f))
    used = set()
    for r in rows:
        used.update(qids(r))
    questions = {}
    for i in used:
        if i in live:
            questions[i] = {k: v for k, v in live[i].items() if k != 'review'} | {'_bank': 'live'}
        elif i in draft:
            questions[i] = {k: v for k, v in draft[i].items() if k != 'review'} | {'_bank': 'draft'}
    out = {'built': now(), 'guidelines': guides, 'rows': rows, 'questions': questions}
    with open(JSON_PATH, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    build_xlsx(rows, guides, live, draft)
    print(f'built tracker.json ({len(rows)} rows, {len(questions)} questions) and {os.path.basename(XLSX_PATH)}')


def build_xlsx(rows, guides, live, draft):
    import openpyxl
    from openpyxl.styles import Font, PatternFill, Alignment
    from openpyxl.utils import get_column_letter
    wb = openpyxl.Workbook()
    ov = wb.active
    ov.title = 'Overview'
    bold = Font(bold=True)
    ov.append(['Respirology guidelines: recommendations, questions and checks'])
    ov['A1'].font = Font(bold=True, size=14)
    ov.append(['Built from guidelines/tracker/recommendations.csv by tools/tracker.py. Edit the CSV (or let the pipeline do it), not this file: it is regenerated.'])
    ov.append([f'Built {now()}. Live bank: banks/resp-guidelines.json ({len(live)} questions). Draft bank: guidelines/staging/resp-guidelines-draft.json ({len(draft)} questions, not published).'])
    ov.append([])
    hdr = ['Topic', 'Guideline', 'Rows', 'Covered', 'Draft', 'Gap', 'Low-yield gap', 'No rec / superseded',
           'Quote + link filled', 'Link pass', 'Agent-checked', 'Verified by you', 'Flagged']
    ov.append(hdr)
    for c in ov[ov.max_row]:
        c.font = bold
    order = []
    for r in rows:
        if r['guideline'] not in order:
            order.append(r['guideline'])
    topic = {r['guideline']: r['topic'] for r in rows}
    tot = [0] * 11
    for g in order:
        rs = [r for r in rows if r['guideline'] == g]
        vals = [len(rs),
                sum(r['coverage'] == 'Covered' for r in rs), sum(r['coverage'] == 'Draft' for r in rs),
                sum(r['coverage'] == 'Gap' for r in rs), sum(r['coverage'] == 'Gap (low-yield)' for r in rs),
                sum(r['coverage'] in ('No rec made', 'Superseded') for r in rs),
                sum(bool(r['quote'] and r['link']) for r in rs), sum(r['link_status'] == 'pass' for r in rs),
                sum(r['question_status'] == 'agent-checked' for r in rs),
                sum(r['review_status'] == 'verified' for r in rs), sum(r['review_status'] == 'flagged' for r in rs)]
        tot = [a + b for a, b in zip(tot, vals)]
        ov.append([topic[g], g] + vals)
    ov.append(['Total', ''] + tot)
    for c in ov[ov.max_row]:
        c.font = bold
    ov.append([])
    for line in [
        'Coverage: Covered = a live question tests it; Draft = only a draft question (not published yet); Gap = no question.',
        'Link pass = an agent opened the link and saw the recommendation highlighted (HTML) or on the named page (PDF: page-only).',
        'Agent-checked = a second agent confirmed the question matches the recommendation. Verified/Flagged = your own check on the review page.',
        'Review page: https://khzhan22testacc.github.io/Beeper/guidelines/review/',
    ]:
        ov.append([line])
    ov.column_dimensions['A'].width = 24
    ov.column_dimensions['B'].width = 52
    for i in range(3, 14):
        ov.column_dimensions[get_column_letter(i)].width = 12

    ws = wb.create_sheet('Recommendations')
    cols = ['rec_id', 'topic', 'guideline', 'section', 'guideline_no', 'summary', 'quote', 'strength', 'type',
            'currency', 'link', 'link_status', 'question_ids', 'question_status', 'coverage', 'review_status',
            'review_note', 'yield', 'link_note', 'question_note', 'batch']
    ws.append(cols)
    for c in ws[1]:
        c.font = bold
    fills = {'Covered': 'DAEDE1', 'Draft': 'FFF2CC', 'Gap': 'F5DFD8', 'verified': 'DAEDE1', 'flagged': 'F5DFD8',
             'pass': 'DAEDE1', 'fail': 'F5DFD8', 'page-only': 'FFF2CC'}
    for r in rows:
        ws.append([r.get(c, '') for c in cols])
        rr = ws.max_row
        for c in ('coverage', 'review_status', 'link_status'):
            v = r.get(c, '')
            if v in fills:
                ws.cell(rr, cols.index(c) + 1).fill = PatternFill('solid', fgColor=fills[v])
        if r.get('link'):
            cell = ws.cell(rr, cols.index('link') + 1)
            cell.hyperlink = r['link']
            cell.value = 'open'
            cell.font = Font(color='2F6FA8', underline='single')
    widths = {'rec_id': 16, 'topic': 14, 'guideline': 28, 'section': 16, 'guideline_no': 8, 'summary': 50,
              'quote': 60, 'strength': 18, 'type': 14, 'currency': 12, 'link': 8, 'link_status': 11,
              'question_ids': 18, 'question_status': 13, 'coverage': 11, 'review_status': 12, 'review_note': 30}
    for i, c in enumerate(cols, 1):
        ws.column_dimensions[get_column_letter(i)].width = widths.get(c, 14)
        if c in ('summary', 'quote', 'review_note', 'link_note', 'question_note'):
            for cell in ws[get_column_letter(i)][1:]:
                cell.alignment = Alignment(wrap_text=True, vertical='top')
    ws.freeze_panes = 'B2'
    ws.auto_filter.ref = ws.dimensions

    qs = wb.create_sheet('Questions')
    qs.append(['Question id', 'Bank', 'Topic', 'Lead', 'Answer', 'Recommendations it tests'])
    for c in qs[1]:
        c.font = bold
    tests = {}
    for r in rows:
        for q in qids(r):
            tests.setdefault(q, []).append(r['rec_id'])
    for bank_name, bank in (('live', live), ('draft', draft)):
        for qid, q in bank.items():
            ans = next((o['text'] for o in q.get('options', []) if o.get('label') == q.get('answer')), '')
            qs.append([qid, bank_name, q.get('topic', ''), q.get('lead', ''), ans, ', '.join(tests.get(qid, []))])
    for col, wdt in zip('ABCDEF', (16, 8, 40, 40, 34, 40)):
        qs.column_dimensions[col].width = wdt
    qs.freeze_panes = 'A2'
    qs.auto_filter.ref = qs.dimensions

    gs = wb.create_sheet('Guidelines')
    gcols = ['code', 'guideline', 'url', 'access', 'link_type', 'note']
    gs.append(gcols)
    for c in gs[1]:
        c.font = bold
    for g in guides:
        gs.append([g.get(c, '') for c in gcols])
    for col, wdt in zip('ABCDEF', (12, 50, 60, 20, 14, 60)):
        gs.column_dimensions[col].width = wdt
    wb.save(XLSX_PATH)


def status(code=None):
    rows = load_rows()
    if code:
        rows = [r for r in rows if r['rec_id'].startswith(code + '-')]
    from collections import Counter
    print('coverage:', dict(Counter(r['coverage'] for r in rows)))
    print('link_status:', dict(Counter(r['link_status'] for r in rows)))
    print('question_status:', dict(Counter(r['question_status'] for r in rows)))
    print('review_status:', dict(Counter(r['review_status'] for r in rows)))
    print('quote filled:', sum(bool(r['quote']) for r in rows), '/', len(rows))


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'import-xlsx':
        import_xlsx()
    elif cmd == 'validate':
        sys.exit(1 if validate() else 0)
    elif cmd == 'apply-batch':
        apply_batch(sys.argv[2])
    elif cmd == 'apply-reviews':
        apply_reviews(sys.argv[2])
    elif cmd == 'build':
        build()
    elif cmd == 'status':
        status(sys.argv[2] if len(sys.argv) > 2 else None)
    else:
        print(__doc__)
