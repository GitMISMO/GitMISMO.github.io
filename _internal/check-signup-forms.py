import functools, http.server, json, os, re, sys, threading
from playwright.sync_api import sync_playwright
# The MISMO Matters subscribe and unsubscribe forms and their "I'm not a robot" check (CN-160, Dec 3, 2026).
# Run: python3 _internal/check-signup-forms.py   (needs Playwright with Chromium)
# Cloudflare's script and the flow are stood in: nothing is sent anywhere. Today the forms send to the Power Automate
# flow, which gets no token; once a form's address is the relay's /marketing-hq/signups/submit, the token goes with it.
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "_internal")); import test_clock   # pages run on the test clock (CN-292)
PORT = 8799
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
FLOW = 'https://default867e5d11bde4499fb45e61572f9f33.7c.environment.api.powerplatform.com'
RELAY = 'https://rgvdi67cg27o5kcmiytcqbqnrm0hmztx.lambda-url.us-east-1.on.aws/marketing-hq/signups/submit'
# A still widget: each reset makes a new token (tok-1, tok-2, ...), as Cloudflare's does.
TURNSTILE = '''window.turnstile = (function(){ var n = 0, w = {}, k = 0, log = window.__ts = {renders: 0, resets: 0, opts: null};
  return { render: function(el, o){ var id = 'w' + (++k); log.renders++; log.opts = {sitekey: o.sitekey, responseField: o['response-field']};
      var d = document.createElement('div'); d.style.cssText = 'width:300px;height:65px;background:#fafafa;border:1px solid #e0e0e0;box-sizing:border-box';
      el.appendChild(d); w[id] = 'tok-' + (++n); return id; },
    getResponse: function(id){ return w[id]; }, reset: function(id){ log.resets++; w[id] = 'tok-' + (++n); } }; })();'''
import importlib.util
_spec = importlib.util.spec_from_file_location('ps', os.path.join(ROOT, '_internal', 'page-safety.py'))
PS = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(PS)
fails = []
def ck(c, m, d=None): print(('PASS ' if c else 'FAIL ') + m + ('' if c or d is None else '  ' + str(d)[:300])); (None if c else fails.append(m))

FORMS = {
    'subscribe': {'fill': [('#firstName', 'Dana'), ('#lastName', 'Whitfield'), ('#email', 'dana@northbridge.example'), ('#company', 'Northbridge Mortgage')], 'tick': '#consent', 'done': 'Subscribed'},
    'unsubscribe': {'fill': [('#email', 'dana@northbridge.example')], 'tick': None, 'done': 'Unsubscribed'},
}

