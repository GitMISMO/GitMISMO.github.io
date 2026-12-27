#!/usr/bin/env python3
"""The one-time form passes on the public forms that send straight to Power Automate (CN-173, Dec 7, 2026).
Run: python3 _internal/check-form-passes.py   (needs Playwright with Chromium)

Pages are served from this folder as if they were at https://resources.mismo.org, with their page safety lists on.
The save relay, the flows and Cloudflare's script are all stood in: nothing is sent anywhere.

1. Every form on the list loads assets/form-pass.js and asks for a pass under its own form name before each post.
2. assets/form-pass.js: no pass and no check while the relay answers 404 (passes not on yet); a pass straight away when
   the relay gives one; the "One Quick Check" card only when the relay asks for the check, with the token in the
   X-Turnstile-Token header; again after CHECK_FAILED; a fresh pass for each post; plain words for the rest.
3. Whole sends: Points puts the pass in the JSON it sends as relayPass and still sends without one on 404; FRAME for
   Regulators goes through the relay's sign-ups door with the token, and straight to its flow while the relay answers
   FORM (until CN-175).
"""
import importlib.util, json, mimetypes, os, re, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('ps', os.path.join(ROOT, '_internal', 'page-safety.py'))
ps = importlib.util.module_from_spec(spec); spec.loader.exec_module(ps)
SITE = 'https://resources.mismo.org'

# form folder -> the pass names it asks for (CN-173)
FORMS = {'ai-governance': ['ai-governance'], 'amsp': ['amsp'], 'cmsp': ['cmsp'], 'cmsp-reference': ['cmsp-reference'],
         'consultant': ['consultant'], 'emortgage': ['emortgage'], 'product': ['product'], 'frame': ['frame', 'frame-pages'],
         'comment': ['comment'], 'points': ['points'], 'remediation': ['remediation'], 'schedule': ['schedule'],
         'request': ['request', 'media-request-files']}

FAKE_TS = r'''(function(){var cur={},opts={},n=0;window.__tok=0;window.__renders=0;
function issue(id){setTimeout(function(){if(window.__noTok)return;var t='tok-'+(++window.__tok);cur[id]=t;if(opts[id].callback)opts[id].callback(t);},40);}
window.turnstile={render:function(el,o){var id='w'+(++n);window.__renders++;opts[id]=o;el.textContent='[check]';issue(id);return id;},
getResponse:function(id){return cur[id]||'';},reset:function(id){cur[id]='';issue(id);}};})();'''

fails = []
def ck(c, m, d=None):
    print(('PASS ' if c else 'FAIL ') + m + ('' if c or d is None else '  ' + str(d)[:300]))
    if not c: fails.append(m)

# 1. the wiring, read from the pages
for f, names in FORMS.items():
    html = open(os.path.join(ROOT, 'forms', f, 'index.html'), encoding='utf-8').read()
    ck('<script src="/assets/form-pass.js"></script>' in html, f + ': loads assets/form-pass.js')
    for n in names:
        ck(re.search(r'\.get\(["\']%s["\']\)' % re.escape(n), html) is not None, f + ': asks for a pass as ' + n)
    flows = len(re.findall(r'fetch\((FLOW_ENDPOINT|PAGE_FLOW|FILE_ENDPOINT)', html))
    ck(flows == len(names), f + ': one pass asked for each post to a flow', (flows, names))
    ck(re.search(r"'forms/%s/index.html': (\{\*\*)?PASS_FORM" % re.escape(f), open(os.path.join(ROOT, '_internal', 'page-safety.py')).read()) is not None, f + ': page safety list allows the relay and Cloudflare')


def local(route):
    path = route.request.url[len(SITE):].split('?')[0].split('#')[0]
    fn = os.path.join(ROOT, path.lstrip('/'))
    if path.endswith('/'):
        fn = os.path.join(fn, 'index.html')
    if os.path.isfile(fn) and not path.startswith(('/_', '/.')):
        return route.fulfill(status=200, body=open(fn, 'rb').read(), content_type=mimetypes.guess_type(fn)[0] or 'application/octet-stream')
    return route.fulfill(status=404, body='')

CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS'}
state = {'answers': [], 'relay': [], 'flow': []}
def relay(route):
    rq = route.request
    if rq.method == 'OPTIONS':
        return route.fulfill(status=204, headers=CORS)
    state['relay'].append({'url': rq.url, 'token': rq.headers.get('x-turnstile-token', ''), 'body': json.loads(rq.post_data or '{}')})
    st, body = state['answers'].pop(0) if state['answers'] else (404, {'error': 'NOT_FOUND'})
    return route.fulfill(status=st, body=json.dumps(body), content_type='application/json', headers=CORS)
