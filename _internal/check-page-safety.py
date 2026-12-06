#!/usr/bin/env python3
"""Opens every page with a page safety list in a browser and fails if the list blocks anything the page needs
(CN-232, Dec 6, 2026). Run: python3 _internal/check-page-safety.py   (needs Playwright with Chromium)

Pages are served from this folder as if they were at https://resources.mismo.org, so 'self' means what it means live.
Anything on resources.mismo.org that isn't in this repository (another system's file) comes from the live site. The
flows and the save relay are stood in: nothing is sent anywhere. Fonts, the website's images and Cloudflare's
"I'm not a robot" script load for real, so a list that forgets one of them fails here.
"""
import importlib.util, mimetypes, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('ps', os.path.join(ROOT, '_internal', 'page-safety.py'))
ps = importlib.util.module_from_spec(spec); spec.loader.exec_module(ps)
SITE = 'https://resources.mismo.org'
STUBBED = (ps.FLOW, ps.RELAY)

WATCH = '''document.addEventListener('securitypolicyviolation', function (e) {
  (window.top.__csp = window.top.__csp || []).push({doc: e.documentURI, what: e.violatedDirective, blocked: e.blockedURI,
    sample: e.sample, line: e.lineNumber});
}, true);'''


def local(route):
    path = route.request.url[len(SITE):].split('?')[0].split('#')[0]
    f = os.path.join(ROOT, path.lstrip('/'))
    if path.endswith('/'):
        f = os.path.join(f, 'index.html')
    if os.path.isfile(f) and not path.startswith(('/_', '/.')):
        return route.fulfill(status=200, body=open(f, 'rb').read(),
                             content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
    return route.continue_()


def stub(route):
    return route.fulfill(status=200, body='{}', content_type='application/json',
                         headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*'})


fails = []
with sync_playwright() as p:
    br = p.chromium.launch()
    for page in sorted(ps.PAGES) + ps.OWN_LIST:
        ctx = br.new_context(viewport={'width': 1280, 'height': 900})
        ctx.route(SITE + '/**', local)
        for host in STUBBED:
            ctx.route(host + '/**', stub)
        ctx.add_init_script(WATCH)
        pg = ctx.new_page()
        console = []
        pg.on('console', lambda m: console.append(m.text) if 'Content Security Policy' in m.text else None)
        url = SITE + '/' + (page[:-len('index.html')] if page.endswith('index.html') else page)
        try:
            pg.goto(url, wait_until='load', timeout=30000)
            pg.wait_for_timeout(2500)
            seen = pg.evaluate('window.__csp || []') if pg.url.startswith(url) else []
        except Exception as e:
            seen = []
            if pg.url.startswith(url):
                fails.append(page); print('FAIL ' + page + '  could not open: ' + str(e)[:200]); ctx.close(); continue
        mine = [v for v in seen if v['doc'].startswith(url)]
        if pg.url.startswith(url):
            mine += [{'what': 'console', 'blocked': c[:240]} for c in console if not mine]
        if mine:
            fails.append(page)
            print('FAIL ' + page + '  blocked: ' + '; '.join('%s %s %s' % (v.get('what'), v.get('blocked'), v.get('sample') or '') for v in mine)[:600])
        else:
            print('PASS ' + page + ('' if pg.url.startswith(url) else '  (forwards to ' + pg.url + ')'))
        ctx.close()
    br.close()
print('%d failed' % len(fails))
sys.exit(1 if fails else 0)
