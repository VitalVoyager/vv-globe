#!/usr/bin/env python3
"""Refreshes the globe's destinations.json from the Webflow Destinations collection.

  python3 refresh_data.py <cms_items.json> <current destinations.json> <out destinations.json> [--report report.md]

<cms_items.json> is the list of items exactly as Webflow returns them (id, isDraft, lastPublished,
lastUpdated, fieldData{...}) for collection 69cfe06c0158ec6d791a464f.

Rules (the homepage card must never contradict the dossier, and must never invent anything):
  1. Only PUBLISHED values are taken. An item that is a draft, archived, or has edits newer than its
     last publish keeps the values already in the file and is listed in the report.
  2. Copied verbatim from the CMS: name, flag, advisory level, advisory issue date, emergency number,
     ambulance number, embassy phone, malaria level, tap water, member-only.
  3. Tap-to-call buttons are rebuilt only when the new text fits a strict pattern
     (a short code or +number, optionally "or" another, followed by a label in brackets).
     Anything else shows the dossier text in full with no button, and is listed for review.
     A button is never kept after its source text has changed.
  4. Checklist COUNTS per stage are recounted from the dossier checklist. The items themselves are
     never written to this file. Never touched here: map shape, position, the "one thing to know" line.
  5. A CMS destination with no entry in the file is listed, not added (it needs a map shape).
  6. Hold (Charter 12.4): nothing is written, and the exit code is 2, if more than 25 destinations
     changed, if any destination would be removed, or if the CMS returned fewer items than the file holds.
"""
import json, re, sys, datetime

MAL = {'31442feb': 'None', '868e905f': 'Low', 'd4b4b5e5': 'Low-Moderate', '3c3815a5': 'Moderate',
       'ed18159e': 'Moderate-High', 'f3c195fe': 'High', 'a73f3255': 'Very High'}
MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
SRC_TAIL = re.compile(r'\s*(?:—|-|–)\s*State Dept\.?$|\s*\(State Dept\)$')
SHORT = r'\d{2,5}'
INTL = r'\+\d[\d\-]{6,18}\d'
HOLD_OVER = 25   # Charter 12.4; a deliberate catch-up run passes --catch-up, by Robert's instruction only
WARN = re.compile(r'\bnot\b|often|may not|does not|unreliable', re.I)


def counts(html):
    """Items under each checklist stage (8+ Weeks, 2-4 Weeks, Day Of). Counts only; the items stay in the dossier."""
    q, i = [0, 0, 0], -1
    for m in re.finditer(r'<h4[^>]*>(.*?)</h4>|<li[^>]*>(.*?)</li>', html or '', re.S):
        if m.group(1) is not None:
            t = re.sub('<[^>]+>', '', m.group(1))
            i = 0 if re.search(r'8\+', t) else 1 if re.search(r'2\s*[-–]\s*4', t) else 2 if re.search(r'day\s*of', t, re.I) else -1
        elif i >= 0 and re.sub('<[^>]+>', '', m.group(2)).strip():
            q[i] += 1
    return q


def boolish(v):
    return {'True': True, 'False': False, True: True, False: False}.get(v, v)


def dial(n):
    return ('+' if n.startswith('+') else '') + re.sub(r'\D', '', n)


def parse_codes(text, num_re):
    """Strict: every ';'-separated segment must be  N [or N]... (label)  or a bare N. Else None."""
    t = SRC_TAIL.sub('', text.strip())
    if not t:
        return None
    out, order = {}, []
    for seg in [s.strip() for s in t.split(';')]:
        m = re.fullmatch(r'((?:%s)(?:\s+or\s+(?:%s))*)(?:\s*\(([^()]*)\))?' % (num_re, num_re), seg)
        if not m:
            return None
        label = SRC_TAIL.sub('', (m.group(2) or '').strip())
        for n in re.split(r'\s+or\s+', m.group(1)):
            if n not in out:
                out[n] = []
                order.append(n)
            if label and label not in out[n]:
                out[n].append(label)
    return [[n, dial(n), ' · '.join(out[n]), 1 if WARN.search(' '.join(out[n])) else 0] for n in order]


