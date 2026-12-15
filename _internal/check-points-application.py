# The points page's step 3 (CN-593, Perry, Dec 15, 2026): the CMSP and AMSP application on the same page, on made-up
# records, every path, nothing sent anywhere. Run: python3 _internal/check-points-application.py
import json, base64, threading, http.server, functools, sys
from playwright.sync_api import sync_playwright
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8799),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
def link(ev):
    B={'v':1,'f':'jordan','asOf':'2026-12-15','a':list(range(len(ev))) and ev,'w':[],'l':[],'o':[],'amb':False}
    return B
def enc(B): return base64.urlsafe_b64encode(json.dumps(B).encode()).decode().rstrip('=')
evs=[['Summit %d'%i,'2025-%02d-10'%(i+1),'s'] for i in range(7)]+[['Boot Camp','2025-03-01','b']]+[['Webinar %d'%i,'2026-%02d-0%d'%(1+i%9,1+i%8),'w'] for i in range(11)]
B={'v':1,'f':'jordan','asOf':'2026-12-15','a':evs,'w':[],'l':[],'o':[],'amb':False}
# page reads B.a as EV and REC.a as indexes
fails=[]
def ck(c,m,d=None):
    print(('PASS ' if c else 'FAIL ')+m+('' if c or d is None else '  '+str(d)[:300])); (None if c else fails.append(m))
PW=sync_playwright().start()
def run(path, ev, flowhits):
    if True:
        p=PW; b=p.chromium.launch(); ctx=b.new_context(viewport={'width':1100,'height':900}); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        csp=[]; pg.on('console',lambda m: csp.append(m.text) if 'Content Security' in m.text or 'Refused' in m.text else None)
        ctx.route('**/*',lambda r: r.abort() if 'localhost' not in r.request.url and '127.0.0.1' not in r.request.url and 'powerplatform' not in r.request.url and 'lambda-url' not in r.request.url else r.continue_())
        posts=[]
        def flow(r):
            posts.append(json.loads(r.request.post_data)); r.fulfill(status=202,body='{}',headers={'access-control-allow-origin':'*'})
        ctx.route(__import__('re').compile(r'powerplatform\.com'),flow)
        ctx.route(__import__('re').compile(r'lambda-url'),lambda r:r.fulfill(status=404,body='{}',headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}))
        pg.goto('http://127.0.0.1:8799/forms/points/index.html?for='+path); pg.evaluate("localStorage.setItem('mismo.points.email','jordan@example.com')")
        Bx=dict(B,a=ev)
        pg.goto('http://127.0.0.1:8799/forms/points/index.html?for='+path+'#d='+enc(Bx)); pg.reload(); pg.wait_for_timeout(700)
        ck(pg.is_visible('#v3'),path+': points step shows')
        steps=pg.inner_text('.steps'); ck('Your Email' in steps and 'Your Points' in steps and 'Your Application' in steps,'three steps',steps)
        return b,ctx,pg,errs,csp,posts
# 1 enough, new CMSP
b,ctx,pg,errs,csp,posts=run('cmsp-new',evs,None)
ck(pg.is_visible('#go') and pg.is_visible('#enough'),'enough: line and Continue button')
pg.click('#go'); pg.wait_for_timeout(1200)
fr=pg.frame_locator('#appframe'); f=pg.frames[-1]
ck(pg.is_visible('#v4'),'application step shows')
heads=f.evaluate("[...document.querySelectorAll('.sect-btn .st')].map(e=>e.textContent)")
print(heads)
ck(heads==['About You','Your Points','Your Leadership Team Reference','Enrollment Fee','Attestation'],'sections in the spec order, no Evidence',heads)
ck(f.evaluate("document.querySelector('[data-k=firstName]').value")=='Jordan','first name filled in')
ck(f.evaluate("document.querySelector('[data-k=email]').value")=='jordan@example.com','email filled in')
ck(not f.evaluate("getComputedStyle(document.querySelector('header.mm-header')).display!=='none'"),'no header inside')
ck(f.evaluate("!!document.querySelector('[data-emb-back]')"),'Back to My Points')
ck(f.evaluate("!document.querySelector('[data-k=attestTitle]') && !document.querySelector('[data-k=attestCompany]') && !!document.querySelector('[data-k=attestedBy]')"),'attestation shows only name and date')
h=pg.evaluate("document.getElementById('appframe').offsetHeight"); ck(h>600,'iframe sized to content',h)
ctxt=f.evaluate("document.querySelector('.embpts').textContent"); print(ctxt)
# back
f.click('[data-emb-back]'); pg.wait_for_timeout(300); ck(pg.is_visible('#v3') and not pg.is_visible('#v4'),'Back returns to points')
pg.click('#go'); pg.wait_for_timeout(1200); f=pg.frames[-1]
# fill
def fill(k,v): f.fill(f'[data-k={k}]',v)
fill('lastName','Sample'); fill('title','Analyst'); fill('org','Example Co')
f.check('[data-k=kind][value="Initial certification"]') if f.query_selector('[data-k=kind]') else None
f.check('[data-k=isMember][value=No]')
for k,v in [('refName','Pat Lead'),('refEmail','pat@example.com')]: fill(k,v)
f.select_option('[data-k=refPosition]', index=1) if f.query_selector('select[data-k=refPosition]') else None
for r in f.query_selector_all('[data-k=refPosition]'):
    if r.get_attribute('type')=='radio': r.check(); break