with sync_playwright() as p:
    br = test_clock.patch(p.chromium.launch())
    def page(name, relay=False, answers=()):
        pg = br.new_page(viewport={'width': 1280, 'height': 900}); pg.errs = []; pg.sent = []
        pg.on('pageerror', lambda e: pg.errs.append(str(e)))
        pg.route('https://challenges.cloudflare.com/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=TURNSTILE))
        q = list(answers)
        def flow(r):
            pg.sent.append({'url': r.request.url.split('?')[0], 'token': r.request.headers.get('x-turnstile-token'), 'type': r.request.headers.get('content-type')})
            hd = {'Access-Control-Allow-Origin': '*'}
            if q:
                code, err = q.pop(0); return r.fulfill(status=code, content_type='application/json', headers=hd, body=json.dumps({'error': err, 'message': 'relay words'}))
            r.fulfill(status=200, content_type='application/json', headers=hd, body='{"ok":true}')
        pg.route(FLOW + '/**', flow); pg.route(RELAY + '*', flow)
        if relay:   # the form as it will be once it sends through the relay
            def swap(r):
                html = open(os.path.join(ROOT, 'forms', name, 'index.html'), encoding='utf-8').read()
                html2 = re.sub(r'var FLOW_ENDPOINT = "[^"]*";', 'var FLOW_ENDPOINT = "' + RELAY + '";', html)
                assert html2 != html
                # changing the address changes the script, so its page safety list is rewritten too, as
                # python3 _internal/page-safety.py write does when the real switch is made (CN-232)
                page = 'forms/' + name + '/index.html'
                html2 = PS.place(html2, PS.meta_for(page, html2))
                r.fulfill(status=200, content_type='text/html; charset=utf-8', body=html2)
            pg.route(f'http://127.0.0.1:{PORT}/forms/{name}/', swap)
        pg.goto(f'http://127.0.0.1:{PORT}/forms/{name}/'); pg.wait_for_timeout(400)
        return pg
    def fill(pg, name):
        for sel, v in FORMS[name]['fill']: pg.fill(sel, v)
        if FORMS[name]['tick']: pg.check(FORMS[name]['tick'])
        pg.wait_for_timeout(2600)   # past the forms' "too quick to be a person" wait

    for name in FORMS:
        pg = page(name)
        ts = pg.evaluate("[window.__ts, [...document.querySelectorAll('script[src]')].map(s => s.src).filter(u => u.indexOf('challenges.cloudflare.com') >= 0), document.getElementById('check').compareDocumentPosition(document.getElementById('go')) & 4]")
        ck(ts[0] and ts[0]['renders'] == 1 and ts[0]['opts'] == {'sitekey': '0x4AAAAAAGZ04dm-MXsV7nnC', 'responseField': False} and ts[1] == ['https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'] and ts[2],
           f'{name}: the “I’m not a robot” check is drawn once, just above the button, from Cloudflare’s script with MISMO’s site key', ts)
        fill(pg, name); pg.click('#go'); pg.wait_for_timeout(600)
        ck(len(pg.sent) == 1 and pg.sent[0]['url'].startswith(FLOW) and pg.sent[0]['token'] is None and pg.sent[0]['type'].startswith('text/plain') and FORMS[name]['done'] in pg.inner_text('#card'),
           f'{name}: it still sends to the Power Automate flow exactly as today, with no token (the flow can’t read one)', pg.sent)
        ck(not pg.errs, f'{name}: no page errors', pg.errs[:3]); pg.close()

        pg = page(name, answers=[(502, '')]); fill(pg, name); pg.click('#go'); pg.wait_for_timeout(600)
        ck('couldn’t reach MISMO' in pg.inner_text('#msg') and pg.evaluate('__ts.resets') == 1 and pg.input_value('#email') == 'dana@northbridge.example',
           f'{name}: a send that didn’t go says so as before, keeps the answers and resets the check', [pg.inner_text('#msg'), pg.evaluate('__ts.resets')])
        pg.close()

        pg = page(name, relay=True, answers=[(403, 'CHECK_NEEDED'), (403, 'CHECK_FAILED'), (503, 'CHECK_UNAVAILABLE')]); fill(pg, name); said = []
        for _ in range(3): pg.click('#go'); pg.wait_for_timeout(500); said.append(pg.inner_text('#msg'))
        pg.click('#go'); pg.wait_for_timeout(600)
        ck('finish the “I’m not a robot” check' in said[0] and 'do the check again' in said[1] and 'try again in a minute' in said[2] and 'nothing was sent' in said[2] and not any('relay' in t for t in said),
           f'{name}, through the relay: CHECK_NEEDED, CHECK_FAILED and CHECK_UNAVAILABLE each say what to do in plain words', said)
        ck([s['token'] for s in pg.sent] == ['tok-1', 'tok-2', 'tok-3', 'tok-4'] and all(s['url'] == RELAY for s in pg.sent) and FORMS[name]['done'] in pg.inner_text('#card'),
           f'{name}, through the relay: each try carries the check’s token in X-Turnstile-Token, a new one after every send that didn’t go', pg.sent)
        ck(not pg.errs, f'{name}, through the relay: no page errors', pg.errs[:3]); pg.close()

    pg = br.new_page(viewport={'width': 390, 'height': 844})
    pg.route('https://challenges.cloudflare.com/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=TURNSTILE))
    for name in FORMS:
        pg.goto(f'http://127.0.0.1:{PORT}/forms/{name}/'); pg.wait_for_timeout(400)
        ck(pg.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), f'{name}: at 390 pixels wide nothing scrolls sideways')
    pg.close()

    pg = br.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('https://challenges.cloudflare.com/**', lambda r: r.abort('failed')); sent = []
    pg.route(FLOW + '/**', lambda r: (sent.append(1), r.fulfill(status=200, headers={'Access-Control-Allow-Origin': '*'}, body='{}')))
    pg.goto(f'http://127.0.0.1:{PORT}/forms/subscribe/'); fill(pg, 'subscribe'); pg.click('#go'); pg.wait_for_timeout(600)
    ck(sent == [1] and 'Subscribed' in pg.inner_text('#card') and not errs, 'if Cloudflare’s script can’t load, the form still sends', [sent, errs[:2]])
    pg.close(); br.close()

print(f'{len(fails)} failed' if fails else '0 failed'); sys.exit(1 if fails else 0)
