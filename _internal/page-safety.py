#!/usr/bin/env python3
"""The page safety lists (Content-Security-Policy) for Forms and shared pages (CN-232, signin-csp, Dec 6, 2026).

Every page listed in PAGES carries one <meta http-equiv="Content-Security-Policy"> right after <meta charset>. It names
the only places the page may load code from and send data to, so a script slipped into a page can't run and can't send
anyone's answers elsewhere. Inline scripts are allowed one by one by their fingerprint (sha256), never with
'unsafe-inline', so changing an inline script means rewriting its page's list:

    python3 _internal/page-safety.py write     # rewrite every list (after editing a page's inline <script>)
    python3 _internal/page-safety.py check     # fails if a page has no list, a stale one, or an unsafe one

The check runs in "Publish the Site" (.github/workflows/publish-the-site.yml) before anything goes live, together with
_internal/check-page-safety.py, which opens every page in a browser and fails on any blocked load or send.
Pages that already had their own list (the applicant portals, the renewal form, cert-completions) keep it; the check
only makes sure it is there and safe.
"""
import base64, hashlib, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

FLOW = 'https://default867e5d11bde4499fb45e61572f9f33.7c.environment.api.powerplatform.com'   # the Power Automate flows
RELAY = 'https://rgvdi67cg27o5kcmiytcqbqnrm0hmztx.lambda-url.us-east-1.on.aws'               # the save relay
TURNSTILE = 'https://challenges.cloudflare.com'                                                # "I'm not a robot" (CN-160)
HL_IMAGES = 'https://higherlogicdownload.s3.amazonaws.com'                                    # the website's logo and images
FONTS_CSS, FONTS = 'https://fonts.googleapis.com', 'https://fonts.gstatic.com'

# page -> where it may send data (connect-src) and any extra code or frame hosts. Everything else is the same for all.
WEBSITE_FORM = {'connect': [FLOW]}
# Forms that ask the relay for a one-time form pass before each post to their flow (CN-173, assets/form-pass.js), and
# frame-regulators, which sends through the relay's sign-ups door: the relay plus Cloudflare Turnstile.
PASS_FORM = {'connect': [FLOW, RELAY, TURNSTILE], 'script': [TURNSTILE], 'frame': [TURNSTILE]}
PAGES = {
    'forms/index.html': {'connect': []},
    'forms/ai-governance/index.html': PASS_FORM,
    'forms/bootcamp-instructor/index.html': {'connect': [FLOW, TURNSTILE], 'script': [TURNSTILE], 'frame': [TURNSTILE]},
    'forms/amsp/index.html': PASS_FORM,
    'forms/cmsp/index.html': PASS_FORM,
    'forms/cmsp-reference/index.html': PASS_FORM,
    'forms/comment/index.html': PASS_FORM,
    'forms/consultant/index.html': PASS_FORM,
    'forms/elections/ballot/index.html': WEBSITE_FORM,
    'forms/elections/confirm/index.html': WEBSITE_FORM,
    'forms/elections/nominate/index.html': WEBSITE_FORM,
    'forms/emortgage/index.html': PASS_FORM,
    'forms/frame/index.html': PASS_FORM,
    'forms/frame-regulators/index.html': PASS_FORM,
    'forms/micdup-guest/index.html': WEBSITE_FORM,
    'forms/points/index.html': {**PASS_FORM, 'frame': [TURNSTILE, "'self'"]},   # its step 3 shows the CMSP or AMSP application (CN-593)
    'forms/product/index.html': PASS_FORM,
    'forms/remediation/index.html': PASS_FORM,
    'forms/request/index.html': PASS_FORM,
    'forms/schedule/index.html': PASS_FORM,
    'forms/subscribe/index.html': {'connect': [FLOW, RELAY, TURNSTILE], 'script': [TURNSTILE], 'frame': [TURNSTILE]},
    'forms/unsubscribe/index.html': {'connect': [FLOW, RELAY, TURNSTILE], 'script': [TURNSTILE], 'frame': [TURNSTILE]},
    'certified/index.html': {'connect': []},
    'certified/progress/index.html': {'connect': [FLOW]},
    'portal/ai-governance/index.html': {'connect': []},
    # FRAME 2.0 prototype for review (Dec 9, 2026): static, no saving or sending
    'frame/index.html': {'connect': []},
    'submit-an-idea/index.html': {'connect': [RELAY, TURNSTILE], 'script': [TURNSTILE], 'frame': [TURNSTILE]},
    'index.html': {'connect': [RELAY]},
    'help.html': {'connect': [RELAY]},
    'reset-password.html': {'connect': [RELAY]},
    'signature.html': {'connect': []},
    'qr/index.html': {'connect': []},
    'service-orders/index.html': {'connect': []},
    'service-orders/review.html': {'connect': []},
}
# Pages that already had their own list: checked for being present and safe, never rewritten here.
OWN_LIST = ['forms/renewal/index.html', 'cert-completions/index.html', 'portal/consultant/index.html',
            'portal/eclosing/index.html', 'portal/evault/index.html', 'portal/frame/index.html',
            'portal/product/index.html', 'portal/ron/index.html',
            # AI Governance version 2 went live Dec 11, 2026: same flow and SharePoint upload hosts as the other portals
            'portal/ai-governance-v2/index.html']
# Every published page of Forms and shared pages must be in one of the two lists. Folders that belong to other systems
# (SYSTEMS.md) or are never published (_internal, _build) are left out.
OTHER_SYSTEMS = ('membership-desk/', 'connected-systems/', 'accounting-desk/', 'mms/', 'im-review/', 'awg-review/',
                 'sponsors/', 'summit-agenda/', 'webinars/', 'podcast/', 'news-media/', 'marketing-hq/', 'team-hq/')