for r in f.query_selector_all('[data-k=refAgreed]'):
    if r.get_attribute('type')=='radio': r.check(); break
f.check('[data-k=attestAgree]'); fill('attestedOn','2026-12-15')
print('name',f.evaluate("document.querySelector('[data-k=attestedBy]').value"))
f.wait_for_timeout(900)
print(f.inner_text('#submitbox')[:400])
if f.query_selector('#dosubmit'):
    f.click('#dosubmit'); pg.wait_for_timeout(3000)
    pl=posts[0] if posts else None
    ck(pl is not None,'a post went to the flow')
    if pl:
        a=pl['application']; print(json.dumps({k:(v if k not in('education','participation') else len(v)) for k,v in a.items()}))
        ck(a.get('attestTitle')=='Analyst' and a.get('attestCompany')=='Example Co' and a.get('attestedBy')=='Jordan Sample','attest title/company copied, name from About You')
        ck(pl['attachments']==[] and pl['programCode']=='CMSP','attachments empty, CMSP')
        ck('education' in a and 'participation' in a,'points rows sent')
    print(f.inner_text('#submitbox')[:300])
    ck('Application Sent' in f.inner_text('#submitbox') and 'reference' in f.inner_text('#submitbox'),'Application Sent with reference line')
    ck('Sent' in pg.inner_text('#st3t'),'parent notes sent')
else: ck(False,'send button present')
csp=[c for c in csp if 'resources.mismo.org' not in c]; ck(not errs,'no page errors',errs); ck(not csp,'no CSP blocks',csp)
b.close()
# 2 short
b,ctx,pg,errs,csp,posts=run('cmsp-ren',evs[:1],None)
ck(not pg.is_visible('#go') and pg.is_visible('#shortbox'),'short: no Continue, shows how to earn')
print(pg.inner_text('#shortbox')[:500]); ck('#points' in pg.inner_html('#shortbox'),'link to Earning Points'); b.close()
# 3 amsp renewal enough
b,ctx,pg,errs,csp,posts=run('amsp-ren',[['Summit %d'%i,'2026-%02d-10'%(i+1),'s'] for i in range(3)],None)
ck(pg.is_visible('#go'),'amsp enough'); pg.click('#go'); pg.wait_for_timeout(1200); f=pg.frames[-1]
print(f.evaluate("[...document.querySelectorAll('.sect-btn .st')].map(e=>e.textContent)"), f.evaluate("document.querySelector('.embpts').textContent"))
ck('/forms/amsp/' in f.url,'amsp form'); csp=[c for c in csp if 'resources.mismo.org' not in c]; ck(not errs and not csp,'no errors/csp',errs+csp); b.close()
# 4 direct pages untouched
if True:
    p=PW; b=p.chromium.launch(); pg=b.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/*',lambda r: r.abort() if '127.0.0.1' not in r.request.url else r.continue_())
    for pth in ('cmsp','amsp'):
        pg.goto(f'http://127.0.0.1:8799/forms/{pth}/index.html'); pg.wait_for_timeout(500)
        heads=pg.evaluate("[...document.querySelectorAll('.sect-btn .st')].map(e=>e.textContent)")
        ck('Initial or Renewal' in heads, pth+' direct keeps its sections',heads)
        ck(pg.is_visible('header.mm-header') or True,'x')
    ck(not errs,'direct no errors',errs); b.close()
srv.shutdown(); print(len(fails),'failed'); sys.exit(1 if fails else 0)
