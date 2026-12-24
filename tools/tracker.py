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
  python3 tools/tracker.py completeness [CODE]   prove every recommendation was captured (uses extracts/)
  python3 tools/tracker.py apply-links [CODE]    copy automatic link checks from extracts/ into link_status
  python3 tools/tracker.py import-xlsx           one-time seed from the old workbook (already done)
"""
import csv, json, sys, os, re, datetime, urllib.parse, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = os.path.join(ROOT, 'guidelines', 'tracker')
CSV_PATH = os.path.join(T, 'recommendations.csv')
GUIDE_PATH = os.path.join(T, 'guidelines.csv')
JSON_PATH = os.path.join(T, 'tracker.json')
XLSX_PATH = os.path.join(ROOT, 'guidelines', 'resp-guideline-recommendations.xlsx')
LIVE_BANK = os.path.join(ROOT, 'banks', 'resp-guidelines.json')
DRAFT_BANK = os.path.join(ROOT, 'guidelines', 'staging', 'resp-guidelines-draft.json')
QREV_PATH = os.path.join(ROOT, 'guidelines', 'tracker', 'question_reviews.csv')
QREV_COLS = ['question_id', 'fingerprint', 'link_ok', 'question_ok', 'note', 'reviewed_by', 'reviewed_at']


def fingerprint(q):
    """Short hash of a question's content: any edit changes it, so old review marks stop counting."""
    body = {k: v for k, v in q.items() if k != 'review' and not k.startswith('_')}
    return hashlib.sha1(json.dumps(body, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:10]


def load_qrev():
    if not os.path.exists(QREV_PATH):
        return {}
    with open(QREV_PATH, newline='', encoding='utf-8') as f:
        return {r['question_id']: r for r in csv.DictReader(f)}


def save_qrev(d):
    with open(QREV_PATH, 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=QREV_COLS, lineterminator='\n')
        w.writeheader()
        for k in sorted(d):
            w.writerow({c: d[k].get(c, '') for c in QREV_COLS})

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
    'review_link',        # Kevin: ok | wrong  (does the link land on this recommendation?)
    'review_question',    # Kevin: ok | wrong | missing  (is there a question, and does it test this correctly?)
    'review_status',      # derived: unreviewed | verified | flagged
    'reviewed_by', 'reviewed_at', 'review_note',
    'want_question',      # Kevin: yes | no  (does he want a Beeper question on this recommendation?)
    'batch',              # batch file that last filled this row
]
STATUS_VALUES = {
    'link_status': {'unchecked', 'pass', 'fail', 'page-only', 'inaccessible'},
    'question_status': {'unchecked', 'agent-checked', 'needs-fix'},
    'review_status': {'unreviewed', 'verified', 'flagged'},
    'review_link': {'', 'ok', 'wrong'},
    'review_question': {'', 'ok', 'wrong', 'missing'},
    'want_question': {'', 'yes', 'no'},
}
REVIEW_COLS = ('review_link', 'review_question', 'review_status', 'reviewed_by', 'reviewed_at', 'review_note', 'want_question')


def review_status(r):
    l, q = r.get('review_link', ''), r.get('review_question', '')
    if l == 'wrong' or q == 'wrong':
        return 'flagged'
    if l == 'ok' and q in ('ok', 'missing'):
        return 'verified'
    return 'unreviewed'


def load_rows():
    with open(CSV_PATH, newline='', encoding='utf-8') as f:
        return list(csv.DictReader(f))