def group(kind, text):
    """Returns {b:[buttons], t:text shown under them}."""
    text = (text or '').strip()
    if not text:
        return {'b': [], 't': ''}
    if kind in 'EA':
        b = parse_codes(text, SHORT)
        if b:
            return {'b': b, 't': ''}
        # leading "N [or N] (label)" segments become buttons; the full text is shown under them
        lead, pos = [], 0
        seg = re.compile(r'((?:%s)(?:\s+or\s+(?:%s))*)\s*\(([^()]*)\)' % (SHORT, SHORT))
        while True:
            m = seg.match(text, pos)
            if not m:
                break
            lead.append((m.group(1), SRC_TAIL.sub('', m.group(2).strip())))
            nxt = re.match(r'\s*;\s*', text[m.end():])
            if not nxt:
                break
            pos = m.end() + nxt.end()
        out, order = {}, []
        for nums, label in lead:
            for n in re.split(r'\s+or\s+', nums):
                if n not in out:
                    out[n] = []
                    order.append(n)
                if label and label not in out[n]:
                    out[n].append(label)
        b = [[n, dial(n), ' · '.join(out[n]), 1 if WARN.search(' '.join(out[n])) else 0] for n in order]
        return {'b': b, 't': text}
    # embassy: only the leading "+N [or +N] (label)" becomes buttons; the full text always shows
    m = re.match(r'((?:%s)(?:\s+or\s+(?:%s))*)\s*\(([^()]+)\)' % (INTL, INTL), text)
    if not m or re.match(r'(?i)no\b|there is no', text):
        return {'b': [], 't': text}
    b, seen, pos = [], set(), 0
    seg = re.compile(r'((?:%s)(?:\s+or\s+(?:%s))*)\s*\(([^()]+)\)' % (INTL, INTL))
    while True:
        m = seg.match(text, pos)
        if not m:
            break
        for n in re.split(r'\s+or\s+', m.group(1)):
            if n not in seen:
                seen.add(n)
                b.append([n, dial(n), m.group(2).strip(), 0])
        nxt = re.match(r'\s*;\s*', text[m.end():])
        if not nxt:
            break
        pos = m.end() + nxt.end()
    return {'b': b, 't': text}


def main():
    a = sys.argv
    items, cur = json.load(open(a[1])), json.load(open(a[2]))
    by = {d['s']: d for d in cur['dest']}
    held, missing, changed, review, chk = [], [], [], [], []
    seen = set()
    for it in items:
        fd = it['fieldData']
        s = fd['slug']
        seen.add(s)
        d = by.get(s)
        if not d:
            missing.append(s)
            continue
        if it.get('isDraft') or it.get('isArchived') or not it.get('lastPublished') or it['lastUpdated'] > it['lastPublished']:
            held.append(s)
            continue
        lv = str(fd.get('state-dept-level') or '').strip()
        new = {'n': fd.get('name'), 'f': fd.get('flag') or d.get('f'),
               'l': int(lv) if lv.isdigit() else None,
               'd': (fd.get('advisory-issue-date') or '')[:10] or None,
               'm': MAL.get((fd.get('malaria-risk-level') or '')[:8], d.get('m')),
               'w': boolish(fd.get('tap-water-safe')), 'mo': boolish(fd.get('member-only')),
               'e': fd.get('emergency-number') or '', 'a': fd.get('ambulance-number') or '', 'p': fd.get('us-embassy-phone') or ''}
        for k, v in new.items():
            old = d.get(k)
            if k in ('l', 'd') and v is None and old in (None, '', 0):
                continue
            if v == old:
                continue
            changed.append((s, k, old, v))
            d[k] = v
            if k in 'eap':
                K = k.upper()
                d[K] = group(K, v)
                if not d[K]['b']:
                    review.append((s, K))
        q = counts(fd.get('pre-departure-checklist'))
        if sum(q) and q != d.get('q'):
            changed.append((s, 'q', d.get('q'), q))
            d['q'] = q
        d['u'] = (it.get('lastPublished') or '')[:10] or d.get('u')
    gone = [s for s in by if s not in seen]
    # Charter section 12.4: hold and report, do not write, when the night looks abnormal.
    holds = []
    n_dest = len({c[0] for c in changed})
    if n_dest > HOLD_OVER and '--catch-up' not in a:
        holds.append('%d destinations changed in one run (limit %d)' % (n_dest, HOLD_OVER))
    if gone:
        holds.append('destinations would be removed: ' + ', '.join(gone))
    if len(items) < len(by):
        holds.append('CMS read returned %d items, fewer than the %d the globe file holds' % (len(items), len(by)))
    today = datetime.date.today()
    cur['read'] = '%d %s %d' % (today.day, MON[today.month - 1], today.year)
    if not holds:
        json.dump(cur, open(a[3], 'w'), ensure_ascii=False, separators=(',', ':'))
    rep = ['# Globe data refresh, %s' % cur['read'], '',
           '- RESULT: %s' % ('HELD, nothing written. ' + '; '.join(holds) if holds else 'written'),
           '- Destinations in CMS: %d. In the globe file: %d.' % (len(items), len(cur['dest'])),
           '- Fields changed: %d across %d destinations.' % (len(changed), len({c[0] for c in changed})),
           '- Held back (unpublished edits, draft or archived): %s' % (', '.join(held) or 'none'),
           '- In CMS but not on the globe (needs a map shape): %s' % (', '.join(missing) or 'none'),
           '- On the globe but not in CMS: %s' % (', '.join(gone) or 'none'),
           '- Contact text now shown without a call button (review): %s' % (', '.join('%s %s' % r for r in review) or 'none'), '',
           '## Changes', '']
    for s, k, o, v in changed:
        rep.append('- %s `%s`: %s -> %s' % (s, k, json.dumps(o, ensure_ascii=False)[:90], json.dumps(v, ensure_ascii=False)[:90]))
    if '--report' in a:
        open(a[a.index('--report') + 1], 'w').write('\n'.join(rep) + '\n')
    print('\n'.join(rep[:10]))
    sys.exit(2 if holds else 0)


if __name__ == '__main__':
    main()