META_RE = re.compile(r'[ \t]*<meta http-equiv="Content-Security-Policy" content="[^"]*">\n?', re.I)
SCRIPT_RE = re.compile(r'<script\b([^>]*)>(.*?)</script\s*>', re.S | re.I)
HANDLER_RE = re.compile(r'<[a-zA-Z][^<>]*?\s(on[a-z]+)="([^"]*)"', re.S)


def b64(s):
    return "'sha256-" + base64.b64encode(hashlib.sha256(s.encode('utf-8')).digest()).decode() + "'"


def inline_scripts(html):
    out = []
    for attrs, body in SCRIPT_RE.findall(META_RE.sub('', html)):
        if re.search(r'\bsrc\s*=', attrs):
            continue
        t = re.search(r'\btype\s*=\s*["\']?([^"\'\s>]+)', attrs)
        if t and t.group(1).lower() not in ('text/javascript', 'module', 'application/javascript'):
            continue                                   # JSON and templates never run, so need no fingerprint
        out.append(body)
    return out


def handlers(html):
    import html as h
    return [h.unescape(v) for _, v in HANDLER_RE.findall(html)]


def policy(page, html):
    p = PAGES[page]
    hashes = sorted(set(b64(s) for s in inline_scripts(html)))
    hh = sorted(set(b64(s) for s in handlers(html)))
    script = ["'self'"] + p.get('script', []) + hashes + (["'unsafe-hashes'"] + hh if hh else [])
    parts = [
        "default-src 'self'",
        'script-src ' + ' '.join(script),
        "style-src 'self' 'unsafe-inline' " + FONTS_CSS,
        "font-src 'self' data: " + FONTS,
        "img-src 'self' data: blob: " + HL_IMAGES,
        'connect-src ' + ' '.join(["'self'"] + p['connect']),
        'frame-src ' + (' '.join(p['frame']) if p.get('frame') else "'none'"),
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
    ]
    return '; '.join(parts)


def meta_for(page, html):
    return '<meta http-equiv="Content-Security-Policy" content="' + policy(page, html) + '">'


def place(html, meta):
    """Put the list right after <meta charset> (before any script), replacing an old one."""
    html = META_RE.sub('', html)
    m = re.search(r'<meta charset="?utf-8"?\s*/?>', html, re.I)
    if not m:
        raise SystemExit('no <meta charset> to put the list after')
    nl = '\n' if html[m.end():m.end() + 1] == '\n' else ''
    return html[:m.end()] + nl + meta + ('\n' if nl else '') + html[m.end() + len(nl):]


def read(page):
    return open(os.path.join(ROOT, page), encoding='utf-8', newline='').read()


def published_pages():
    for d, dirs, files in os.walk(ROOT):
        rel = os.path.relpath(d, ROOT).replace(os.sep, '/')
        rel = '' if rel == '.' else rel + '/'
        dirs[:] = [x for x in dirs if not x.startswith(('.', '_')) and x != 'node_modules'
                   and not (rel + x + '/').startswith(OTHER_SYSTEMS)]
        for f in files:
            if f.endswith('.html') and not f.startswith('_'):
                yield rel + f


def check():
    fails = []
    for page in sorted(published_pages()):
        if page not in PAGES and page not in OWN_LIST and page != 'assets/email-shell.html':
            fails.append(page + ': has no page safety list; add it to PAGES in _internal/page-safety.py and run write')
    for page in sorted(PAGES) + OWN_LIST:
        html = read(page)
        metas = META_RE.findall(html)
        if len(metas) != 1:
            fails.append(page + ': needs exactly one Content-Security-Policy, has %d' % len(metas)); continue
        csp = re.search(r'content="([^"]*)"', metas[0]).group(1)
        first_script = html.lower().find('<script')
        if first_script != -1 and html.find(metas[0].strip()) > first_script:
            fails.append(page + ': the Content-Security-Policy must come before the first <script>')
        script_src = re.search(r'script-src ([^;]*)', csp)
        if not script_src or "'unsafe-inline'" in script_src.group(1) or "'unsafe-eval'" in script_src.group(1) \
                or re.search(r"(^|\s)(\*|https:|http:)(\s|$)", script_src.group(1)):
            fails.append(page + ": script-src must name its places and never allow 'unsafe-inline', 'unsafe-eval' or *")
        for need in ("object-src 'none'", 'base-uri', 'connect-src'):
            if need not in csp and not (need == 'connect-src' and "default-src 'self'" in csp):
                fails.append(page + ': missing ' + need)
        if re.search(r'connect-src[^;]*(\*\.|\s\*|https:(\s|;|$))', csp) and page not in OWN_LIST:
            fails.append(page + ': connect-src must name exact addresses, no wildcards')
        if page in PAGES and metas[0].strip() != meta_for(page, html):
            fails.append(page + ': the list is out of date (an inline script changed?); run python3 _internal/page-safety.py write')
    for f in fails:
        print('FAIL ' + f)
    print('%d pages checked, %d failed' % (len(PAGES) + len(OWN_LIST), len(fails)))
    return not fails


def write():
    for page in sorted(PAGES):
        html = read(page)
        new = place(html, meta_for(page, html))
        new = place(new, meta_for(page, new))
        if new != html:
            open(os.path.join(ROOT, page), 'w', encoding='utf-8', newline='').write(new)
            print('wrote ' + page)


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'check'
    if cmd == 'write':
        write()
    sys.exit(0 if check() else 1)