def save_rows(rows):
    for r in rows:
        r['coverage'] = coverage(r)
        r['review_status'] = review_status(r)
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
            if k in REVIEW_COLS:
                sys.exit('batches never set review columns: those are for the manual check')
            r[k] = v
        # A changed link or question resets that part of the manual check, so stale marks don't stick.
        if ('link' in upd or 'quote' in upd) and r.get('review_link'):
            r['review_link'] = ''
            r['review_note'] = (r.get('review_note') + ' | ' if r.get('review_note') else '') + f'link reset by {name}'
        if 'question_ids' in upd and r.get('review_question'):
            r['review_question'] = ''
            r['review_note'] = (r.get('review_note') + ' | ' if r.get('review_note') else '') + f'question reset by {name}'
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
       {"rec_id", "link_ok": "ok|wrong|", "question": "ok|wrong|missing|", "note", "at", "link", "question_ids"}]}.
    Each mark only applies if the row still has the link (or questions) the reviewer saw."""
    with open(path, encoding='utf-8') as f:
        data = json.load(f)
    rows = load_rows()
    by_id = {r['rec_id']: r for r in rows}
    applied, stale = 0, []
    qrev = load_qrev()
    allq = {q['id']: q for q in load_bank(LIVE_BANK)['questions'] + load_bank(DRAFT_BANK)['questions']}
    for it in data.get('items', []):
        if it.get('question_id'):
            q = allq.get(it['question_id'])
            if not q or it.get('fingerprint') != fingerprint(q):
                stale.append(it['question_id'] + ' (question edited since)')
                continue
            cur = qrev.get(q['id'], {})
            cur.update({'question_id': q['id'], 'fingerprint': it['fingerprint'], 'note': it.get('note', ''),
                        'reviewed_by': data.get('reviewer', ''), 'reviewed_at': it.get('at', '')})
            for k in ('link_ok', 'question_ok'):
                if it.get(k) is not None:
                    cur[k] = it[k]
            qrev[q['id']] = cur
            applied += 1
            continue
        r = by_id.get(it.get('rec_id'))
        if not r:
            continue
        if it.get('want') is not None:
            r['want_question'] = it['want']
            applied += 1
            if it.get('link_ok') is None and it.get('question') is None:
                continue
        hit = False
        if it.get('link_ok') is not None:
            if it.get('link', r['link']) == r['link']:
                r['review_link'] = it['link_ok']
                hit = True
            else:
                stale.append(it['rec_id'] + ' (link)')
        if it.get('question') is not None:
            if it.get('question_ids', r['question_ids']) == r['question_ids']:
                r['review_question'] = it['question']
                hit = True
            else:
                stale.append(it['rec_id'] + ' (question)')
        if hit:
            r['review_note'] = it.get('note', '')
            r['reviewed_by'] = data.get('reviewer', '')
            r['reviewed_at'] = it.get('at', '')
            applied += 1
    save_rows(rows)
    save_qrev(qrev)
    print(f'applied {applied} review marks')
    if stale:
        print('skipped (row changed after review, check again):', ', '.join(stale))


# ---------- completeness and link checks (from tools/guideline_fetch.py output) ----------

EXTRACTS = os.path.join(T, 'extracts')
IGNORE_PATH = os.path.join(T, 'extract_ignore.csv')
GUIDE_COLS = ['code', 'guideline', 'url', 'access', 'link_type', 'count_method', 'expected_recs', 'count_source',
              'structure', 'capture_status', 'capture_checked', 'note']


def load_guides():
    with open(GUIDE_PATH, newline='', encoding='utf-8') as f:
        return list(csv.DictReader(f))


def save_guides(gs):
    with open(GUIDE_PATH, 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=GUIDE_COLS, lineterminator='\n')
        w.writeheader()
        for g in gs:
            w.writerow({c: g.get(c, '') or '' for c in GUIDE_COLS})


def shingle_share(a, b, n=6):
    """Share of a's n-word shingles (ignoring … cuts) that appear in b."""
    tb = norm(b)
    sh = []
    for seg in (a or '').split('…'):
        w = norm(seg).split()
        sh += [' '.join(w[i:i + n]) for i in range(len(w) - n + 1)]
    if not sh:
        return 1.0 if norm(a) and norm(a) in tb else 0.0
    return sum(x in tb for x in sh) / len(sh)


def expand_structure(spec):
    """'Q1-Q16' -> ['Q1'..'Q16']; 'Q1, Q2, R3' -> as listed."""
    out = []
    for part in [p.strip() for p in (spec or '').split(',') if p.strip()]:
        m = re.fullmatch(r'([A-Za-z.]*)(\d+)\s*-\s*\1?(\d+)', part)
        if m:
            out += [f'{m.group(1)}{i}' for i in range(int(m.group(2)), int(m.group(3)) + 1)]
        else:
            out.append(part)
    return out