def flow(route):
    if route.request.method == 'OPTIONS':
        return route.fulfill(status=204, headers=CORS)
    state['flow'].append(json.loads(route.request.post_data or '{}'))
    return route.fulfill(status=202, body='{}', content_type='application/json', headers=CORS)
def fresh(*answers):
    state['answers'] = list(answers); state['relay'] = []; state['flow'] = []

with sync_playwright() as p:
    br = p.chromium.launch()
    ctx = br.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(SITE + '/**', local); ctx.route(ps.RELAY + '/**', relay); ctx.route(ps.FLOW + '/**', flow)
    ctx.route('https://challenges.cloudflare.com/**', lambda r: r.fulfill(status=200, body=FAKE_TS, content_type='text/javascript'))
    ctx.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    ctx.add_init_script("document.addEventListener('securitypolicyviolation', function (e) { (window.__csp = window.__csp || []).push(e.violatedDirective + ' ' + e.blockedURI); }, true);")
    pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    GET = "(f) => MismoFormPass.get(f).then(p => ({p: p, card: !!document.querySelector('.mfp-back:not([hidden])')}), e => ({err: e.code, msg: e.check}))"

    # 2. the helper, on the Points page
    fresh(); pg.goto(SITE + '/forms/points/'); pg.wait_for_timeout(600)
    r = pg.evaluate(GET, 'points')
    ck(r == {'p': None, 'card': False} and len(state['relay']) == 1 and state['relay'][0]['body'] == {'form': 'points'}
       and state['relay'][0]['url'] == ps.RELAY + '/forms/forms/pass', 'passes not on (404): no pass, no check shown, one ask of /forms/forms/pass', (r, state['relay']))
    ck(pg.evaluate("window.__renders") == 0, '...and the widget is never drawn')
    fresh((200, {'pass': 'fp1.points.1.a.b', 'expiresAt': 'x'}))
    ck(pg.evaluate(GET, 'points') == {'p': 'fp1.points.1.a.b', 'card': False}, 'a pass straight away when the relay gives one without the check')
    fresh((403, {'error': 'CHECK_NEEDED'}), (200, {'pass': 'fp1.points.2.a.b'}))
    r = pg.evaluate(GET, 'points')
    ck(r.get('p') == 'fp1.points.2.a.b' and not r['card'] and state['relay'][1]['token'].startswith('tok-') and not state['relay'][0]['token'],
       'CHECK_NEEDED: the card opens, the token goes in X-Turnstile-Token, the pass comes back and the card closes', (r, state['relay']))
    fresh((403, {'error': 'CHECK_NEEDED'}), (403, {'error': 'CHECK_FAILED'}), (200, {'pass': 'fp1.points.3.a.b'}))
    r = pg.evaluate(GET, 'points')
    toks = [x['token'] for x in state['relay']]
    ck(r.get('p') == 'fp1.points.3.a.b' and len(toks) == 3 and toks[1] and toks[2] and toks[1] != toks[2], 'CHECK_FAILED: the check is reset and done again with a fresh token', (r, toks))
    fresh((403, {'error': 'CHECK_NEEDED'}), (200, {'pass': 'A'}), (403, {'error': 'CHECK_NEEDED'}), (200, {'pass': 'B'}))
    r = pg.evaluate("Promise.all([MismoFormPass.get('points'), MismoFormPass.get('points')])")
    toks = [x['token'] for x in state['relay'] if x['token']]
    ck(r == ['A', 'B'] and len(toks) == 2 and toks[0] != toks[1], 'one pass per post: two posts, two passes, each with its own token', (r, toks))
    for code, st in (('RATE_LIMITED', 429), ('CHECK_UNAVAILABLE', 503)):
        fresh((st, {'error': code}))
        r = pg.evaluate(GET, 'points')
        ck(r.get('err') == code and 'nothing was sent' in r.get('msg', '') and 'try again in a minute' in r.get('msg', ''), code + ': nothing sent, plain words', r)
    fresh((500, {}))
    ck(pg.evaluate(GET, 'points').get('err') == 'CHECK_UNAVAILABLE', 'any other trouble at the relay: nothing sent, try again in a minute')
    fresh((400, {'error': 'FORM'}))
    ck(pg.evaluate(GET, 'points') == {'p': None, 'card': False}, 'a form the relay doesn’t list yet: sent without a pass, as before')
    fresh((403, {'error': 'CHECK_NEEDED'}))
    pg.wait_for_timeout(200); pg.evaluate("window.__noTok = true; window.__hold = window.turnstile.getResponse; window.turnstile.getResponse = function () { return ''; }")
    pg.evaluate("() => { window.__r = MismoFormPass.get('points').then(p => ({p}), e => ({err: e.code})); }")
    pg.wait_for_timeout(30)
    pg.evaluate("document.querySelector('.mfp-x').click()")
    r = pg.evaluate("window.__r")
    ck(r.get('err') == 'CANCELLED' and len(state['relay']) == 1, 'Cancel on the card stops the send', r)
    pg.evaluate("window.__noTok = false; window.turnstile.getResponse = window.__hold")

    # 3a. a whole send: Points, with passes off and on
    pg.goto(SITE + '/forms/points/'); pg.wait_for_timeout(500)
    fresh()
    pg.fill('#email', 'someone@example.com'); pg.click('#send1'); pg.wait_for_timeout(600)
    ck(len(state['flow']) == 1 and 'relayPass' not in state['flow'][0] and state['flow'][0].get('email') == 'someone@example.com', 'Points, passes off: sends to its flow as today, with no pass', state['flow'])
    pg.goto(SITE + '/forms/points/'); pg.wait_for_timeout(500)
    fresh((403, {'error': 'CHECK_NEEDED'}), (200, {'pass': 'fp1.points.9.a.b'}))
    pg.fill('#email', 'someone@example.com'); pg.click('#send1'); pg.wait_for_timeout(900)
    ck(len(state['flow']) == 1 and state['flow'][0].get('relayPass') == 'fp1.points.9.a.b', 'Points, passes on: the pass goes to the flow as relayPass', state['flow'])
    pg.goto(SITE + '/forms/points/'); pg.wait_for_timeout(500)
    fresh((429, {'error': 'RATE_LIMITED'}))
    pg.fill('#email', 'someone@example.com'); pg.click('#send1'); pg.wait_for_timeout(600)
    ck(not state['flow'] and 'try again in a minute' in pg.inner_text('#e1'), 'Points, no pass: nothing goes to the flow and the reason shows in plain words', pg.inner_text('#e1'))

    # 3b. FRAME for Regulators: the relay's sign-ups door
    def regulators():
        pg.goto(SITE + '/forms/frame-regulators/'); pg.wait_for_timeout(2700)
        pg.evaluate("""() => { const set = (id, v) => { const e = document.getElementById(id); if (e) e.value = v; };
          set('agency', 'Made-Up Agency'); set('firstName', 'Pat'); set('lastName', 'Doe'); set('title', 'Examiner'); set('email', 'pat@example.gov'); document.getElementById('use').checked = true; }""")
        pg.click('#go'); pg.wait_for_timeout(800)
    fresh((400, {'error': 'FORM'}))
    regulators()
    rel = [x for x in state['relay'] if x['url'].endswith('/marketing-hq/signups/submit')]
    ck(len(rel) == 1 and rel[0]['token'].startswith('tok-') and rel[0]['body'].get('form') == 'frame-regulator-request', 'FRAME for Regulators: goes to /marketing-hq/signups/submit with the token', state['relay'])
    ck(len(state['flow']) == 1 and 'Request Received' in pg.inner_text('body'), '...and while the relay answers FORM (until CN-175), straight to its flow as before', state['flow'])
    fresh((200, {'ok': True}))
    regulators()
    ck(not state['flow'] and 'Request Received' in pg.inner_text('body'), '...once the relay takes it, only through the relay')
    for code, st in (('NOT_SET_UP', 503), ('NOT_SENT', 502)):
        fresh((st, {'error': code}))
        regulators()
        ck(len(state['flow']) == 1 and 'Request Received' in pg.inner_text('body'), '...and when the relay answers ' + code + ', straight to its flow (CN-756)', state['flow'])
    fresh((403, {'error': 'CHECK_FAILED'}))
    regulators()
    ck(not state['flow'] and 'do the check again' in pg.inner_text('#msg'), '...and the relay’s CHECK_FAILED in plain words, nothing sent', pg.inner_text('#msg') if pg.query_selector('#msg') else '')

    ck(not pg.evaluate("window.__csp || []"), 'nothing blocked by the page safety list', pg.evaluate("window.__csp || []"))
    ck(not errs, 'no page errors', errs[:3])
    br.close()
print('%d failed' % len(fails))
sys.exit(1 if fails else 0)
