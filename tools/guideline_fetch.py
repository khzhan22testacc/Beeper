#!/usr/bin/env python3
"""Fetch a guideline, list every recommendation-like statement in it, and test the tracker's links.

Writes guidelines/tracker/extracts/<CODE>.json, which tools/tracker.py uses to
  - prove capture is complete (every statement found in the guideline matches a tracker row), and
  - set link_status (each highlight link's text is found on the page, and its first match is the
    recommendation the row quotes).

    python3 tools/guideline_fetch.py CAP19 TOB20      # selected guidelines
    python3 tools/guideline_fetch.py --all            # every guideline with a url and a count_method

Needs internet access to the guideline sites (the GitHub Action "Fetch guidelines" runs it for you).
PDFs need `pdftotext` (poppler). Only short statements are saved, never the guideline's full text.
"""
import csv, json, os, re, subprocess, sys, tempfile, urllib.parse, urllib.request, datetime
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = os.path.join(ROOT, 'guidelines', 'tracker')
OUT = os.path.join(T, 'extracts')
UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'

BLOCK = {'p', 'li', 'td', 'th', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'caption', 'dd', 'dt', 'blockquote',
         'figcaption', 'pre', 'tr', 'div', 'section', 'article', 'header', 'footer', 'ul', 'ol', 'table', 'br'}
SKIP = {'script', 'style', 'noscript', 'svg', 'nav', 'button', 'select', 'template'}

# Patterns that mark a recommendation statement, by the guideline's grading style.
PATTERNS = {
    # GRADE (ATS, ERS, IDSA, CTS, AASM): every recommendation carries its strength in brackets.
    'grade': re.compile(r'\b(strong|conditional|weak)\s+recommendation\b|\bgood practice statement\b|\bbest practice statement\b', re.I),
    # ESC/ERS: recommendation tables with a class and a level of evidence.
    'esc': re.compile(r'(^|\s)(I|IIa|IIb|III)\s+[ABC](\s|$)'),
    # BTS (NICE style): imperative recommendations and good practice points.
    'bts': re.compile(r'^\s*(R\d+\b|GPP\b|✓|Offer|Consider|Do not|Don\'t|Ensure|Use|Perform|Patients? (should|must)|.*\bshould\b)', re.I),
}


def norm(s):
    s = (s or '').replace('\u00a0', ' ').replace('\u2011', '-').replace('\u2010', '-').replace('\u2009', ' ')
    s = s.replace('\u2018', "'").replace('\u2019', "'").replace('\u201c', '"').replace('\u201d', '"')
    return re.sub(r'\s+', ' ', s).strip().lower()


class Blocks(HTMLParser):
    """Collects page text as a list of blocks, roughly as a browser lays them out."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.blocks, self.cur, self.skip, self.in_refs = [], [], 0, False

    def flush(self):
        t = re.sub(r'\s+', ' ', ''.join(self.cur)).strip()
        if t:
            self.blocks.append(t)
        self.cur = []

    def handle_starttag(self, tag, attrs):
        if tag in SKIP:
            self.skip += 1
        if tag in BLOCK:
            self.flush()

    def handle_endtag(self, tag):
        if tag in SKIP and self.skip:
            self.skip -= 1
        if tag in BLOCK:
            self.flush()

    def handle_data(self, data):
        if not self.skip:
            self.cur.append(data)


def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'text/html,application/pdf;q=0.9,*/*;q=0.8'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read(), r.headers.get('Content-Type', ''), r.geturl()


def page_blocks(url):
    data, ctype, final = fetch(url)
    if 'pdf' in ctype or data[:5] == b'%PDF-':
        with tempfile.NamedTemporaryFile(suffix='.pdf') as f:
            f.write(data)
            f.flush()
            pages = []
            n = 1
            txt = subprocess.run(['pdftotext', '-layout', f.name, '-'], capture_output=True, text=True).stdout
            for page in txt.split('\f'):
                for para in re.split(r'\n\s*\n', page):
                    t = re.sub(r'\s+', ' ', para).strip()
                    if t:
                        pages.append({'text': t, 'page': n})
                n += 1
        return pages, 'pdf', final
    p = Blocks()
    p.feed(data.decode('utf-8', 'replace'))
    p.flush()
    out = []
    for t in p.blocks:
        if re.fullmatch(r'(references|bibliography)', t.strip(), re.I):
            break  # stop at the reference list
        out.append({'text': t})
    return out, 'html', final


def candidates(blocks, method):
    pat = PATTERNS.get(method)
    if not pat:
        return []
    out, seen = [], set()
    for i, b in enumerate(blocks):
        t = b['text']
        if len(t) < 25 or len(t) > 1500 or not pat.search(t):
            continue
        c = {'i': i, 'text': t[:600]}
        if 'page' in b:
            c['page'] = b['page']
        out.append(c)
    return out


def fragment_parts(link):
    if '#:~:text=' not in link:
        return None
    frag = link.split('#:~:text=', 1)[1].split('&text=')[0]
    parts = [urllib.parse.unquote(p) for p in frag.split(',')]
    prefix = parts.pop(0)[:-1] if parts and parts[0].endswith('-') else None
    suffix = parts.pop()[1:] if parts and parts[-1].startswith('-') else None
    start = parts[0] if parts else ''
    end = parts[1] if len(parts) > 1 else None
    return prefix, start, end, suffix


def overlap(a, b, n=6):
    """Share of the n-word shingles of a that also appear in b."""
    wa, wb = norm(a).split(), norm(b)
    if len(wa) < n:
        return 1.0 if norm(a) in wb else 0.0
    sh = [' '.join(wa[i:i + n]) for i in range(len(wa) - n + 1)]
    return sum(s in wb for s in sh) / len(sh)


def quote_share(quote, text, n=6):
    """Share of the quote's n-word shingles (ignoring … cuts) found in text."""
    t = norm(text)
    sh = []
    for seg in quote.split('…'):
        w = norm(seg).split()
        sh += [' '.join(w[i:i + n]) for i in range(len(w) - n + 1)]
    if not sh:
        return 1.0 if norm(quote) in t else 0.0
    return sum(x in t for x in sh) / len(sh)