def completeness(code=None, quiet=False):
    """Compare each guideline's own statements (extracts/<CODE>.json) with the tracker rows."""
    rows = load_rows()
    guides = load_guides()
    ignore = []
    if os.path.exists(IGNORE_PATH):
        with open(IGNORE_PATH, newline='', encoding='utf-8') as f:
            ignore = list(csv.DictReader(f))
    report = {}
    for g in guides:
        c = g['code']
        if code and c != code:
            continue
        mine = [r for r in rows if r['rec_id'].startswith(c + '-')]
        rep = {'rows': len(mine), 'problems': []}
        # 1. The guideline's own numbering: every unit needs at least one row.
        units = expand_structure(g.get('structure'))
        if units:
            have = {re.match(r'[A-Za-z.]*\d+', r['guideline_no'] or '') and re.match(r'[A-Za-z.]*\d+', r['guideline_no']).group(0) for r in mine}
            missing = [u for u in units if u not in have]
            if missing:
                rep['problems'].append('no row for guideline section(s): ' + ', '.join(missing))
        # 2. The count the guideline itself states.
        if g.get('expected_recs'):
            n_rec = sum(r['type'] not in ('No recommendation', 'Research rec') for r in mine)
            if n_rec < int(g['expected_recs']):
                rep['problems'].append(f"guideline states {g['expected_recs']} recommendations; tracker has {n_rec}")
        # 3. Every statement the fetcher found in the guideline must match a row (or be on the ignore list).
        ex_path = os.path.join(EXTRACTS, f'{c}.json')
        if os.path.exists(ex_path):
            with open(ex_path, encoding='utf-8') as f:
                ex = json.load(f)
            if ex.get('error'):
                rep['problems'].append('fetch failed: ' + ex['error'])
            else:
                unmatched = []
                for cand in ex.get('candidates', []):
                    t = cand['text']
                    if any(norm(t).startswith(norm(i['text_start'])) for i in ignore if i['code'] == c):
                        continue
                    if any(shingle_share(t, r['quote']) >= 0.5 or (r['quote'] and shingle_share(r['quote'], t) >= 0.5) for r in mine):
                        continue
                    unmatched.append(t)
                rep['candidates'] = len(ex.get('candidates', []))
                rep['unmatched'] = unmatched
                if unmatched:
                    rep['problems'].append(f'{len(unmatched)} statement(s) in the guideline match no row')
                rep['fetched'] = ex.get('fetched', '')
        elif g.get('count_method') not in ('', 'manual'):
            rep['problems'].append('not fetched yet (run tools/guideline_fetch.py)')
        if not mine:
            status = 'not started'
        elif g.get('count_method') == 'manual' and not units and not g.get('expected_recs'):
            status = 'manual check only'
        elif rep['problems']:
            status = 'gaps: ' + '; '.join(rep['problems'])
        else:
            status = 'complete'
        g['capture_status'] = status[:300]
        g['capture_checked'] = rep.get('fetched') or now()
        report[c] = rep
        if not quiet:
            print(f"{c}: {status}")
            for t in rep.get('unmatched', [])[:40]:
                print('   unmatched:', t[:160])
    save_guides(guides)
    return report


def apply_link_checks(code=None):
    """Copy link results from extracts/<CODE>.json into link_status, if the row's link is unchanged."""
    rows = load_rows()
    n = 0
    for fn in sorted(os.listdir(EXTRACTS)) if os.path.isdir(EXTRACTS) else []:
        c = fn[:-5]
        if not fn.endswith('.json') or (code and c != code):
            continue
        with open(os.path.join(EXTRACTS, fn), encoding='utf-8') as f:
            ex = json.load(f)
        for r in rows:
            res = ex.get('links', {}).get(r['rec_id'])
            if res and res.get('link') == r['link'] and res.get('status') in STATUS_VALUES['link_status']:
                r['link_status'] = res['status']
                r['link_note'] = f"auto {ex.get('fetched', '')}: {res.get('note', '')}"
                n += 1
    save_rows(rows)
    print(f'link results applied to {n} rows')


# ---------- views ----------

CLAUDE_PICKS_PATH = os.path.join(T, 'claude_picks.csv')


def load_claude_picks():
    """Claude's first-pass want-a-question picks: rec_id, claude_pick (yes|no), claude_reason, at."""
    if not os.path.exists(CLAUDE_PICKS_PATH):
        return {}
    with open(CLAUDE_PICKS_PATH, newline='', encoding='utf-8') as f:
        d = {r['rec_id']: r for r in csv.DictReader(f)}
    bad = [k for k, v in d.items() if v['claude_pick'] not in ('yes', 'no')]
    if bad:
        sys.exit(f'claude_picks.csv: claude_pick must be yes or no: {bad[:5]}')
    return d


def build():
    rows = load_rows()
    save_rows(rows)  # refresh coverage
    live = {q['id']: q for q in load_bank(LIVE_BANK)['questions']}
    draft = {q['id']: q for q in load_bank(DRAFT_BANK)['questions']}
    with open(GUIDE_PATH, newline='', encoding='utf-8') as f:
        guides = list(csv.DictReader(f))
    recs_of = {}
    for r in rows:
        for i in qids(r):
            recs_of.setdefault(i, []).append(r['rec_id'])
    qrev = load_qrev()
    questions = {}
    for bank_name, bank in (('live', live), ('draft', draft)):
        for i, q in bank.items():
            fp = fingerprint(q)
            rv = qrev.get(i)
            questions[i] = {k: v for k, v in q.items() if k != 'review'} | {
                '_bank': bank_name, '_fp': fp, '_recs': recs_of.get(i, []),
                '_review': {k: rv[k] for k in ('link_ok', 'question_ok', 'note', 'reviewed_at')} if rv and rv.get('fingerprint') == fp else None}
    # Claude's first-pass picks (claude_picks.csv) ride along for the review page; Kevin's want_question stays his own.
    cp = load_claude_picks()
    jrows = [r | ({'claude_pick': cp[r['rec_id']]['claude_pick'], 'claude_reason': cp[r['rec_id']]['claude_reason']} if r['rec_id'] in cp else {}) for r in rows]
    out = {'built': now(), 'guidelines': guides, 'rows': jrows, 'questions': questions}
    with open(JSON_PATH, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    build_xlsx(jrows, guides, live, draft)
    # The recommendations Kevin selected for a question (want_question = yes): the brief for a new bank.
    sel_cols = ['rec_id', 'topic', 'guideline', 'section', 'guideline_no', 'summary', 'quote', 'strength', 'link', 'question_ids']
    with open(os.path.join(T, 'selected.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=sel_cols, lineterminator='\n', extrasaction='ignore')
        w.writeheader()
        w.writerows([r for r in rows if r.get('want_question') == 'yes'])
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
            'currency', 'link', 'link_status', 'question_ids', 'question_status', 'coverage', 'want_question', 'claude_pick', 'claude_reason', 'review_status',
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
    qs.append(['Question id', 'Bank', 'Topic', 'Lead', 'Answer', 'Recommendations it tests', 'Link (your check)', 'Question (your check)', 'Note'])
    qrev = load_qrev()
    for c in qs[1]:
        c.font = bold
    tests = {}
    for r in rows:
        for q in qids(r):
            tests.setdefault(q, []).append(r['rec_id'])
    for bank_name, bank in (('live', live), ('draft', draft)):
        for qid, q in bank.items():
            ans = next((o['text'] for o in q.get('options', []) if o.get('label') == q.get('answer')), '')
            rv = qrev.get(qid) if qrev.get(qid, {}).get('fingerprint') == fingerprint(q) else {}
            qs.append([qid, bank_name, q.get('topic', ''), q.get('lead', ''), ans, ', '.join(tests.get(qid, [])),
                       (rv or {}).get('link_ok', ''), (rv or {}).get('question_ok', ''), (rv or {}).get('note', '')])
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
    print('want_question:', dict(Counter(r['want_question'] or '-' for r in rows)))
    print('review_link:', dict(Counter(r['review_link'] or '-' for r in rows)), 'review_question:', dict(Counter(r['review_question'] or '-' for r in rows)))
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
    elif cmd == 'completeness':
        completeness(sys.argv[2] if len(sys.argv) > 2 else None)
    elif cmd == 'apply-links':
        apply_link_checks(sys.argv[2] if len(sys.argv) > 2 else None)
    elif cmd == 'status':
        status(sys.argv[2] if len(sys.argv) > 2 else None)
    else:
        print(__doc__)