def check_link(link, quote, blocks):
    """Mimic Chrome's text fragment: first block containing start (after prefix), then end after it."""
    fp = fragment_parts(link)
    if not fp:
        m = re.search(r'#page=(\d+)', link)
        return {'status': 'page-only' if m else 'unchecked', 'note': 'PDF page link' if m else 'no highlight link'}
    prefix, start, end, suffix = fp
    ns = norm(start)
    texts = [norm(b['text']) for b in blocks]
    for i, t in enumerate(texts):
        j = t.find(ns)
        while j != -1:
            if prefix and not t[:j].rstrip().endswith(norm(prefix)):
                j = t.find(ns, j + 1)
                continue
            # Found the first match. Is it the recommendation the row quotes?
            region = t[j:]
            k = i
            if end:
                ne = norm(end)
                e = region.find(ne)
                while e == -1 and k + 1 < len(texts) and k - i < 12:
                    k += 1
                    region += ' ' + texts[k]
                    e = region.find(ne)
                if e == -1:
                    return {'status': 'fail', 'note': 'end text not found after the start'}
                region = region[:e + len(ne)]
            ctx = ' '.join(texts[i:k + 3])
            share = quote_share(quote, ctx)
            ok = share >= 0.6
            return {'status': 'pass' if ok else 'fail', 'block': i, 'share': round(share, 2),
                    'note': 'first match is the quoted recommendation' if ok else 'first match is somewhere else: ' + blocks[i]['text'][:120]}
        # keep looking in later blocks
    return {'status': 'fail', 'note': 'start text not on the page'}


def run(code, guides, rows):
    g = guides[code]
    url = g['url']
    res = {'code': code, 'url': url, 'fetched': datetime.datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC'),
           'count_method': g.get('count_method', '')}
    try:
        blocks, kind, final = page_blocks(url)
    except Exception as e:  # noqa
        res['error'] = f'{type(e).__name__}: {e}'
        return res
    res['kind'] = kind
    res['final_url'] = final
    res['blocks'] = len(blocks)
    res['candidates'] = candidates(blocks, g.get('count_method', ''))
    links = {}
    for r in rows:
        if not r['rec_id'].startswith(code + '-') or not r.get('link'):
            continue
        base = r['link'].split('#')[0]
        if base.rstrip('/') != url.split('#')[0].rstrip('/') and base.rstrip('/') != final.rstrip('/'):
            links[r['rec_id']] = {'status': 'unchecked', 'note': 'link is on another page than the guideline url'}
            continue
        links[r['rec_id']] = dict(check_link(r['link'], r.get('quote') or r.get('summary', ''), blocks), link=r['link'])
    res['links'] = links
    return res


def main(argv):
    with open(os.path.join(T, 'guidelines.csv'), newline='', encoding='utf-8') as f:
        guides = {g['code']: g for g in csv.DictReader(f)}
    with open(os.path.join(T, 'recommendations.csv'), newline='', encoding='utf-8') as f:
        rows = list(csv.DictReader(f))
    codes = [c for c in guides if guides[c].get('url') and guides[c].get('count_method')] if '--all' in argv else [a for a in argv if not a.startswith('-')]
    if not codes:
        print(__doc__)
        return 1
    os.makedirs(OUT, exist_ok=True)
    for code in codes:
        if code not in guides:
            print(f'{code}: not in guidelines.csv')
            continue
        res = run(code, guides, rows)
        with open(os.path.join(OUT, f'{code}.json'), 'w', encoding='utf-8') as f:
            json.dump(res, f, ensure_ascii=False, indent=1)
            f.write('\n')
        if 'error' in res:
            print(f'{code}: could not fetch ({res["error"]})')
        else:
            ls = [v['status'] for v in res['links'].values()]
            print(f'{code}: {res["kind"]}, {res["blocks"]} blocks, {len(res["candidates"])} candidate statements, '
                  f'links pass {ls.count("pass")} / fail {ls.count("fail")} / other {len(ls) - ls.count("pass") - ls.count("fail")}')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
