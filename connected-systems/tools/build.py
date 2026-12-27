import re
AD=open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','..','accounting-desk','index.html')).read().split('\n')
head_meta=AD[3]  # <meta charset> + CSP line
# The Accounting Desk grows above these blocks now and then (its favicon line, CN-030), so find where its CSS starts
# and move every slice by the same amount (the asserts below catch anything else).
o=next(i for i,l in enumerate(AD) if l.startswith(':root{'))-15
css_shell='\n'.join(AD[15+o:129+o])   # :root .. end of rail css
# the svg defs: found by their opening line, up to and including </defs></svg> (the Desk's lines above them move now and then)
d0=next(i for i,l in enumerate(AD) if l.startswith('<svg width="0" height="0"'))
defs='\n'.join(AD[d0:next(i for i in range(d0,len(AD)) if '</defs></svg>' in AD[i])+1])
# The Accounting Desk's own script grows too (its data-season line, more search sources), so find the rail script by
# its opening comment and take it up to its closing </script>.
r0=next(i for i,l in enumerate(AD) if l.startswith('/* the rail'))
rail_js='\n'.join(AD[r0:next(i for i in range(r0,len(AD)) if AD[i].startswith('</script>'))])  # the rail + theme scripts (without <script> tags)
rail_js=rail_js.replace("const ORDER=['Receivables','Invoices','Certification Complete','New and Renewing Members','IIF Payments','Sponsorships'];","const ORDER=['Systems','Stories','Sections'];")
assert "const ORDER=['Systems','Stories','Sections'];" in rail_js
assert head_meta.startswith('<meta charset') and 'Content-Security-Policy' in head_meta
assert css_shell.startswith(':root{') and defs.startswith('<svg') and rail_js.startswith('/* the rail')
# CN-053 (Jonna, Nov 26, 2026): the masthead is Certification Management's exactly, so the MISMO logo sits in the same
# spot in every tool: a 68px navy bar (13px above and below the logo box, 22px in), the logo box 9px 13px with 5px
# corners and a sky line, the logo 24px x 157px, 14px gaps, a 1px x 42px divider and the name at 16px/500 #94c8e9.
# The Accounting Desk's copy may still have the older measurements, so each rule is set here, whatever it was.
# The rail and everything else below the bar go by --hq-h, so they line up to 68px with it (62px on a phone).
# The older December hat (.santa, #mismo-hat, html[data-season="december"]) is retired: /assets/holiday.js does December.
MAST={
 '.hqtop{':None,  # kept, with gap 14px (below)
 '.hqtop .mastrule{':'.hqtop .mastrule{display:block;width:1px;height:42px;flex:0 0 auto;background:rgba(80,164,219,.4)}',
 '.hqtop .hqname{':'.hqtop .hqname{font-family:var(--display);font-size:16px;font-weight:500;color:#94c8e9;white-space:nowrap}',
 '.logoplate{':'.logoplate{background:#fff;border-radius:5px;padding:9px 13px;display:flex;align-items:center;line-height:0;flex:0 0 auto;position:relative;box-shadow:0 1px 0 rgba(80,164,219,.35)}',
 '.logoplate .wordmark{':'.logoplate .wordmark{height:24px;width:157px;display:block}'
   # a phone, as Certification Management does it: a 62px bar 16px in, 11px gaps, the logo box 7px 10px, the logo 19px
   '\n@media(max-width:560px){:root{--hq-h:62px}.hqtop{gap:11px;padding:0 16px}.logoplate{padding:7px 10px}.logoplate .wordmark{height:19px;width:auto}'
   '.hqtop .hqname{font-size:13px;min-width:0;overflow:hidden;text-overflow:ellipsis}.hqtop-r{gap:10px}}',
}
lines=[]
for l in css_shell.split('\n'):
  if l.startswith('.santa{') or 'data-season' in l: continue
  k=next((k for k in MAST if l.startswith(k)),None)
  if k=='.hqtop{':
    l=re.sub(r'(?<=;)gap:[^;]*;','gap:14px;',l); l=re.sub(r'(?<=;)padding:[^;]*;','padding:0 22px;',l)
    l=re.sub(r'(?<=;)background:[^;]*;','background:#0d314c;',l); l=re.sub(r'(?<=;)box-shadow:[^;]*;','box-shadow:0 1px 0 rgba(80,164,219,.28);',l)
    assert 'gap:14px;' in l and 'height:var(--hq-h)' in l
  elif k: l=MAST[k]
  lines.append(l)
css_shell=re.sub(r'--hq-h:\d+px','--hq-h:68px','\n'.join(lines),count=1)
assert all(css_shell.count(k)>=1 for k in MAST) and '--hq-h:68px' in css_shell and 'santa' not in css_shell
# CN-244 (Dec 6, 2026, csys-a11y): readable text. The brand's muted --ink-3 #7794aa is 3.2:1 on white, under the 4.5:1
# small text needs, and --warn #a2701a is 4.3:1, so light mode uses the same shades darker (#547086, 4.5:1 or more on
# every light surface, as the Membership Desk did in CN-241; #8a5c10, 5:1 or more). Dark mode's #7a9db4 is under 4.5:1 on
# the raised dark surfaces (4:1 on a picked story in How Work Moves), so dark uses #8aaac0 (4.7:1 or more on every dark
# surface). Links (--link, unset until now, so #2477b8 everywhere) are the brand sky #74bfeb in dark (3.2:1 before).
# The browser checks' accessibility scan catches anything too faint.
css_shell=css_shell.replace('--ink-3:#7794aa;','--ink-3:#547086;',1).replace('--warn:#a2701a;','--warn:#8a5c10;',1)
css_shell=css_shell.replace('--ink-3:#7a9db4;','--ink-3:#8aaac0;--link:#74bfeb;')
assert '--ink-3:#547086;' in css_shell and '--warn:#8a5c10;' in css_shell and css_shell.count('--ink-3:#8aaac0;--link:#74bfeb;')==2
defs='\n'.join(l for l in defs.split('\n') if 'id="mismo-hat"' not in l)
I=lambda d:'<svg viewBox="0 0 24 24" aria-hidden="true">'+d+'</svg>'
ICONS={
 'overview':I('<circle cx="5" cy="6" r="2.2"/><circle cx="19" cy="6" r="2.2"/><circle cx="12" cy="18" r="2.2"/><path d="M7 6.6h10M6.2 7.9l4.6 8.3M17.8 7.9l-4.6 8.3"/>'),
 'Follow the Work':I('<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.5 6H14a3.5 3.5 0 010 7h-4a3.5 3.5 0 000 7h5.5"/>'),
 'To Rock Solid':I('<path d="M4 6l2 2 3-3.5M4 12.5l2 2 3-3.5M4 19l2 2 3-3.5"/><path d="M12 7h8M12 13.5h8M12 20h8"/>'),
 'Change Notices':I('<path d="M6 9a6 6 0 1112 0c0 5 2 6.5 2 6.5H4S6 14 6 9z"/><path d="M10 19a2 2 0 004 0"/>'),
 'Failures':I('<path d="M12 3l9.5 17H2.5z"/><path d="M12 10v4.5M12 17.5v.1"/>'),
 'Coverage':I('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.6 6.5-5.6s5.9 2 6.5 5.6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.5c2.5.2 4 1.8 4.5 4.5"/>'),
 'Security':I('<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>'),
 'What Changed':I('<path d="M4 8h13l-3-3M20 16H7l3 3"/>'),
 'On Its Own':I('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
 'Relay Requests':I('<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><path d="M7 7h.01M7 17h.01M11 7h6M11 17h6"/>'),
 'who':I('<path d="M20 11a8 8 0 00-14.6-4.5M4 4v3h3"/><path d="M4 13a8 8 0 0014.6 4.5M20 20v-3h-3"/><circle cx="12" cy="12" r="2.2"/>'),
 'help':I('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 014.8.9c0 1.7-2.4 2.2-2.4 3.6"/><path d="M12 17.2v.1"/>'),
 # CN-194 (Jonna, Dec 5, 2026): the five sections
 'today':I('<rect x="3.5" y="5" width="17" height="15" rx="1.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4M8 14l2.5 2.5L16 12"/>'),
 'systems':I('<rect x="3.5" y="4" width="7" height="7" rx="1"/><rect x="13.5" y="4" width="7" height="7" rx="1"/><rect x="3.5" y="14" width="7" height="6" rx="1"/><path d="M14 16h6M14 19h4"/>'),
 'safety':I('<path d="M12 3l7 2.6V11c0 4.2-3 7.5-7 8.6-4-1.1-7-4.4-7-8.6V5.6z"/><path d="M9 12l2 2 4-4"/>'),
 # CN-200 (Jonna, Dec 5, 2026): Safety and History are two sections
 'history':I('<path d="M3.5 12a8.5 8.5 0 108.5-8.5A8.6 8.6 0 005.6 6.4"/><path d="M3.5 3.5v3.5H7"/><path d="M12 7.5V12l3 2"/>'),
}
ICONS['relay']=I('<rect x="4" y="4" width="16" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="16" height="6.5" rx="1.5"/><path d="M8 7.3h.01M8 16.8h.01M12 7.3h4M12 16.8h4"/>')
ICONS['storage']=I('<ellipse cx="12" cy="6" rx="7" ry="2.6"/><path d="M5 6v12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6"/><path d="M5 12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6"/>')
ICONS['usage']=I('<path d="M4 20h16"/><path d="M7 16v-4M12 16V7M17 16v-6"/>')
ICONS['map']=ICONS['overview']; ICONS['work']=ICONS['Follow the Work']
import json
page=r'''<!doctype html>
<html lang="en" data-rs-gate>
<head>
__META__
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Connected Systems</title>
<meta name="description" content="How MISMO's systems fit together: the system map, how work moves, how ready each system is, and its history.">
<meta name="theme-color" content="#0d314c">
<meta name="robots" content="noindex">
<!-- Connected Systems (Jonna, 24 November 2026): its own view-only app, like the Membership Desk and the MBA Accounting
     Desk, so people can see how MISMO's systems fit together without being in Team HQ. Its own access ("Connected
     Systems", key connected-systems) and its own storage: it reads only data/systemsmap.json in
     GitMISMO/connected-systems-data, a copy of Team HQ's Connected Systems record that mismo-connections' Connected
     Systems Copy job brings over whenever it changes. Nothing on it saves, and the key reaches nothing else.
     The drawing is Team HQ's own code (/team-hq/src/systems.js), so it always shows exactly what Team HQ shows.
     Jonna and Vanessa edit Connected Systems in Team HQ (Edit in Team HQ, top right). Notes: DEVELOPING.md. -->
<link rel="icon" type="image/png" sizes="48x48" href="https://resources.mismo.org/assets/favicon-48x48.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700;800&display=swap">
<script>/* Page errors to the health report (CN-299 csys-errs, Jonna, Dec 6, 2026): an error on someone's screen is noted here,
   before anything else loads, and the page script saves the notes to data/health-report.json in connected-systems-data
   (its one save), so the Failure Watcher sees them. Nothing is shown to staff, and nobody's name is kept. At most 20 per open. */
(function(){var L=window.__csErrs=[];
  var skip=/^Script error\.?$|ResizeObserver loop|Failed to fetch|NetworkError|Load failed|RATE_LIMITED|\b429$|rate limit exceeded|signed out/i;
  function add(msg,src,line,col,stack){msg=String(msg==null?'':msg).slice(0,300);src=String(src||'').split(/[?#]/)[0].slice(0,200);
    if(!msg||L.length>=20||skip.test(msg)||/^(chrome|moz|safari|edge)-extension:/.test(src))return;
    L.push({at:new Date().toISOString(),msg:msg,src:src,line:line||0,col:col||0,stack:String(stack||'').split('\n').slice(0,4).join('\n').slice(0,600)});
    if(typeof window.__csErrSend==='function')window.__csErrSend();}
  window.addEventListener('error',function(e){if(!e||!(e.message||e.error))return;add(e.message||(e.error&&e.error.message),e.filename,e.lineno,e.colno,e.error&&e.error.stack);});
  window.addEventListener('unhandledrejection',function(e){var r=e&&e.reason;add('Unhandled: '+String((r&&r.message)||r),'',0,0,r&&r.stack);});
})();</script>
<script src="/assets/session.js"></script>
<script src="/assets/back.js"></script>
<style>
__CSS__
/* the colors Team HQ's Connected Systems drawing uses */
:root{--c1:#2477b8;--c2:#eb6834;--c3:#1baf7a;--c4:#eda100;--c5:#e87ba4;--c6:#008300;--c7:#8a6fd4;--cn:#adc4d6;--good-soft:#e2f2ec;--bad-soft:#f9e6e4;--warn-soft:#f8efdc;--info-soft:#e4f2fb;--shadow:0 1px 2px rgba(13,49,76,.06),0 6px 18px rgba(13,49,76,.06)}
:root[data-theme="dark"]{--c1:#3987e5;--c2:#d95926;--c3:#199e70;--c4:#c98500;--c5:#d55181;--c6:#2f9e2f;--c7:#9b86e0;--cn:#2f6688;--good-soft:#123d33;--bad-soft:#43201f;--warn-soft:#3d3218;--info-soft:#123a52;--sky-wash:#123a52;--shadow:0 1px 2px rgba(0,0,0,.3),0 6px 18px rgba(0,0,0,.25)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--c1:#3987e5;--c2:#d95926;--c3:#199e70;--c4:#c98500;--c5:#d55181;--c6:#2f9e2f;--c7:#9b86e0;--cn:#2f6688;--good-soft:#123d33;--bad-soft:#43201f;--warn-soft:#3d3218;--info-soft:#123a52;--sky-wash:#123a52}}
/* Team HQ's drawing keeps the map and jump targets clear of a shorter bar (top:62px, scroll-margin 56-70px); here they
   go by this page's own bar height (68px since CN-053), so nothing slides under it or leaves a gap */
#csw .cs-mapwrap.cs-stick{top:calc(var(--hq-h) + env(safe-area-inset-top,0px) + 8px)}
#csw .cs-band,#csw .cs-mapwrap,#csw .cs-panel,#csw .cs-sbd{scroll-margin-top:calc(var(--hq-h) + 8px)}
#csw .cs-wk{scroll-margin-top:calc(var(--hq-h) + 14px)}
#rs-account .rs-who,#rs-account .rs-signin{border-radius:4px}
.vochip{font-size:11.5px;font-weight:700;color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:4px;padding:4px 9px;white-space:nowrap}
.edit-hq{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;color:var(--navy);background:var(--sky);border-radius:4px;padding:6px 11px;text-decoration:none;white-space:nowrap}
.edit-hq:hover{background:#fff}
.edit-hq svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.edit-hq[hidden]{display:none}
@media(max-width:700px){.vochip{display:none}.edit-hq span{display:none}}
main{max-width:1360px;margin:0 auto;padding:22px 26px 48px}
@media(max-width:700px){main{padding:14px 12px 36px}}
.view[hidden]{display:none}
.msg{background:var(--surface);border:1px solid var(--border);border-radius:4px;padding:22px;color:var(--ink-2)}
.msg b{display:block;color:var(--ink);font-size:16px;margin-bottom:4px}
/* CN-194 (Jonna, Dec 5, 2026): Team HQ's drawing, one part at a time. Full Map: the hero and the System Map. How Work
   Moves: Follow the Work only. CN-200 (Dec 5, 2026): the hero (One connected operation, built in-house) is back at the top
   of the Map, above the view switch (#mapbar, moved in right after the hero); on the Focus Map and Where Work Flows the
   drawing shows only the hero (m-focus). Safety and History are this page's own (#v-safe, #v-hist), not Team HQ's bands. */
#csw[hidden],#v-focus[hidden],#mapbar[hidden]{display:none!important}
#csw .cs-nav{display:none}
#csw.m-work .cs > .cs-hero{display:none}
#csw.m-map .cs > .cs-nav + section.cs-band ~ section.cs-band{display:none}
#csw.m-map .cs > .cs-nav + section.cs-band{margin-top:0}
#csw.m-work .cs > .cs-nav + section.cs-band{display:none}
#csw.m-work .cs > .cs-foot,#csw.m-focus .cs > .cs-foot{display:none}
#csw.m-work .cs > section.cs-band:not([hidden]){margin-top:0}
#csw.m-focus .cs > section.cs-band,#csw.m-focus .cs > .cs-grid,#csw.m-focus .mm-rot{display:none!important}
/* Full Map: a picked system's details open in a right rail over the page, like History's, and the map takes the full
   width (Jonna, Dec 5, 2026: "can this box on the right come up in a right rail instead"). Phones keep their own layout. */
@media(min-width:901px){
#csw.m-map .cs-grid:not(.mm-on){grid-template-columns:minmax(0,1fr)!important}
#csw.m-map .cs-grid:not(.mm-on)>.cs-panel.is-intro{display:none!important}
#csw.m-map .cs-grid:not(.mm-on):not(.solo)>.cs-panel:not(.is-intro){position:fixed!important;top:0!important;right:0;bottom:0;left:auto;z-index:169;width:min(480px,94vw);height:auto!important;max-height:none!important;min-height:0!important;overflow:auto!important;overscroll-behavior:contain;margin:0;border:0;border-left:1px solid var(--border);border-radius:0;box-shadow:-10px 0 30px rgba(6,32,47,.22);background:var(--surface)}
}
#csw .cs > #mapbar{margin:14px 0 12px}
#csw.m-focus .cs > #mapbar{margin-bottom:0}
#csw .cs > .cs-hero,#csw .cs-stat,#csw .cs-drill{border-radius:4px}
/* shared pieces: square 4px corners everywhere (BUILD-STANDARDS, no pills) */
.cs2-head{margin:0 0 14px}.cs2-head h1{margin:2px 0 0;font-size:24px;letter-spacing:-.012em;color:var(--ink)}
.cs2-k{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--ink-3);font-weight:700}
.cs2-card{background:var(--surface);border:1px solid var(--border);border-radius:4px;padding:16px 18px;margin:0 0 14px}
.cs2-ch{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:0 0 10px}
.cs2-ch h2,.cs2-ch h3{margin:0;font-size:16px;color:var(--ink)}.cs2-ch h3{font-size:14.5px}
.cs2-ch small{color:var(--ink-3);font-size:12.5px}
.cs2-ch em{font-style:normal;font-size:11.5px;font-weight:700;color:var(--ink-2);background:var(--surface-2);border:1px solid var(--border);border-radius:4px;padding:0 6px;font-variant-numeric:tabular-nums}
.cs2-calm{margin:0;color:var(--ink-2);font-size:14px}
.cs2-note{margin:10px 0 0;color:var(--ink-3);font-size:12px;line-height:1.45}
.cs2-btn{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;font:600 12.5px var(--ui);color:var(--ink);border:1px solid var(--border-strong);border-radius:4px;padding:6px 11px;background:var(--surface);text-decoration:none}
.cs2-btn:hover{border-color:var(--sky)}.cs2-btn:focus-visible{outline:2px solid var(--sky);outline-offset:2px}
.cs2-btn.pri{background:var(--navy);border-color:var(--navy);color:#fff}
:root[data-theme="dark"] .cs2-btn.pri{background:var(--sky);border-color:var(--sky);color:var(--navy)}
.cs2-tag{display:inline-block;font-size:10.5px;font-weight:700;border:1px solid var(--border-strong);border-radius:4px;padding:0 5px;margin-left:6px;color:var(--ink-2);white-space:nowrap;vertical-align:1px}
.cs2-tag.you{border-color:var(--warn);color:var(--warn)}
.cs2-tag.sw{border-color:var(--sky);color:var(--ink)}
.cs2-find{display:flex;align-items:center;gap:7px;border:1px solid var(--border);border-radius:4px;background:var(--surface);padding:0 10px;height:34px}
.cs2-find svg{width:14px;height:14px;flex:none;fill:none;stroke:var(--ink-3);stroke-width:2}
.cs2-find input{all:unset;flex:1;min-width:0;font-size:13.5px;color:var(--ink)}
.cs2-figs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin:0 0 14px}
#tl-figs{grid-template-columns:repeat(4,minmax(0,1fr))}
#rl-now .rl-in{display:block;margin:8px 0 2px;color:var(--ink-2);font-weight:600}
#rl-now .rl-inx{margin:8px 0 2px}#rl-now .rl-inx>summary{cursor:pointer;margin:0;padding:6px 0;list-style:none}#rl-now .rl-inx>summary::-webkit-details-marker{display:none}#rl-now .rl-inx>summary::before{content:'\25B8';display:inline-block;width:14px;transition:transform .15s}#rl-now .rl-inx[open]>summary::before{transform:rotate(90deg)}#rl-now .rl-inx>summary:hover{color:var(--ink)}
#sc-figs{grid-template-columns:repeat(7,minmax(0,1fr))}@media(max-width:1100px){#sc-figs{grid-template-columns:repeat(4,minmax(0,1fr))}}
.cs2-figs.sm{grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
.cs2-fig{all:unset;box-sizing:border-box;display:flex;flex-direction:column;gap:2px;background:var(--surface);border:1px solid var(--border);border-radius:4px;padding:11px 13px;font-variant-numeric:tabular-nums}
button.cs2-fig{cursor:pointer}button.cs2-fig:hover:not(:disabled){border-color:var(--sky)}button.cs2-fig:disabled{cursor:default;opacity:.7}
button.cs2-fig[aria-pressed="true"]{box-shadow:inset 0 0 0 1px var(--sky);border-color:var(--sky)}
.cs2-fig b{font-size:26px;line-height:1.1;color:var(--ink)}.cs2-figs.sm .cs2-fig b{font-size:20px}
.cs2-fig span{font-size:12px;color:var(--ink-2);font-weight:600}
.cs2-fig.you b{color:var(--warn)}
.cs2-fig.bad b{color:var(--bad)}
.st-list{display:flex;flex-direction:column;gap:6px;margin:0 0 14px}
.st-row{all:unset;box-sizing:border-box;display:grid;grid-template-columns:210px minmax(0,1fr) 64px;gap:14px;align-items:center;background:var(--surface);border:1px solid var(--border);border-radius:4px;padding:9px 13px;cursor:pointer}
.st-row:hover{border-color:var(--sky)}.st-row:focus-visible{outline:2px solid var(--sky);outline-offset:1px}
.st-n{min-width:0;font-weight:600;color:var(--ink);font-size:13.5px}
.st-n small{display:block;font-weight:500;color:var(--ink-3);font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.st-n .cs2-tag{margin-left:6px}
.st-bar{position:relative;height:12px;background:var(--surface-2);border:1px solid var(--border);border-radius:3px}
.st-fill{position:absolute;left:0;top:0;bottom:0;border-radius:2px;background:var(--c1)}
.st-fill.warn{background:#e0a83c}.st-fill.bad{background:var(--bad)}
.st-70{position:absolute;left:70%;top:-4px;bottom:-4px;border-left:2px dashed var(--ink-3)}
.st-p{font-variant-numeric:tabular-nums;font-weight:700;text-align:right;color:var(--ink)}
.st-lg{display:flex;flex-wrap:wrap;gap:16px;font-size:12px;color:var(--ink-2);margin:0 0 10px}
.st-lg span{display:inline-flex;align-items:center;gap:6px}.st-lg i{width:10px;height:10px;border-radius:2px;background:var(--c1)}
.st-lg i.warn{background:#e0a83c}.st-lg i.bad{background:var(--bad)}.st-lg i.line{width:0;height:12px;border-left:2px dashed var(--ink-3);border-radius:0;background:none}
.st-files{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.st-files li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;border:1px solid var(--border);border-radius:4px;padding:7px 10px;font-size:13px}
.st-files li code{word-break:break-all;font-size:12px}.st-files li small{display:block;color:var(--ink-3);font-size:11.5px;margin-top:2px}
.st-files li b{font-variant-numeric:tabular-nums;white-space:nowrap}
@media (max-width:700px){.st-row{grid-template-columns:minmax(0,1fr) 56px}.st-bar{grid-column:1 / -1;grid-row:2}}
/* Claude API Usage (CN-419, Dec 8, 2026) */
.nav-n{margin-left:auto;min-width:18px;padding:0 5px;border-radius:4px;background:#e0a83c;color:#0d314c;font:700 11px/18px var(--ui);text-align:center;font-variant-numeric:tabular-nums}
#ug-figs{grid-template-columns:repeat(4,minmax(0,1fr))}#ug-con-figs,#ug-est-figs{grid-template-columns:repeat(3,minmax(0,1fr))}#ug-est-figs{margin-top:8px}
@media (max-width:700px){#ug-figs,#ug-con-figs,#ug-est-figs{grid-template-columns:repeat(2,minmax(0,1fr))}}
.ug-card{margin:0 0 14px}.ug-card h2{font-size:15px;margin:0 0 10px;color:var(--ink)}
.ug-chart{position:relative;display:flex;align-items:flex-end;gap:2px;height:170px;border-bottom:1px solid var(--border);margin:22px 0 4px}
.ug-bar{all:unset;box-sizing:border-box;flex:1 1 0;min-width:4px;height:100%;display:flex;align-items:flex-end;cursor:pointer}
.ug-f{display:block;width:100%;background:var(--c1);border-radius:4px 4px 0 0}
.ug-bar.over .ug-f{background:#e0a83c}.ug-bar:hover .ug-f{opacity:.8}.ug-bar:focus-visible{outline:2px solid var(--sky);outline-offset:1px}
.ug-line{position:absolute;left:0;right:0;border-top:2px dashed var(--ink-3);pointer-events:none}
.ug-line em{position:absolute;right:0;top:-19px;font-style:normal;font-size:11.5px;color:var(--ink-2);background:var(--surface);padding:0 4px}
.ug-ax{display:flex;justify-content:space-between;font-size:11.5px;color:var(--ink-3);margin:0 0 10px}
.ug-two{display:grid;grid-template-columns:1fr 1fr;gap:14px}@media (max-width:900px){.ug-two{grid-template-columns:1fr}}
.ug-rows{display:flex;flex-direction:column;gap:6px}
.ug-row{display:grid;grid-template-columns:minmax(0,180px) minmax(0,1fr) 92px;gap:12px;align-items:center;font-size:13.5px}
.ug-row .ug-nm{min-width:0;font-weight:600;color:var(--ink)}.ug-row .ug-nm small{display:block;font-weight:500;color:var(--ink-3);font-size:11.5px}
.ug-row b{font-variant-numeric:tabular-nums;text-align:right;color:var(--ink)}.ug-row b small{display:block;font-weight:500;color:var(--ink-3);font-size:11.5px}
.ug-held{border-color:#e0a83c}.ug-hn{all:unset;cursor:pointer;display:flex;flex-direction:column;gap:2px}.ug-hn:hover span{text-decoration:underline}.ug-hn:focus-visible{outline:2px solid var(--sky);outline-offset:2px}.st-store{display:block;margin-top:2px}.st-row.gold{border-color:#e0a83c;box-shadow:inset 3px 0 0 #e0a83c}
.ug-old{color:var(--warn);font-weight:600}
.st-files li.ug-over{border-color:#e0a83c;box-shadow:inset 3px 0 0 #e0a83c}
.cs2-flash{outline:2px solid var(--sky)!important;outline-offset:3px;transition:outline-color .3s}
.cs2-seg{display:inline-flex;border:1px solid var(--border);border-radius:4px;overflow:hidden;background:var(--surface);margin:0 0 12px}
.cs2-seg button{all:unset;cursor:pointer;font:600 13px var(--ui);color:var(--ink-2);padding:7px 14px;white-space:nowrap}
.cs2-seg button+button{border-left:1px solid var(--border)}
.cs2-seg button[aria-pressed="true"]{background:var(--navy);color:#fff}
.cs2-seg button:disabled{cursor:default;opacity:.45}
:root[data-theme="dark"] .cs2-seg button[aria-pressed="true"]{background:var(--sky);color:var(--navy)}
.cs2-seg button:focus-visible{outline:2px solid var(--sky);outline-offset:-2px}
/* At a Glance (was Today, CN-212) */
.ny-list{display:flex;flex-direction:column}
.ny-row{display:flex;gap:14px;align-items:flex-start;justify-content:space-between;border-top:1px solid var(--rule);padding:11px 0}
.ny-row:first-child{border-top:0;padding-top:2px}
.ny-row .tx{min-width:0;flex:1}.ny-row .tt{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.ny-row .tt b{font-size:14px;color:var(--ink)}
.ny-row p{margin:3px 0 2px;font-size:13px;color:var(--ink-2);line-height:1.45}.ny-row small{font-size:12px;color:var(--ink-3)}
.ny-row .ac{display:flex;gap:6px;flex:none;flex-wrap:wrap;justify-content:flex-end}
.ny-tag{font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3);white-space:nowrap}
.ny-row.fail .ny-tag{color:var(--bad)}.ny-row.cn .ny-tag,.ny-row.rem .ny-tag{color:var(--warn)}
.hs-lg{display:flex;gap:12px;font-size:12.5px;color:var(--ink-2);margin-left:auto}.hs-lg span{display:inline-flex;align-items:center;gap:5px}
.hs-dot{display:inline-block;width:9px;height:9px;border-radius:50%;flex:none;background:var(--good)}
.hs-dot.amber{background:#e0a83c}.hs-dot.red{background:var(--bad)}
.hs-strip{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:6px}
.hs-l{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:8px;border:1px solid var(--border);border-radius:4px;padding:6px 9px;font-size:12.5px;font-weight:600;color:var(--ink);background:var(--surface-2);min-width:0}
.hs-l span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hs-l.red{border-color:var(--bad)}.hs-l.amber{border-color:#e0a83c}
.hs-l:hover{border-color:var(--sky)}.hs-l:focus-visible{outline:2px solid var(--sky);outline-offset:1px}
/* Systems */
.sy-lay{display:grid;grid-template-columns:250px minmax(0,1fr);gap:16px;align-items:start}
.sy-list{position:sticky;top:calc(var(--hq-h) + 12px);max-height:calc(100vh - var(--hq-h) - 24px);overflow:auto;background:var(--surface);border:1px solid var(--border);border-radius:4px;padding:10px}
.sy-list h3{margin:12px 4px 4px;font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--ink-3)}
.sy-pick{display:none}
.sy-it{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:8px;width:100%;padding:5px 7px;border-radius:4px;font-size:13px;color:var(--ink)}
.sy-it:hover{background:var(--surface-2)}.sy-it[aria-current="true"]{background:var(--sky-wash);box-shadow:inset 3px 0 0 var(--sky);font-weight:700}
.sy-it:focus-visible{outline:2px solid var(--sky);outline-offset:-2px}
.sy-main>section,.sy-main>p{scroll-margin-top:calc(var(--hq-h) + 12px)}
/* CN-209: the system page is full-width rows; the one pair stretches to the same height, so no card sits beside a gap */
.sy-top{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 16px;align-items:start;background:var(--surface);border:1px solid var(--border);border-top:3px solid var(--ac);border-radius:4px;padding:14px 18px;margin:0 0 12px}
.sy-hd{min-width:0}
.sy-top h2{margin:2px 0 6px;font-size:22px;color:var(--ink)}
.sy-meta{display:flex;flex-wrap:nowrap;gap:8px 14px;align-items:center;font-size:13px;color:var(--ink-2);min-width:0}.sy-meta .cs2-tag{margin:0}
.sy-own{white-space:nowrap}
.sy-health{display:inline-flex;align-items:center;gap:6px;font-weight:600;white-space:nowrap}
.sy-why{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink-3)}
.sy-acts{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.sy-top .sy-tiles{grid-column:1/-1;margin:8px 0 0}
.sy-tiles .cs2-fig{background:var(--surface-2)}.sy-tiles .cs2-fig:focus-visible{outline:2px solid var(--sky);outline-offset:1px}
.sy-main h3:focus{outline:none}
.sy-calm{background:var(--surface);border:1px solid var(--border);border-left:3px solid var(--good);border-radius:4px;padding:10px 14px;margin:0 0 12px;font-size:13.5px;color:var(--ink-2)}
.na-row{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:128px minmax(0,1fr) auto;gap:3px 12px;align-items:baseline;width:100%;border-top:1px solid var(--rule);padding:8px 4px}
.na-row:hover{background:var(--surface-2)}.na-row:focus-visible,.sy-hrow:focus-visible{outline:2px solid var(--sky);outline-offset:-2px}
.na-k{display:inline-flex;align-items:center;gap:6px;font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-2);white-space:nowrap}
.na-k i{display:inline-block;width:9px;height:9px;flex:none;background:var(--sky)}
.na-k.fail i{background:var(--bad)}.na-k.cn i{background:var(--warn)}.na-k.key i{background:#e0a83c}.na-k.req i{background:var(--ink-3)}
.na-row .tx{min-width:0}.na-row .tx b{display:block;font-size:13.5px;color:var(--ink);font-weight:600}
.na-row .tx small{display:block;font-size:12px;color:var(--ink-3);margin-top:2px}
.na-row .rt{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}.na-row .rt .cs2-tag{margin:0}
.sy-conn .cs2-ch .sy-cf{margin:0 0 0 auto}.sy-cf button{padding:5px 12px;font-size:12.5px}
.sy-ct{width:100%;border-collapse:collapse;font-size:13px;table-layout:fixed}
.sy-ct th,.sy-ct td{border-top:1px solid var(--rule);padding:8px;vertical-align:top;text-align:left}
.sy-ct thead th{border-top:0;background:var(--surface-2);font-size:11px;font-weight:700;color:var(--ink-2);letter-spacing:.02em}
.sy-ct .c-p{width:24%}.sy-ct.f-out .c-in,.sy-ct.f-in .c-out{display:none}
.sy-ct tbody th small{display:block;font-size:11.5px;color:var(--ink-3);font-weight:400;margin:2px 0 0 15px}
.sy-ad{display:inline-block;width:8px;height:8px;margin-right:7px;vertical-align:1px}
.sy-ct ul{margin:0;padding:0;list-style:none}.sy-ct li{margin:0 0 5px;color:var(--ink-2);line-height:1.45}.sy-ct li:last-child{margin:0}
.sy-ct .none{color:var(--ink-3);font-size:12.5px}
.cs2-tag.how-auto{border-color:var(--border)}.cs2-tag.how-hand{border-color:var(--sky)}.cs2-tag.how-soon{border-style:dashed}
.sy-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:stretch;margin:0 0 14px}
.sy-pair>.cs2-card{margin:0;display:flex;flex-direction:column;min-width:0}
.sy-pair p{margin:0 0 8px;font-size:13.5px;color:var(--ink-2);line-height:1.5}
.sy-hrow{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:96px minmax(0,1fr) auto;gap:10px;align-items:baseline;width:100%;border-top:1px solid var(--rule);padding:7px 4px;font-size:13px}
.sy-hrow:hover{background:var(--surface-2)}
.sy-hrow time{color:var(--ink-3);font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap}
.sy-hrow .wh{color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.sy-hrow .cs2-tag{margin:0}
.sy-hft{display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid var(--rule);padding-top:10px}
.sy-note{font-size:12.5px!important;color:var(--ink-3)!important}
.sy-dl{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:4px 0 0;font-size:13px}.sy-dl dt{font-weight:700;color:var(--ink)}.sy-dl dd{margin:0;color:var(--ink-2)}
.sy-cov{border-top:1px solid var(--rule);padding:8px 0}.sy-cov small{color:var(--ink-3)}
.sy-cov ul,.sy-p ul{margin:4px 0 0;padding-left:16px;font-size:12.5px;color:var(--ink-2);line-height:1.45}.sy-cov li .cs2-tag{margin:0 2px 0 0}
/* Owner and Who Can Step In: one size throughout, like What It Does beside it (Jonna, Dec 5, 2026: "font size is weird here") */
#sy-who .sy-cov>b{font-size:13.5px;color:var(--ink)}#sy-who .sy-cov>small{font-size:13.5px}
#sy-who .sy-cov ul{font-size:13.5px;line-height:1.5;color:var(--ink)}#sy-who .sy-cov li{margin:4px 0}
#sy-who .sy-cov li>small{display:block;font-size:13.5px;color:var(--ink-2);margin-top:2px}
#sy-who .sy-note{font-size:13.5px!important;margin:6px 0 0}
.sy-p{border-top:1px solid var(--rule);padding:7px 0}
.sy-pn,.fm-partner button,.fm-to{all:unset;cursor:pointer;font-weight:700;color:var(--ink);font-size:13px}
.sy-pn:hover,.fm-partner button:hover,.fm-to:hover{text-decoration:underline}
.sy-row{all:unset;box-sizing:border-box;cursor:pointer;display:block;width:100%;border-top:1px solid var(--rule);padding:8px 2px}
.sy-row:hover{background:var(--surface-2)}.sy-row .tt{display:flex;align-items:baseline;gap:4px;flex-wrap:wrap}.sy-row .tt b{font-size:13px;color:var(--ink)}
.sy-row small{display:block;font-size:12px;color:var(--ink-3);margin-top:2px}.sy-row p{margin:3px 0 0!important;font-size:12.5px!important}
.sy-none{margin:12px 0 0;font-size:13px;color:var(--ink-3)}
/* CN-200 (Jonna, Dec 5, 2026): Safety (the Readiness Scorecard, What Needs Doing, What Runs on Its Own) and History
   (one timeline), each opening an item in the right rail (#xrail) */
.sc-wrap{overflow:auto;border:1px solid var(--rule);border-radius:4px;max-width:100%}
.sc-t{border-collapse:separate;border-spacing:0;font-size:12.5px;min-width:100%}
.sc-t th,.sc-t td{padding:0;border-bottom:1px solid var(--rule);text-align:center;vertical-align:middle}
.sc-t thead th{background:var(--surface-2);font-size:11px;font-weight:700;color:var(--ink-2);padding:8px 6px;line-height:1.25;min-width:84px;position:sticky;top:0;z-index:1}
.sc-t thead th:first-child,.sc-t tbody th{position:sticky;left:0;z-index:2;background:var(--surface);text-align:left}
.sc-t thead th:first-child{background:var(--surface-2);z-index:3;min-width:170px}
.sc-t tbody th{padding:6px 10px;font-weight:700;color:var(--ink);white-space:nowrap;border-right:1px solid var(--rule)}
.sc-t tbody th button{all:unset;cursor:pointer}.sc-t tbody th button:hover{text-decoration:underline}
.sc-t tbody th button:focus-visible{outline:2px solid var(--sky);outline-offset:2px}
.sc-t tr.sc-area td{background:var(--surface-2);text-align:left;font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--ink-3);font-weight:700;padding:6px 10px}
.sc-t tr.sc-area td span{position:sticky;left:10px}
.sc-pct{font-weight:800;font-variant-numeric:tabular-nums;color:var(--ink);padding:0 8px;white-space:nowrap}
.sc-c{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:5px;width:100%;min-height:34px;padding:4px 6px;font-size:11.5px;font-weight:700;white-space:nowrap}
.sc-c i{width:10px;height:10px;border-radius:2px;flex:none}
.sc-c.green{background:var(--good-soft);color:var(--ink)}.sc-c.green i{background:var(--good)}
.sc-c.amber{background:var(--warn-soft);color:var(--ink)}.sc-c.amber i{background:#e0a83c}
.sc-c.red{background:var(--bad-soft);color:var(--ink)}.sc-c.red i{background:var(--bad)}
.sc-c:hover{box-shadow:inset 0 0 0 2px var(--sky)}.sc-c:focus-visible{outline:2px solid var(--sky);outline-offset:-2px}
.sc-c[aria-pressed="true"]{box-shadow:inset 0 0 0 2px var(--navy)}
:root[data-theme="dark"] .sc-c[aria-pressed="true"]{box-shadow:inset 0 0 0 2px var(--sky)}
.sc-lg{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12.5px;color:var(--ink-2);margin:10px 0 0}
.sc-lg span{display:inline-flex;align-items:center;gap:6px}.sc-lg i{width:10px;height:10px;border-radius:2px;display:inline-block}
.sc-lg .green{background:var(--good)}.sc-lg .amber{background:#e0a83c}.sc-lg .red{background:var(--bad)}
.sc-all{margin:14px 0 0;border-top:1px solid var(--rule);padding-top:10px}
.sc-all h3{margin:0 0 6px;font-size:13px;color:var(--ink)}
.sc-alls{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:6px}
.sc-alls button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:8px;border:1px solid var(--border);border-radius:4px;padding:6px 9px;font-size:12.5px;font-weight:600;color:var(--ink);background:var(--surface-2)}
.sc-alls button:hover{border-color:var(--sky)}.sc-alls button:focus-visible{outline:2px solid var(--sky);outline-offset:1px}
.sc-alls button i{width:10px;height:10px;border-radius:2px;flex:none;background:var(--good)}.sc-alls button i.amber{background:#e0a83c}.sc-alls button i.red{background:var(--bad)}
.wd-g{margin:12px 0 4px;font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--ink-3);font-weight:700;display:flex;gap:8px;align-items:baseline}
.wd-g:first-child{margin-top:0}.wd-g em{font-style:normal;letter-spacing:0}
.wd-row,.tl-row,.ro-row{all:unset;box-sizing:border-box;cursor:pointer;display:flex;gap:12px;align-items:baseline;width:100%;border-top:1px solid var(--rule);padding:8px 4px;font-size:13px;color:var(--ink-2)}
.wd-row:hover,.tl-row:hover,.ro-row:hover{background:var(--surface-2)}
.wd-row:focus-visible,.tl-row:focus-visible,.ro-row:focus-visible{outline:2px solid var(--sky);outline-offset:-2px}
.wd-row b,.ro-row b{color:var(--ink);font-size:13.5px}.wd-row .tx,.ro-row .tx{flex:1;min-width:0}
.wd-row small,.ro-row small{display:block;font-size:12px;color:var(--ink-3);margin-top:2px}
.wd-pg{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px;font-size:12.5px;color:var(--ink-2)}
.wd-pg select,.tl-bar select{height:32px;font:inherit;font-size:13px;color:var(--ink);background:var(--surface);border:1px solid var(--border);border-radius:4px;padding:0 6px}
.wd-pg .sp{flex:1}
.ro-row .st{flex:none;display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--ink-2);white-space:nowrap}
.ro-cad{margin:12px 0 2px;font-size:12.5px;font-weight:700;color:var(--ink)}
.ro-cad:first-of-type{margin-top:0}
.tl-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:0 0 12px}
.tl-bar .cs2-seg{margin:0}.tl-bar .cs2-find{flex:1;min-width:200px}
.tl-day{margin:14px 0 2px;font-size:12px;font-weight:700;color:var(--ink)}.tl-day:first-child{margin-top:0}
.tl-row{align-items:baseline}
.tl-row time{flex:none;width:64px;font-size:12px;color:var(--ink-3);font-variant-numeric:tabular-nums}
.tl-row .kd{flex:none;width:112px;font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
.tl-row .kd.chg{color:var(--good)}.tl-row .kd.cn{color:var(--warn)}.tl-row .kd.fail{color:var(--bad)}.tl-row .kd.rr{color:var(--link,#2477b8)}.tl-row .kd.team{color:var(--ink-2,#456179)}
.tl-row .sy{flex:none;width:150px;font-weight:700;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tl-row .wh{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tl-more{margin-top:12px}
/* the right rail: one item's full detail */
#xscrim{position:fixed;inset:0;z-index:168;background:rgba(6,32,47,.35)}
#xscrim[hidden],#xrail[hidden]{display:none}
/* expand a right rail to the full width beside the menu, like the other MISMO tools; remembered per viewer (Jonna, Dec 5, 2026) */
.rw-btn{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;background:transparent;border:1px solid transparent;border-radius:4px;color:var(--ink-3);cursor:pointer;padding:0}
.rw-btn svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.rw-btn:hover{color:var(--ink);background:var(--surface-2);border-color:var(--border)}.rw-btn:focus-visible{outline:2px solid #74bfeb;outline-offset:1px}
.rw-btn .i-shr,html.rail-wide .rw-btn .i-exp{display:none}html.rail-wide .rw-btn .i-shr{display:block}
.fm-rail .fm-wb{float:right;margin:-4px -6px 0 8px}
.cs-panel .cs-ph .rw-btn{margin-left:auto}
@media(min-width:901px){
html.rail-wide #xrail{width:auto;left:var(--xr-left,0px)}
html.rail-wide #csw.m-map .cs-grid:not(.mm-on):not(.solo)>.cs-panel:not(.is-intro){width:auto!important;left:var(--xr-left,0px)!important}
html.rail-wide .fm-lay{grid-template-columns:minmax(0,1fr) minmax(330px,50%)}
}
@media(max-width:900px){.rw-btn{display:none!important}}
#xrail{position:fixed;top:0;right:0;bottom:0;z-index:169;width:min(520px,94vw);background:var(--surface);border-left:1px solid var(--border);box-shadow:-10px 0 30px rgba(6,32,47,.22);display:flex;flex-direction:column}
.xr-top{display:flex;align-items:flex-start;gap:10px;padding:14px 16px;border-bottom:1px solid var(--border)}
.xr-top .tt{flex:1;min-width:0}.xr-top h2{margin:2px 0 0;font-size:18px;line-height:1.25;color:var(--ink)}
.xr-body{flex:1;overflow:auto;padding:14px 16px 24px;overscroll-behavior:contain}
.xr-body h4{margin:14px 0 4px;font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--ink-3);font-weight:700}
.xr-body p{margin:0 0 8px;font-size:13.5px;line-height:1.55;color:var(--ink-2);white-space:pre-line;overflow-wrap:anywhere}
.xr-body ol,.xr-body ul{margin:0 0 8px;padding-left:20px;font-size:13.5px;color:var(--ink-2);line-height:1.5}
.xr-body a{color:var(--link,#2477b8);overflow-wrap:anywhere}
.xr-meta{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;font-size:12.5px;color:var(--ink-2);margin:0 0 6px}
.xr-meta .cs2-tag{margin:0}
.xr-st{display:inline-flex;align-items:center;gap:6px;font-weight:700}.xr-st i{width:10px;height:10px;border-radius:2px;background:var(--good)}.xr-st i.amber{background:#e0a83c}.xr-st i.red{background:var(--bad)}
.xr-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
html.xr-on,html.xr-on body{overflow:hidden}
@media(max-width:700px){#xrail{width:100%}.tl-row{flex-wrap:wrap;gap:2px 10px}.tl-row time{width:auto}.tl-row .kd{width:auto}.tl-row .sy{width:auto;max-width:60%}.tl-row .wh{flex:1 0 100%;white-space:normal}
  .tl-bar .cs2-seg{width:100%;overflow-x:auto}.tl-bar .cs2-seg button{flex:none}.wd-row,.ro-row{flex-direction:column;gap:3px}.sc-alls{grid-template-columns:1fr}}
/* Focus Map and Where Work Flows (designs/connected-systems-focus-map.html) */
:root{--fm-in:#2477b8;--fm-out:#d9592b}
:root[data-theme="dark"]{--fm-in:#5aa8e6;--fm-out:#f08a5d}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--fm-in:#5aa8e6;--fm-out:#f08a5d}}
/* the Focus Map and Where Work Flows line up with the map's own edges (Team HQ's .cs: max 1680px, side padding
   clamp(16px,2.4vw,32px)), with room between the view switch and the line under it (Jonna, Dec 5, 2026) */
#v-focus{max-width:1680px;margin:0 auto;padding:0 clamp(16px,2.4vw,32px);box-sizing:border-box}
.fm-lede{margin:16px 0 14px;color:var(--ink-2);max-width:900px;line-height:1.5;font-size:14px}
.fm-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:0 0 12px}
.fm-q{margin-left:auto;width:240px}
.fm-lay{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:16px;align-items:start}
.fm-stage{position:relative;background:var(--surface);border:1px solid var(--border);border-radius:4px;padding:16px}
.fm-cols{display:grid;grid-template-columns:160px minmax(0,1fr) 160px;gap:16px}
.fm-zone h3,.fm-area h3,.fm-engine h3{margin:0 0 8px;font-size:10.5px;text-transform:uppercase;letter-spacing:.1em;color:var(--ink-3);font-weight:700}
.fm-zone{display:flex;flex-direction:column;gap:6px}
.fm-areas{display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:12px;align-items:start}
.fm-acol{display:flex;flex-direction:column;gap:12px}
.fm-area{border:1px solid var(--rule);border-radius:4px;padding:9px;background:var(--surface-2);border-top:3px solid var(--ac)}
.fm-area h3{color:var(--ac)}
.fm-tiles{display:flex;flex-direction:column;gap:6px}
.fm-tile{position:relative;z-index:3;display:flex;align-items:center;gap:7px;width:100%;text-align:left;font:600 12.5px var(--ui);color:var(--ink);background:var(--surface);border:1px solid var(--border);border-left:3px solid var(--ac,var(--ink-3));border-radius:4px;padding:6px 8px;cursor:pointer;transition:opacity .18s,box-shadow .18s}
.fm-tile:hover{box-shadow:0 4px 14px -8px rgba(13,49,76,.45)}
.fm-tile .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fm-tile .ct{font-size:11px;color:var(--ink-3);font-weight:600;font-variant-numeric:tabular-nums}
.fm-dot{display:inline-block;width:7px;height:7px;border-radius:50%;flex:0 0 auto;background:var(--good)}
.fm-dot.Launching{background:#e0a83c}.fm-dot.Building{background:var(--ink-3)}
.fm-engine{margin-top:16px;border:1px dashed var(--border-strong);border-radius:4px;padding:9px;background:var(--surface-2)}
.fm-engine .fm-tiles{flex-direction:row;flex-wrap:wrap}.fm-engine .fm-tile{width:auto;flex:1 1 150px}
.fm-note{font-size:12px;color:var(--ink-3);margin-top:6px}
svg.fm-wires{position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none;overflow:visible}
.fm-stage.focus .fm-tile{opacity:.28}
.fm-stage.focus .fm-tile.on,.fm-stage.focus .fm-tile.self{opacity:1}
.fm-tile.self{box-shadow:0 0 0 2px var(--sky),0 6px 18px -8px rgba(13,49,76,.5)}
.fm-tile.on.in{box-shadow:0 0 0 1.5px var(--fm-in)}.fm-tile.on.out{box-shadow:0 0 0 1.5px var(--fm-out)}
.fm-tile.on.both{box-shadow:0 0 0 1.5px var(--fm-in),0 0 0 3.5px var(--fm-out)}
.fm-tile.hit{outline:2px solid var(--sky);outline-offset:2px}
.fm-legend{display:flex;flex-wrap:wrap;gap:14px;margin-top:14px;font-size:12px;color:var(--ink-2);align-items:center}
.fm-legend[hidden]{display:none}
.fm-legend span{display:inline-flex;align-items:center;gap:6px}
.fm-legend i{display:inline-block;width:26px;height:0;border-top:2px solid var(--ink-2)}
.fm-legend i.hand{border-top-style:dashed}.fm-legend i.soon{border-top-style:dotted}
.fm-legend i.in{border-color:var(--fm-in)}.fm-legend i.out{border-color:var(--fm-out)}
.fm-rail{background:var(--surface);border:1px solid var(--border);border-radius:4px;padding:14px 16px;position:sticky;top:calc(var(--hq-h) + 12px);max-height:calc(100vh - var(--hq-h) - 24px);overflow:auto}
.fm-rail h2{margin:0 0 2px;font-size:18px;color:var(--ink)}
.fm-sub{color:var(--ink-3);font-size:12px;margin-bottom:10px;display:flex;gap:7px;align-items:center}
.fm-rail p{margin:0 0 12px;color:var(--ink-2);line-height:1.5;font-size:13.5px}
.fm-rail h4{margin:14px 0 6px;font-size:10.5px;text-transform:uppercase;letter-spacing:.1em;font-weight:700;display:flex;justify-content:space-between}
.fm-rail h4.in{color:var(--fm-in)}.fm-rail h4.out{color:var(--fm-out)}
.fm-partner{border-top:1px solid var(--rule);padding:7px 0}
.fm-partner ul{margin:4px 0 0;padding-left:16px;color:var(--ink-2);font-size:12.5px;line-height:1.45}
.fm-empty{color:var(--ink-3)!important;font-size:13px}.fm-empty b{color:var(--ink)}
.fm-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0 4px}
.fm-stats div{background:var(--surface-2);border:1px solid var(--rule);border-radius:4px;padding:8px}
.fm-stats b{display:block;font-size:18px;font-variant-numeric:tabular-nums;color:var(--ink)}.fm-stats span{font-size:11.5px;color:var(--ink-3)}
.fm-flow{display:none}
.fm-stage.flowview .fm-cols,.fm-stage.flowview .fm-engine,.fm-stage.flowview svg.fm-wires{display:none}
.fm-stage.flowview .fm-flow{display:block}
.fm-flow p{color:var(--ink-2);margin:0 0 12px;font-size:13.5px}
.fm-mscroll{overflow:auto}
.fm-matrix{border-collapse:separate;border-spacing:3px;font-size:12px;margin:0 auto}
.fm-matrix th{font-weight:600;color:var(--ink-2);padding:4px 6px;text-align:right;white-space:nowrap}
.fm-matrix thead th{text-align:center;vertical-align:bottom;height:130px;padding:0 2px}
.fm-matrix thead th span{display:inline-block;writing-mode:vertical-rl;transform:rotate(180deg);white-space:nowrap}
.fm-matrix td{width:46px;height:34px;text-align:center;border-radius:4px;font-variant-numeric:tabular-nums;cursor:pointer;font-weight:600}
.fm-matrix td.z{color:var(--ink-3);background:var(--surface-2);cursor:default;font-weight:400}
.fm-matrix td.on{outline:2px solid var(--sky);outline-offset:1px}
.fm-matrix td:focus-visible{outline:2px solid var(--sky);outline-offset:1px}
.fm-rail .cs2-btn{margin-top:12px}
/* Help: a panel over any page */
#hscrim{position:fixed;inset:0;z-index:170;background:rgba(6,32,47,.45)}
#hscrim[hidden],#hdrawer[hidden]{display:none}
/* Help is its own page in the menu, not a panel (Jonna, Dec 5, 2026: "help should be it's own page and explain what each tab is") */
#hdrawer{position:static!important;width:auto!important;box-shadow:none!important;border:0!important;background:transparent!important;display:block;z-index:auto}
#hdrawer[hidden]{display:none!important}
#hdrawer .hd-top{background:transparent;border:0;padding:0 0 12px}
#hdrawer .hd-body{overflow:visible;padding:0}
#hdrawer .help{max-width:none}
.navgrp{font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;font-weight:700;color:rgba(255,255,255,.6);padding:12px 10px 4px}
.hq nav .navgrp:first-child{padding-top:4px}
body.railmini .hq nav .navgrp{display:none}
.hq nav#nav{flex:1 1 auto}
.hq nav#nav button.nav-foot{margin-top:auto}
.sc-defs{margin:12px 16px 4px;border:1px solid var(--border);border-radius:4px;background:var(--surface-2)}
.sc-defs summary{cursor:pointer;padding:9px 12px;font-size:13.5px;font-weight:600;color:var(--ink)}
.sc-defs dl{margin:0;padding:2px 14px 12px;display:grid;grid-template-columns:minmax(160px,220px) 1fr;gap:6px 16px;font-size:13px;line-height:1.45}
.sc-defs dt{font-weight:600;color:var(--ink)}.sc-defs dd{margin:0;color:var(--ink-2)}
@media(max-width:700px){.sc-defs dl{grid-template-columns:1fr}.sc-defs dd{margin-bottom:6px}}
.gs-list{margin:0;padding:0 0 0 18px;display:grid;gap:6px;font-size:13.5px;color:var(--ink-2)}.gs-list b{color:var(--ink)}
.dx-wrap{margin-top:12px}
.dx-page{background:#fff;color:#1d2b3a;border:1px solid var(--border);border-radius:4px;padding:34px 40px;font-family:Calibri,'Segoe UI',Arial,sans-serif;font-size:10.5pt;line-height:1.45;box-shadow:0 6px 18px -12px rgba(13,49,76,.35);overflow-wrap:anywhere}
.dx-p{margin:0 0 7px}.dx-p.dx-gap{min-height:6px}.dx-code{font-family:Consolas,'Courier New',monospace;font-size:9pt}
.dx-page p.dx-p:has(> .dx-code:only-child){padding:1px 10px}
.dx-l{margin:0 0 8px;padding-left:22px}.dx-l li{margin:0 0 4px}
.dx-t{width:100%;border-collapse:collapse;margin:4px 0 12px}.dx-t td{border:1px solid #d5d9e2;padding:6px 9px;vertical-align:top}.dx-t td.dx-nob{border-color:transparent}.dx-t td .dx-p:last-child{margin-bottom:0}
.dx-img{max-width:100%;height:auto;vertical-align:middle}.dx-page a{color:#1f5fbf}
.rl-dl{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 0 2px}.rl-dl small{font-size:12.5px;color:var(--ink-3)}
.rl-how{margin:10px 0 0;font-size:13px;line-height:1.5;color:var(--ink-2)}
.rl-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin-bottom:16px}.rl-two>.cs2-card{margin:0}
@media(max-width:900px){.rl-two{grid-template-columns:1fr}}
.rl-st{margin:4px 0 0;font-size:13px;line-height:1.45;color:var(--ink-2)}
.rl-t{width:100%;border-collapse:collapse;font-size:13.5px}.rl-t th{text-align:left;font-size:12px;color:var(--ink-3);font-weight:600;padding:8px 12px;border-bottom:1px solid var(--border);white-space:nowrap}
.rl-t td{padding:8px 12px;border-bottom:1px solid var(--rule);color:var(--ink-2);vertical-align:top}.rl-t tr:last-child td{border-bottom:0}
.rl-n{background:none;border:0;padding:0;font:inherit;font-weight:600;color:var(--ink);text-align:left;cursor:pointer}.rl-n:hover{text-decoration:underline}
.sf-live{border-color:#74bfeb!important}
.sf-pulse{width:10px;height:10px;border-radius:50%;background:#1a8fe3;flex:none;box-shadow:0 0 0 0 rgba(26,143,227,.55);animation:sfp 1.6s ease-out infinite}
@keyframes sfp{0%{box-shadow:0 0 0 0 rgba(26,143,227,.55)}100%{box-shadow:0 0 0 9px rgba(26,143,227,0)}}
@media(prefers-reduced-motion:reduce){.sf-pulse{animation:none}}
.sf-live.idle{border-color:var(--border)!important}.sf-live.idle .cs2-ch{border-bottom:0}
.sf-wl{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:10px;padding:4px 16px 14px}
.sf-w{border:1px solid #74bfeb;border-radius:4px;background:var(--surface);padding:9px 12px}
.sf-wt{display:flex;align-items:baseline;gap:10px}.sf-wt b{font-size:14px;color:var(--ink)}.sf-wt span{margin-left:auto;font-size:12.5px;color:var(--ink-3);white-space:nowrap}
.sf-w ul{margin:6px 0 0;padding:0;list-style:none;display:grid;gap:4px}.sf-w li{font-size:13px;line-height:1.45;color:var(--ink-2)}
.sf-w li em{font-style:normal;font-weight:600;color:var(--ink);margin-right:2px}
.rs-def{margin:8px 0 0;max-width:1000px;font-size:14px;line-height:1.55;color:var(--ink-2)}.rs-def b{color:var(--ink)}
.hp-lede{margin:4px 0 0;color:var(--ink-2);font-size:14px}
.hp-secs{list-style:none;padding:0!important;margin:10px 0 22px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
@media(max-width:1100px){.hp-secs{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:700px){.hp-secs{grid-template-columns:1fr}}
.hp-secs>li.hp-wide{grid-column:span 2}@media(max-width:1100px){.hp-secs>li.hp-wide{grid-column:auto}}
.hp-secs>li{background:var(--surface);border:1px solid var(--border);border-radius:4px;padding:16px 18px;margin:0;display:flex;flex-direction:column;gap:8px}
.hp-ct{display:flex;align-items:center;gap:10px}.hp-ct h3{margin:0;font-size:16px;color:var(--ink)}
.hp-ic{display:grid;place-items:center;width:32px;height:32px;border-radius:4px;background:var(--surface-2);border:1px solid var(--rule);color:var(--ink-2);flex:none}.hp-ic svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.hp-sum{margin:0!important;font-size:14px!important;color:var(--ink)!important;line-height:1.5}
.hp-use{margin:0!important;padding-left:18px!important;font-size:13px;color:var(--ink-2);line-height:1.5}.hp-use li{margin:2px 0}
.hp-qs{display:grid;gap:8px;margin:10px 0 22px}
.hp-q{background:var(--surface);border:1px solid var(--border);border-radius:4px;padding:0}
.hp-q>summary{cursor:pointer;list-style:none;padding:12px 16px;font-weight:600;font-size:14px;color:var(--ink);display:flex;justify-content:space-between;gap:12px}
.hp-q>summary::-webkit-details-marker{display:none}.hp-q>summary::after{content:"+";color:var(--ink-3);font-weight:700}.hp-q[open]>summary::after{content:"\2212"}
.hp-q>p{margin:0!important;padding:0 16px 14px;font-size:13.5px;color:var(--ink-2);line-height:1.55}
.hp-ref{margin:8px 0 0;border-top:1px solid var(--rule);padding-top:10px}.hp-ref>summary{cursor:pointer;font-weight:600;color:var(--ink-2);font-size:13.5px;padding:4px 0}
#v-help .help>.k,#v-help .help>h1,#v-help .help>p:first-of-type,#v-who .help>.k{display:none}
.hp-go{all:unset;align-self:flex-start;margin-top:auto;cursor:pointer;font:600 13px var(--ui);color:var(--link,#2477b8);white-space:nowrap}
.hp-go:hover{text-decoration:underline}.hp-go:focus-visible{outline:2px solid #74bfeb;outline-offset:2px}

#hdrawer{position:fixed;top:0;right:0;bottom:0;z-index:171;width:min(820px,92vw);background:var(--ground);border-left:1px solid var(--border);box-shadow:-10px 0 30px rgba(6,32,47,.25);display:flex;flex-direction:column}
.hd-top{display:flex;align-items:center;gap:10px;padding:12px 16px;background:var(--surface);border-bottom:1px solid var(--border)}
.hd-tabs{display:flex;gap:6px;flex:1;min-width:0;overflow-x:auto}
.hd-tabs button{all:unset;cursor:pointer;font:600 13px var(--ui);color:var(--ink-2);border:1px solid var(--border);border-radius:4px;padding:6px 12px;white-space:nowrap}
.hd-tabs button[aria-selected="true"]{background:var(--navy);border-color:var(--navy);color:#fff}
:root[data-theme="dark"] .hd-tabs button[aria-selected="true"]{background:var(--sky);border-color:var(--sky);color:var(--navy)}
.hd-tabs button:focus-visible,.hd-x:focus-visible{outline:2px solid var(--sky);outline-offset:2px}
.hd-x{all:unset;cursor:pointer;width:34px;height:34px;display:grid;place-items:center;border:1px solid var(--border);border-radius:4px;font-size:20px;color:var(--ink-2);flex:none}
.hd-body{flex:1;overflow:auto;padding:16px;overscroll-behavior:contain}
.hd-body section[hidden]{display:none}
html.hd-on,html.hd-on body{overflow:hidden}
/* narrower screens */
@media(max-width:1100px){.fm-lay{grid-template-columns:1fr}.fm-rail{position:static;max-height:none}}
@media(max-width:1000px){.sy-pair{grid-template-columns:1fr}.cs2-figs.sm{grid-template-columns:repeat(3,minmax(0,1fr))}.sy-top{grid-template-columns:1fr}.sy-acts{justify-content:flex-start}}
@media(max-width:700px){.sy-meta{flex-wrap:wrap}.sy-why{white-space:normal;flex:1 0 100%}.na-row{grid-template-columns:minmax(0,1fr)}.na-row .rt{justify-content:flex-start}
  .sy-conn .cs2-ch .sy-cf{margin:4px 0 0;width:100%}.sy-ct,.sy-ct tbody,.sy-ct tr,.sy-ct th,.sy-ct td{display:block;width:auto!important}.sy-ct thead{display:none}
  .sy-ct tr{border-top:1px solid var(--rule);padding:8px 0}.sy-ct th,.sy-ct td{border:0;padding:3px 0}.sy-ct td.empty{display:none}
  .sy-ct td::before{content:attr(data-l);display:block;font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3);margin:2px 0}
  .sy-hrow{grid-template-columns:auto minmax(0,1fr)}.sy-hrow .wh{grid-column:1/-1;grid-row:2;white-space:normal}}
@media(max-width:900px){.sy-lay{grid-template-columns:1fr}.sy-list{position:static;max-height:none;padding:8px}.sy-groups{display:none}.sy-pick{display:block;width:100%;margin-top:8px;height:36px;font:inherit;font-size:14px;color:var(--ink);background:var(--surface);border:1px solid var(--border);border-radius:4px;padding:0 8px}
  .fm-cols{grid-template-columns:1fr}.fm-zone{flex-direction:row;flex-wrap:wrap}.fm-zone h3{flex:1 0 100%}.fm-zone .fm-tile{width:auto;flex:1 1 150px}
  .fm-areas{grid-template-columns:repeat(auto-fill,minmax(160px,1fr))}}
@media(max-width:700px){.cs2-figs{grid-template-columns:repeat(2,minmax(0,1fr))}.cs2-figs .cs2-fig.big{grid-column:1/-1}.cs2-figs.sm{grid-template-columns:repeat(2,minmax(0,1fr))}
  .ny-row{flex-direction:column;gap:8px}.ny-row .ac{justify-content:flex-start}.hs-lg{margin-left:0;flex:1 0 100%}
  .hs-strip{grid-template-columns:repeat(2,minmax(0,1fr))}.cs2-head h1{font-size:20px}
  .fm-q{margin-left:0;width:100%}.fm-areas{grid-template-columns:1fr}
  .cs2-seg{display:flex}.cs2-seg button{flex:1;text-align:center;padding:8px 6px;font-size:12.5px}
  #hdrawer{width:100%}}
.help{background:var(--surface);border:1px solid var(--border);border-radius:4px;padding:22px 26px;max-width:860px;line-height:1.55}
.help h1{margin:0 0 4px;font-size:24px}.help h2{font-size:16px;margin:20px 0 4px}.help p,.help li{color:var(--ink-2);font-size:14px}.help ul{padding-left:20px;margin:6px 0}
.who-card{border:1px solid var(--border);border-left:4px solid var(--sky,#74bfeb);border-radius:4px;padding:12px 16px;margin:10px 0 4px}
.who-card h3{margin:0 0 4px;font-size:15px}.who-card p{margin:4px 0}
.cs-who{all:unset;box-sizing:border-box;cursor:pointer;display:inline-block;margin-top:10px;font-size:13px;font-weight:600;color:var(--link,#2477b8)}
.cs-who:hover{text-decoration:underline}.cs-who:focus-visible{outline:2px solid var(--sky,#74bfeb);outline-offset:2px}
.help .k{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--ink-3);font-weight:700}
.vstamp{margin-top:22px;font-size:11.5px;color:var(--ink-3)}

/* ===== Phone (Jonna, Nov 27, 2026): no left menu on a phone. A bottom tab bar with every page (More holds the rest),
   the System Map fitted to the screen, and turning the phone sideways opens the whole map full screen, with pinch to
   zoom, drag to move, and a tap on a box for its story. html.ph is set by the script below. ===== */
#mtab,#msheet,#mscrim,.mm-ui,.mm-rot{display:none}
html.ph body{padding-left:0!important;padding-bottom:calc(64px + env(safe-area-inset-bottom,0px))}
html.ph .hq.rail,html.ph .railscrim{display:none!important}
/* the masthead keeps the shared phone size (CN-053); only the left menu's room goes */
html.ph .hqtop{margin-left:0!important;width:100%!important}
html.ph .hqtop .eyebrow-m,html.ph .hqtop .vochip,html.ph .hqtop .edit-hq{display:none!important}
html.ph .hqtop .hqtop-r{gap:8px}
html.ph main{padding:12px 10px 22px}
#mtab{position:fixed;left:0;right:0;bottom:0;z-index:150;background:var(--navy);border-top:1px solid rgba(116,191,235,.25);padding:6px 6px calc(6px + env(safe-area-inset-bottom,0px));gap:4px}
html.ph #mtab{display:grid;grid-template-columns:repeat(5,minmax(0,1fr))}
#mtab button{all:unset;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:50px;border-radius:6px;color:#a9c3d6;font:600 10.5px/1.1 var(--ui);letter-spacing:.01em;cursor:pointer;-webkit-tap-highlight-color:transparent;text-align:center;padding:4px 2px}
#mtab button svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#mtab button[aria-current="page"]{color:#fff;background:rgba(116,191,235,.18);box-shadow:inset 0 2px 0 var(--sky)}
#mtab button:focus-visible{outline:2px solid var(--sky);outline-offset:-2px}
#mscrim{position:fixed;inset:0;z-index:160;background:rgba(6,32,47,.5);border:0;padding:0}
#msheet{position:fixed;left:0;right:0;bottom:0;z-index:161;background:var(--surface);border-radius:14px 14px 0 0;box-shadow:0 -10px 40px rgba(6,32,47,.35);padding:8px 14px calc(16px + env(safe-area-inset-bottom,0px));max-height:86vh;overflow:auto;overscroll-behavior:contain}
html.ph #msheet.open,html.ph #mscrim.open{display:block}
#msheet .grab{width:42px;height:4px;border-radius:2px;background:var(--border-strong);margin:2px auto 10px}
#msheet .mh{display:flex;align-items:center;justify-content:space-between;margin:0 0 10px}
#msheet .mh b{font-size:17px}#msheet .mh small{display:block;color:var(--ink-3);font-size:12px;font-weight:500;margin-top:2px}
#msheet .mx{all:unset;cursor:pointer;width:34px;height:34px;display:grid;place-items:center;border:1px solid var(--border);border-radius:6px;font-size:20px;color:var(--ink-2)}
#msheet .mfind{display:flex;align-items:center;gap:8px;border:1px solid var(--border-strong);border-radius:8px;padding:0 10px;height:42px;margin-bottom:10px;background:var(--surface-2)}
#msheet .mfind svg{width:18px;height:18px;fill:none;stroke:var(--ink-3);stroke-width:2;flex:none}
#msheet .mfind input{all:unset;flex:1;font-size:16px;color:var(--ink)}
#msheet .mhits{display:flex;flex-direction:column;gap:4px;margin:-4px 0 10px}
#msheet .mhits button{all:unset;cursor:pointer;display:flex;justify-content:space-between;gap:10px;padding:9px 10px;border:1px solid var(--border);border-radius:6px;font-size:14px;font-weight:600;color:var(--ink)}
#msheet .mhits button small{color:var(--ink-3);font-weight:500;font-size:12px;white-space:nowrap}
#msheet .mgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
#msheet .mgrid button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:12px 11px;min-height:78px;border:1px solid var(--border);border-radius:8px;background:var(--surface-2);font-size:13px;font-weight:650;color:var(--ink);line-height:1.2}
#msheet .mgrid button svg{width:22px;height:22px;fill:none;stroke:var(--navy-mid);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
:root[data-theme="dark"] #msheet .mgrid button svg{stroke:var(--sky)}
#msheet .mgrid button[aria-current="page"]{border-color:var(--sky);background:var(--sky-wash);box-shadow:inset 0 0 0 1px var(--sky)}
#msheet .mfoot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px;padding-top:12px;border-top:1px solid var(--border);font-size:12.5px;color:var(--ink-3)}
#msheet .mfoot button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:7px;border:1px solid var(--border-strong);border-radius:6px;padding:7px 11px;font-size:13px;font-weight:600;color:var(--ink);white-space:nowrap}
#msheet .mfoot svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2}
/* the map on a phone: the whole map, fitted to the width */
html.ph .cs-mapbox svg,html.ph .cs-mapin{min-width:0!important}
html.ph .cs-swipe{display:none!important}
html.ph .cs .cs-band{margin-top:14px}
.mm-rot{align-items:center;gap:12px;background:linear-gradient(120deg,var(--navy),var(--navy-mid));color:#fff;border-radius:10px;padding:12px 12px 12px 14px;margin:0 0 10px}
html.ph:not(.land) #csw.m-map .mm-rot{display:flex}
.mm-rot svg.ph-i{width:34px;height:34px;flex:none;fill:none;stroke:var(--sky);stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;animation:mmtilt 2.8s ease-in-out infinite;transform-origin:50% 50%}
@keyframes mmtilt{0%,35%{transform:rotate(0)}55%,85%{transform:rotate(-90deg)}100%{transform:rotate(0)}}
.mm-rot div{flex:1;min-width:0}.mm-rot b{display:block;font-size:14px}.mm-rot span{display:block;font-size:12px;color:#cfe3f1;margin-top:2px}
.mm-rot button{all:unset;cursor:pointer;flex:none;background:var(--sky);color:var(--navy);font-weight:700;font-size:12.5px;border-radius:6px;padding:9px 11px;white-space:nowrap}

/* phone held sideways (outside the full-screen map): a slimmer top bar and tab bar, so the page has room */
html.ph.land body{padding-bottom:calc(46px + env(safe-area-inset-bottom,0px))}
html.ph.land #mtab{padding:4px max(8px,env(safe-area-inset-left,0px)) calc(4px + env(safe-area-inset-bottom,0px))}
html.ph.land #mtab button{flex-direction:row;min-height:36px;gap:7px;font-size:12px}
html.ph.land #mtab button svg{width:18px;height:18px}
html.ph.land main{padding-left:max(10px,env(safe-area-inset-left,0px));padding-right:max(10px,env(safe-area-inset-right,0px))}
/* the opening on a phone: the four headline numbers two by two, so the map is close */
html.ph .cs-hero{padding:18px 16px 16px;border-radius:4px}
html.ph .cs-hero h2{font-size:24px}
html.ph .cs-stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
html.ph .cs-stat{padding:10px 11px}html.ph .cs-stat b{font-size:26px}
html.ph.land .cs-stats{grid-template-columns:repeat(4,minmax(0,1fr))}
/* full-screen map */
html.mapmode,html.mapmode body{overflow:hidden!important;overscroll-behavior:none}
html.mapmode #mtab,html.mapmode .hqtop{display:none!important}
html.mapmode body{padding-bottom:0}
.cs-grid.mm-on{position:fixed;inset:0;z-index:300;margin:0!important;display:block!important;background:var(--ground)}
.cs-grid.mm-on>.cs-mapwrap{position:absolute;inset:0;border:0;border-radius:0;box-shadow:none;background:var(--ground);padding:0;margin:0;overflow:hidden}
.cs-grid.mm-on .cs-legend{display:none}
.cs-grid.mm-on.mm-key .cs-legend{display:flex;flex-wrap:wrap;gap:6px 14px;position:absolute;left:calc(12px + env(safe-area-inset-left,0px));right:auto;max-width:min(520px,70vw);bottom:12px;z-index:5;background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:9px 12px;box-shadow:var(--shadow);font-size:11.5px}
.cs-grid.mm-on.mm-key.mm-sel:not(.solo) .cs-legend{bottom:76px}
.cs-grid.mm-on .cs-mapbox{position:absolute;inset:0;overflow:hidden;border-radius:0;touch-action:none;display:flex;align-items:center;justify-content:center}
.cs-grid.mm-on .cs-mapin{flex:none;transform-origin:0 0;will-change:transform}
.cs-grid.mm-on>.cs-panel{position:absolute;z-index:6;top:0;right:0;bottom:0;width:min(430px,52vw);height:auto!important;min-height:0!important;max-height:none;margin:0;border-radius:0;border:0;border-left:1px solid var(--border);box-shadow:-10px 0 30px rgba(6,32,47,.22);overflow:auto;overscroll-behavior:contain;padding-right:env(safe-area-inset-right,0px);animation:mmin .22s ease-out}
html:not(.land) .cs-grid.mm-on>.cs-panel{top:auto;left:0;width:auto;max-height:62vh;border-left:0;border-top:1px solid var(--border);border-radius:14px 14px 0 0;box-shadow:0 -10px 30px rgba(6,32,47,.22);animation:mmup .22s ease-out}
.cs-grid.mm-on.solo>.cs-panel{display:none}
/* a tapped box: its lines light up on the whole map, with a slim bar along the bottom instead of a panel over the map.
   Details opens the full story beside the map (Jonna, Nov 28, 2026) */
.cs-grid.mm-on:not(.mm-det)>.cs-panel{display:none}
.cs-grid.mm-on.mm-sel:not(.solo) .cs-mapbox{bottom:64px}
.mm-peek{display:none}
.cs-grid.mm-on.mm-sel:not(.solo):not(.mm-det) .mm-peek{display:flex;position:absolute;z-index:7;left:0;right:0;bottom:0;height:64px;align-items:center;gap:10px;padding:0 max(12px,env(safe-area-inset-right,0px)) env(safe-area-inset-bottom,0px) max(12px,env(safe-area-inset-left,0px));background:var(--surface);border-top:1px solid var(--border);box-shadow:0 -6px 18px rgba(6,32,47,.14);animation:mmup .2s ease-out}
.mm-peek .sw{width:6px;align-self:stretch;margin:10px 0;border-radius:3px;background:var(--pc,var(--navy-mid));flex:none}
.mm-peek .tx{flex:1;min-width:0}
.mm-peek .tx small{display:block;font-size:10.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mm-peek .tx b{display:block;font-size:15.5px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mm-peek .tx span{font-size:12px;color:var(--ink-2);margin-left:6px;font-weight:500}
.mm-peek button{all:unset;cursor:pointer;flex:none;display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 13px;border-radius:6px;font:700 13px var(--ui);-webkit-tap-highlight-color:transparent}
.mm-peek .go{background:var(--navy);color:#fff}
:root[data-theme="dark"] .mm-peek .go{background:var(--sky);color:var(--navy)}
.mm-peek .cl{width:38px;padding:0;justify-content:center;border:1px solid var(--border-strong);color:var(--ink-2);font-size:18px}
.cs-grid.mm-on.mm-det .mm-ui.l{display:none}
.mm-back{display:none}
.cs-grid.mm-on.mm-det .mm-back{display:inline-flex;position:absolute;z-index:8;top:calc(10px + env(safe-area-inset-top,0px));left:calc(10px + env(safe-area-inset-left,0px));all:unset;cursor:pointer;align-items:center;gap:6px;height:34px;padding:0 11px;border-radius:6px;background:rgba(13,49,76,.92);color:#fff;font:600 12.5px var(--ui);box-shadow:0 2px 10px rgba(6,32,47,.3)}
.cs-grid.mm-on.mm-det .mm-back{display:inline-flex}

@keyframes mmin{from{transform:translateX(30px);opacity:0}to{transform:none;opacity:1}}@keyframes mmup{from{transform:translateY(30px);opacity:0}to{transform:none;opacity:1}}
.cs-grid.mm-on .mm-ui{display:flex;position:absolute;z-index:7;gap:6px;top:calc(10px + env(safe-area-inset-top,0px))}
.cs-grid.mm-on .mm-ui.l{left:calc(10px + env(safe-area-inset-left,0px))}
.cs-grid.mm-on .mm-ui.r{right:calc(10px + env(safe-area-inset-right,0px))}
.cs-grid.mm-on.mm-det .mm-ui.r{display:none}
.mm-ui button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 11px;border-radius:6px;background:rgba(13,49,76,.92);color:#fff;font:600 12.5px var(--ui);box-shadow:0 2px 10px rgba(6,32,47,.3);white-space:nowrap;-webkit-tap-highlight-color:transparent}
.mm-ui button[aria-pressed="true"]{background:var(--sky);color:var(--navy)}
.mm-ui button svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.mm-zoom{position:absolute;z-index:7;bottom:12px;right:calc(12px + env(safe-area-inset-right,0px));font:600 11px var(--ui);color:var(--ink-3);background:var(--surface);border:1px solid var(--border);border-radius:5px;padding:3px 7px;opacity:0;transition:opacity .3s;pointer-events:none}
.mm-zoom.on{opacity:1}
.cs-grid.mm-on .cs-mapin.mm-anim{transition:transform .28s ease,width .28s ease}
.mm-toast{position:absolute;z-index:8;left:50%;top:calc(14px + env(safe-area-inset-top,0px));transform:translateX(-50%);background:var(--sky);color:var(--navy);font:700 12.5px var(--ui);border-radius:6px;padding:7px 12px;pointer-events:none;box-shadow:0 2px 10px rgba(6,32,47,.3)}
.cs-grid.mm-on.mm-det .mm-zoom{display:none}
.cs-grid.mm-on.mm-sel .mm-zoom{bottom:76px}
.mm-hint{position:absolute;z-index:7;left:50%;bottom:14px;transform:translateX(-50%);background:rgba(13,49,76,.92);color:#fff;font:600 12px var(--ui);border-radius:6px;padding:8px 12px;white-space:nowrap;pointer-events:none;animation:mmhint 4.5s ease forwards}
@keyframes mmhint{0%,70%{opacity:1}100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.mm-rot svg.ph-i{animation:none}.cs-grid.mm-on>.cs-panel{animation:none}}
</style>
</head>
<body>
__DEFS__
<header class="hqtop">
  <span class="logoplate"><svg class="wordmark" role="img" aria-label="MISMO" viewBox="0 0 708 108"><use href="#mismo-logo"/></svg></span>
  <span class="mastrule"></span>
  <span class="hqname">Connected Systems</span>
  <span class="hqtop-r"><span class="eyebrow-m">How MISMO’s Systems Fit Together</span><span class="vochip">View Only</span>
    <a class="edit-hq" id="edit-hq" href="/team-hq/?page=systems" hidden title="Edit Connected Systems in Team HQ"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg><span>Edit in Team HQ</span></a>
    <div id="rs-account"></div></span>
</header>
<aside class="hq rail" id="rail">
  <div class="rail-top"><span class="rail-lbl">Sections</span>
    <button class="railhide" id="rail-hide" type="button" aria-label="Narrow the menu" title="Narrow the menu (backslash)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button></div>
  <div class="railfind">
    <button class="railfind-b" id="rail-qb" type="button" aria-label="Search" title="Search" tabindex="-1"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg></button>
    <svg class="fi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>
    <input type="search" id="rail-q" autocomplete="off" spellcheck="false" placeholder="Search" aria-label="Search systems and stories">
    <button class="railq-x" id="rail-qx" type="button" aria-label="Clear the search" hidden>×</button>
    <div class="railhits" id="rail-hits" hidden></div>
  </div>
  <nav aria-label="Connected Systems" id="nav">
    <!-- two sections, Help at the foot just above As Of (Jonna, Dec 6, 2026) -->
    <div class="navgrp">How It Connects</div>
    <button type="button" data-hq="map" aria-current="page" title="Map">__I_map__<span>Map</span></button>
    <button type="button" data-hq="work" title="How Work Moves">__I_work__<span>How Work Moves</span></button>
    <div class="navgrp">How It&rsquo;s Doing</div>
    <button type="button" data-hq="today" title="At a Glance">__I_today__<span>At a Glance</span></button>
    <button type="button" data-hq="systems" title="Systems">__I_systems__<span>Systems</span></button>
    <button type="button" data-hq="safety" title="Safety">__I_safety__<span>Safety</span></button>
    <button type="button" data-hq="relay" title="Relay and AWS">__I_relay__<span>Relay and AWS</span></button>
    <button type="button" data-hq="storage" title="Storage">__I_storage__<span>Storage</span></button>
    <button type="button" data-hq="usage" title="Claude API Usage">__I_usage__<span>Claude API Usage</span></button>
    <button type="button" data-hq="history" title="History">__I_history__<span>History</span></button>
    <button type="button" data-hq="help" class="nav-foot" title="Help" >__I_help__<span>Help</span></button>
  </nav>
  <div class="mast-right">
    <div class="railupd" id="rail-upd" hidden><span>As Of</span><b id="rail-upd-t"></b></div>
    <button class="theme-btn" id="theme-btn" type="button"><svg class="ti ti-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6.4 6.4 0 009 9 9 9 0 11-9-9z"/></svg><svg class="ti ti-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><span id="theme-lab">Dark Mode</span></button>
  </div>
</aside>
<div class="railscrim" id="rail-scrim"></div>

<nav id="mtab" aria-label="Connected Systems pages"></nav>
<button id="mscrim" type="button" aria-label="Close"></button>
<div id="msheet" role="dialog" aria-modal="true" aria-label="Every Page"></div>

<main>
  <section class="view" id="v-today" aria-label="At a Glance"><div class="msg"><b>Opening Connected Systems…</b>Reading the latest map.</div></section>
  <section class="view" id="v-sys" aria-label="Systems" hidden></section>
  <section class="view" id="v-safe" aria-label="Safety" hidden></section>
  <section class="view" id="v-relay" aria-label="Relay and AWS" hidden></section>
  <section class="view" id="v-store" aria-label="Storage" hidden></section>
  <section class="view" id="v-usage" aria-label="Claude API Usage" hidden></section>
  <section class="view" id="v-hist" aria-label="History" hidden></section>
  <section class="view" id="v-draw" hidden>
    <div class="cs2-seg" id="mapbar" role="group" aria-label="Map view" hidden>
      <button type="button" data-mv="map" aria-pressed="true">Full Map</button><button type="button" data-mv="map/focus" aria-pressed="false">Focus Map</button><button type="button" data-mv="map/flows" aria-pressed="false">Where Work Flows</button>
    </div>
    <div id="csw" class="m-map"></div>
    <div id="v-focus" hidden></div>
  </section>
<section class="view" id="hdrawer" aria-label="Help" hidden>
  <div class="cs2-head hp-head"><div class="cs2-k">Help</div><h1>Help</h1><p class="hp-lede">What each section of Connected Systems is for, and who keeps MISMO’s systems updated.</p></div>
  <div class="hd-top">
    <div class="hd-tabs" role="tablist"><button type="button" role="tab" data-h="help" aria-selected="true">Help</button><button type="button" role="tab" data-h="who" aria-selected="false">Who Keeps the Systems Updated</button></div>
    
  </div>
  <div class="hd-body">
  <section id="v-who" hidden>
    <div class="help">
      <div class="k">Change Notices, System-Wide Editor, Failure Watcher and Safety Worker</div>
      <h1>Who Keeps the Systems Updated</h1>
      <p>Five parts keep MISMO’s systems up to date and working, so Jonna isn’t the go-between.</p>
      <div class="who-card" id="who-swe">
        <h3>System-Wide Editor</h3>
        <p>Jonna’s own chat for work that spans several systems. It makes changes across systems, posts the Change Notices for them, looks after the save relay and its IT requests, and keeps the Connections Map current.</p>
        <p><b>Owner:</b> Jonna</p>
      </div>
      <h2>System-Wide Editor</h2>
      <p>Jonna’s chat. It makes changes that cross several systems and posts a Change Notice for each system that has a part to do.</p>
      <h2>Change Notices</h2>
      <p>The moment a notice is posted, each of Jonna’s systems makes its part in GitHub, checks it and goes live, usually in 5 to 30 minutes. A notice for every system takes 2 to 3 hours, three systems at a time. MISMO Money and the website wait for Jonna. The list shows on Connected Systems (History, Change Notices) within a minute or two.</p>
      <h2>Failure Watcher</h2>
      <p>Every 30 minutes it looks into failed jobs and health checks, fixes what is routine, and emails Jonna only when she has to decide or do something. Anything it couldn’t check, it tries again before asking her.</p>
      <h2>Perry’s and Vanessa’s Claudes</h2>
      <p>Their own chats for their own systems. They read the same list of notices at the start of each session.</p>
      <h2 id="who-sw">Safety Worker</h2>
      <p>Every Friday and Saturday night at 2:41 AM (Denver) it gives each of Jonna’s systems up to two of its open To Rock Solid items as Change Notices (Jonna, Dec 6, 2026, to keep Claude’s cost inside the Team plan’s monthly API credit); every other night it only ticks off what the systems finished. Each system makes the change, checks it and goes live through its own steps, and once the notice says Done the Safety Worker ticks the item off on To Rock Solid. A system gets new items only when nothing it was given is still open. It takes Security items first, then the safety nets, then the rest, so on Safety and each system’s page those items say Safety Worker.</p>
      <p>MISMO Money is covered too: its items are done by pull request and go live only when its check passes. The Safety Worker never touches the website, and never items for Jonna, Perry or MBA IT; those stay with them. On Safety, an item it has started shows as In Progress (Safety Worker, CN-…), in What Needs Doing and on the Readiness Scorecard.</p>
    </div>
  </section>
  <section id="v-help">
    <div class="help">
      <h2>What Each Section Is</h2>
      <ul class="hp-secs">
        <li><div class="hp-ct"><span class="hp-ic">__I_map__</span><h3>Map</h3></div><p class="hp-sum">How every MISMO system connects, and what moves between them.</p><ul class="hp-use"><li><b>Full Map:</b> the whole picture. Point at a box to see what it touches; select it for its details.</li><li><b>Focus Map:</b> pick one system and see only what it sends and receives.</li><li><b>Where Work Flows:</b> how many hand-offs go from each area to each other area.</li></ul><button type="button" class="hp-go" data-go="map">Open Map &rarr;</button></li>
        <li><div class="hp-ct"><span class="hp-ic">__I_work__</span><h3>How Work Moves</h3></div><p class="hp-sum">Step-by-step stories of how a piece of work travels from system to system.</p><ul class="hp-use"><li>Pick a story and choose <b>Play on the Map</b> to watch it move across the Full Map.</li></ul><button type="button" class="hp-go" data-go="work">Open How Work Moves &rarr;</button></li>
        <li><div class="hp-ct"><span class="hp-ic">__I_today__</span><h3>At a Glance</h3></div><p class="hp-sum">What is working right now, what is waiting on you, and how every system is doing.</p><ul class="hp-use"><li><b>Needs You:</b> every item that needs your decision, each opening where you act on it.</li><li><b>System Health:</b> one light per system. Red needs you, amber is worth a look, green is fine.</li></ul><button type="button" class="hp-go" data-go="today">Open At a Glance &rarr;</button></li>
        <li><div class="hp-ct"><span class="hp-ic">__I_systems__</span><h3>Systems</h3></div><p class="hp-sum">One page per system, with everything about it in one place.</p><ul class="hp-use"><li>What it does, where it lives, who owns it and who can step in.</li><li>What it sends and receives, its open Change Notices, recent failures and safety items.</li></ul><button type="button" class="hp-go" data-go="systems">Open Systems &rarr;</button></li>
        <li><div class="hp-ct"><span class="hp-ic">__I_safety__</span><h3>Safety</h3></div><p class="hp-sum">How ready and protected each system is, and what is left to do.</p><ul class="hp-use"><li><b>Readiness Scorecard:</b> every system against ten safety items, green, amber or red.</li><li><b>What Needs Doing:</b> open items grouped by who does them (you, the Safety Worker, Perry or MBA IT).</li><li><b>What Runs on Its Own:</b> the automatic jobs and whether each one worked.</li></ul><button type="button" class="hp-go" data-go="safety">Open Safety &rarr;</button></li>
        <li><div class="hp-ct"><span class="hp-ic">__I_relay__</span><h3>Relay and AWS</h3></div><p class="hp-sum">What MBA IT runs for MISMO on AWS, and every change we have asked of them.</p><ul class="hp-use"><li><b>With MBA IT Now</b> and <b>Waiting for the Next Request</b> side by side, then what is on hold, every request sent (with its Word document) and the asks that are done.</li></ul><button type="button" class="hp-go" data-go="relay">Open Relay and AWS &rarr;</button></li>
        <li><div class="hp-ct"><span class="hp-ic">__I_storage__</span><h3>Storage</h3></div><p class="hp-sum">How full each system’s files are, measured every hour.</p><ul class="hp-use"><li>One bar per system: its largest file against the save relay’s 1 MB limit. Amber past 70% is worth watching; red means a file can’t be read back. A finished log (a month, week or day that has ended) stays blue: nothing adds to it.</li><li>Under each bar, how much the system’s data takes up with its history. At 750 MB the row turns gold: time for a fresh start, well before GitHub’s 1 GB guidance.</li><li>Select a system for its largest files and where they live.</li></ul><button type="button" class="hp-go" data-go="storage">Open Storage &rarr;</button></li>
        <li><div class="hp-ct"><span class="hp-ic">__I_usage__</span><h3>Claude API Usage</h3></div><p class="hp-sum">What Claude’s automatic work costs, in US dollars, measured every hour.</p><ul class="hp-use"><li>What runs cost today, in the last 7 days and this month, a bar for each day (newest day first, on the left) with the alert line, and this month by system and by kind. A day over the daily ceiling is gold.</li><li>Waiting for Tomorrow, at the top: Change Notices held because today reached the daily ceiling. Each is done by the next run with room, at the latest the 4:17 AM Denver sweep, and says Waits for Tomorrow (Daily Ceiling) wherever it shows.</li><li>The Claude Console reading: the whole account, credits left, each API key and each model, with its As Of date, and under it the balance kept up to date every hour from the automatic runs since (gold only after a month). Select a number for what makes it up.</li></ul><button type="button" class="hp-go" data-go="usage">Open Claude API Usage &rarr;</button></li>
        <li class="hp-wide"><div class="hp-ct"><span class="hp-ic">__I_history__</span><h3>History</h3></div><p class="hp-sum">Everything that happened, newest first.</p><ul class="hp-use"><li>What changed, Change Notices, failed jobs, relay requests and every change Vanessa or Perry makes (on the website or in a system) in one timeline.</li><li>Filter by kind or system, or search; select a line for its full detail.</li></ul><button type="button" class="hp-go" data-go="history">Open History &rarr;</button></li>
      </ul>
      <h2>Common Questions</h2>
      <div class="hp-qs">
      <details class="hp-q"><summary>What needs me right now?</summary><p>At a Glance › <b>Needs You</b>. Each item says what it is and opens where you act on it. You also get an email only when something needs your approval.</p></details>
      <details class="hp-q"><summary>Why is a system’s light amber or red?</summary><p><b>Red:</b> a failed job that needs you, or a red problem on the system’s own health check. <b>Amber:</b> a job failed in the last 24 hours and isn’t fixed yet, or the health check found something worth a look. Connected Systems itself also turns amber (red over 90%) when the map file it reads is over 70% of the 1 MB the save relay can carry, so it is seen long before it stops loading. Select a light to open that system’s page and see the reason.</p></details>
      <details class="hp-q"><summary>What does To Rock Solid mean?</summary><p><b>Rock Solid</b> is the standard every MISMO system is working toward: dependable and safe enough to run like an off-the-shelf product, without depending on one person. That means secure sign-in with roles, automatic checks before anything goes live, a how-it-works guide, a copy kept outside GitHub, keys renewed on time and someone who can step in. <b>To Rock Solid</b> is each system’s list of what it still needs to get there; when a system’s list is empty, it is rock solid. The lists are on Safety, under What Needs Doing, and on each system’s page.</p></details>
      <details class="hp-q"><summary>Whose GitHub account do the automatic jobs use?</summary><p>Their own. GitHub lets one account make 5,000 requests an hour, and until Dec 6, 2026 the flows, the page relays and the automatic jobs (Change Notices, Failure Watcher, Safety Worker, Map Check, Schedule Keeper, the Team HQ copies and Relay Monday) all used Jonna’s account. On busy days the jobs used it all up, and Team HQ’s and Member 360’s Outlook and email flows failed for a few minutes with “rate limit exceeded”. Now those jobs run as <b>MISMO Systems</b>, a GitHub App owned by GitMISMO with its own allowance (8,600 an hour), so Jonna’s account is left to the flows and the page relays, and the jobs no longer depend on one person. The app can read and change code, issues, pull requests and jobs in GitMISMO’s repositories, and nothing else. Its key is the secret MISMO_APP_KEY in mismo-connections; after the key is replaced, Actions → App Key Check confirms it works. The Higher Logic jobs and the other systems’ own GitHub jobs still use Jonna’s account for now; they use little of it. Jobs that wait on another job’s checks look every 30 seconds, not every 3. This doesn’t change the Claude bill: that is the Claude API account, covered first by the Team plan’s $320 monthly credit.</p></details>
      <details class="hp-q"><summary>Who does the work on the To Rock Solid and safety items?</summary><p>The <b>Safety Worker</b> does the items Claude can do, on Friday and Saturday nights, security first, in your systems (MISMO Money included). Items that are yours, Perry’s or MBA IT’s are listed under each of you on Safety’s What Needs Doing.</p></details>
      <details class="hp-q"><summary>How current is this page?</summary><p>It picks up changes from Team HQ within a few minutes of them happening, and an open page checks for a new copy every 15 minutes (and when you come back to its tab). The date in the menu shows how current it is.</p></details>
      <details class="hp-q"><summary>How do the systems keep their descriptions accurate?</summary><p>Every Sunday night the <b>Map Check</b> has each system compare its own text here (What It Does, Where, Owner and Who Can Step In, its hand-offs) with how it works today and correct anything out of date.</p></details>
      <details class="hp-q"><summary>Can I change anything here?</summary><p>No, apart from one button: Jonna’s <b>Mark as Sent</b> on Relay and AWS, for a relay request that is ready to send. Otherwise Connected Systems is view-only. The map is kept in Team HQ, where Jonna and Vanessa can edit it (Edit in Team HQ, top right). The only thing the page saves on its own is a note of any error on your screen, for the Failure Watcher (see Page Errors below); you never see it.</p></details>
      <details class="hp-q"><summary>How do I find one system?</summary><p>Use the search box in the menu (Ctrl+K, or Cmd+K on a Mac), or open <b>Systems</b> and pick it from the list.</p></details>
      <details class="hp-q"><summary>Who can see Connected Systems?</summary><p>Anyone given Connected Systems in People &amp; Access, and everyone with Team HQ, at the same level. Having it doesn’t give access to anything else. Ask Jonna Critchley.</p></details>
      <details class="hp-q"><summary>What about on a phone?</summary><p>The sections are in the bar along the bottom, with History, Help and Dark Mode under More. Turn the phone sideways on the Full Map to see the whole map full screen.</p></details>
      <details class="hp-q"><summary>It says it will open in a few minutes. What do I do?</summary><p>Nothing. MISMO’s tools share a limit on how often they can read; the page says until when, then opens on its own. Nothing is lost.</p></details>
      </div>
      <details class="hp-ref"><summary>The Full Reference</summary>

      <div class="k">Help</div>
      <h1>Connected Systems</h1>
      <p>How MISMO’s systems fit together: what is waiting on you, which system hands what to which, how each system is doing, how ready each one is, and what happened. It’s a view-only page; the one thing anyone changes here is Jonna’s Mark as Sent on Relay and AWS. Help is in the menu on every page.</p>
      <h2>The Sections</h2>
      <ul>
        <li><b>Map</b> (first in the menu, and the page Connected Systems opens on): the headline (One connected operation, built in-house) at the top, with its numbers and the Live, Launching and Building bar; select a number for its list (failed jobs open History’s failures). Under it, three views. <b>Full Map</b> (the one it opens on) is the whole System Map as it has always been, with the work moving between systems, the area buttons and Find a System; point at a box to see what it touches and select it for the full story. <b>Focus Map</b> draws no lines until you pick a system, then only its own: orange for what it sends, blue for what it receives, dashed when a person copies it and dotted when it isn’t live yet. Its Engine Room connections draw too, and the panel lists them all. The shared Engine Room (sign-in, the save relay, GitHub, the robots) sits in a band underneath; pick one of its boxes to see its own connections. The panel on the right lists what the system sends and receives, partner by partner; search finds a system. <b>Where Work Flows</b> counts the hand-offs from each area to each other area; select a square to list them. A system you pick stays picked when you switch between the three views.</li>
        <li><b>At a Glance</b> (second in the menu; it was called Today, and old links to Today open it): first <b>Working Now</b>, which systems are working through their Change Notices at this moment, since when and on which notices (it moved here from Safety on Dec 17, 2026; when nothing is running it says so, with when it was last checked). Then <b>Needs You</b>, everything waiting on Jonna in one list: reminders a system sends her (amber, marked Reminder, such as MISMO Money’s monthly Snapdocs invoice; they leave the list once done), Change Notices that need her, failed jobs whose Needs You is still open (each job once, however many times it is in the log), and To Rock Solid items that are hers. Relay asks wait on the relay request, not on her, so they are on Relay and AWS, not here; sending a request to MBA IT comes as its Change Notice. Each one opens where she acts on it: the Needs You issue for a failed job, or the item itself in the right-hand panel, on History (notices and failures) or Safety (To Rock Solid items and requests). The figure boxes at the top narrow the list. Below it, <b>System Health</b> has one light per system (red ones first, then amber, then green; within each, area by area with the most important system first): red when a failed job of that system needs you or its health report shows a red problem, amber when something of it failed in the last 24 hours and isn’t fixed yet (a failure already Resolved, Fixed Itself, Passed On or Not an Issue, or whose job has run fine since, doesn’t count) or its health report shows an amber problem, green otherwise. Select a light to open that system.</li>
        <li><b>Systems</b>: one page per system, chosen from the list (area by area, with the most important system in each area first). At the top, the system’s area, name, status, owner and health light with its reason, Show on the Full Map and Show on the Focus Map, and six numbers (Sends, Receives, Open Change Notices, Failures in the Last 30 Days, To Rock Solid, Keys); select a number to go to its part. Then <b>Needs Attention</b>, everything open for it in one list, most urgent first, each with its kind (a failure that needs Jonna, an open Change Notice, a key, a To Rock Solid item with who does it and whether the Safety Worker has started it), or one line saying nothing is open. Then <b>Connections</b>, one row per partner system, area by area, with what it sends and what it receives side by side and how each moves (automatic, by a person, not live yet); show Both, Sends or Receives, and select a partner to open its page. Then <b>What It Does</b> beside <b>Owner and Who Can Step In</b> (from Coverage), and last <b>History</b>: its failures and finished Change Notices, one line each, newest first (5 shown, Show More, and the rest in History). A part with nothing in it is left out.</li>
        <li><b>How Work Moves</b>: step-by-step stories of how work moves between systems. Pick one and choose Play on the Map to watch it travel across the Full Map.</li>
        <li><b>Safety</b>: first the <b>Readiness Scorecard</b>, one row per MISMO system (area by area, most important first) and one column per safety item: separate sign-in roles, page safety list, publishes only after checks pass, automatic tests, guide, change log, accessibility scan, copy outside GitHub, keys valid until (the date its first key runs out) and who can step in. Green is in place, amber in progress, waiting on someone or partly in place (a key valid for 60 days or less), red missing (a key that has run out). In Progress means someone is working on it now; Waiting on You or Waiting on MBA IT means the work is done up to the point where it needs that person; Partly In Place means someone could pick it up from its guide but nobody is named to step in. It comes from To Rock Solid (an open item is missing, or amber once it is under way or the Safety Worker has started it; nothing open counts as in place), Security and Coverage. Each system’s Ready percentage counts in place as 1 and in progress as half, and the overall figure is at the top. Select a cell for what it means and what is open, in the right-hand panel. Under it, Across Every System (the safety rules every system shares), then <b>What Needs Doing</b>: every open item, grouped by who does it (Jonna, each system’s Claude, Perry, MBA IT), 10 a page (choose 5, 10, 15 or 20); items due more than 60 days out join the list when they are close. An item the Safety Worker has started (its Change Notice is still open) says In Progress (Safety Worker, CN-…). Last, <b>What Runs on Its Own</b>: every job, when it runs and whether it worked (from the Failure Watcher’s log).</li>
        <li><b>Relay and AWS</b> (its own page since Dec 6, 2026): the save relay and anything else on MBA’s AWS account is run by MBA IT, so every change goes to them as one numbered Relay Request, deployed on Mondays. The page shows the request <b>With MBA IT Now</b> and the asks <b>Waiting for the Next Request</b> side by side, then <b>On Hold</b>, <b>Every Request Sent</b> (newest first, each opening with its Word document and how to undo it) and <b>Asks Done</b>, ten a page. When a request is ready to send, Jonna has <b>Mark as Sent</b> (it asks once to confirm), which records that she sent it to MBA IT. Relay and AWS asks are listed here, not on Needs You. Safety’s What Needs Doing lists To Rock Solid items only.</li>
        <li><b>Claude API Usage</b> (since Dec 8, 2026, CN-419): what Claude’s automatic runs cost, in US dollars by Denver day, measured every hour by Usage Watch in mismo-connections. At the top, today, the last 7 days, this month (with its number of runs) and how many days went over the alert line; select any of them for what makes it up. Under that, a bar for each day (newest day first, on the left) with the alert line dashed across it (a day over the line is gold; since Dec 8, 2026 the line is the daily ceiling, $40; the menu shows no count, Jonna, Dec 9, 2026). At the top, when the daily ceiling is holding work, Waiting for Tomorrow lists those Change Notices (CN-420); each opens its notice, says Waits for Tomorrow (Daily Ceiling) wherever it shows. Then this month by system and by kind (Change Notices, Failure Watcher). Last, the Claude Console reading, taken by a Team Claude session: the whole account’s total, credits left, each API key by name with its cost, and each model, with its As Of date. A reading more than 7 days old is gold and says so. Since Dec 9, 2026 Usage Watch keeps the balance current between readings: Kept Up to Date Every Hour shows the whole account this month, credits left and card top-ups, worked out from the automatic runs since the reading (other keys, about $1 a month, aren’t counted); with that, a reading goes gold only after 31 days. No key is ever shown or kept.</li>
        <li><b>History</b>: one timeline, newest first, of What Changed, Change Notices, Failures, Relay Requests and the changes Vanessa or Perry makes, one line each with its system and what happened. The counts at the top are the last 7 days. Filter by kind with the buttons, by system with the list, and search everything with one box. Select a line for its full detail and links in the right-hand panel; a relay request has its Word document to download there.</li>
        <li><b>Help</b> (this page): Help and Who Keeps the Systems Updated (the System-Wide Editor, Change Notices, the Failure Watcher, Perry’s and Vanessa’s Claudes and the Safety Worker). The Change Notices, Failure Watcher and System-Wide Editor boxes on the map link to it too.</li>
      </ul>
      <h2>The Order of Systems</h2>
      <p>Within each area, systems are listed from most to least important, the same way on the Focus Map, in the Systems list and on At a Glance’s System Health. Membership and Money: MISMO Money, Member 360, IIF Planning HQ, MBA Accounting Desk, Membership Desk. Certifications: CMS and Assessors. Standards: Initiative Hub, MMS, Meeting Trackers, Business Glossary, Leadership HQ, MISMO Link. Summits and Sponsorship: Sponsorship Portal, Prospectus, Summit HQ. Marketing: as Team HQ lists it. Team and Operations: Team HQ, Contractor HQ, Scheduler, Huddle, Connected Systems. The Full Map is drawn by Team HQ and follows Team HQ’s order.</p>
      <h2>Old Links</h2>
      <p>An address with no section in it opens the Map. Links to the old pages still work: each one opens the section and tab it moved to (Overview opens the Map, Follow the Work is How Work Moves, Security, Coverage and To Rock Solid open Safety, On Its Own opens Safety’s What Runs on Its Own, and What Changed, Change Notices, Failures and Relay Requests open History showing only that kind).</p>
      <h2>On a Phone</h2>
      <p>The sections are in the bar along the bottom: Map, At a Glance, Systems, Work and Safety, with History, Help, Search and Dark Mode under More. The scorecard scrolls sideways inside its box, with the system names kept in view. Turn your phone sideways on the Full Map and the whole System Map opens full screen: pinch to zoom, drag to move around, and double-tap to zoom in or out. Tap a box and its lines light up across the whole map, with its name in a bar along the bottom; Details there opens its full story beside the map, and × lets go. Fit shows the whole map again, Key shows what the lines mean, and Back returns to the page. Turn the phone upright to leave the full-screen map, or choose Full Screen on the Map to open it upright.</p>
      <h2>How Current It Is</h2>
      <p>Connected Systems is kept in Team HQ. This page picks up every change within about 25 minutes: it is brought over from Team HQ every 10 minutes, and an open page looks for a new copy every 15 minutes (and once when you come back to its tab). Every section reads the same copy; nothing on this page saves except Jonna’s Mark as Sent (Relay and AWS) and the page-error note (Page Errors, below). Since Dec 6, 2026 the Change Notices, the Failure Log and To Rock Solid each have their own file in Team HQ’s storage, kept by the one job that writes it (the Change Notices job, the Failure Watcher and the Safety Worker), so two saves never collide; this page reads each one once its job has saved it and otherwise uses the same list in the map. The date at the foot of the menu (As Of) is the date of the latest map.</p>
      <h2>Page Errors</h2>
      <p>If something goes wrong on your screen (a part of the page that fails to work), the page quietly notes it in Connected Systems’ own health report, so the <b>Failure Watcher</b> sees it with every other system’s problems and Jonna hears about it only if it needs her. Nothing appears on your screen and your name isn’t kept: just the error, which part of the page it came from and when. This is the only thing the page saves on its own (since Dec 6, 2026); the one other save is Jonna’s Mark as Sent on Relay and AWS. An error clears from the report after 3 days.</p>
      <h2>Getting Access</h2>
      <p>Access is its own item in People &amp; Access (Connected Systems). Everyone with Team HQ has it too, at the same level as their Team HQ access; anyone given Connected Systems on its own keeps it. Ask Jonna Critchley. Having it doesn’t give access to Team HQ or anything else. Jonna and Vanessa see Edit in Team HQ at the top right.</p>
      <h2>Search</h2>
      <p>The search box in the menu finds systems, stories and sections. Press Ctrl+K (Cmd+K on a Mac) to jump to it, and the backslash key to narrow or widen the menu.</p>
      <h2>The Back Button</h2>
      <p>Your browser’s Back button goes to the last page or view you were on and closes an open panel or list first (the right-hand panel too); it never undoes a change.</p>
      <h2>Keyboard, Screen Readers and Contrast</h2>
      <p>Everything works from the keyboard: Tab moves between items, Enter or Space opens one, and the × (or Escape) closes a panel. Each box, tile and button has a name a screen reader reads out, and text is dark enough to read in both light and dark mode. An automatic accessibility scan checks every section, Help and the right-hand panel in both modes each time the page changes, and the page’s checks fail if it finds a problem.
      <h2>When It Says It Will Open in a Few Minutes</h2>
      <p>Now and then the map takes a few minutes to open (MISMO’s tools share a limit on how often they can read). The page says until when, then opens or catches up on its own. Nothing is lost and there is nothing to do. Problems behind the scenes never show here as pop-ups; Jonna hears about them directly.</p>
      </details>
      <div class="vstamp" id="vstamp"></div>
    </div>
  </section>
  </div>
</section>
</main>
<div id="xscrim" hidden></div>
<aside id="xrail" role="dialog" aria-modal="true" aria-label="Details" hidden>
  <div class="xr-top"><div class="tt"><div class="cs2-k" id="xr-k"></div><h2 id="xr-h"></h2></div><span id="xr-wide"></span><button type="button" class="hd-x" id="xr-x" aria-label="Close the details">×</button></div>
  <div class="xr-body" id="xr-b"></div>
</aside>
<div id="hscrim" hidden></div>


<script>
(function(){
  'use strict';
  var BUILD = '__BUILD__';
  var RELAY = 'https://rgvdi67cg27o5kcmiytcqbqnrm0hmztx.lambda-url.us-east-1.on.aws';
  var KEY = 'connected-systems', FILE = '/file/data/systemsmap.json';
  /* Storage watch (CN-271, Dec 6, 2026): the size of each file read from connected-systems-data. One over 70% of the save
     relay's 1 MB ceiling (716,800 bytes) turns Connected Systems amber on System Health (red over 90%), naming the file
     and its size; connected-systems-data's daily Storage Watch job fails on the same line so the Failure Watcher sees it. */
  var CEIL = 716800, SIZES = {};
  var EDITORS = ['jcritchley@mismo.org', 'jcritchley@mba.org', 'vrios@mismo.org', 'vrios@mba.org'];
  var ICONS = __ICONS__;
  var wrap = document.getElementById('csw'), nav = document.getElementById('nav');
  var subs = [], last = null, lastData = null, page = 'map', built = '', drawn = false;
  document.getElementById('vstamp').textContent = 'Version ' + BUILD + '.';
  function msg(t, p){ var v = document.getElementById('v-today'); v.innerHTML = '<div class="msg"><b></b><span></span></div>'; v.querySelector('b').textContent = t; v.querySelector('span').textContent = p || ''; }

  /* ---------- GitHub's hourly limit (CN-117, Jonna, Nov 29, 2026) ----------
     Every MISMO tool shares the relay's one GitHub account and its 5,000 calls an hour. The map is read once when the
     page opens, then every 15 minutes while the tab shows (it is not a busy file: the copy job brings it over at most
     every 10 minutes), never while the tab is hidden, with one catch-up read when it shows again if one was missed.
     A rate-limit answer (HTTP 429, error RATE_LIMITED, or "rate limit exceeded") pauses every read for 5 minutes or
     until the reset time it gives; reads asked for meanwhile fail at once without going out. Nothing here saves. */
  var EVERY = 15 * 60000, lastRead = 0, missed = false, RL_UNTIL = 0, RL_TIMER = null;
  function rlError(){ var e = new Error('rate limited'); e.rateLimited = true; e.until = RL_UNTIL; return e; }
  function rlPause(r, j){
    var at = 0, n, h = function(k){ try { return r.headers.get(k); } catch (x) { return null; } };
    if (j && (j.resetAt || j.reset)) { n = j.resetAt || j.reset; at = typeof n === 'number' ? (n < 1e12 ? n * 1000 : n) : Date.parse(n) || 0; }
    if (!at && (n = h('Retry-After'))) at = isNaN(n) ? Date.parse(n) || 0 : Date.now() + n * 1000;
    if (!at && (n = h('X-RateLimit-Reset'))) at = n * 1000;
    if (!(at > Date.now())) at = Date.now() + 5 * 60000;
    RL_UNTIL = Math.max(RL_UNTIL, Math.min(at, Date.now() + 65 * 60000));
    clearTimeout(RL_TIMER); RL_TIMER = setTimeout(rlResume, RL_UNTIL - Date.now() + 500);
  }
  function rlResume(){
    if (Date.now() < RL_UNTIL) { RL_TIMER = setTimeout(rlResume, RL_UNTIL - Date.now() + 500); return; }
    if (document.hidden) { missed = true; return; }
    if (!lastData) boot(); else refresh().catch(function(){});
  }
  function tick(){
    if (Date.now() - lastRead < EVERY - 5000 || Date.now() < RL_UNTIL) return;
    if (document.hidden) { missed = true; return; }
    refresh().catch(function(){});
  }
  document.addEventListener('visibilitychange', function(){
    if (document.hidden || !missed || Date.now() < RL_UNTIL) return;
    missed = false; if (!lastData) boot(); else refresh().catch(function(){});
  });
  /* CN-120 (Jonna, Nov 30, 2026): calm words, never naming GitHub, the relay or a job; Jonna hears about the limit elsewhere */
  function waitSay(){ return 'The map is taking a few minutes to open. It will open on its own at ' +
    new Date(RL_UNTIL).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) + '; there is nothing you need to do.'; }

  /* ---------- the data: read only ----------
     One writer per shared file (CN-294, CN-326, Dec 6, 2026): notices, failures and To Rock Solid (todos) have their own
     files in team-hq-data, and the copy job brings them here. After the map, each is read once per refresh and used only
     when it has its part and no "seed"; otherwise the same part in systemsmap.json stays. A part file that isn't there yet
     (404) is not asked for again for 6 hours. From Dec 20, 2026 the parts leave systemsmap.json. */
  var PARTS = [['notices', 'data/csnotices.json'], ['failures', 'data/csfailures.json'], ['todos', 'data/cstodos.json'], ['storage', 'data/csstorage.json'], ['usage', 'data/csusage.json'], ['team', 'data/csteam.json']], GONE = {};
  function partLive(j, part){ var d = j && j.docs, c = d && d.current; return !!(c && (part === 'usage' ? !!c.usage && typeof c.usage === 'object' : Array.isArray(c[part])) && !j.seed && !d.seed && !c.seed); }
  function withParts(data){
    var cur = data && data.docs && data.docs.current; if (!cur) return data;
    return Promise.all(PARTS.map(function(p){
      if (GONE[p[1]] && Date.now() - GONE[p[1]] < 6 * 3600000) return null;
      return read(p[1]).then(function(j){ if (j === null) GONE[p[1]] = Date.now(); else delete GONE[p[1]]; if (partLive(j, p[0])) { cur[p[0]] = j.docs.current[p[0]]; if (p[0] === 'storage') cur.storageAt = j.docs.current.storageAt; if (p[0] === 'usage') cur.usageAt = j.docs.current.usageAt; } }, function(){});
    })).then(function(){ return data; });
  }
  function readMap(){ lastRead = Date.now(); return read(FILE.replace('/file/', '')).then(withParts); }
  function read(path){
    if (Date.now() < RL_UNTIL) return Promise.reject(rlError());
    var rs = window.ResourcesSession, t = rs && rs.token(), main = '/file/' + path === FILE;
    return fetch(RELAY + '/' + KEY + '/file/' + path, { headers: { Authorization: 'Bearer ' + t }, cache: 'no-store' }).then(function(r){
      if (r.status === 401) { if (main) rs.signIn({ reason: 'expired', toolName: 'Connected Systems', gated: true }); throw new Error('signed out'); }
      if (r.status === 404) return null;
      if (r.ok) return r.json();
      return r.text().then(function(x){ return x; }, function(){ return ''; }).then(function(x){
        var j = null; try { j = JSON.parse(x); } catch (e) {}
        if (r.status === 429 || (j && j.error === 'RATE_LIMITED') || /rate limit exceeded/i.test(x)) { rlPause(r, j); throw rlError(); }
        throw new Error('HTTP ' + r.status); }); }).then(function(b){
        if (!b || !b.content) return null;
        var bin = atob(String(b.content).replace(/\s/g, '')), bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        SIZES[path] = bytes.length;
        return JSON.parse(new TextDecoder('utf-8').decode(bytes)); });
  }
  /* ---------- the one save: page errors to the health report (CN-299 csys-errs, Dec 6, 2026) ----------
     Jonna approved it (CN-299) and Forms and shared pages let the connected-systems key write exactly one file (CN-298):
     data/health-report.json in connected-systems-data, in the README's health-report shape, so the Failure Watcher sees
     errors on people's screens. 15 seconds after the first error the page reads the report, keeps its page errors from
     the last 3 days, adds the new ones (one problem per error, amber, the same key each time) and saves it, at most 3
     saves per open. Not during GitHub's hourly limit, never shown to staff, no names. Only Edit or Admin sign-ins can
     save (the relay refuses View), and a refused save is just dropped. connected-systems-data's daily Storage Watch job
     rewrites checkedAt and drops page errors older than 3 days, so the report never goes stale (36 hours). */
  var HR = 'data/health-report.json', HR_DAYS = 3, hrT = 0, hrSends = 0, hrSent = 0;
  function hrKey(x){ var k = x.msg + '|' + x.src + '|' + x.line, h = 0; for (var i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0; return 'page-error-' + (h >>> 0).toString(36); }
  function hrReport(old, L, now){
    var cut = Date.parse(now) - HR_DAYS * 864e5, by = {};
    ((old && old.problems) || []).forEach(function(p){ if (p && /^page-error-/.test(p.key || '') && Date.parse(p.last || p.since) > cut) by[p.key] = p; });
    var pg = ((document.querySelector('#nav button[aria-current]') || {}).textContent || '').trim().slice(0, 60);
    L.forEach(function(x){
      var k = hrKey(x), p = by[k];
      if (!p) p = by[k] = { key: k, name: 'Page Error', level: 'amber', since: x.at, times: 0,
        note: 'An error on someone’s screen in Connected Systems: ' + x.msg + (x.src ? ' (' + x.src.replace(/^https?:\/\/[^/]+/, '') + (x.line ? ' line ' + x.line : '') + ')' : '') + '.' };
      p.times = (p.times || 0) + 1; p.last = x.at;
      p.details = 'Seen ' + p.times + (p.times === 1 ? ' time' : ' times') + ' since ' + p.since + ', last ' + x.at + (pg ? ', on ' + pg : '') + ', version ' + BUILD + '.' + (x.stack ? ' ' + x.stack : '');
    });
    var probs = Object.keys(by).map(function(k){ return by[k]; }).sort(function(a, b){ return Date.parse(b.last || b.since) - Date.parse(a.last || a.since); }).slice(0, 10);
    return { system: 'Connected Systems', checkedAt: now, by: 'Connected Systems page (page errors, CN-299)', problems: probs };
  }
  function hrSave(){
    hrT = 0; var L = (window.__csErrs || []).slice(hrSent); if (!L.length || hrSends >= 3) return;
    var rs = window.ResourcesSession, t = rs && rs.token();
    if (!t || Date.now() < RL_UNTIL) { hrT = setTimeout(hrSave, 10 * 60000); return; }
    hrSends++;
    read(HR).then(function(old){
      var body = { files: [{ path: HR, content: JSON.stringify(hrReport(old, L, new Date().toISOString()), null, 2) + '\n' }], message: 'Connected Systems: page errors for the Failure Watcher (CN-299)' };
      return fetch(RELAY + '/' + KEY + '/commit', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(body) });
    }).then(function(r){ if (r && r.ok) hrSent += L.length; else if (r) console.warn('Page error report not saved: HTTP ' + r.status); },
      function(e){ console.warn('Page error report not saved', e && e.message); })
      .then(function(){ if ((window.__csErrs || []).length > hrSent && hrSends < 3 && !hrT) hrT = setTimeout(hrSave, 60000); });
  }
  window.__csErrSend = function(){ if (hrT || hrSends >= 3) return; hrT = setTimeout(hrSave, 15000); };
  if ((window.__csErrs || []).length) window.__csErrSend();
  function snap(data){ var d = (data && data.docs) || {}; return { docs: Object.keys(d).map(function(id){ return { id: id, data: function(){ return d[id]; } }; }) }; }
  function longDate(iso){ if(!iso) return ''; var p = String(iso).split('-'); var d = new Date(+p[0], +p[1]-1, +p[2]); return isNaN(d) ? iso : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }
  function refresh(){
    return readMap().then(function(data){
      var sig = JSON.stringify(data && data.docs); if (sig === last) return; last = sig; lastData = data;
      var cur = data && data.docs && data.docs.current;
      if (cur && cur.asOf) { document.getElementById('rail-upd-t').textContent = longDate(cur.asOf); document.getElementById('rail-upd').hidden = false; }
      subs.forEach(function(f){ f(snap(data)); });
      ugBadge();
      if (drawn) own();
    });
  }
  /* what Team HQ's drawing code expects: who is looking (nobody who can edit here) and the one record */
  window.__S = { me: '', viewOnly: true, db: { collection: function(){ return {
    onSnapshot: function(ok){ subs.push(ok); if (lastData) ok(snap(lastData)); return function(){}; },
    doc: function(){ return { set: function(){ return Promise.reject(new Error('Connected Systems is view only here.')); } }; } }; } } };
  /* Relay Requests (CN-181, Dec 5, 2026): the copy job brings data/relay-requests/ over too; read it as bytes */
  /* CN-188 (Dec 5, 2026): Team HQ's drawing asks for them as soon as it draws, which made opening the page read the relay
     twice (CN-117 allows one). They are held here until the Relay Requests page is first opened, then read. */
  var RR_OPEN = false, RR_WAIT = [], RB = {};
  function rrGo(){ if (RR_OPEN) return; RR_OPEN = true; RR_WAIT.splice(0).forEach(function(f){ f(); }); }
  window.__S.readBytes = function(path){
    if (!RR_OPEN) return new Promise(function(ok){ RR_WAIT.push(ok); }).then(function(){ return window.__S.readBytes(path); });
    /* CN-200: History reads the same list Team HQ's drawing does; one read serves both for 15 minutes */
    var hist = path === 'data/relay-requests/history.json';
    if (hist && RB.p && Date.now() - RB.at < EVERY) return RB.p;
    if (Date.now() < RL_UNTIL) return Promise.reject(rlError());
    var rs = window.ResourcesSession, t = rs && rs.token();
    var got = fetch(RELAY + '/' + KEY + '/file/' + String(path).split('/').map(encodeURIComponent).join('/'), { headers: { Authorization: 'Bearer ' + t }, cache: 'no-store' }).then(function(r){
      if (r.status === 429) { rlPause(r, null); throw rlError(); }
      if (!r.ok) { var e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
      return r.json(); }).then(function(b){
      var bin = atob(String((b && b.content) || '').replace(/\s/g, '')), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); if (/\.json$/.test(path)) SIZES[path] = bytes.length; return bytes; });
    if (hist) { RB = { p: got, at: Date.now() }; got.catch(function(){ RB = {}; }); }
    return got; };

  /* ---------- the sections (CN-194, CN-200, approved by Jonna, Dec 5, 2026) ----------
     Map (Full Map, Focus Map, Where Work Flows, under the hero), At a Glance (was Today, CN-212), Systems, How Work Moves, Safety and History, plus
     Help, a panel over any page. A page is a key: 'map', 'map/focus', 'map/flows', 'today', 'systems/<id>', 'work',
     'safety' and 'history'. The address shows the key (#map/focus); every old #section address opens where it now lives:
     the old Safety and History tabs (SAFE) open Safety (Security, To Rock Solid, Coverage, On Its Own) or History (What
     Changed, Change Notices, Failures, Relay Requests, filtered to that kind). */
  var SAFE = ['Security', 'To Rock Solid', 'Coverage', 'What Changed', 'On Its Own', 'Change Notices', 'Failures', 'Relay Requests'];
  var OLD = { 'security': ['safety', 'score'], 'to rock solid': ['safety', 'todo'], 'coverage': ['safety', 'score'], 'depends on jonna': ['safety', 'score'],
    'on its own': ['safety', 'auto'], 'what changed': ['history', 'chg'], 'change notices': ['history', 'cn'], 'failures': ['history', 'fail'], 'relay requests': ['history', 'rr'], 'team changes': ['history', 'team'], 'vanessa and perry': ['history', 'team'] };
  var lastMap = 'map', lastSys = '', SEL = null;
  function $(id){ return document.getElementById(id); }
  function el(tag, cls, text){ var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function rec(){ return lastData && lastData.docs && lastData.docs.current; }
  function topOf(k){ return String(k || '').split('/')[0]; }
  function covName(){ var c = rec(); return (c && c.keyperson && c.keyperson.nav) || 'Coverage'; }
  function sysList(){ var c = rec(); return (c && Array.isArray(c.systems)) ? c.systems : []; }
  /* CN-199 (approved by Jonna, Dec 5, 2026): within each area, systems go from most to least important. Systems not
     named here (Marketing, kept as it is, and anything new) follow in the record's own order, after the named ones. */
  var RANK = ['MISMO Money', 'Member 360', 'IIF Planning HQ', 'MBA Accounting Desk', 'Membership Desk',
    'CMS and Assessors',
    'Initiative Hub', 'MMS', 'Meeting Trackers', 'Business Glossary', 'Leadership HQ', 'MISMO Link',
    'Sponsorship Portal', 'Prospectus', 'Summit HQ',
    'Team HQ', 'Contractor HQ', 'Scheduler', 'Huddle', 'Connected Systems'];
  function rankKey(n){ return String(n || '').toLowerCase().replace(/&/g, 'and').replace(/\s+/g, ' ').trim(); }
  var RANKI = {}; RANK.forEach(function(n, i){ RANKI[rankKey(n)] = i; });
  function byRank(L){ var all = sysList(), at = function(s){ var r = RANKI[rankKey(s.name)]; return r == null ? RANK.length + (all.indexOf(s) < 0 ? all.length : all.indexOf(s)) : r; };
    return L.slice().sort(function(a, b){ return at(a) - at(b); }); }
  /* every system in area order (the record's areas), each area most important first, then MBA, outside and Engine Room */
  function areaOrder(){ var o = {}, i = 0; groupsOf().forEach(function(g){ g[1].forEach(function(s){ if (o[s.id] == null) o[s.id] = i++; }); }); return o; }
  function sysBy(id){ return sysList().filter(function(s){ return s.id === id; })[0] || null; }
  function norm(k){
    var t = topOf(k);
    if (t === 'map') return k === 'map/focus' || k === 'map/flows' ? k : 'map';
    if (t === 'work' || t === 'today' || t === 'safety' || t === 'relay' || t === 'storage' || t === 'usage' || t === 'history') return t;
    if (t === 'help') return k === 'help/who' ? 'help/who' : 'help';
    if (t === 'systems') { var id = k.slice(8); if (!sysBy(id)) id = (SEL && sysBy(SEL) ? SEL : '') || (sysBy(lastSys) ? lastSys : '') || ((sysList().filter(function(s){ return s.zone === 'apps'; })[0] || sysList()[0] || {}).id || ''); return id ? 'systems/' + id : 'systems'; }
    return 'map';
  }
  /* CN-196 (Dec 5, 2026): the Map (Full Map) is the opening page, so it is the address with no #section */
  /* CN-212 (Dec 5, 2026): Today is called At a Glance; its key stays 'today' inside the page, its address is #at-a-glance */
  function hashOf(k){ return k === 'map' ? location.pathname : k === 'today' ? '#at-a-glance' : '#' + k.split('/').map(encodeURIComponent).join('/'); }
  /* the address on opening: the new keys, and every old #section address (CN-194: old links keep working) */
  function fromHash(){
    var h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { h = location.hash.slice(1); }
    var l = h.toLowerCase();
    if (!h || l === 'overview') return { k: 'map' };
    if (l === 'at-a-glance' || l === 'at a glance' || l === 'today') return { k: 'today' };   /* CN-212: #today is the old link */
    if (l === 'help') return { k: 'help' };
    if (l === 'who' || l === 'help/who') return { k: 'help/who' };
    if (l === 'follow the work' || l === 'work' || l === 'how work moves') return { k: 'work' };
    if (l === 'map' || l === 'system map' || l === 'map/full') return { k: 'map' };
    if (l === 'map/focus' || l === 'map/flows') return { k: l };
    if (l === 'systems' || l.indexOf('systems/') === 0) return { k: 'systems' + h.slice(7) };
    if (l === 'safety' || l === 'safety and history' || l === 'readiness scorecard') return { k: 'safety' };
    if (l === 'history') return { k: 'history' };
    if (l === 'storage' || l === 'storage watch') return { k: 'storage' };   /* Jonna, Dec 7, 2026 */
    if (l === 'usage' || l === 'claude usage' || l === 'claude-usage' || l === 'claude api usage' || l === 'claude-api-usage') return { k: 'usage' };   /* CN-419, Dec 8, 2026 */
    if (l === 'relay' || l === 'relay and aws' || l === 'aws' || l === 'relay-and-aws') return { k: 'relay' };   /* its own page (Jonna, Dec 6, 2026) */
    if (l.indexOf('safety/') === 0) l = l.slice(7);
    var o = OLD[l] || (l === covName().toLowerCase() ? OLD.coverage : null);
    if (o) return { k: o[0], at: o[1] };
    return { k: 'map' };
  }
  function mark(){ var t = topOf(page); [].forEach.call(nav.querySelectorAll('button[data-hq]'), function(b){ if (b.dataset.hq === t) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); }
  function show(k, keepScroll){
    k = norm(k); var was = page; page = k; var t = topOf(k);
    if (t === 'map') lastMap = k; if (t === 'systems' && k.length > 8) { lastSys = k.slice(8); SEL = lastSys; }
    mark(); if (!xr.hidden) closeRail();
    /* CN-200: the Map's three views all sit under the hero, so the drawing shows on every Map view (only the hero on Focus) */
    var focus = k === 'map/focus' || k === 'map/flows', draw = t === 'map' || t === 'work';
    $('v-today').hidden = t !== 'today'; $('v-sys').hidden = t !== 'systems'; $('v-draw').hidden = !draw;
    $('v-safe').hidden = t !== 'safety'; $('v-relay').hidden = t !== 'relay'; $('v-store').hidden = t !== 'storage'; $('v-usage').hidden = t !== 'usage'; $('v-hist').hidden = t !== 'history'; hd.hidden = t !== 'help'; if (t === 'help') helpPaint(k === 'help/who' ? 'who' : 'help'); else lastNonHelp = k;
    mapbar.hidden = t !== 'map'; wrap.hidden = !draw; $('v-focus').hidden = !focus;
    [].forEach.call(mapbar.querySelectorAll('button'), function(b){ b.setAttribute('aria-pressed', String(b.dataset.mv === k)); });
    if (t === 'history' || t === 'relay') rrGo();
    if (drawn) { if (t === 'today') paintToday(); if (t === 'systems') paintSys(); if (t === 'safety') paintSafe(); if (t === 'relay') paintRelay(); if (t === 'storage') paintStore(); if (t === 'usage') paintUsage(); if (t === 'history') paintHist();
      if (draw) { apply(); requestAnimationFrame(heroFix); } if (focus) FOCUS.open(k === 'map/flows' ? 'flow' : 'map'); }
    try { history.replaceState(null, '', hashOf(k)); } catch (e) {}
    if (!keepScroll && was !== k) window.scrollTo(0, 0);
    if (window.matchMedia('(max-width:900px)').matches && window.__rail) window.__rail.hide();
    if (window.MismoBack && MismoBack.check) MismoBack.check();
  }
  /* the headline's moving background is a canvas Team HQ's drawing sizes once, when it is drawn. Drawn while another
     section was showing (a refresh every minute), it came out 1 pixel square and stretched into a pale fog over the
     headline when the Map came back (Jonna, Dec 5, 2026). Redraw once it can be measured. */
  function heroFix(){ var cv = wrap.querySelector('.cs-hero canvas'); if (!cv || wrap.hidden) return;
    if (cv.clientWidth > 2 && cv.width < 2 && window.__hqSystems && window.__hqSystems.redraw) { window.__hqSystems.redraw(); placeBar(); } }
  function apply(){
    var t = topOf(page), cls = t === 'work' ? 'm-work' : page === 'map' ? 'm-map' : 'm-focus';
    if (wrap.className !== cls) wrap.className = cls;
    var tab = t === 'work' ? 'Follow the Work' : null;
    if (tab) { var b = wrap.querySelector('.cs-nav button[data-tab="' + tab.replace(/"/g, '') + '"]'); if (b && b.getAttribute('aria-selected') !== 'true') {
      /* Team HQ's tab scrolls itself into view; here the headline numbers and tabs stay in sight, so keep the scroll */
      var y = window.scrollY; b.click(); requestAnimationFrame(function(){ requestAnimationFrame(function(){ window.scrollTo(0, y); }); }); } }
    if (page === 'map') syncFull();
    placeBar();
  }
  /* CN-200: the view switch sits right under the hero, inside Team HQ's drawing; put back after every redraw */
  var mapbar = $('mapbar');
  function placeBar(){ var hero = wrap.querySelector('.cs > .cs-hero'); if (hero && hero.nextSibling !== mapbar) hero.parentNode.insertBefore(mapbar, hero.nextSibling); }

  /* ---------- Full Map: the pick carries between the three map views ---------- */
  function teamSel(){
    var p = wrap.querySelector('.cs-panel'); if (!p || p.classList.contains('is-intro') || (p.parentNode && p.parentNode.classList.contains('solo'))) return null;
    var h3 = p.querySelector('.cs-ph h3'), n = h3 && h3.textContent.trim(); if (!n) return undefined;
    var s = sysList().filter(function(x){ return x.name === n; })[0]; return s ? s.id : undefined;
  }
  function node(id){ var s = sysBy(id); if (!s) return null; return [].filter.call(wrap.querySelectorAll('.cs-n[aria-label]'), function(n){ return n.getAttribute('aria-label').indexOf(s.name + ',') === 0; })[0] || null; }
  function syncFull(){
    var t = teamSel();
    if (SEL && t !== SEL) { var n = node(SEL); if (n) n.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
    else if (!SEL && t) press('.cs-panel .cs-ph > button.x');
  }

  /* ---------- CN-200 (approved by Jonna, Dec 5, 2026): Safety and History, each its own page ----------
     "safety and history needs to be better not just moved". SAFETY: the Readiness Scorecard (one row per MISMO system,
     in Jonna's order, one column per safety item, each cell green, amber or red, from To Rock Solid, Security and
     Coverage), What Needs Doing (open items by who does them, 10 a page) and What Runs on Its Own. HISTORY: one timeline,
     newest first, of What Changed, Change Notices, Failures and Relay Requests, with filters and one search. Every item
     opens in the right rail (#xrail) with its full detail. Same record, same reads: Relay Requests are read when History
     is first opened (CN-188), shared with Team HQ's drawing through rrList(). */
  var SC_COLS = [
    { k: 'roles', n: 'Separate Sign-In Roles', s: 'Sign-In Roles', re: /\broles?\b|separate sign-?in/i, about: 'Everyone signs in as themselves and sees only what their role allows.' },
    { k: 'csp', n: 'Page Safety List', s: 'Safety List', re: /safety list|content-security/i, about: 'A list in the page of the only places it may load from or talk to, so a bad link or script can’t reach anything else.' },
    { k: 'gate', n: 'Publishes Only After Checks Pass', s: 'Checks Before Live', re: /publish(es)? only after|checks pass|automatic publishing|\bpublishing\b/i, about: 'A new version goes live only after its automatic checks pass, and it can be rolled back.' },
    { k: 'tests', n: 'Automatic Tests', s: 'Automatic Tests', re: /\btests?\b/i, not: /accessib/i, net: 'tests', about: 'GitHub checks its pages and buttons on every change.' },
    { k: 'guide', n: 'Guide', s: 'Guide', re: /\bguide\b/i, net: 'guide', about: 'A how-it-works guide (README or DEVELOPING) so a new person or Claude can pick up the work safely.' },
    { k: 'log', n: 'Change Log', s: 'Change Log', re: /change ?log/i, about: 'A change log of what changed and when.' },
    { k: 'a11y', n: 'Accessibility Scan', s: 'Accessibility Scan', re: /accessib/i, about: 'Its browser tests scan the pages for accessibility problems on every change.' },
    { k: 'copy', n: 'Copy Outside GitHub', s: 'Copy Outside GitHub', re: /outside github|nightly copy|back ?up of/i, about: 'A copy of its data kept outside GitHub, so it can be brought back even if GitHub fails.' },
    { k: 'keys', n: 'Keys Valid Until', s: 'Keys Valid Until', about: 'The date its first key runs out (from To Rock Solid’s renewals). Amber within 60 days, red once it has passed.' },
    { k: 'cover', n: 'Who Can Step In', s: 'Who Can Step In', about: 'Someone besides the one person it leans on can step in (from Coverage).' }];
  var WORD = { green: 'In Place', amber: 'In Progress', red: 'Missing' }, PTS = { green: 1, amber: 0.5, red: 0 };
  var WAITW = { you: 'Waiting on You', it: 'Waiting on MBA IT', part: 'Partly In Place' };
  function cellWord(c, x){ return c.k === 'keys' ? x.txt : (x.lv === 'amber' && WAITW[x.wait]) || WORD[x.lv]; }
  function cellKind(x){ return x.lv !== 'amber' ? x.lv : x.wait === 'part' ? 'part' : x.wait ? 'wait' : 'amber'; }
  function fmtD(d){ return d ? MON[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear() : ''; }
  function todosOf(id){ var out = []; ((rec() || {}).todos || []).forEach(function(g){ if (g && g.sys === id) (g.items || []).forEach(function(it){ if (it) out.push(it); }); }); return out; }
  /* CN-208 (approved by Jonna, Dec 5, 2026): an item the Safety Worker has started is In Progress (Safety Worker, CN-xxx).
     Started means an open Change Notice (not Done or Not Needed) whose From is Safety Worker names the item's id, as the
     Safety Worker writes it in What Changed ("id, title") and What to Do ("(id)"). Kept per copy of the record. */
  var SWC = { cur: null, map: {} }, SWS = {};
  function swMap(){
    var cur = rec() || {}; if (SWC.cur === cur) return SWC.map; var M = {}, ids = [];
    (cur.todos || []).forEach(function(g){ ((g && g.items) || []).forEach(function(it){ if (it && it.id) ids.push(String(it.id)); }); });
    (Array.isArray(cur.notices) ? cur.notices : []).forEach(function(x){
      if (!x || !x.n || !/^safety worker/i.test(String(x.from || '')) || /^(done|not needed)/i.test(String(x.status || '').trim())) return;
      var t = ' ' + String(x.what || '') + ' ' + String(x.todo || '') + ' ';
      ids.forEach(function(id){ if (M[id]) return; var at = t.indexOf(id);
        while (at >= 0) { if (!/[\w-]/.test(t.charAt(at - 1)) && !/[\w-]/.test(t.charAt(at + id.length))) { M[id] = x.n; SWS[x.n] = String(x.status || '').trim(); return; } at = t.indexOf(id, at + 1); } }); });
    SWC = { cur: cur, map: M }; return M;
  }
  function swOf(it){ return it && it.id && !it.done ? swMap()[it.id] || '' : ''; }
  function swWord(it){ var n = swOf(it); if (n) swMap(); return !n ? '' : /^needs jonna/i.test(SWS[n] || '') ? 'Waiting on You (Safety Worker, ' + n + ')' : 'In Progress (Safety Worker, ' + n + ')'; }
  function moving(it){ return !!swOf(it) || /in progress|started|underway|partly|short today|in relay request|being (built|written|added|set up)/i.test((it.t || '') + ' ' + (it.d || '') + ' ' + (it.status || '')); }
  function colItems(c, L){ return L.filter(function(it){ var t = it.t || ''; return (c.net && it.net === c.net) || (c.re && c.re.test(t) && !(c.not && c.not.test(t))); }); }
  function fromItems(M, none){
    var open = M.filter(function(it){ return !it.done; });
    if (!M.length) return { lv: 'green', why: none || 'Nothing about it is open on To Rock Solid, so it counts as in place.' };
    if (!open.length) return { lv: 'green', why: 'Done on To Rock Solid.' };
    var sw = open.filter(swOf)[0];
    /* Say who it waits on, so In Progress means someone is working on it (Jonna, Dec 6, 2026: "i don't think what is
       working now aligns with what shows in progress in the readiness scorecard"). */
    if (sw) { var st = SWS[swOf(sw)] || '';
      if (/^needs jonna/i.test(st)) return { lv: 'amber', wait: 'you', why: 'The Safety Worker did its part (' + swOf(sw) + '). It waits on you: ' + st.replace(/^needs jonna\s*:?\s*/i, '') };
      return { lv: 'amber', why: 'Open on To Rock Solid: ' + swWord(sw) + '.' }; }
    var mv = open.filter(moving);
    if (mv.length && mv.every(function(it){ return /in relay request/i.test((it.t || '') + ' ' + (it.d || '') + ' ' + (it.status || '')); }))
      return { lv: 'amber', wait: 'it', why: 'Open on To Rock Solid, and in a relay request with MBA IT.' };
    return mv.length ? { lv: 'amber', why: 'Open on To Rock Solid, and under way.' } : { lv: 'red', why: 'Open on To Rock Solid, not started yet.' };
  }
  /* one cell: { lv, txt, why, items } */
  function cell(s, c){
    var cur = rec() || {}, L = todosOf(s.id), r, M = [];
    if (c.k === 'keys') {
      M = L.filter(function(it){ return /\brenew/i.test(it.t || '') && /\b(keys?|token)\b/i.test(it.t || ''); });
      var open = M.filter(function(it){ return !it.done; }), first = null, undated = false;
      open.forEach(function(it){ var d = dueOf(it); if (!d) undated = true; else if (!first || d < first) first = d; });
      if (!open.length) return { lv: 'green', txt: 'None Due', why: 'No key renewal is open on To Rock Solid for it.', items: M };
      if (!first) return { lv: 'amber', txt: 'Renew', why: 'A key renewal is open on To Rock Solid without a date.', items: M };
      var days = (first - new Date()) / 864e5;
      return { lv: days < 0 ? 'red' : days <= 60 ? 'amber' : 'green', txt: fmtD(first), items: M,
        why: days < 0 ? 'Its first key ran out on ' + fmtD(first) + '.' : 'Its first key is valid until ' + fmtD(first) + (days <= 60 ? ', within 60 days.' : '.') + (undated ? ' One more renewal has no date.' : '') };
    }
    if (c.k === 'cover') {
      var cov = coverFor(s.id), lean = cov.filter(function(x){ return x.items.some(function(i){ return i.k === 'acct' || i.k === 'hands'; }); });
      var helped = cov.some(function(x){ return x.items.some(function(i){ return i.k === 'cover'; }); }) || cov.length > 1;
      if (!lean.length) return { lv: 'green', txt: WORD.green, why: 'Coverage doesn’t list it as leaning on one person.', cov: cov };
      if (helped) return { lv: 'green', txt: WORD.green, why: 'It leans on ' + lean.map(function(x){ return x.p.name; }).join(' and ') + ', and someone else can step in.', cov: cov };
      var g = cell(s, SC_COLS[4]).lv === 'green';
      return { lv: g ? 'amber' : 'red', wait: g ? 'part' : '', txt: WORD[g ? 'amber' : 'red'], cov: cov,
        why: 'It leans on ' + lean[0].p.name + ' and Coverage names nobody to step in. ' + (g ? 'Its guide lets someone pick up the work.' : 'It has no full guide yet either.') };
    }
    M = colItems(c, L);
    if (c.k === 'copy' && !M.length) { /* one item for every system, kept on GitHub's or the relay's list */
      ((cur.todos) || []).forEach(function(g){ if (g && (g.sys === 'github' || g.sys === 'relay')) colItems(c, g.items || []).forEach(function(it){ M.push(it); }); });
      r = fromItems(M, 'Nothing about it is open on To Rock Solid.'); if (M.length && r.lv !== 'green') r.why = 'One item for every system: ' + r.why.charAt(0).toLowerCase() + r.why.slice(1);
    } else r = fromItems(M);
    if (c.k === 'roles') { var pr = (cur.protection || []).filter(function(x){ return x && /separate roles|sign-in/i.test(x.title || ''); })[0];
      if (pr && !/in place/i.test(pr.status || '') && r.lv === 'green') r = { lv: 'amber', why: 'Security: ' + pr.title + ' is ' + String(pr.status || 'not in place').toLowerCase() + '.' };
      if (pr) M = M.concat([{ t: pr.title, d: pr.detail, kind: 'Security', done: /in place/i.test(pr.status || ''), src: 'Security: ' + (pr.status || '') }]); }
    r.txt = WORD[r.lv]; if (r.lv !== 'amber') delete r.wait; r.items = M; return r;
  }
  function rows(){ var out = []; groupsOf().forEach(function(g){ var L = g[1].filter(function(s){ return s.zone === 'apps'; }); if (L.length) out.push([g[0], L]); }); return out; }
  function score(){
    var R = [], tot = 0, n = 0, cnt = { green: 0, amber: 0, red: 0, wait: 0, part: 0 }, soon = 0;
    rows().forEach(function(g){ var G = { area: g[0], L: [] }; R.push(G);
      g[1].forEach(function(s){ var C = SC_COLS.map(function(c){ var x = cell(s, c); cnt[c.k === 'keys' ? x.lv : cellKind(x)]++; if (c.k === 'keys' && x.lv !== 'green' && x.txt !== 'None Due') soon++; return x; });
        var p = Math.round(C.reduce(function(a, x){ return a + PTS[x.lv]; }, 0) / C.length * 100); tot += p; n++; G.L.push({ s: s, C: C, p: p }); }); });
    return { R: R, all: n ? Math.round(tot / n) : 0, cnt: cnt, soon: soon, n: n };
  }

  /* ---------- the right rail: one item's full detail ---------- */
  var xr = $('xrail'), xs = $('xscrim'), xrFrom = null, scSel = '';
  function linked(tag, text){ var e = el(tag), t = String(text || ''), re = /https?:\/\/[^\s)<>"”]+/g, at = 0, m;
    while ((m = re.exec(t))) { var u = m[0].replace(/[.,;:]+$/, ''); e.append(t.slice(at, m.index)); var a = el('a', null, u); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; e.appendChild(a); at = m.index + u.length; re.lastIndex = at; }
    e.append(t.slice(at)); return e; }
  /* ---------- expanding a right rail (History's and Safety's details, a Full Map system, the Focus Map) ---------- */
  var RW_K = 'cs.railWide';
  function rwLeft(){ var r = $('rail'); var x = r ? r.getBoundingClientRect().right : 0; document.documentElement.style.setProperty('--xr-left', Math.max(0, Math.round(x)) + 'px'); }
  function rwPaint(){ var on = document.documentElement.classList.contains('rail-wide');
    [].forEach.call(document.querySelectorAll('.rw-btn'), function(b){ b.setAttribute('aria-pressed', String(on)); b.title = on ? 'Shrink' : 'Expand'; b.setAttribute('aria-label', on ? 'Shrink the panel' : 'Expand the panel'); }); }
  function rwSet(on){ document.documentElement.classList.toggle('rail-wide', on); try { localStorage.setItem(RW_K, on ? '1' : '0'); } catch (e) {} rwLeft(); rwPaint(); window.dispatchEvent(new Event('resize')); }
  function rwBtn(cls){ var b = document.createElement('button'); b.type = 'button'; b.className = 'rw-btn' + (cls ? ' ' + cls : '');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" class="i-exp"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg><svg viewBox="0 0 24 24" aria-hidden="true" class="i-shr"><path d="M20 10h-6V4M4 14h6v6M14 10l7-7M10 14l-7 7"/></svg>';
    b.addEventListener('click', function(e){ e.stopPropagation(); rwSet(!document.documentElement.classList.contains('rail-wide')); }); setTimeout(rwPaint, 0); return b; }
  (function(){ var on = false; try { on = localStorage.getItem(RW_K) === '1'; } catch (e) {} document.documentElement.classList.toggle('rail-wide', on);
    var slot = $('xr-wide'); if (slot) slot.replaceWith(rwBtn()); rwLeft(); window.addEventListener('resize', rwLeft);
    var rl = $('rail'); if (rl && 'ResizeObserver' in window) new ResizeObserver(rwLeft).observe(rl); })();
  function rwPanel(){ var ph = wrap.querySelector('.cs-panel:not(.is-intro) .cs-ph'); if (!ph || ph.querySelector('.rw-btn')) return; var x = ph.querySelector('button.x'); var b = rwBtn(); if (x) ph.insertBefore(b, x); else ph.appendChild(b); }
  function openRail(kicker, title, fill){
    $('xr-k').textContent = kicker; $('xr-h').textContent = title; var b = $('xr-b'); b.textContent = ''; b.scrollTop = 0;
    var sec = function(h, v){ if (v == null || v === '' || v === 'None' && h !== 'If It Has to Be Undone') return; b.appendChild(el('h4', null, h)); b.appendChild(v instanceof Node ? v : linked('p', v)); };
    fill(b, sec);
    if (xr.hidden) { xrFrom = document.activeElement; xr.hidden = false; xs.hidden = false; document.documentElement.classList.add('xr-on'); }
    try { $('xr-x').focus({ preventScroll: true }); } catch (e) {}
    if (window.MismoBack && MismoBack.check) MismoBack.check();
  }
  function closeRail(){ if (xr.hidden) return; xr.hidden = true; xs.hidden = true; document.documentElement.classList.remove('xr-on'); scSel = '';
    [].forEach.call(document.querySelectorAll('.sc-c[aria-pressed="true"]'), function(c){ c.setAttribute('aria-pressed', 'false'); });
    try { if (xrFrom && xrFrom.focus && document.body.contains(xrFrom)) xrFrom.focus({ preventScroll: true }); } catch (e) {}
    if (window.MismoBack && MismoBack.check) MismoBack.check(); }
  $('xr-x').addEventListener('click', closeRail); xs.addEventListener('click', closeRail);
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && !xr.hidden) { e.stopPropagation(); closeRail(); } }, true);
  function meta(b, parts){ var m = el('div', 'xr-meta'); parts.forEach(function(x){ if (!x) return; if (x instanceof Node) m.appendChild(x); else m.appendChild(el('span', null, x)); }); if (m.children.length) b.appendChild(m); }
  function stl(lv, t){ var e = el('span', 'xr-st'); e.appendChild(el('i', lv)); e.append(t); return e; }
  function acts(b, L){ var w = el('div', 'xr-acts'); L.forEach(function(a){ if (!a) return; var x = el(a.href ? 'a' : 'button', 'cs2-btn' + (a.pri ? ' pri' : ''), a.t); if (a.href) { x.href = a.href; x.target = '_blank'; x.rel = 'noopener noreferrer'; } else { x.type = 'button'; x.addEventListener('click', a.go); } w.appendChild(x); }); if (w.children.length) b.appendChild(w); }
  function sysName(id){ var s = sysBy(id); return s ? s.name : ''; }
  function sysActs(id){ return sysBy(id) ? [{ t: 'Open the System Page', go: function(){ show('systems/' + id); } }, { t: 'Show on the Focus Map', go: function(){ SEL = id; show('map/focus'); } }] : []; }
  /* who does a Claude item: the Safety Worker does them on Friday and Saturday nights in Jonna's systems, Security first, then the safety nets
     (Jonna, Dec 5, 2026: "isn't the safety worker doing it"); Perry's systems, the website and the engine room keep their
     own Claude (tools/safety-worker.mjs in GitMISMO/mismo-connections, SKIP_SYS and NEVER) */
  var SW_SKIP = { relay: 1, github: 1, aws: 1, watcher: 1, notices: 1, robots: 1, flows: 1, web: 1 };
  function claudeWho(id){ var x = sysBy(id), own = (x && x.owner) || 'Jonna';
    if (!SW_SKIP[id] && /jonna/i.test(own)) return 'Safety Worker';
    return /perry/i.test(own) ? 'Perry’s Claude' : (sysName(id) || 'Its') + '’s Claude'; }
  function whoWord(it, id){ return it.who === 'You' ? 'Jonna' : it.who === 'claude' ? claudeWho(id) : it.who || ''; }
  function openCell(s, c, x){
    scSel = s.id + '|' + c.k;
    [].forEach.call(document.querySelectorAll('.sc-c'), function(e){ e.setAttribute('aria-pressed', String(e.dataset.k === scSel)); });
    openRail(s.name, c.n, function(b, sec){
      meta(b, [stl(x.lv, cellWord(c, x))]);
      sec('What It Means', c.about); sec('What the Record Says', x.why);
      (x.items || []).forEach(function(it){ var w = el('div', 'sy-p'); var t = el('div', 'tt'); t.appendChild(el('b', null, it.t || ''));
        t.appendChild(el('span', 'cs2-tag' + (it.who === 'You' ? ' you' : swOf(it) ? ' sw' : ''), it.done ? 'Done' : swWord(it) || 'Open')); w.appendChild(t);
        var sm = [whoWord(it, s.id), it.kind, dueOf(it) ? 'due ' + fmtD(dueOf(it)) : ''].filter(Boolean).join(' · '); if (sm) w.appendChild(el('small', null, sm));
        if (it.d) w.appendChild(linked('p', it.d)); if (it.doneNote) w.appendChild(el('p', 'sy-note', 'Done: ' + it.doneNote)); if (it.src) w.appendChild(el('p', 'sy-note', 'From ' + it.src)); b.appendChild(w); });
      (x.cov || []).forEach(function(cv){ var w = el('div', 'sy-cov'); w.appendChild(el('b', null, cv.p.name)); if (cv.p.role) w.appendChild(el('small', null, ' ' + cv.p.role));
        var ul = el('ul'); cv.items.forEach(function(i){ var li = el('li'); li.appendChild(el('span', 'cs2-tag', { acct: 'On their account', hands: 'Done by hand', cover: 'Can step in' }[i.k] || i.k)); li.append(' ' + (i.t || '')); ul.appendChild(li); }); w.appendChild(ul);
        if (cv.p.backup) w.appendChild(el('p', 'sy-note', 'Backup: ' + cv.p.backup)); b.appendChild(w); });
      acts(b, sysActs(s.id)); });
  }
  function openTodo(it, id){
    openRail('To Rock Solid' + (sysName(id) ? ' · ' + sysName(id) : ''), it.t || '', function(b, sec){
      var d = dueOf(it); meta(b, [el('span', 'cs2-tag' + (it.who === 'You' ? ' you' : ''), whoWord(it, id) || 'Anyone'), it.kind, d ? 'Due ' + fmtD(d) : '', it.done ? 'Done' : swOf(it) ? el('span', 'cs2-tag sw', swWord(it)) : 'Open']);
      sec('What to Do', it.d); sec('Done', it.doneNote); sec('Where It Came From', it.src); acts(b, sysActs(id)); });
  }
  function openSetting(SET){
    openRail('Needs You · GitHub Setting', 'Turn On Checks Before Publishing', function(b, sec){
      meta(b, [el('span', 'cs2-tag you', 'Jonna'), SET.length + (SET.length === 1 ? ' repository' : ' repositories'), 'Needs a GitMISMO admin signed in']);
      sec('What to Do', 'In each repository below: Settings › Pages › Source, change “Deploy from a branch” to “GitHub Actions”. After that, each one publishes only once its checks pass. Each system’s own part is already done and live; until the switch, each site keeps publishing as it does today.');
      var u = el('ul', 'gs-list');
      SET.forEach(function(e){ var li = el('li'); li.appendChild(el('b', null, e.name));
        li.append(' · ' + (e.repo ? 'GitMISMO/' + e.repo : 'its repository') + (e.cn.length ? ' (' + e.cn.join(', ') + ')' : ''));
        if (e.pr) { li.append(' · then merge its waiting change '); var a = el('a', null, 'pull request ' + e.pr.split('/').pop()); a.href = e.pr; a.target = '_blank'; a.rel = 'noopener noreferrer'; li.appendChild(a); }
        u.appendChild(li); });
      b.appendChild(el('h4', null, 'The Repositories')); b.appendChild(u); });
  }
  function openReq(it){
    openRail('Relay and AWS Requests · Jonna', it.t || '', function(b, sec){
      meta(b, [el('span', 'cs2-tag you', 'Jonna'), (it.area === 'aws' ? 'AWS' : it.area === 'm365' ? 'Microsoft 365' : 'Save relay'), it.on ? 'Since ' + longDate(it.on) : '']);
      sec('Details', it.d); acts(b, sysActs(it.sys)); });
  }
  /* a notice that's waiting says In Progress only while Working Now shows a system on it (Jonna, Dec 6, 2026: "is the change
     notice being worked on or no?"); otherwise Waiting to Start */
  function liveNs(){ var LV = lastData && lastData.docs && lastData.docs.live, S = {};
    if (LV && LV.at && LV.running && Date.now() - Date.parse(LV.at) < 45 * 60e3) (LV.working || []).forEach(function(w){ (w.notices || []).forEach(function(nn){ if (nn && nn.n) S[nn.n] = 1; }); });
    return S; }
  function nWord(x){ var k = nStat(x); return k === 'done' ? 'Done' : k === 'nn' ? 'Not Needed' : k === 'jonna' ? 'Needs Jonna' : /^waiting on relay/i.test(x.status || '') ? 'Waiting on Relay' : /^on hold/i.test(x.status || '') ? 'On Hold' : liveNs()[x.n] ? 'In Progress' : ugIsHeld(x) ? 'Waits for Tomorrow (Daily Ceiling)' : 'Waiting to Start'; }
  function openNotice(x){
    openRail('Change Notice · Posted ' + (x.posted || ''), x.n + (x.for ? ' · For ' + x.for : ''), function(b, sec){
      meta(b, [el('span', 'cs2-tag' + (nStat(x) === 'jonna' ? ' you' : ''), nWord(x)), x.from ? 'From ' + x.from : '']);
      sec('What Changed', x.what); sec('What to Do', x.todo); sec('Status', x.status);
      var id = sysOfName(x.for); acts(b, id ? [{ t: 'Open ' + sysName(id), go: function(){ show('systems/' + id); } }] : []); });
  }
  function openFail(f){
    var id = failSys(f);
    if (isRem(f)) { openRail('Reminder · ' + (sysName(id) || f.system || ''), f.workflow || 'A reminder', function(b, sec){
      meta(b, [el('span', 'cs2-tag' + (/needs jonna/i.test(f.outcome || '') ? ' you' : ''), /needs jonna/i.test(f.outcome || '') ? 'Waiting on You' : 'Done'), 'Since ' + when(f.failed || f.at)]);
      sec('Reminder', md(f.cause)); sec('What to Do', md(f.forJonna).trim());
      acts(b, [f.link ? { t: 'Open the Needs You Issue ↗', href: f.link, pri: true } : null].concat(id ? [{ t: 'Open ' + sysName(id), go: function(){ show('systems/' + id); } }] : [])); }); return; }
    openRail('Failure · ' + (sysName(id) || f.system || ''), f.workflow || f.wf || 'A job', function(b, sec){
      meta(b, [el('span', 'cs2-tag' + (/needs jonna/i.test(f.outcome || '') ? ' you' : ''), f.outcome || 'Looked into'), 'Failed ' + when(f.failed || f.at), f.at && f.failed && f.at !== f.failed ? 'Looked into ' + when(f.at) : '', f.times > 1 ? f.times + ' times' : '']);
      sec('What Went Wrong', f.cause); sec('What Was Done', f.done); sec('For Jonna', String(f.forJonna || '').trim());
      acts(b, [f.link ? { t: 'Open the Needs You Issue ↗', href: f.link, pri: true } : null, f.url ? { t: 'Open What Failed ↗', href: f.url } : null].concat(id ? [{ t: 'Open ' + sysName(id), go: function(){ show('systems/' + id); } }] : [])); });
  }
  function openChange(p){
    openRail('What Changed · ' + (p.on ? longDate(p.on) : ''), p.t || '', function(b, sec){ meta(b, [sysName(p.sys)]); sec('Where It Came From', p.src); acts(b, sysActs(p.sys)); });
  }
  function openProt(x){
    openRail('Security · Across Every System', x.title || '', function(b, sec){ var lv = /in place/i.test(x.status || '') ? 'green' : /progress/i.test(x.status || '') ? 'amber' : 'red';
      meta(b, [stl(lv, x.status || ''), sysName(x.sys)]); sec('What It Means', x.detail); acts(b, sysActs(x.sys)); });
  }
  function rrName(x){ return x.label || (x.request != null && /^\d+$/.test(String(x.request)) ? 'Request ' + x.request : String(x.request || x.id || 'Request')); }
  function rrWord(x){ var s = String(x.status || ''); return x.notSent ? 'Not Sent' : /replaced/i.test(s) ? 'Replaced' : x.deployed && x.deployed !== 'None' ? 'Deployed' : /with mba it|sent to mba it/i.test(s) ? 'With MBA IT' : /ready to send/i.test(s) ? 'Ready to Send' : 'Waiting'; }
  function openRelay(x){
    openRail('Relay Request · ' + (x.date || ''), rrName(x) + (x.title ? ': ' + x.title : ''), function(b, sec){
      meta(b, [el('span', 'cs2-tag', rrWord(x)), x.requestedBy ? 'Requested by ' + x.requestedBy : '']);
      sec('Status', x.status);
      if (!x.notSent) {
        sec('What It Is', x.intro);
        var st = Array.isArray(x.steps) ? x.steps.map(function(z){ return z && (z.heading || z.title) || ''; }).filter(Boolean) : [];
        if (st.length) { var ol = el('ol'); st.forEach(function(t){ ol.appendChild(el('li', null, t)); }); sec('The Steps for MBA IT', ol); }
        sec('What It Makes Possible', x.enables); sec('What It Can Reach', x.reaches); sec('Asks For', x.requests);
        if (x.code) sec('Code', 'Commit ' + x.code + (x.function ? ', for ' + x.function : ''));
        var rb = x.rollback; sec('If It Has to Be Undone', !rb || rb === 'None' ? 'None' : typeof rb === 'object' ? (rb.request != null ? (/^\d+$/.test(String(rb.request)) ? 'Request ' + rb.request : rb.request) : '') + (rb.commit ? ' (code ' + rb.commit + ')' : '') : String(rb));
        if (x.file) { var w = el('div', 'xr-acts'), dl = el('button', 'cs2-btn pri', 'Download the Word Document'); dl.type = 'button';
          dl.addEventListener('click', function(){ dl.disabled = true; var was = dl.dataset.label || (dl.dataset.label = dl.textContent); dl.textContent = 'Getting It…';
            window.__S.readBytes('data/relay-requests/' + x.file).then(function(bytes){ var url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
              var a = document.createElement('a'); a.href = url; a.download = x.file; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(url); }, 4000); dl.textContent = was; },
              function(e){ if (window.console) console.warn(e); dl.textContent = 'It Didn’t Download. Try Again'; }).then(function(){ dl.disabled = false; }); });
          var vw = el('button', 'cs2-btn', 'View the Word Document'); vw.type = 'button'; vw.addEventListener('click', function(){ rrView(x); });
          w.appendChild(vw); w.appendChild(dl); w.appendChild(el('small', 'sy-note', ' ' + x.file)); b.appendChild(w); } }
      acts(b, sysActs('relay')); });
  }
  function openJob(j, cad){
    var F = jobFails(j);
    openRail('What Runs on Its Own · ' + cad, j.name || '', function(b, sec){ var st = jobState(j, F);
      meta(b, [stl(st.lv, st.txt), sysName(j.sys)]); sec('What It Does', j.detail); sec('When It Runs', cad);
      if (j.lastRun) sec('Last Ran', when(j.lastRun));
      if (F.length) { b.appendChild(el('h4', null, 'In the Failure Watcher’s Log')); F.slice(0, 6).forEach(function(f){ var r = el('button', 'sy-row'); r.type = 'button'; var t = el('div', 'tt'); t.appendChild(el('b', null, f.workflow || 'A run')); t.appendChild(el('span', 'cs2-tag', f.outcome || '')); r.appendChild(t); r.appendChild(el('small', null, when(f.failed || f.at))); r.addEventListener('click', function(){ openFail(f); }); b.appendChild(r); }); }
      else sec('In the Failure Watcher’s Log', 'No failures of it are in the log.');
      acts(b, sysActs(j.sys)); });
  }
  function sysOfName(n){ var s = sysList().filter(function(x){ return sameName(x.name, n); })[0]; return s ? s.id : null; }

  /* ---------- Safety ---------- */
  function openItems(){
    var cur = rec() || {}, L = [], later0 = 0;
    (cur.todos || []).forEach(function(g){ (g.items || []).forEach(function(it){ if (!it || it.done || !it.t) return; if (later(it)) { later0++; return; } L.push({ it: it, sys: g.sys }); }); });
    var rq = null;   /* relay and AWS requests have their own page now (Jonna, Dec 6, 2026) */
    ((rq && rq.items) || []).forEach(function(it){ if (!it || it.done || !it.t) return; if (it.later || later(it)) { later0++; return; } L.push({ it: Object.assign({ who: 'You', kind: it.area === 'aws' ? 'AWS Request' : 'Relay Request' }, it), sys: it.sys, req: true }); });
    var AO = areaOrder(), gk = function(x){ var w = x.it.who; return w === 'You' ? ['0', 'Jonna'] : w === 'claude' ? (claudeWho(x.sys) === 'Safety Worker' ? ['1', 'Safety Worker'] : ['1' + String(1000 + (AO[x.sys] != null ? AO[x.sys] : 999)), claudeWho(x.sys)]) : w === 'Perry' ? ['2', 'Perry'] : w === 'MBA IT' ? ['3', 'MBA IT'] : ['4' + w, w || 'Anyone']; };
    L.forEach(function(x, i){ var g = gk(x); x.g = g[0]; x.gn = g[1]; x.i = i; var d = dueOf(x.it); x.d = d ? +d : 9e15; });
    L.sort(function(a, b){ return a.g < b.g ? -1 : a.g > b.g ? 1 : a.d - b.d || a.i - b.i; });
    return { L: L, later: later0 };
  }
  function jobFails(j){ var a = nk(j.name); return ((rec() || {}).failures || []).filter(function(f){ if (!f || isRem(f)) return false; var w = nk(f.workflow);
      return a.length >= 4 && (failSys(f) === j.sys || !j.sys) && (w === a || (' ' + w + ' ').indexOf(' ' + a + ' ') >= 0 || (w.length >= 6 && (' ' + a + ' ').indexOf(' ' + w + ' ') >= 0)); })
    .sort(function(x, y){ return fT(y.failed || y.at) - fT(x.failed || x.at); }); }
  function jobState(j, F){
    var f = F[0], recent = f && Date.now() - fT(f.failed || f.at) < 24 * 36e5, okay = f && /not an issue|resolved|fixed/i.test(f.outcome || '');
    if (j.ok === false) return { lv: 'red', txt: 'Didn’t Work' + (j.lastRun ? ' ' + when(j.lastRun) : '') };
    if (recent && !okay) return { lv: /needs jonna/i.test(f.outcome || '') ? 'red' : 'amber', txt: 'Failed ' + when(f.failed || f.at) };
    if (j.lastRun) return { lv: 'green', txt: 'Worked · Last Ran ' + when(j.lastRun) };
    if (recent) return { lv: 'green', txt: 'Fixed ' + when(f.at || f.failed) };
    return { lv: 'green', txt: f ? 'Worked Since ' + when(f.failed || f.at) : 'No Failures Logged' };
  }
  var wdPage = 0, wdPer = 10;
  var RS_DEF = '<b>Rock Solid</b> is the standard every MISMO system is working toward: dependable and safe enough to run like an off-the-shelf product, without depending on one person. That means secure sign-in with roles, automatic checks before anything goes live, a how-it-works guide, a copy kept outside GitHub, keys renewed on time and someone who can step in. <b>To Rock Solid</b> is each system’s list of what it still needs to get there; when a system’s list is empty, it is rock solid.';
  function paintSafe(){
    var v = $('v-safe'), y = window.scrollY; v.textContent = '';
    var hd = el('div', 'cs2-head'); hd.appendChild(el('div', 'cs2-k', 'Safety')); hd.appendChild(el('h1', null, 'How Ready Each System Is and What Needs Doing'));
    /* what Rock Solid means, where its items live (Jonna, Dec 5, 2026) */
    var rs = el('p', 'rs-def'); rs.innerHTML = RS_DEF; hd.appendChild(rs); v.appendChild(hd);
    var S = score(), figs = el('div', 'cs2-figs');
    [[S.all + '%', 'Ready Overall', S.all < 70], [S.cnt.green, 'In Place'], [S.cnt.part, 'Partly In Place'], [S.cnt.amber, 'In Progress'], [S.cnt.wait, 'Waiting on Someone', S.cnt.wait > 0], [S.cnt.red, 'Missing', S.cnt.red > 0], [S.soon, 'Keys Due Within 60 Days', S.soon > 0]].forEach(function(x, i){
      var d = el('div', 'cs2-fig' + (i === 0 ? ' big' : '') + (x[2] ? ' you' : '')); d.appendChild(el('b', null, String(x[0]))); d.appendChild(el('span', null, x[1])); figs.appendChild(d); });
    figs.id = 'sc-figs'; v.appendChild(figs);
    /* (a) the Readiness Scorecard */
    var card = el('section', 'cs2-card'); card.id = 'sf-score'; var ch = el('div', 'cs2-ch'); ch.appendChild(el('h2', null, 'Readiness Scorecard')); ch.appendChild(el('small', null, S.n + ' systems, most important first in each area. Select a cell for what it means and what is open.')); card.appendChild(ch);
    var wr = el('div', 'sc-wrap'), t = el('table', 'sc-t'), th = el('thead'), tr = el('tr'); t.setAttribute('aria-label', 'Readiness Scorecard');
    tr.appendChild(el('th', null, 'System')); var tp = el('th', null, 'Ready'); tp.title = 'In place counts 1, anything amber half, missing 0'; tr.appendChild(tp);
    SC_COLS.forEach(function(c){ var h = el('th', null, c.s); h.title = c.n + ': ' + c.about; h.scope = 'col'; tr.appendChild(h); }); th.appendChild(tr); t.appendChild(th);
    var tb = el('tbody');
    S.R.forEach(function(g){ var ar = el('tr', 'sc-area'), td = el('td'); td.colSpan = SC_COLS.length + 2; td.appendChild(el('span', null, g.area)); ar.appendChild(td); tb.appendChild(ar);
      g.L.forEach(function(r){ var row = el('tr'); row.dataset.id = r.s.id; var nh = el('th'); nh.scope = 'row'; var nb = el('button', null, r.s.name); nb.type = 'button'; nb.title = 'Open the system page'; nb.addEventListener('click', function(){ show('systems/' + r.s.id); }); nh.appendChild(nb); row.appendChild(nh);
        row.appendChild(el('td', 'sc-pct', r.p + '%'));
        r.C.forEach(function(x, i){ var c = SC_COLS[i], td2 = el('td'), b = el('button', 'sc-c ' + x.lv); b.type = 'button'; b.dataset.k = r.s.id + '|' + c.k; b.dataset.lv = x.lv;
          b.setAttribute('aria-pressed', String(scSel === b.dataset.k)); b.setAttribute('aria-label', r.s.name + ', ' + c.n + ': ' + cellWord(c, x));
          b.appendChild(el('i')); b.append(cellWord(c, x)); b.addEventListener('click', function(){ openCell(r.s, c, x); }); td2.appendChild(b); row.appendChild(td2); });
        tb.appendChild(row); }); });
    t.appendChild(tb); wr.appendChild(t); card.appendChild(wr);
    var lg = el('div', 'sc-lg'); [['green', 'In place'], ['amber', 'In progress (keys: valid for 60 days or less)'], ['red', 'Missing (keys: run out)']].forEach(function(z){ var sp = el('span'); sp.appendChild(el('i', z[0])); sp.append(z[1]); lg.appendChild(sp); }); card.appendChild(lg);
    /* what each column means, in one place (Jonna, Dec 6, 2026: "is there a definitions list of what each of those are?") */
    var defs = el('details', 'sc-defs'); defs.id = 'sc-defs'; defs.appendChild(el('summary', null, 'What Each Column Means'));
    var dl = el('dl'); SC_COLS.forEach(function(c){ dl.appendChild(el('dt', null, c.n)); dl.appendChild(el('dd', null, c.about)); }); defs.appendChild(dl); card.appendChild(defs);
    card.appendChild(el('p', 'cs2-note', 'From To Rock Solid (an open item is missing, or amber once it is under way or the Safety Worker has started it; nothing open counts as in place), Security, and Coverage (who can step in). In Progress means someone is working on it now; Waiting on You or Waiting on MBA IT means it is done up to the point where it needs that person. Ready counts in place as 1 and anything amber as half.'));
    var P = ((rec() || {}).protection || []).filter(Boolean);
    if (P.length) { var al = el('div', 'sc-all'); al.appendChild(el('h3', null, 'Across Every System')); var gr = el('div', 'sc-alls');
      P.forEach(function(x){ var lv = /in place/i.test(x.status || '') ? '' : /progress/i.test(x.status || '') ? 'amber' : 'red', b = el('button'); b.type = 'button'; b.appendChild(el('i', lv)); b.appendChild(el('span', null, x.title)); b.title = x.status || ''; b.addEventListener('click', function(){ openProt(x); }); gr.appendChild(b); });
      al.appendChild(gr); card.appendChild(al); }
    v.appendChild(card);
    /* (b) What Needs Doing */
    var O = openItems(), wd = el('section', 'cs2-card'); wd.id = 'sf-todo'; var wh = el('div', 'cs2-ch'); wh.appendChild(el('h2', null, 'What Needs Doing')); wh.appendChild(el('em', null, String(O.L.length))); wh.appendChild(el('small', null, 'Open items, grouped by who does them.')); wd.appendChild(wh);
    if (!O.L.length) wd.appendChild(el('p', 'cs2-calm', 'Nothing is open. Every To Rock Solid item and relay request is done.'));
    else { var pages = Math.max(1, Math.ceil(O.L.length / wdPer)); wdPage = Math.min(wdPage, pages - 1);
      var list = el('div', 'wd-list'), lastG = null;
      O.L.slice(wdPage * wdPer, wdPage * wdPer + wdPer).forEach(function(x){
        if (x.g !== lastG) { lastG = x.g; var gh = el('div', 'wd-g', x.gn); gh.appendChild(el('em', null, '(' + O.L.filter(function(z){ return z.g === x.g; }).length + ')')); list.appendChild(gh); }
        var r = el('button', 'wd-row'); r.type = 'button'; r.dataset.g = x.gn; var tx = el('div', 'tx'); tx.appendChild(el('b', null, x.it.t));
        var sw = !x.req && swOf(x.it); if (sw) { tx.appendChild(el('span', 'cs2-tag sw', swWord(x.it))); r.dataset.sw = sw; }
        var d = dueOf(x.it); tx.appendChild(el('small', null, [sysName(x.sys), x.it.kind, d ? 'due ' + fmtD(d) : ''].filter(Boolean).join(' · '))); r.appendChild(tx);
        r.addEventListener('click', function(){ if (x.req) openReq(x.it); else openTodo(x.it, x.sys); }); list.appendChild(r); });
      wd.appendChild(list);
      var pg = el('div', 'wd-pg'), lb = el('label', null, 'Show '), sel = el('select'); sel.setAttribute('aria-label', 'Items per page');
      [5, 10, 15, 20].forEach(function(n){ var o = el('option', null, String(n)); o.value = n; if (n === wdPer) o.selected = true; sel.appendChild(o); });
      sel.addEventListener('change', function(){ wdPer = +sel.value; wdPage = 0; paintSafe(); }); lb.appendChild(sel); lb.append(' a page'); pg.appendChild(lb); pg.appendChild(el('span', 'sp'));
      var pb = el('button', 'cs2-btn', 'Previous'); pb.type = 'button'; pb.disabled = wdPage === 0; pb.addEventListener('click', function(){ wdPage--; paintSafe(); });
      var nb2 = el('button', 'cs2-btn', 'Next'); nb2.type = 'button'; nb2.disabled = wdPage >= pages - 1; nb2.addEventListener('click', function(){ wdPage++; paintSafe(); });
      pg.appendChild(pb); pg.appendChild(el('span', 'wd-pn', 'Page ' + (wdPage + 1) + ' of ' + pages)); pg.appendChild(nb2); wd.appendChild(pg); }
    if (O.later) wd.appendChild(el('p', 'cs2-note', O.later + (O.later === 1 ? ' more item is' : ' more items are') + ' due more than 60 days from now (mostly key renewals); each comes onto this list when it is close, and the keys show in the scorecard.'));
    v.appendChild(wd);
    /* (c) What Runs on Its Own */
    var A = ((rec() || {}).automations || []).filter(function(g){ return g && (g.items || []).length; });
    var ro = el('section', 'cs2-card'); ro.id = 'sf-auto'; var rh = el('div', 'cs2-ch'); rh.appendChild(el('h2', null, 'What Runs on Its Own')); rh.appendChild(el('em', null, String(A.reduce(function(n, g){ return n + g.items.length; }, 0)))); rh.appendChild(el('small', null, 'Each job, when it runs and whether it worked.')); ro.appendChild(rh);
    if (!A.length) ro.appendChild(el('p', 'cs2-calm', 'The record lists no jobs that run on their own.'));
    var anyRun = false;
    A.forEach(function(g){ ro.appendChild(el('div', 'ro-cad', g.cadence || ''));
      g.items.forEach(function(j){ if (j.lastRun) anyRun = true; var st = jobState(j, jobFails(j)), r = el('button', 'ro-row'); r.type = 'button'; var tx = el('div', 'tx'); tx.appendChild(el('b', null, j.name || ''));
        tx.appendChild(el('small', null, [sysName(j.sys), j.detail].filter(Boolean).join(' · '))); r.appendChild(tx); var s2 = el('span', 'st'); s2.appendChild(el('i', 'hs-dot ' + (st.lv === 'green' ? '' : st.lv))); s2.append(st.txt); r.appendChild(s2);
        r.addEventListener('click', function(){ openJob(j, g.cadence || ''); }); ro.appendChild(r); }); });
    if (A.length && !anyRun) ro.appendChild(el('p', 'cs2-note', 'Whether each job worked comes from the Failure Watcher’s log (every failed job and flow, looked into every 30 minutes). The record doesn’t carry each job’s last run yet; once it does, it shows here.'));
    v.appendChild(ro);
    if (page === 'safety') window.scrollTo(0, y);
  }

  /* ---------- Relay and AWS: what MBA IT runs for MISMO, and what has been asked of it (Jonna, Dec 6, 2026:
     "aws relay requests should be it's own tab with information") ---------- */
  var rlDonePage = 0, rlPer = 10;
  /* View a relay request's Word document in the page (Jonna, Dec 6, 2026: "not only the download but view ability"):
     the .docx is unzipped here (the browser's own deflate) and its paragraphs, runs, lists, tables, links and pictures are
     drawn as a page. Nothing is sent anywhere; the file is the same one Download gives. */
  function dxUnzip(buf){
    var u8 = new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), e = -1, td = new TextDecoder('utf-8'), F = {};
    for (var i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('not a Word document');
    var n = dv.getUint16(e + 10, true), q = dv.getUint32(e + 16, true);
    for (var k = 0; k < n && dv.getUint32(q, true) === 0x02014b50; k++) {
      var m = dv.getUint16(q + 10, true), cs = dv.getUint32(q + 20, true), nl = dv.getUint16(q + 28, true), xl = dv.getUint16(q + 30, true), cl = dv.getUint16(q + 32, true), lh = dv.getUint32(q + 42, true);
      var name = td.decode(u8.subarray(q + 46, q + 46 + nl)), st = lh + 30 + dv.getUint16(lh + 26, true) + dv.getUint16(lh + 28, true);
      F[name] = { m: m, d: u8.subarray(st, st + cs) }; q += 46 + nl + xl + cl; }
    return function(name){ var f = F[name]; if (!f) return Promise.resolve(null);
      if (f.m === 0) return Promise.resolve(f.d);
      return new Response(new Blob([f.d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function(b){ return new Uint8Array(b); }); };
  }
  function dxRender(buf){
    var get = dxUnzip(buf), td = new TextDecoder('utf-8'), W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    var xml = function(u){ return u ? new DOMParser().parseFromString(td.decode(u), 'application/xml') : null; };
    var kids = function(n, ln){ return [].filter.call(n.childNodes, function(c){ return c.nodeType === 1 && (!ln || c.localName === ln); }); };
    var one = function(n, ln){ return n ? kids(n, ln)[0] || null : null; };
    var av = function(n, a){ return n ? (n.getAttributeNS(W, a) || n.getAttribute('w:' + a) || '') : ''; };
    return Promise.all([get('word/document.xml'), get('word/_rels/document.xml.rels'), get('word/numbering.xml')]).then(function(x){
      var doc = xml(x[0]), rels = {}, fmt = {}, media = {};
      if (!doc) throw new Error('no document in it');
      var rx = xml(x[1]); if (rx) [].forEach.call(rx.getElementsByTagName('Relationship'), function(r){ rels[r.getAttribute('Id')] = { t: r.getAttribute('Target'), ext: r.getAttribute('TargetMode') === 'External' }; });
      var nx = xml(x[2]); if (nx) { var ab = {};
        [].forEach.call(nx.getElementsByTagNameNS(W, 'abstractNum'), function(a){ ab[av(a, 'abstractNumId')] = kids(a, 'lvl').map(function(l){ return av(one(l, 'numFmt'), 'val'); }); });
        [].forEach.call(nx.getElementsByTagNameNS(W, 'num'), function(nm){ fmt[av(nm, 'numId')] = ab[av(one(nm, 'abstractNumId'), 'val')] || []; }); }
      var pics = [].map.call(doc.getElementsByTagNameNS('*', 'blip'), function(b){ return b.getAttributeNS(R, 'embed') || b.getAttribute('r:embed'); }).filter(Boolean);
      return Promise.all(pics.map(function(id){ var r = rels[id]; return r ? get('word/' + r.t.replace(/^\/?word\//, '')).then(function(u){ if (u) media[id] = URL.createObjectURL(new Blob([u], { type: /\.jpe?g$/i.test(r.t) ? 'image/jpeg' : 'image/png' })); }) : null; }))
        .then(function(){ return { doc: doc, rels: rels, fmt: fmt, media: media }; });
    }).then(function(D){
      var page = el('div', 'dx-page');
      var run = function(r, into){ var pr = one(r, 'rPr'), sp = el('span');
        if (pr) { if (one(pr, 'b') && av(one(pr, 'b'), 'val') !== '0') sp.style.fontWeight = '700'; if (one(pr, 'i')) sp.style.fontStyle = 'italic';
          if (one(pr, 'u') && av(one(pr, 'u'), 'val') !== 'none') sp.style.textDecoration = 'underline';
          var c = av(one(pr, 'color'), 'val'); if (c && c !== 'auto') sp.style.color = '#' + c;
          var z = av(one(pr, 'sz'), 'val'); if (z) sp.style.fontSize = (+z / 2) + 'pt';
          if (/consolas|courier|mono/i.test(av(one(pr, 'rFonts'), 'ascii'))) sp.className = 'dx-code'; }
        kids(r).forEach(function(c){ var ln = c.localName;
          if (ln === 't') sp.appendChild(document.createTextNode(c.textContent));
          else if (ln === 'tab') sp.appendChild(document.createTextNode(' '));
          else if (ln === 'br') sp.appendChild(el('br'));
          else if (ln === 'drawing') { var b = c.getElementsByTagNameNS('*', 'blip')[0], id = b && (b.getAttributeNS(R, 'embed') || b.getAttribute('r:embed')), ext = c.getElementsByTagNameNS('*', 'extent')[0];
            if (id && D.media[id]) { var im = el('img', 'dx-img'); im.src = D.media[id]; im.alt = ''; if (ext) im.style.width = Math.round(+ext.getAttribute('cx') / 9525) + 'px'; sp.appendChild(im); } } });
        into.appendChild(sp); };
      var inline = function(p, into){ kids(p).forEach(function(c){ var ln = c.localName;
        if (ln === 'r') run(c, into);
        else if (ln === 'hyperlink') { var r = D.rels[c.getAttributeNS(R, 'id') || c.getAttribute('r:id')], a = el('a');
          if (r && r.ext && /^https?:/i.test(r.t)) { a.href = r.t; a.target = '_blank'; a.rel = 'noopener noreferrer'; } kids(c, 'r').forEach(function(rr){ run(rr, a); }); into.appendChild(a); }
        else if (ln === 'fldSimple' || ln === 'smartTag' || ln === 'ins') inline(c, into); }); };
      var para = function(p){ var pp = one(p, 'pPr'), d = el('p', 'dx-p');
        if (pp) { var sh = av(one(pp, 'shd'), 'fill'); if (sh && sh !== 'auto') d.style.background = '#' + sh;
          var jc = av(one(pp, 'jc'), 'val'); if (jc === 'center' || jc === 'right') d.style.textAlign = jc; else if (jc === 'both') d.style.textAlign = 'justify';
          var bd = one(one(pp, 'pBdr'), 'bottom'); if (bd && av(bd, 'val') !== 'none') d.style.borderBottom = '2px solid #' + (av(bd, 'color') && av(bd, 'color') !== 'auto' ? av(bd, 'color') : '0D314C');
          var ind = av(one(pp, 'ind'), 'left'); if (ind && !one(pp, 'numPr')) d.style.paddingLeft = Math.round(+ind / 15) + 'px'; }
        inline(p, d); if (!d.textContent && !d.querySelector('img')) d.classList.add('dx-gap'); return d; };
      var block = function(parent, into){ var list = null, lkey = '';
        kids(parent).forEach(function(c){
          if (c.localName === 'p') { var np = one(one(c, 'pPr'), 'numPr');
            if (np) { var id = av(one(np, 'numId'), 'val'), lv = +av(one(np, 'ilvl'), 'val') || 0, f = (D.fmt[id] || [])[lv] || 'bullet', key = id + '|' + lv;
              if (!list || lkey !== key) { list = el(f === 'bullet' ? 'ul' : 'ol', 'dx-l'); list.style.marginLeft = (lv * 22) + 'px'; lkey = key; into.appendChild(list); }
              var li = el('li'); inline(c, li); list.appendChild(li); return; }
            list = null; into.appendChild(para(c)); }
          else if (c.localName === 'tbl') { list = null; var t = el('table', 'dx-t');
            kids(c, 'tr').forEach(function(tr){ var row = el('tr');
              kids(tr, 'tc').forEach(function(tc){ var cp = one(tc, 'tcPr'), cell = el('td');
                if (cp) { var f2 = av(one(cp, 'shd'), 'fill'); if (f2 && f2 !== 'auto') cell.style.background = '#' + f2;
                  var gs = av(one(cp, 'gridSpan'), 'val'); if (gs) cell.colSpan = +gs;
                  var tb = one(cp, 'tcBorders'); if (tb && kids(tb).every(function(b){ return av(b, 'val') === 'none' || av(b, 'val') === 'nil'; })) cell.classList.add('dx-nob');
                  var va = av(one(cp, 'vAlign'), 'val'); if (va) cell.style.verticalAlign = va === 'center' ? 'middle' : va; }
                block(tc, cell); row.appendChild(cell); });
              t.appendChild(row); });
            into.appendChild(t); }
          else if (c.localName === 'sdt') block(one(c, 'sdtContent') || c, into); }); };
      block(one(D.doc.documentElement, 'body'), page);
      return page; });
  }
  function rrView(x){
    if (!document.documentElement.classList.contains('rail-wide')) rwSet(true);
    openRail('Relay Request · Word Document', rrName(x) + (x.title ? ': ' + x.title : ''), function(b){
      var w = el('div', 'xr-acts'), dl = el('button', 'cs2-btn pri', 'Download It'); dl.type = 'button'; dl.addEventListener('click', function(){ rrDownload(x, dl); }); w.appendChild(dl);
      w.appendChild(el('small', 'sy-note', ' ' + x.file)); b.appendChild(w);
      var hold = el('div', 'dx-wrap'); hold.appendChild(el('p', 'cs2-calm', 'Opening the document…')); b.appendChild(hold);
      window.__S.readBytes('data/relay-requests/' + x.file).then(dxRender).then(function(pg){ hold.textContent = ''; hold.appendChild(pg); },
        function(e){ if (window.console) console.warn(e); hold.textContent = ''; hold.appendChild(el('p', 'cs2-calm', 'The document didn’t open here. Download It still works.')); }); });
  }
  function rrDownload(x, btn){ btn.disabled = true; var was = btn.dataset.label || (btn.dataset.label = btn.textContent); btn.textContent = 'Getting It…';
    window.__S.readBytes('data/relay-requests/' + x.file).then(function(bytes){ var url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
      var a = document.createElement('a'); a.href = url; a.download = x.file; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(url); }, 4000); btn.textContent = was; },
      function(e){ if (window.console) console.warn(e); btn.textContent = 'It Didn’t Download. Try Again'; }).then(function(){ btn.disabled = false; }); }
  function nextRR(){ var n = 0; (RRL || []).forEach(function(x){ var r = +x.request; if (r > n) n = r; }); return n ? n + 1 : 0; }
  function rrOpen(x){ return x && !x.notSent && !x.deployed && !/replaced|never sent/i.test(String(x.status || '')); }
  function paintRelay(){
    var v = $('v-relay'), y = window.scrollY; v.textContent = '';
    var hd = el('div', 'cs2-head'); hd.appendChild(el('div', 'cs2-k', 'Relay and AWS')); hd.appendChild(el('h1', null, 'What MBA IT Runs for Us, and What We’ve Asked For'));
    var ab = el('p', 'rs-def'); ab.innerHTML = 'The <b>save relay</b> is the small service on MBA’s AWS account that every MISMO system uses to sign people in and save. MBA IT runs it, so any change to it, or anything else on AWS, goes to them as one numbered <b>Relay Request</b> at a time, with the Word document they follow and a way to undo it. They deploy on Mondays. Below: the request with MBA IT now, what is waiting to go in the next one, what is on hold, and everything sent so far.';
    hd.appendChild(ab); v.appendChild(hd);
    var rq = lastData && lastData.docs && lastData.docs.requests, IT = ((rq && rq.items) || []).filter(function(it){ return it && it.t; });
    /* an ask that went in a request (sentIn) belongs to it: shown with that request while MBA IT has it, done once it's
       deployed, never under the next request (Jonna, Dec 7, 2026: "why couldn't the things in relay 16 go with 15?") */
    var RRx = {}; (RRL || []).forEach(function(x){ RRx[String(x.request)] = x; });
    function sentReq(it){ return it.sentIn != null ? RRx[String(it.sentIn)] || { request: it.sentIn } : null; }
    function isDone(it){ var r = sentReq(it); return it.done || !!(r && r.deployed); }
    var open = IT.filter(function(it){ return !isDone(it) && !sentReq(it) && !it.later && !later(it); }), held = IT.filter(function(it){ return !isDone(it) && !sentReq(it) && (it.later || later(it)); });
    var done = IT.filter(function(it){ return isDone(it); }).sort(function(a, b){ return String(b.doneOn || '').localeCompare(String(a.doneOn || '')); });
    var H = (RRL || []).slice(), withIT = H.filter(rrOpen), sent = H.filter(function(x){ return !x.notSent; }).reverse();
    var figs = el('div', 'cs2-figs');
    [[withIT.length, 'With MBA IT Now', withIT.length > 0], [open.length, open.length && nextRR() ? 'Going in Request ' + nextRR() : 'Waiting for the Next Request', open.length > 0], [held.length, 'On Hold'], [sent.length, 'Requests Sent'], [done.length, 'Asks Done']].forEach(function(x, i){
      var d = el('div', 'cs2-fig' + (i === 0 ? ' big' : '') + (x[2] ? ' you' : '')); d.appendChild(el('b', null, RRL || i > 0 && i < 3 || i === 4 ? String(x[0]) : '…')); d.appendChild(el('span', null, x[1])); figs.appendChild(d); });
    v.appendChild(figs);
    var row = function(it, tag){ var r = el('button', 'wd-row'); r.type = 'button'; var tx = el('div', 'tx'); tx.appendChild(el('b', null, it.t));
      if (tag) tx.appendChild(el('span', 'cs2-tag' + (tag === 'On Hold' ? '' : ' you'), tag));
      tx.appendChild(el('small', null, [(it.area === 'aws' ? 'AWS' : it.area === 'm365' ? 'Microsoft 365' : 'Save relay'), sysName(it.sys), it.on ? 'asked ' + longDate(it.on) : '', it.due && !/no date/i.test(it.due) ? 'needed ' + String(it.due).replace(/^before /i, 'before ') : '', it.done && it.doneOn ? 'done ' + longDate(it.doneOn) : ''].filter(Boolean).join(' · ')));
      r.appendChild(tx); r.addEventListener('click', function(){ openReq(it); }); return r; };
    /* (a) with MBA IT now, and what is waiting for the next request, side by side */
    var two = el('div', 'rl-two');
    var c1 = el('section', 'cs2-card'); c1.id = 'rl-now'; var h1 = el('div', 'cs2-ch'); h1.appendChild(el('h2', null, 'With MBA IT Now')); c1.appendChild(h1);
    if (!RRL) c1.appendChild(el('p', 'cs2-calm', 'Reading the requests…'));
    else if (!withIT.length) c1.appendChild(el('p', 'cs2-calm', 'Nothing is with MBA IT right now. Every request sent has been deployed.'));
    else withIT.forEach(function(x){ var r = el('button', 'wd-row'); r.type = 'button'; var tx = el('div', 'tx');
      tx.appendChild(el('b', null, rrName(x) + (x.title ? ': ' + x.title : ''))); tx.appendChild(el('span', 'cs2-tag you', rrWord(x)));
      tx.appendChild(el('small', null, [x.date ? (/ready to send/i.test(String(x.status || '')) ? 'ready ' : 'sent ') + x.date : '', x.requestedBy ? 'by ' + x.requestedBy : ''].filter(Boolean).join(' · ')));
      if (x.status) tx.appendChild(el('p', 'rl-st', x.status)); r.appendChild(tx); r.addEventListener('click', function(){ openRelay(x); }); c1.appendChild(r);
      var inIt = IT.filter(function(it){ return !isDone(it) && String(it.sentIn) === String(x.request); });
      /* folded by default (Jonna, Dec 13, 2026: "can the in relay 17 be collapsible and default that way") */
      if (inIt.length) { var dt = el('details', 'rl-inx'), sm = el('summary', 'rl-in', 'In ' + rrName(x) + ' (' + inIt.length + (inIt.length === 1 ? ' ask)' : ' asks)')); dt.appendChild(sm);
        var li = el('div', 'wd-list'); inIt.forEach(function(it){ li.appendChild(row(it, rrName(x))); }); dt.appendChild(li); c1.appendChild(dt); }
      if (x.file) { var dw = el('div', 'rl-dl'), db = el('button', 'cs2-btn pri', 'Download ' + rrName(x) + '’s Word Document'); db.type = 'button';
        db.addEventListener('click', function(){ rrDownload(x, db); }); var vb = el('button', 'cs2-btn', 'View It'); vb.type = 'button'; vb.addEventListener('click', function(){ rrView(x); });
        dw.appendChild(vb); dw.appendChild(db);
        var ready = /ready to send/i.test(String(x.status || ''));
        if (ready && rrCanMark()) { var mb = el('button', 'cs2-btn', 'Mark as Sent'); mb.type = 'button'; mb.addEventListener('click', function(){ rrMarkSent(x, mb); }); dw.appendChild(mb); }
        dw.appendChild(el('small', null, ready ? 'Send it to MBA IT (Marlon), then mark it as sent.' : x.sentMark ? 'Marked as sent. It shows everywhere within half an hour.' : 'Sent to MBA IT (Marlon).')); c1.appendChild(dw); } });
    two.appendChild(c1);
    var c2 = el('section', 'cs2-card'); c2.id = 'rl-next'; var h2 = el('div', 'cs2-ch'); h2.appendChild(el('h2', null, open.length && nextRR() ? 'Going in Request ' + nextRR() : 'Waiting for the Next Request')); h2.appendChild(el('em', null, String(open.length))); c2.appendChild(h2);
    if (!open.length) c2.appendChild(el('p', 'cs2-calm', 'Nothing new is waiting to go to MBA IT.'));
    else { var l2 = el('div', 'wd-list'); open.forEach(function(it){ l2.appendChild(row(it, 'Next Request')); }); c2.appendChild(l2);
      c2.appendChild(el('p', 'rl-how', withIT.length ? 'Made for you automatically: within half an hour of MBA IT deploying ' + rrName(withIT[0]) + ', ' + (nextRR() ? 'Request ' + nextRR() : 'the next request') + ' and its Word document appear under With MBA IT Now, ready to download and send. Needs You tells you too.'
        : 'Made for you automatically by the relay job; its Word document then appears under With MBA IT Now, ready to download and send.')); }
    two.appendChild(c2); v.appendChild(two);
    /* (b) on hold */
    if (held.length) { var c3 = el('section', 'cs2-card'); c3.id = 'rl-held'; var h3 = el('div', 'cs2-ch'); h3.appendChild(el('h2', null, 'On Hold')); h3.appendChild(el('small', null, 'Asked for, and held until you say go.')); c3.appendChild(h3);
      var l3 = el('div', 'wd-list'); held.forEach(function(it){ l3.appendChild(row(it, 'On Hold')); }); c3.appendChild(l3); v.appendChild(c3); }
    /* (c) every request sent, newest first */
    var c4 = el('section', 'cs2-card'); c4.id = 'rl-sent'; var h4 = el('div', 'cs2-ch'); h4.appendChild(el('h2', null, 'Every Request Sent')); h4.appendChild(el('small', null, 'Newest first. Each opens with its Word document and how to undo it.')); c4.appendChild(h4);
    if (!RRL) c4.appendChild(el('p', 'cs2-calm', 'Reading the requests…'));
    else { var t = el('table', 'rl-t'), th = el('thead'), tr = el('tr'); ['Request', 'Sent', 'Deployed', 'Status'].forEach(function(z){ tr.appendChild(el('th', null, z)); }); th.appendChild(tr); t.appendChild(th);
      var tb = el('tbody'); sent.forEach(function(x){ var r = el('tr'); var nb = el('button', 'rl-n', rrName(x) + (x.title ? ': ' + x.title : '')); nb.type = 'button'; nb.addEventListener('click', function(){ openRelay(x); });
        var td0 = el('td'); td0.appendChild(nb); r.appendChild(td0); r.appendChild(el('td', null, x.date || '')); r.appendChild(el('td', null, x.deployed ? longDate(x.deployed) : '—'));
        var td3 = el('td'); td3.appendChild(el('span', 'cs2-tag' + (rrOpen(x) ? ' you' : ''), rrWord(x))); r.appendChild(td3); tb.appendChild(r); });
      t.appendChild(tb); var wr = el('div', 'sc-wrap'); wr.appendChild(t); c4.appendChild(wr); }
    v.appendChild(c4);
    /* (d) asks that are done, ten a page */
    if (done.length) { var c5 = el('section', 'cs2-card'); c5.id = 'rl-done'; var h5 = el('div', 'cs2-ch'); h5.appendChild(el('h2', null, 'Asks Done')); h5.appendChild(el('em', null, String(done.length))); c5.appendChild(h5);
      var pages = Math.max(1, Math.ceil(done.length / rlPer)); rlDonePage = Math.min(rlDonePage, pages - 1);
      var l5 = el('div', 'wd-list'); done.slice(rlDonePage * rlPer, rlDonePage * rlPer + rlPer).forEach(function(it){ l5.appendChild(row(it, '')); }); c5.appendChild(l5);
      var pg = el('div', 'wd-pg'), lb = el('label', null, 'Show '), sel = el('select'); sel.setAttribute('aria-label', 'Items per page');
      [5, 10, 15, 20].forEach(function(n){ var o = el('option', null, String(n)); o.value = n; if (n === rlPer) o.selected = true; sel.appendChild(o); });
      sel.addEventListener('change', function(){ rlPer = +sel.value; rlDonePage = 0; paintRelay(); }); lb.appendChild(sel); lb.append(' a page'); pg.appendChild(lb); pg.appendChild(el('span', 'sp'));
      var pb = el('button', 'cs2-btn', 'Previous'); pb.type = 'button'; pb.disabled = rlDonePage === 0; pb.addEventListener('click', function(){ rlDonePage--; paintRelay(); });
      var nx = el('button', 'cs2-btn', 'Next'); nx.type = 'button'; nx.disabled = rlDonePage >= pages - 1; nx.addEventListener('click', function(){ rlDonePage++; paintRelay(); });
      pg.appendChild(pb); pg.appendChild(el('span', 'pgn', 'Page ' + (rlDonePage + 1) + ' of ' + pages)); pg.appendChild(nx); c5.appendChild(pg); v.appendChild(c5); }
    if (page === 'relay') window.scrollTo(0, y);
    if (!RRL && RR_OPEN && !RRC) RRC = rrList().then(function(L){ RRL = L; if (page === 'relay') paintRelay(); else if (page === 'history') paintHist(); }, function(e){ RRC = null; if (window.console) console.warn('Connected Systems: reading the relay requests failed', e); });
  }

  /* ---------- History: one timeline ---------- */
  var RRL = null, RRC = null, hKind = 'all', hSys = '', hQ = '', hShow = 60;
  /* the relay requests' list: one read, shared with Team HQ's drawing (it asks for the same file), kept 15 minutes */
  var RR_HIST = 'data/relay-requests/history.json';
  /* Mark as Sent (Jonna, Dec 14, 2026: "need the ability to mark the relay sent"): the page saves data/relay-sent.json in
     connected-systems-data; the Schedule Keeper's Relay Sent step (mismo-connections tools/relay-sent.mjs) then records it
     everywhere (LIVE.json pending.sent, the request history, its Change Notice and Needs You issue). Until that runs, the
     page shows the request as sent from its own mark. */
  var RSENT = null;
  function rrMark(L){ if (RSENT && RSENT.request) L.forEach(function(x){ if (+x.request === +RSENT.request && rrOpen(x) && /ready to send/i.test(String(x.status || ''))) { x.status = 'Sent to MBA IT ' + longDate(RSENT.on); x.sentMark = true; } }); return L; }
  function rrList(){ return Promise.all([window.__S.readBytes(RR_HIST), read('data/relay-sent.json').catch(function(){ return null; })]).then(function(v){ var j = JSON.parse(new TextDecoder('utf-8').decode(v[0])); RSENT = v[1] && typeof v[1] === 'object' ? v[1] : null; return rrMark(Array.isArray(j.requests) ? j.requests : []); }); }
  function rrCanMark(){ var rs = window.ResourcesSession, me = rs && rs.current() && String(rs.current().email || '').toLowerCase(); return !!me && EDITORS.indexOf(me) >= 0 && /^jcritchley@/.test(me); }
  function rrMarkSent(x, btn){
    if (!btn.dataset.sure) { btn.dataset.sure = '1'; btn.textContent = 'Yes, I Sent ' + rrName(x) + ' to MBA IT'; setTimeout(function(){ if (btn.isConnected && !btn.disabled) { delete btn.dataset.sure; btn.textContent = 'Mark as Sent'; } }, 6000); return; }
    btn.disabled = true; btn.textContent = 'Saving…';
    var rs = window.ResourcesSession, tk = rs && rs.token(), me = rs && rs.current() || {};
    var on = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Denver' });
    var rec = { request: +x.request, on: on, at: new Date().toISOString(), by: me.name || me.email || '' };
    fetch(RELAY + '/' + KEY + '/commit', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tk },
      body: JSON.stringify({ files: [{ path: 'data/relay-sent.json', content: JSON.stringify(rec, null, 2) + '\n' }], message: 'Connected Systems: ' + rrName(x) + ' sent to MBA IT (' + on + ')' }) })
      .then(function(r){ if (!r.ok) throw new Error('HTTP ' + r.status); RSENT = rec; rrMark(RRL || []); paintRelay(); },
        function(e){ throw e; }).catch(function(e){ if (window.console) console.warn(e); btn.disabled = false; delete btn.dataset.sure; btn.textContent = 'It Didn’t Save. Try Again'; });
  }
  function dayT(iso){ if (!iso) return NaN; var p = String(iso).split('-'); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2], 23, 59, 59).getTime() : Date.parse(iso); }  /* a day with no time leads its day */
  function plainWhat(t){ return String(t || '').replace(/^approved by jonna[^(:.]*(\((?:[^()]|\([^)]*\))*\))?\s*[:.]?\s*/i, ''); }
  function histAll(){
    var cur = rec() || {}, E = [];
    (cur.progress || []).forEach(function(p){ if (p && p.t) E.push({ kind: 'chg', t: dayT(p.on), day: true, sys: p.sys, sn: sysName(p.sys), what: p.t, o: p }); });
    (cur.notices || []).forEach(function(x){ if (!x || !x.n) return; var t = new Date(x.posted || '').getTime(); t = isNaN(t) ? NaN : t + 86399e3;
      E.push({ kind: 'cn', t: t, day: true, sys: sysOfName(x.for), sn: x.for || '', what: x.n + ' (' + nWord(x) + '): ' + gist(plainWhat(x.what), 200), o: x, nn: +(String(x.n).replace(/\D/g, '')) || 0 }); });
    (cur.failures || []).forEach(function(f){ if (!f) return; var id = failSys(f); E.push({ kind: 'fail', t: fT(f.failed || f.at) || NaN, sys: id, sn: sysName(id) || f.system || '', what: isRem(f) ? 'Reminder: ' + (f.workflow || 'something to do') + (/resolved/i.test(f.outcome || '') ? ' (done)' : '') : (f.workflow || f.wf || 'A job') + ' failed (' + (f.outcome || 'looked into') + ')' + (f.cause ? ': ' + gist(f.cause, 160) : ''), o: f }); });
    (RRL || []).forEach(function(x){ if (!x) return; var t = new Date(x.date || '').getTime(); if (isNaN(t)) t = dayT(x.deployed); else t += 86399e3;
      E.push({ kind: 'rr', t: t, day: true, sys: 'relay', sn: sysName('relay') || 'Save relay', what: rrName(x) + (x.title ? ': ' + x.title : '') + ' (' + rrWord(x) + ')', o: x }); });
    /* Vanessa and Perry (Jonna, Dec 11, 2026: "just keep track of what they've done so i know"): mismo-connections
       TEAM-CHANGES.md, every change they make on the website or in a system, copied here as data/csteam.json */
    (cur.team || []).forEach(function(x){ if (!x || !x.what) return; var id = sysOfName(x.system);
      E.push({ kind: 'team', t: dayT(x.on), day: true, sys: id, sn: sysName(id) || x.system || '', what: (x.who ? x.who + ': ' : '') + x.what, o: x }); });
    E.forEach(function(e){ e.hay = (e.sn + ' ' + e.what + ' ' + Object.keys(e.o).map(function(k){ var v = e.o[k]; return typeof v === 'string' ? v : ''; }).join(' ')).toLowerCase(); });
    E.sort(function(a, b){ var x = isNaN(a.t) ? -1 : a.t, y = isNaN(b.t) ? -1 : b.t; return y - x || (b.nn || 0) - (a.nn || 0); });
    return E;
  }
  var KINDS = [['all', 'Everything'], ['chg', 'What Changed'], ['cn', 'Change Notices'], ['fail', 'Failures'], ['rr', 'Relay Requests'], ['team', 'Vanessa and Perry']];
  function openTeam(x){
    var id = sysOfName(x.system);
    openRail('Vanessa and Perry · ' + (x.on ? longDate(x.on) : ''), x.what || '', function(b, sec){ meta(b, [x.who || '', sysName(id) || x.system || '']);
      sec('Where to See It', x.ref || ''); if (x.link) { var a = el('a', 'cs2-btn', 'Open It'); a.href = x.link; a.target = '_blank'; a.rel = 'noopener'; b.appendChild(a); } acts(b, sysActs(id)); });
  }
  function openEntry(e){ ({ chg: openChange, cn: openNotice, fail: openFail, rr: openRelay, team: openTeam })[e.kind](e.o); }
  /* ---------- Storage (Jonna, Dec 7, 2026: "can you give me a visual representation of this real time view of that
     storage in connected systems?") ----------
     Storage Watch (mismo-connections, hourly) measures every JSON file in every MISMO data repository against the save
     relay's 1 MB limit and writes data/csstorage.json; each bar is a system's largest file a page reads. Over 70% is
     amber (worth watching; many files are split into parts near 800 KB on purpose), 1 MB or more is red. A file over
     1 MB untouched for 3 days is an old copy nothing can read: counted apart, not in the bar. */
  var stOpen = '';
  function stLevel(p){ return p >= 100 ? 'bad' : p >= 70 ? 'warn' : ''; }
  function kb(n){ return n >= 1048576 ? (Math.round(n / 104857.6) / 10) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function paintStore(){
    var v = $('v-store'), y = window.scrollY; v.textContent = '';
    var cur = lastData && lastData.docs && lastData.docs.current, S = (cur && cur.storage) || null, at = cur && cur.storageAt;
    var hd = el('div', 'cs2-head'); hd.appendChild(el('div', 'cs2-k', 'Storage')); hd.appendChild(el('h1', null, 'How Full Each System’s Files Are'));
    var ab = el('p', 'rs-def'); ab.innerHTML = 'Every MISMO system keeps its records as files that it saves and reads through the save relay. The relay reads a record file only while it is under <b>1 MB</b> (that is GitHub’s limit for the way it reads them), so a page whose file goes past 1 MB stops loading. Each bar is a system’s largest file that a page reads. A single file past <b>70%</b> is worth watching, because it can keep growing. Many systems split their records into numbered parts near 800 KB and start a new part instead of growing an old one, so a part near 80% is fine and stays blue until 95%. A file named for a month, week or day that has ended is a finished log that nothing adds to, so it also stays blue until 95%. Under each bar is how much the system’s data takes up with its history (every save keeps the old version); at <b>750 MB</b> its row turns gold, well before GitHub’s 1 GB guidance, as the cue for a fresh start. Measured every hour' + (at ? '; last measured ' + when(at) + '.' : '.');
    hd.appendChild(ab); v.appendChild(hd);
    if (!S || !S.length) { v.appendChild(el('div', 'msg', 'The first measurement is on its way. Storage is measured every hour.')); return; }
    var sum = function(k){ return S.reduce(function(n, s){ return n + (+s[k] || 0); }, 0); };
    var over = S.reduce(function(n, s){ return n + (s.building ? 0 : (+s.over100 || 0)); }, 0), warn = sum('over70'), old = sum('oldCopies'), files = sum('files');
    var figs = el('div', 'cs2-figs');
    [[over, 'Over the Limit', over ? 'bad' : ''], [warn, 'Over 70%', warn ? 'you' : ''], [old, 'Old Copies Over 1 MB'], [S.length, 'Systems Measured'], [sum('parts').toLocaleString('en-US'), 'Files Split Into Parts']].forEach(function(x, i){
      var d = el('div', 'cs2-fig' + (i === 0 ? ' big' : '') + (x[2] ? ' ' + x[2] : '')); d.appendChild(el('b', null, String(x[0]))); d.appendChild(el('span', null, x[1])); figs.appendChild(d); });
    v.appendChild(figs);
    var lg = el('div', 'st-lg'); [['', 'Comfortable, or split into parts on purpose'], ['warn', 'A single file over 70%: worth watching'], ['bad', 'Over 1 MB: can’t be read'], ['line', '70% line']].forEach(function(x){ var s = el('span'); s.appendChild(el('i', x[0])); s.append(x[1]); lg.appendChild(s); });
    v.appendChild(lg);
    var L = el('div', 'st-list');
    S.slice().sort(function(a, b){ return (b.pct || 0) - (a.pct || 0); }).forEach(function(s){
      var r = el('button', 'st-row'); r.type = 'button'; r.setAttribute('aria-label', s.sys + ': largest file ' + (s.pct || 0) + '% of 1 MB');
      var n = el('div', 'st-n'); n.append(s.sys); if (s.building) n.appendChild(el('span', 'cs2-tag', 'Still Being Built'));
      var top = (s.top || []).filter(function(f){ return !f.old; })[0];
      n.appendChild(el('small', null, top ? top.path.replace(/^data\//, '') + ' · ' + kb(top.bytes) + (top.part ? ' · a split part' : top.closed ? ' · a finished log, won’t grow' : '') : 'No files yet'));
      if (s.store && s.store.mb != null) n.appendChild(el('small', 'st-store', s.store.mb + ' MB of history' + (s.store.flag ? ' · time for a fresh start' : '')));
      if (s.store && s.store.flag) r.classList.add('gold');
      r.appendChild(n);
      var bar = el('div', 'st-bar'), f = el('span', 'st-fill ' + (s.building && (s.pct || 0) >= 100 ? 'warn' : stLevel(s.flagPct != null ? s.flagPct : (s.pct || 0)))); f.style.width = Math.min(100, s.pct || 0) + '%'; bar.appendChild(f); bar.appendChild(el('span', 'st-70')); r.appendChild(bar);
      r.appendChild(el('span', 'st-p', (s.pct || 0) + '%'));
      r.addEventListener('click', function(){ openStore(s); }); L.appendChild(r);
    });
    v.appendChild(L);
    if (stOpen) { var o = S.filter(function(s){ return s.sys === stOpen; })[0]; if (o && !xr.hidden) openStore(o); }
    if (page === 'storage') window.scrollTo(0, y);
  }
  function openStore(s){
    stOpen = s.sys;
    openRail('Storage · Largest File ' + (s.pct || 0) + '% of 1 MB', s.sys, function(b, sec){
      meta(b, [el('span', 'cs2-tag' + (stLevel(s.flagPct != null ? s.flagPct : (s.pct || 0)) ? ' you' : ''), s.building && (s.pct || 0) >= 100 ? 'Not Live Yet' : (s.pct || 0) >= 100 ? 'Over the Limit' : (s.flagPct != null ? s.flagPct : (s.pct || 0)) >= 70 ? 'Worth Watching' : 'Comfortable'), s.building ? 'Still being built' : '', (s.files || 0) + ' files']);
      var said = [];
      if (s.over100) said.push(s.building ? s.over100 + ' file' + (s.over100 === 1 ? ' is' : 's are') + ' over 1 MB. It isn’t live yet, so no page reads ' + (s.over100 === 1 ? 'it' : 'them') + '; ' + (s.over100 === 1 ? 'it needs' : 'they need') + ' splitting into parts before it goes live.' : s.over100 + ' file' + (s.over100 === 1 ? ' is' : 's are') + ' over 1 MB, so the relay can’t read ' + (s.over100 === 1 ? 'it' : 'them') + ' back.');
      if (s.over70) said.push(s.over70 + ' single file' + (s.over70 === 1 ? ' is' : 's are') + ' over 70%, so worth watching.');
      if (s.parts) said.push(s.parts + ' file' + (s.parts === 1 ? ' is a part' : 's are parts') + ' of records it splits near 800 KB on purpose; a new part starts instead of an old one growing, so ' + (s.parts === 1 ? 'it is' : 'they are') + ' fine.');
      if (s.oldCopies) said.push(s.oldCopies + ' old cop' + (s.oldCopies === 1 ? 'y is' : 'ies are') + ' over 1 MB but haven’t changed in days, so nothing is reading ' + (s.oldCopies === 1 ? 'it' : 'them') + '.');
      sec('In Short', said.length ? said.join(' ') : 'Every file is comfortably under the limit.');
      var u = el('ul', 'st-files');
      (s.top || []).forEach(function(f){ var li = el('li'), l = el('div'); l.appendChild(el('code', null, f.path)); 
        var note = [f.repo]; if (f.part) note.push('a split part'); if (f.closed) note.push('a finished log, won’t grow'); if (f.old) note.push('old copy, last changed ' + when(f.changed)); l.appendChild(el('small', null, note.join(' · ')));
        li.appendChild(l); li.appendChild(el('b', null, kb(f.bytes) + ' · ' + Math.round(f.bytes / 10485.76) + '%')); u.appendChild(li); });
      b.appendChild(el('h4', null, 'Its Largest Files')); b.appendChild(u);
      if (s.store && s.store.flag) sec('Time for a Fresh Start', s.store.note || '');
      sec('Where It Lives', (s.repos || []).join(', ') + (s.repoMB != null ? ' (' + s.repoMB + ' MB in all, with its history)' : ''));
      var id = sysOfName(s.sys); acts(b, id ? [{ t: 'Open ' + sysName(id), go: function(){ show('systems/' + id); } }] : []); });
  }
  /* ---------- Claude API Usage (CN-418, CN-419, approved by Jonna Dec 8, 2026) ----------
     mismo-connections' Usage Watch (hourly) writes team-hq-data data/csusage.json and Connected Systems Copy brings it
     here: {docs:{current:{usageAt, usage:{alertUsd, automatic:{todayUsd, last7Usd, monthUsd, month, runsMonth, byDay,
     bySystem, byKind}, overDays, console, note}}}}. US dollars, Denver days. A day in overDays is gold (and counted in a
     gold badge on the menu); the Console reading (null until a Team Claude session takes one) is gold when over 7 days
     old. Read only, read like data/csstorage.json; no key is ever in the file. */
  function usd(n){ n = +n || 0; return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function ugData(){ var c = lastData && lastData.docs && lastData.docs.current; return { u: (c && c.usage) || null, at: c && c.usageAt }; }
  function ugOver(u){ var m = {}; ((u && u.overDays) || []).forEach(function(d){ if (d && d.day) m[d.day] = +d.usd || 0; }); return m; }
  function ugToday(){ try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function ugAge(cn){ if (!cn) return null; if (cn.daysOld != null && !isNaN(+cn.daysOld)) return +cn.daysOld; var t = fT(cn.checkedAt); return t ? Math.floor((Date.now() - t) / 864e5) : null; }
  /* with the hourly estimate (Dec 9, 2026) the balance stays current, so a reading only goes gold after a month (per-key figures) */
  function ugOldDays(cn){ return cn && cn.estimate ? 31 : 7; }
  function ugOld(cn){ var a = ugAge(cn); return a != null && a > ugOldDays(cn); }
  function ugDays(u){ return (((u && u.automatic) || {}).byDay || []).filter(function(d){ return d && d.day; }).slice().sort(function(a, b){ return a.day < b.day ? -1 : a.day > b.day ? 1 : 0; }); }
  /* CN-420 (Jonna, Dec 8, 2026: "what shows me what is waiting because of the 40 cap?"): usage.held [{system, notices}]
     lists the Change Notices the daily ceiling is holding until the next run with room (today's only; empty otherwise) */
  function ugHeld(u){ return ((u && u.held) || []).filter(function(h){ return h && (h.notices || []).length; }); }
  function ugHeldN(u){ return ugHeld(u).reduce(function(n, h){ return n + h.notices.length; }, 0); }
  function ugIsHeld(x){ return ugHeld(ugData().u).some(function(h){ return (h.notices || []).indexOf(x.n) >= 0 && (!x.for || !h.system || sameName(x.for, h.system)); }); }
  function ugFindNotice(n, sys){ var c = lastData && lastData.docs && lastData.docs.current, L = (c && c.notices) || [];
    return L.filter(function(x){ return x && x.n === n && (!sys || sameName(x.for, sys)); })[0] || L.filter(function(x){ return x && x.n === n; })[0] || null; }
  function ugBadge(){ /* no count in the menu for Claude API Usage (Jonna, Dec 9, 2026): gold days and held notices show on the page */ }
  function ugRows(L, total){
    var box = el('div', 'ug-rows'), max = L.reduce(function(m, x){ return Math.max(m, +x.usd || 0); }, 0) || 1;
    if (!L.length) { box.appendChild(el('p', 'cs2-calm', 'Nothing yet this month.')); return box; }
    L.slice().sort(function(a, b){ return (+b.usd || 0) - (+a.usd || 0); }).forEach(function(x){
      var r = el('div', 'ug-row'), n = el('div', 'ug-nm', x.name || 'Unnamed'); r.appendChild(n);
      var bar = el('div', 'st-bar'), f = el('span', 'st-fill'); f.style.width = Math.round((+x.usd || 0) / max * 100) + '%'; bar.appendChild(f); r.appendChild(bar);
      var b = el('b', null, usd(x.usd)); if (total) b.appendChild(el('small', null, Math.round((+x.usd || 0) / total * 100) + '% of the month')); r.appendChild(b);
      box.appendChild(r); });
    return box;
  }
  function ugList(b, h, L){
    b.appendChild(el('h4', null, h)); var u = el('ul', 'st-files');
    if (!L.length) { b.appendChild(el('p', null, 'Nothing to list yet.')); return; }
    L.forEach(function(x){ var li = el('li', x[3] ? 'ug-over' : null), l = el('div'); l.appendChild(el('span', null, x[0])); if (x[1]) l.appendChild(el('small', null, x[1])); li.appendChild(l); li.appendChild(el('b', null, x[2])); u.appendChild(li); });
    b.appendChild(u);
  }
  function paintUsage(){
    var v = $('v-usage'), y = window.scrollY, D = ugData(), u = D.u; v.textContent = '';
    var a = (u && u.automatic) || {}, alert = u ? +u.capUsd || +u.alertUsd || 0 : 0;
    var hd = el('div', 'cs2-head'); hd.appendChild(el('div', 'cs2-k', 'Claude API Usage')); hd.appendChild(el('h1', null, 'What the Claude API Costs, Newest Day First'));
    var ab = el('p', 'rs-def'); ab.innerHTML = 'Claude does the systems’ automatic work, such as the Change Notices job and the Failure Watcher, and every run is paid for. Amounts are in US dollars and days go by Denver time.' + (alert ? ' A day that costs more than the alert line of <b>' + usd(alert) + '</b> is gold.' : '') + ' Measured every hour by Usage Watch' + (D.at ? '; last measured ' + when(D.at) + '.' : '.');
    hd.appendChild(ab); v.appendChild(hd);
    var HL = ugHeld(u);
    if (HL.length) { var hb = el('section', 'cs2-card ug-card ug-held'); hb.id = 'ug-held'; hb.appendChild(el('h2', null, 'Waiting for Tomorrow'));
      var hu = el('ul', 'st-files');
      HL.forEach(function(h){ (h.notices || []).forEach(function(n){ var x = ugFindNotice(n, h.system), li = el('li', 'ug-over'), bt = el('button', 'ug-hn'); bt.type = 'button';
        bt.appendChild(el('span', null, n + (h.system ? ' · For ' + h.system : ''))); if (x && x.what) bt.appendChild(el('small', null, gist(plainWhat(x.what), 120)));
        bt.addEventListener('click', function(){ if (x) openNotice(x); }); li.appendChild(bt); hu.appendChild(li); }); });
      hb.appendChild(hu); hb.appendChild(el('p', 'cs2-calm', u.heldNote || 'Held because today reached the daily ceiling; done by the next run with room, at the latest the 4:17 AM Denver sweep.')); v.appendChild(hb); }
    if (!u) { v.appendChild(el('div', 'msg', 'The first reading is on its way. Claude usage is measured every hour.')); if (page === 'usage') window.scrollTo(0, y); return; }
    var over = ugOver(u), nOver = Object.keys(over).length, today = ugToday();
    var figs = el('div', 'cs2-figs'); figs.id = 'ug-figs';
    [['today', usd(a.todayUsd), 'Automatic Runs Today', over[today] != null],
     ['week', usd(a.last7Usd), 'Last 7 Days'],
     ['month', usd(a.monthUsd), 'This Month' + (a.runsMonth != null ? ', ' + Number(a.runsMonth).toLocaleString('en-US') + (+a.runsMonth === 1 ? ' Run' : ' Runs') : '')],
     ['over', String(nOver), nOver === 1 ? 'Day Over the Alert Line' : 'Days Over the Alert Line', nOver > 0]].forEach(function(x){
      var d = el('button', 'cs2-fig' + (x[3] ? ' you' : '')); d.type = 'button'; d.dataset.k = x[0]; d.appendChild(el('b', null, x[1])); d.appendChild(el('span', null, x[2]));
      d.addEventListener('click', function(){ openUsage(x[0]); }); figs.appendChild(d); });
    v.appendChild(figs);
    /* by day: one series, so no legend box beyond what gold and the dashed line mean */
    var days = ugDays(u), card = el('section', 'cs2-card ug-card'); card.appendChild(el('h2', null, 'Each Day'));
    if (!days.length) card.appendChild(el('p', 'cs2-calm', 'No days measured yet.'));
    else {
      var top = Math.max(alert * 1.25, days.reduce(function(m, d){ return Math.max(m, +d.usd || 0); }, 0)) || 1;
      var ch = el('div', 'ug-chart'); ch.setAttribute('role', 'group'); ch.setAttribute('aria-label', 'Cost of automatic runs each day');
      if (alert) { var ln = el('span', 'ug-line'); ln.style.bottom = (alert / top * 100) + '%'; ln.appendChild(el('em', null, usd(alert) + ' alert line')); ch.appendChild(ln); }
      days.slice().reverse().forEach(function(d){ /* newest day first, on the left (Jonna, Dec 9, 2026) */
        var o = over[d.day] != null, b = el('button', 'ug-bar' + (o ? ' over' : '')); b.type = 'button'; b.dataset.day = d.day;
        var f = el('span', 'ug-f'); f.style.height = ((+d.usd || 0) > 0 ? Math.max(1, (+d.usd || 0) / top * 100) : 0) + '%'; b.appendChild(f);
        var say = longDate(d.day) + ': ' + usd(d.usd) + (o ? ', over the alert line' : ''); b.title = say; b.setAttribute('aria-label', say);
        b.addEventListener('click', function(){ openUsage('day', d); }); ch.appendChild(b); });
      card.appendChild(ch);
      var ax = el('div', 'ug-ax'); ax.appendChild(el('span', null, longDate(days[days.length - 1].day))); ax.appendChild(el('span', null, longDate(days[0].day))); card.appendChild(ax);
      var lg = el('div', 'st-lg'); [['', 'Under the alert line'], ['warn', 'Over the alert line'], ['line', 'Alert line' + (alert ? ', ' + usd(alert) + ' a day' : '')]].forEach(function(x){ var s = el('span'); s.appendChild(el('i', x[0])); s.append(x[1]); lg.appendChild(s); });
      card.appendChild(lg);
    }
    v.appendChild(card);
    var two = el('div', 'ug-two'), mt = +a.monthUsd || 0;
    [['This Month by System', a.bySystem || []], ['This Month by Kind', a.byKind || []]].forEach(function(x){ var c = el('section', 'cs2-card ug-card'); c.appendChild(el('h2', null, x[0])); c.appendChild(ugRows(x[1], mt)); two.appendChild(c); });
    v.appendChild(two);
    /* the Claude Console reading: the whole account, taken by a Team Claude session */
    var cn = u.console, cc = el('section', 'cs2-card ug-card'); cc.id = 'ug-console'; cc.appendChild(el('h2', null, 'Claude Console Reading'));
    if (!cn) cc.appendChild(el('p', 'cs2-calm', 'No Console reading yet. A Team Claude session reads the Claude Console and saves it here; until then only the automatic runs above are counted.'));
    else {
      var age = ugAge(cn), old = ugOld(cn), cf = el('div', 'cs2-figs'); cf.id = 'ug-con-figs';
      [['console', usd(cn.totalUsd), 'Whole Account' + (cn.period && cn.period.from ? ', ' + longDate(cn.period.from) + ' to ' + longDate(cn.period.to) : '')],
       ['console', cn.creditsLeftUsd == null ? 'Not Shown' : usd(cn.creditsLeftUsd), 'Credits Left'],
       ['console', cn.checkedAt ? longDate(String(cn.checkedAt).slice(0, 10)) : 'Unknown', 'As Of' + (cn.checkedBy ? ', Read by ' + cn.checkedBy : ''), old]].forEach(function(x){
        var d = el('button', 'cs2-fig' + (x[3] ? ' you' : '')); d.type = 'button'; d.dataset.k = 'console'; d.appendChild(el('b', null, x[1])); d.appendChild(el('span', null, x[2]));
        d.addEventListener('click', function(){ openUsage('console'); }); cf.appendChild(d); });
      cc.appendChild(cf);
      var es = cn.estimate;
      if (es) { cc.appendChild(el('h4', null, 'Kept Up to Date Every Hour')); var ef = el('div', 'cs2-figs'); ef.id = 'ug-est-figs';
        [[es.monthUsd == null ? 'Not Shown' : usd(es.monthUsd), 'Whole Account This Month, About'], [usd(es.creditsLeftUsd), 'Credits Left Now, About'], [String(es.topUps || 0), 'Card Top-Ups Since the Reading']].forEach(function(x){
          var d = el('button', 'cs2-fig'); d.type = 'button'; d.appendChild(el('b', null, x[0])); d.appendChild(el('span', null, x[1])); d.addEventListener('click', function(){ openUsage('console'); }); ef.appendChild(d); });
        cc.appendChild(ef); cc.appendChild(el('p', 'cs2-calm', es.note || '')); }
      if (old) cc.appendChild(el('p', 'ug-old', 'This reading is ' + age + ' days old, more than ' + ugOldDays(cn) + ', so it may be out of date. It is brought up to date the next time a Team Claude session reads the Console.'));
      var c2 = el('div', 'ug-two'), k1 = el('div'), k2 = el('div');
      k1.appendChild(el('h4', null, 'Each API Key')); k1.appendChild(ugRows((cn.keys || []).map(function(k){ return { name: k.name, usd: k.usd }; }), 0));
      k2.appendChild(el('h4', null, 'By Model')); k2.appendChild(ugRows((cn.byModel || []).map(function(m){ return { name: m.model, usd: m.usd }; }), 0));
      c2.appendChild(k1); c2.appendChild(k2); cc.appendChild(c2);
      if (cn.note) cc.appendChild(el('p', 'cs2-calm', cn.note));
    }
    v.appendChild(cc);
    if (u.note) v.appendChild(el('p', 'cs2-calm', u.note));
    if (page === 'usage') window.scrollTo(0, y);
  }
  function openUsage(k, d){
    var u = ugData().u; if (!u) return; var a = u.automatic || {}, alert = +u.capUsd || +u.alertUsd || 0, over = ugOver(u), days = ugDays(u), today = ugToday();
    var dayRow = function(x){ var o = over[x.day] != null; return [longDate(x.day), o ? 'Over the alert line' + (alert ? ' of ' + usd(alert) : '') : (x.day === today ? 'Today so far' : ''), usd(x.usd), o]; };
    var byList = function(b){ ugList(b, 'This Month by System', (a.bySystem || []).map(function(x){ return [x.name, '', usd(x.usd)]; }));
      ugList(b, 'This Month by Kind', (a.byKind || []).map(function(x){ return [x.name, '', usd(x.usd)]; })); };
    if (k === 'today') openRail('Claude API Usage · Today', usd(a.todayUsd), function(b, sec){
      sec('In Short', 'Automatic runs have cost ' + usd(a.todayUsd) + ' so far today (Denver time).' + (over[today] != null ? ' That is over the alert line' + (alert ? ' of ' + usd(alert) : '') + '.' : alert ? ' The alert line is ' + usd(alert) + ' a day.' : ''));
      var t = days.filter(function(x){ return x.day === today; }); if (t.length) ugList(b, 'Today', t.map(dayRow));
      byList(b); });
    else if (k === 'week') openRail('Claude API Usage · Last 7 Days', usd(a.last7Usd), function(b, sec){
      var L = days.slice(-7).reverse();
      sec('In Short', 'Automatic runs cost ' + usd(a.last7Usd) + ' over the last 7 days.' + (L.filter(function(x){ return over[x.day] != null; }).length ? ' Days over the alert line are marked gold.' : ''));
      ugList(b, 'Each Day', L.map(dayRow)); });
    else if (k === 'month') openRail('Claude API Usage · This Month', usd(a.monthUsd), function(b, sec){
      var runs = +a.runsMonth || 0;
      sec('In Short', 'Automatic runs cost ' + usd(a.monthUsd) + (a.month ? ' in ' + a.month : ' this month') + (runs ? ', over ' + runs.toLocaleString('en-US') + (runs === 1 ? ' run' : ' runs') + ', about ' + usd((+a.monthUsd || 0) / runs) + ' a run.' : '.'));
      byList(b);
      var mm = a.month ? days.filter(function(x){ return x.day.slice(0, 7) === String(a.month).slice(0, 7); }) : []; if (mm.length) ugList(b, 'Each Day', mm.slice().reverse().map(dayRow)); });
    else if (k === 'over') openRail('Claude API Usage · Over the Alert Line', Object.keys(over).length + (Object.keys(over).length === 1 ? ' Day' : ' Days'), function(b, sec){
      sec('In Short', Object.keys(over).length ? 'These days cost more than the alert line' + (alert ? ' of ' + usd(alert) + ' a day' : '') + '.' : 'No day has gone over the alert line' + (alert ? ' of ' + usd(alert) + ' a day' : '') + '.');
      ugList(b, 'Each Day', (u.overDays || []).slice().sort(function(x, y){ return x.day < y.day ? 1 : -1; }).map(function(x){ return [longDate(x.day), alert ? usd((+x.usd || 0) - alert) + ' over the line' : '', usd(x.usd), true]; })); });
    else if (k === 'day' && d) openRail('Claude API Usage · ' + longDate(d.day), usd(d.usd), function(b, sec){
      var o = over[d.day] != null;
      sec('In Short', 'Automatic runs cost ' + usd(d.usd) + ' on ' + longDate(d.day) + (d.day === today ? ' so far' : '') + '.' + (o ? ' That is over the alert line' + (alert ? ' of ' + usd(alert) : '') + '.' : alert ? ' The alert line is ' + usd(alert) + ' a day.' : ''));
      sec('Where It Comes From', 'Usage Watch adds up every automatic Claude run that day (Denver time). Each system’s share is counted for the month, under This Month by System.'); });
    else if (k === 'console' && u.console) { var cn = u.console, age = ugAge(cn);
      openRail('Claude API Usage · Claude Console', usd(cn.totalUsd), function(b, sec){
        sec('In Short', 'The whole Claude account cost ' + usd(cn.totalUsd) + (cn.period && cn.period.from ? ' from ' + longDate(cn.period.from) + ' to ' + longDate(cn.period.to) : '') + (cn.creditsLeftUsd != null ? ', with ' + usd(cn.creditsLeftUsd) + ' in credits left' : '') + '. This counts everything on the account, people’s own work as well as the automatic runs.');
        var asOf = el('p', ugOld(cn) ? 'ug-old' : null, (cn.checkedAt ? when(cn.checkedAt) : 'Unknown') + (cn.checkedBy ? ', read by ' + cn.checkedBy : '') + (age != null ? ' (' + (age === 0 ? 'today' : age + (age === 1 ? ' day' : ' days') + ' old') + (ugOld(cn) ? ', more than 7 days, so it may be out of date' : '') + ')' : '') + '.');
        sec('As Of', asOf);
        ugList(b, 'Each API Key', (cn.keys || []).slice().sort(function(x, y){ return (+y.usd || 0) - (+x.usd || 0); }).map(function(x){ return [x.name || 'Unnamed key', [x.workspace ? 'Workspace ' + x.workspace : '', x.lastUsed ? 'last used ' + longDate(String(x.lastUsed).slice(0, 10)) : ''].filter(Boolean).join(' · '), usd(x.usd)]; }));
        ugList(b, 'By Model', (cn.byModel || []).slice().sort(function(x, y){ return (+y.usd || 0) - (+x.usd || 0); }).map(function(x){ return [x.model, '', usd(x.usd)]; }));
        if (cn.note) sec('Note', cn.note); }); }
  }
  function paintHist(){
    var v = $('v-hist'), y = window.scrollY, E = histAll(); v.textContent = '';
    var hd = el('div', 'cs2-head'); hd.appendChild(el('div', 'cs2-k', 'History')); hd.appendChild(el('h1', null, 'Everything That Happened, Newest First')); v.appendChild(hd);
    var d0 = new Date(); d0.setHours(0, 0, 0, 0); var since = d0.getTime() - 6 * 864e5, wk = E.filter(function(e){ return e.t >= since; });
    var figs = el('div', 'cs2-figs'); figs.id = 'tl-figs';
    /* no count of failures: most fix themselves or are false alarms, and a big number reads as trouble (Jonna, Dec 6, 2026:
       "the 100 failures thing looks terrible can you not put that as a number on history?"); the Failures filter stays */
    KINDS.filter(function(k){ return k[0] !== 'fail'; }).forEach(function(k, i){ var n = wk.filter(function(e){ return k[0] === 'all' || e.kind === k[0]; }).length, d = el('div', 'cs2-fig' + (i === 0 ? ' big' : '')); d.dataset.k = k[0];
      d.appendChild(el('b', null, k[0] === 'rr' && !RRL ? '…' : String(n))); d.appendChild(el('span', null, (i === 0 ? 'In the Last 7 Days' : k[1] + ', Last 7 Days'))); figs.appendChild(d); });
    v.appendChild(figs);
    var card = el('section', 'cs2-card'), bar = el('div', 'tl-bar'), seg = el('div', 'cs2-seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Show');
    KINDS.forEach(function(k){ var b = el('button', null, k[1]); b.type = 'button'; b.dataset.k = k[0]; b.setAttribute('aria-pressed', String(hKind === k[0])); b.addEventListener('click', function(){ hKind = k[0]; hShow = 60; paintHist(); }); seg.appendChild(b); });
    bar.appendChild(seg);
    var sel = el('select'); sel.setAttribute('aria-label', 'System'); var o0 = el('option', null, 'Every System'); o0.value = ''; sel.appendChild(o0);
    var have = {}; E.forEach(function(e){ if (e.sys) have[e.sys] = 1; });
    groupsOf().forEach(function(g){ var L = g[1].filter(function(s){ return have[s.id]; }); if (!L.length) return; var og = el('optgroup'); og.label = g[0]; L.forEach(function(s){ var o = el('option', null, s.name); o.value = s.id; if (s.id === hSys) o.selected = true; og.appendChild(o); }); sel.appendChild(og); });
    sel.addEventListener('change', function(){ hSys = sel.value; hShow = 60; paintHist(); }); bar.appendChild(sel);
    var f = el('label', 'cs2-find'); f.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>';
    var fi = el('input'); fi.type = 'search'; fi.placeholder = 'Search History'; fi.setAttribute('aria-label', 'Search History'); fi.value = hQ; f.appendChild(fi); bar.appendChild(f);
    var tq = null; fi.addEventListener('input', function(){ clearTimeout(tq); tq = setTimeout(function(){ hQ = fi.value; hShow = 60; paintList(); }, 160); });
    card.appendChild(bar); var box = el('div', 'tl-list'); box.setAttribute('aria-live', 'polite'); card.appendChild(box); v.appendChild(card);
    function paintList(){
      box.textContent = ''; var q = hQ.trim().toLowerCase();
      var L = E.filter(function(e){ return (hKind === 'all' || e.kind === hKind) && (!hSys || e.sys === hSys) && (!q || e.hay.indexOf(q) >= 0); });
      if (hKind === 'rr' && !RRL) { box.appendChild(el('p', 'cs2-calm', 'Reading the relay requests…')); return; }
      if (!L.length) { box.appendChild(el('p', 'cs2-calm', 'Nothing matches' + (q ? ' “' + hQ.trim() + '”' : '') + (hSys ? ' for ' + sysName(hSys) : '') + (hKind !== 'all' ? ' in ' + KINDS.filter(function(k){ return k[0] === hKind; })[0][1] : '') + '.')); return; }
      box.appendChild(el('div', 'sb-n tl-n', L.length + (L.length === 1 ? ' entry' : ' entries')));
      var lastDay = null, TAG = { chg: 'What Changed', cn: 'Change Notice', fail: 'Failure', rr: 'Relay Request', team: 'Vanessa and Perry' };
      L.slice(0, hShow).forEach(function(e){
        var dk = isNaN(e.t) ? 'Undated' : new Date(e.t).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });
        if (dk !== lastDay) { lastDay = dk; box.appendChild(el('div', 'tl-day', dk)); }
        var r = el('button', 'tl-row'); r.type = 'button'; r.dataset.kind = e.kind;
        var tm = el('time', null, e.day || isNaN(e.t) ? '' : when(e.t).replace(/^[A-Z][a-z]{2} \d+, /, '')); r.appendChild(tm);
        r.appendChild(el('span', 'kd ' + e.kind, TAG[e.kind])); r.appendChild(el('span', 'sy', e.sn || 'Every System')); r.appendChild(el('span', 'wh', e.what));
        r.addEventListener('click', function(){ openEntry(e); }); box.appendChild(r); });
      if (L.length > hShow) { var m = el('button', 'cs2-btn tl-more', 'Show ' + Math.min(60, L.length - hShow) + ' More'); m.type = 'button'; m.addEventListener('click', function(){ hShow += 60; paintList(); }); box.appendChild(m); }
    }
    paintList();
    if (page === 'history') window.scrollTo(0, y);
    if (!RRL && RR_OPEN && !RRC) RRC = rrList().then(function(L){ RRL = L; if (page === 'history') paintHist(); }, function(e){ RRC = null; if (window.console) console.warn('Connected Systems: reading the relay requests failed', e); });
  }
  /* an old #section address, or a link from elsewhere: the part of Safety, or the kind of History */
  function goAt(k, at){
    if (k === 'history') { hKind = at || 'all'; hSys = ''; hQ = ''; hShow = 60; if (page !== 'history') show('history'); else paintHist(); return; }
    if (page !== 'safety') show('safety');
    var e = $('sf-' + (at || 'score')); if (e && at && at !== 'score') setTimeout(function(){ e.scrollIntoView({ block: 'start' }); }, 30);
  }
  /* open the page, then the item: two steps, so Back first closes the item, then returns (back.js records a step ~90ms after a change) */
  function goItem(k, fn){ if (page === k) { fn(); return; } show(k); setTimeout(fn, 160); }

  /* ---------- search in the menu: systems, stories and sections ---------- */
  window.__deskFind = function(t, push, go){
    var cur = rec(); if (!cur) return;
    (cur.systems || []).forEach(function(s){ var hay = (s.name + ' ' + (s.what || '')).toLowerCase(); if (hay.indexOf(t) < 0) return;
      push('Systems', s.name, s.status || '', function(){ show('systems/' + s.id); }); });
    (cur.journeys || []).forEach(function(j){ var hay = (j.title || j.name || '').toLowerCase(); if (!hay || hay.indexOf(t) < 0) return;
      push('Stories', j.title || j.name, 'How Work Moves', function(){ show('work'); }); });
    [['Map', 'map'], ['Full Map', 'map'], ['At a Glance', 'today'], ['Today', 'today', null, 'At a Glance'], ['Focus Map', 'map/focus'], ['Where Work Flows', 'map/flows'], ['Systems', 'systems'], ['How Work Moves', 'work'], ['Follow the Work', 'work'],
      ['Safety', 'safety'], ['Readiness Scorecard', 'safety'], ['What Needs Doing', 'safety', 'todo'], ['What Runs on Its Own', 'safety', 'auto'], ['Relay and AWS', 'relay'], ['AWS Requests', 'relay'], ['Storage', 'storage'], ['File Sizes', 'storage'], ['Claude API Usage', 'usage'], ['Claude Cost', 'usage'], ['Claude Console', 'usage'], ['History', 'history'], ['Vanessa and Perry', 'history', 'team'], ['Team Changes', 'history', 'team']]
      .concat(SAFE.map(function(x){ var o = OLD[x.toLowerCase()]; return [x, o[0], o[1]]; }))
      .filter(function(x){ return x[0].toLowerCase().indexOf(t) >= 0; }).filter(function(x, i, A){ return !x[3] || !A.some(function(y){ return y[0] === x[3]; }); })
      .forEach(function(x){ push('Sections', x[3] || x[0], x[1] === 'history' && x[2] ? 'History' : x[1] === 'safety' && x[0] !== 'Safety' ? 'Safety' : '', function(){ if (x[2]) goAt(x[1], x[2]); else show(x[1]); }); });
    ['Help', 'Who Keeps the Systems Updated', 'Safety Worker'].forEach(function(x, i){ if (x.toLowerCase().indexOf(t) >= 0) push('Sections', x, '', function(){ openHelp(i ? 'who' : 'help'); }); });
  };

  /* CN-183 (Dec 5, 2026): the Failures intro in the same words as Team HQ's (CN-182). Team HQ's drawing brings them once
     its CN-182 is live; until then the old intro is swapped for them here (only that exact old wording is touched).
     CN-190: the Change Notices, Failure Watcher and System-Wide Editor boxes link to Who Keeps the Systems Updated. */
  var FAIL_OLD = /reruns or fixes it, and you get one email/;
  var FAIL_NEW = 'Every 30 minutes the Failure Watcher looks at failed jobs, Power Automate flows and every system’s own health check. It fixes what is routine on its own and emails you only when something needs your approval, in plain words, and you can reply yes to approve. Everything else is in your Morning Summary each day.';
  var WHO_BOXES = ['Change Notices', 'Failure Watcher', 'System-Wide Editor', 'Safety Worker'];
  /* CN-193 (Dec 5, 2026, approved by Jonna): Needs You on Failures and the hero tile counts each job once (by wf), not
     each log row, and leaves out a job whose Needs You issue is closed (the watcher logs a newer Resolved row for it, or
     rewrites the row to Resolved). Every row still shows; only the numbers change. Once Team HQ's drawing counts the
     same way, setting them here changes nothing. Today's Needs You list uses the same rows (openFails). */
  function fT(v){ var n = Date.parse(v || ''); return isNaN(n) ? 0 : n; }
  /* A reminder for Jonna (kind "reminder" in the log, CN-369, Dec 8, 2026): a system's health check asked for it to reach
     her as a Needs You (notify "needs-you"), e.g. MISMO Money's monthly Snapdocs invoice. Nothing failed: it shows as an
     amber Reminder, never as a failed job. md() drops the bold and code marks the issue text carries. */
  function isRem(f){ return !!f && f.kind === 'reminder'; }
  function md(t){ return String(t || '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1'); }
  function openFails(){
    var cur = rec(), L = cur && cur.failures;
    if (!Array.isArray(L)) return null;
    L = L.filter(function(x){ return x && typeof x === 'object'; });
    var key = function(x){ return String(x.wf || ((x.repo || '') + '|' + (x.workflow || ''))); };
    var jon = function(x){ return /needs jonna/i.test(String(x.outcome || '')); };
    var open = {};
    L.forEach(function(x){ if (!jon(x)) return; var k = key(x);
      var closed = L.some(function(r){ return key(r) === k && /resolved/i.test(String(r.outcome || '')) &&
        (fT(r.at) > fT(x.at) || (fT(r.at) === fT(x.at) && fT(r.failed || r.at) > fT(x.failed || x.at))); });
      if (!closed && (!open[k] || fT(x.failed || x.at) > fT(open[k].failed || open[k].at))) open[k] = x; });
    return Object.keys(open).map(function(k){ return open[k]; });
  }
  function needYou(){ var L = openFails(); return L ? L.filter(function(f){ return !isRem(f); }).length : null; }
  function setText(e, v){ if (e && e.textContent !== v) e.textContent = v; }
  function countFix(){
    var n = needYou(); if (n == null) return;
    var big = wrap.querySelector('.cs-fsum .big');
    if (big) { setText(big.querySelector('b'), String(n)); setText(big.querySelector('span'), n === 1 ? 'needs you' : 'need you'); }
    var tile = wrap.querySelector('.cs-fsum .cs-lks [data-k="__jonna"]');
    if (tile) { setText(tile.querySelector('b'), String(n)); if (tile.classList.contains('you') !== !!n) tile.classList.toggle('you', !!n); }
    var em = wrap.querySelector('.cs-nav button[data-tab="Failures"] em'); setText(em, String(n));
    var st = wrap.querySelector('.cs-stat[data-k="fails"]');
    if (st) { if (st.hidden !== !n) st.hidden = !n; setText(st.querySelector('b'), String(n)); setText(st.querySelector('span'), n === 1 ? 'failed job needs you' : 'failed jobs need you'); }
  }
  function touch(){
    [].forEach.call(wrap.querySelectorAll('section.cs-band > .cs-sh p'), function(p){ if (FAIL_OLD.test(p.textContent)) p.textContent = FAIL_NEW; });
    countFix();
    if (drawn) {
      placeBar();
      if (page === 'map') { var t = teamSel(); if (t !== undefined && t !== SEL) SEL = t; }
    }
    var pn = wrap.querySelector('.cs-panel'), h3 = pn && pn.querySelector('.cs-ph h3'), pb = pn && pn.querySelector('.cs-pb');
    if (!h3 || !pb || WHO_BOXES.indexOf(h3.textContent.trim()) < 0 || pb.querySelector('.cs-who')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'cs-who'; b.textContent = 'Who keeps the systems updated →';
    b.addEventListener('click', function(){ openHelp('who'); }); pb.appendChild(b);
  }

  /* ---------- what is waiting on Jonna, and each system's light ---------- */
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function nStat(x){ var s = String(x.status || ''); return /^done/i.test(s) ? 'done' : /^not needed/i.test(s) ? 'nn' : /needs jonna/i.test(s) ? 'jonna' : 'wait'; }
  function dueOf(it){ var m, x; if (it.due) { x = new Date(it.due); if (!isNaN(x)) return x; }
    if ((m = /before ([A-Z][a-z]{2,8} \d{1,2}, \d{4})/.exec(it.t || ''))) { x = new Date(m[1]); if (!isNaN(x)) return x; }
    if ((m = /before ([A-Z][a-z]{2,8}) (\d{4})/.exec(it.t || ''))) { x = new Date(m[1] + ' 1, ' + m[2]); if (!isNaN(x)) return x; } return null; }
  function later(it){ var d = dueOf(it); return !!d && (d - new Date()) / 864e5 > 60; }   /* Team HQ's Coming Up Later: not counted until close */
  function when(v){ var t = fT(v); if (!t) return ''; var d = new Date(t), h = d.getHours(), ap = h < 12 ? 'AM' : 'PM'; h = h % 12 || 12; return MON[d.getMonth()] + ' ' + d.getDate() + ', ' + h + ':' + String(d.getMinutes()).padStart(2, '0') + ' ' + ap; }
  function gist(t, max){ var s = String(t || '').replace(/\s+/g, ' ').trim(); max = max || 180; if (s.length <= max) return s; s = s.slice(0, max); return s.slice(0, Math.max(s.lastIndexOf(' '), max - 20)).replace(/[,;:(\s]+$/, '') + '…'; }
  function cap(t){ t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); }
  function nk(t){ return String(t || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function sameName(a, b){ a = nk(a); b = nk(b); if (!a || !b) return false; if (a === b) return true; var s = a.length < b.length ? a : b, l = s === a ? b : a; return s.length >= 5 && (' ' + l + ' ').indexOf(' ' + s + ' ') >= 0; }
  /* which system a Failure Watcher row is about: its system name, the part before or inside brackets, or its job's name */
  function failSys(f){
    var S = sysList(), nm = String(f.system || ''), tries = [nm, nm.replace(/\s*\(.*\)\s*$/, ''), (/\(([^)]*)\)/.exec(nm) || [])[1] || ''];
    for (var i = 0; i < tries.length; i++) { var t = nk(tries[i]); if (!t) continue; var s = S.filter(function(x){ return nk(x.name) === t; })[0]; if (s) return s.id; }
    var w = nk(f.workflow), best = null; S.forEach(function(x){ var n = nk(x.name); if (n.length >= 5 && (w + ' ').indexOf(n + ' ') === 0 && (!best || n.length > nk(best.name).length)) best = x; });
    return best ? best.id : null;
  }
  var FIXED = /^\s*(resolved|fixed itself|passed on|not an issue)\b/i;
  function fixedOut(f){ return FIXED.test(String(f.outcome || '')); }
  function failKey(x){ return String(x.wf || ((x.repo || '') + '|' + (x.workflow || ''))); }
  function ranSince(f, cur){
    var t = fT(f.failed || f.at), k = failKey(f);
    if ((cur.failures || []).some(function(r){ return r && r !== f && failKey(r) === k && fixedOut(r) && fT(r.failed || r.at) > t; })) return true;
    return (cur.automations || []).some(function(g){ return ((g && g.items) || []).some(function(j){
      return j && j.lastRun && j.ok !== false && fT(j.lastRun) > t && jobFails(j).indexOf(f) >= 0; }); });
  }
  function healthOf(){
    var cur = rec() || {}, H = {}, now = Date.now(), S = sysList();
    S.forEach(function(s){ H[s.id] = { level: 'green', why: [] }; });
    var up = function(id, lv, why){ var h = H[id]; if (!h) return; var r = { green: 0, amber: 1, red: 2 }; if (r[lv] > r[h.level]) h.level = lv; if (why && h.why.indexOf(why) < 0) h.why.push(why); };
    /* the systems' own health reports, if the record carries them (data/health-report.json shape, README) */
    var reps = Array.isArray(cur.health) ? cur.health : cur.health && typeof cur.health === 'object' ? Object.keys(cur.health).map(function(k){ var r = cur.health[k]; return r && typeof r === 'object' ? Object.assign({ system: k }, r) : null; }).filter(Boolean) : [];
    S.forEach(function(s){ if (s.health && typeof s.health === 'object') reps.push(Object.assign({ system: s.name }, s.health)); });
    reps.forEach(function(r){ var s = S.filter(function(x){ return x.id === r.system || sameName(x.name, r.system); })[0]; if (!s) return;
      if (r.checkedAt && now - fT(r.checkedAt) > 36 * 36e5) up(s.id, 'amber', 'Its health report is more than 36 hours old.');
      (Array.isArray(r.problems) ? r.problems : []).forEach(function(p){ if (p && (p.level === 'red' || p.level === 'amber')) up(s.id, p.level, (p.name ? p.name + ': ' : '') + (p.note || '')); });
      if (r.level === 'red' || r.level === 'amber') up(s.id, r.level, r.note || 'Its health check says so.'); });
    (openFails() || []).forEach(function(f){ var id = failSys(f); if (id) up(id, isRem(f) ? 'amber' : 'red', isRem(f) ? 'A reminder for you: ' + (f.workflow || 'something to do') + '.' : (f.workflow || 'A job') + ' failed and needs you.'); });
    /* CN-271: a file in Connected Systems' own storage near the relay's 1 MB ceiling */
    var me = S.filter(function(x){ return x.id === 'csys' || sameName(x.name, 'Connected Systems'); })[0];
    if (me) Object.keys(SIZES).forEach(function(f){ var b = SIZES[f]; if (b <= CEIL) return;
      up(me.id, b > 0.9 * 1048576 ? 'red' : 'amber', f.split('/').pop() + ' is ' + Math.round(b / 1024).toLocaleString('en-US') + ' KB (' + b.toLocaleString('en-US') + ' bytes), over 70% of the save relay’s 1 MB limit (716,800 bytes).'); });
    /* CN-202 (Dec 5, 2026, approved by Jonna): a failure in the last 24 hours makes a system amber only while it is not
       yet fixed. Left out: rows whose outcome is Resolved, Fixed Itself, Passed On or Not an Issue (fixedOut), and rows
       whose job has run fine since (ranSince): a newer row for the same job with one of those outcomes, or an automation
       of the record matching the job (jobFails) whose lastRun is later and not ok === false. */
    (cur.failures || []).forEach(function(f){ if (!f || fixedOut(f) || ranSince(f, cur)) return; if (isRem(f)) return; var id = failSys(f); if (!id) return;
      if (now - fT(f.failed || f.at) < 24 * 36e5) up(id, 'amber', (f.workflow || 'A job') + ' failed ' + when(f.failed || f.at) + ' and isn’t fixed yet (' + String(f.outcome || 'Looked into') + ').'); });
    return H;
  }
  function needs(){
    var cur = rec() || {}, L = [], S = {}; sysList().forEach(function(s){ S[s.id] = s; });
    (Array.isArray(cur.notices) ? cur.notices : []).forEach(function(x){ if (!x || nStat(x) !== 'jonna') return;
      L.push({ kind: 'cn', n: x.n, full: String(x.status || ''), sysName: x.for || '', tag: 'Change Notice', title: x.n + ' · For ' + (x.for || ''), text: cap(gist(String(x.status || '').replace(/^needs jonna\s*[:.\-–—]?\s*/i, ''), 220)), sub: 'Posted ' + (x.posted || ''), act: 'Open in History', go: function(){ goItem('history', function(){ openNotice(x); }); } }); });
    (openFails() || []).forEach(function(f){ var id = failSys(f);
      if (isRem(f)) { L.push({ kind: 'rem', tag: 'Reminder', title: (f.workflow || 'A reminder') + (id && S[id] ? ' · ' + S[id].name : f.system ? ' · ' + f.system : ''), text: gist(md(f.cause || f.forJonna), 220), sub: 'Since ' + when(f.failed || f.at),
        link: f.link, act: f.link ? 'Open the Needs You Issue' : 'Open in History', go: function(){ goItem('history', function(){ openFail(f); }); } }); return; }
      L.push({ kind: 'fail', tag: 'Failed Job', title: (f.workflow || f.wf || 'A job') + (id && S[id] ? ' · ' + S[id].name : f.system ? ' · ' + f.system : ''), text: gist(md(f.forJonna || f.cause).replace(/^what'?s wrong:\s*/i, ''), 220), sub: 'Failed ' + when(f.failed || f.at),
        link: f.link, act: f.link ? 'Open the Needs You Issue' : 'Open in History', go: function(){ goItem('history', function(){ openFail(f); }); } }); });
    (Array.isArray(cur.todos) ? cur.todos : []).forEach(function(g){ (g.items || []).forEach(function(it){ if (!it || it.done || it.archivedAt || it.who !== 'You' || it.later || later(it)) return;   /* it.later: on hold by Jonna (Dec 5, 2026) */
      L.push({ kind: 'todo', full: String(it.d || '') + ' ' + String(it.src || ''), sysName: S[g.sys] ? S[g.sys].name : '', tag: 'To Rock Solid', title: it.t, text: gist(it.d, 200), sub: (S[g.sys] ? S[g.sys].name : '') + (it.kind ? ' · ' + it.kind : ''), act: 'Open in Safety', go: function(){ goItem('safety', function(){ openTodo(it, g.sys); }); } }); }); });
    /* One GitHub setting, many rows: every Change Notice and To Rock Solid item that waits only on a repository's Pages
       source being switched to GitHub Actions (which only a GitMISMO admin can do) becomes one item (Jonna, Dec 6, 2026:
       "yes" to showing it once instead of 18 rows). */
    var PG = /pages/i, GA = /github actions/i, set = {}, keep = [];
    L.forEach(function(x){
      var t = x.kind === 'cn' ? x.full : x.kind === 'todo' ? x.full : '';
      if (!t || !PG.test(t) || !GA.test(t) || !/settings|source/i.test(t)) { keep.push(x); return; }
      var m = t.match(/GitMISMO\/([A-Za-z0-9._-]+)/), k = m ? m[1].toLowerCase() : (x.sysName || '').toLowerCase();   /* one entry per repository, whatever the system is called */
      var e = set[k] || (set[k] = { name: x.sysName || '', repo: m ? m[1] : '', cn: [], pr: '' }); if (x.kind === 'cn' && x.sysName) e.name = x.sysName;
      var c = t.match(/CN-\d+/g); (c || []).forEach(function(n){ if (e.cn.indexOf(n) < 0) e.cn.push(n); }); if (x.n && e.cn.indexOf(x.n) < 0) e.cn.push(x.n);
      var pr = t.match(/https:\/\/github\.com\/GitMISMO\/[^\s)]+\/pull\/\d+/); if (pr && !e.pr) e.pr = pr[0];
    });
    var SET = Object.keys(set).map(function(k){ return set[k]; });
    /* a notice that names no repository joins its system's entry that does (Prospectus says only Sponsorship-Prospectus) */
    SET = SET.filter(function(e){ if (e.repo) return true; var o = SET.filter(function(x){ return x !== e && x.repo && x.name.toLowerCase() === e.name.toLowerCase(); })[0];
      if (!o) return true; e.cn.forEach(function(n){ if (o.cn.indexOf(n) < 0) o.cn.push(n); }); if (e.pr && !o.pr) o.pr = e.pr; return false; })
      .sort(function(a, b){ return a.name.localeCompare(b.name); });
    if (SET.length) {
      L = keep;
      L.unshift({ kind: 'todo', tag: 'GitHub Setting', title: 'Turn On Checks Before Publishing in ' + SET.length + (SET.length === 1 ? ' Repository' : ' Repositories'),
        text: 'Each system’s part is done. What’s left is one GitHub setting in each repository (Settings › Pages › Source › GitHub Actions), which only a GitMISMO admin can change. Until then each site publishes as before.',
        sub: SET.map(function(e){ return e.name; }).join(', '), act: 'See the List', go: function(){ openSetting(SET); } });
    }
    /* Relay asks are not on Needs You: they wait on the relay request, not on Jonna (Jonna, Dec 13, 2026: "let's not show that please
       on needs you it's a relay request"). Sending a request to MBA IT reaches her as its Needs Jonna Change Notice; the asks
       themselves are on Relay and AWS. */
    return L;
  }

  /* Working Now: moved from Safety to the top of At a Glance (Jonna, Dec 17, 2026: "i want to be able to quickly see what
     is currently working"). */
  function workingNow(){
    /* Working Now: what the systems are doing with their notices right now (Jonna, Dec 6, 2026: "when it's working can i
       get a indicated on the safety page?"). From docs.live, which Connected Systems Copy fills from the Change Notices run. */
    var LV = lastData && lastData.docs && lastData.docs.live;
    /* Only what is being worked on, with each system's notices, so she can see at a glance whether anything is running
       and what (Jonna, Dec 6, 2026: "don't need the finish or up next, just what it's working on"). */
    if (LV && LV.at) {
      var hm = function(t){ var d = new Date(t); return isNaN(d) ? '' : d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); };
      var fresh = Date.now() - Date.parse(LV.at) < 45 * 60e3, W = fresh && LV.running ? (LV.working || []) : [];
      var lc = el('section', 'cs2-card sf-live' + (W.length ? '' : ' idle')); lc.id = 'sf-live';
      var lh = el('div', 'cs2-ch');
      if (W.length) { var dot = el('span', 'sf-pulse'); dot.setAttribute('aria-hidden', 'true'); lh.appendChild(dot); }
      lh.appendChild(el('h2', null, 'Working Now'));
      lh.appendChild(el('small', null, (W.length ? W.length + (W.length === 1 ? ' system' : ' systems') + ' working. ' : 'Not working on anything right now. ') + 'Checked at ' + hm(LV.at) + '.'));
      lc.appendChild(lh);
      if (W.length) {
        var wl = el('div', 'sf-wl');
        W.forEach(function(x){
          var r = el('div', 'sf-w'), top = el('div', 'sf-wt');
          top.appendChild(el('b', null, x.name)); if (x.since) top.appendChild(el('span', null, 'Since ' + hm(x.since)));
          r.appendChild(top);
          var N = x.notices || [];
          if (N.length) { var u = el('ul'); N.forEach(function(nn){ var li = el('li'); li.appendChild(el('em', null, nn.n)); li.append(' ' + nn.what); u.appendChild(li); }); r.appendChild(u); }
          wl.appendChild(r);
        });
        lc.appendChild(wl);
      }
      return lc;
    }
    return null;
  }
  /* ---------- At a Glance (called Today until CN-212) ---------- */
  var tFilter = null;
  function paintToday(){
    var v = $('v-today'), L = needs(), H = healthOf(), S = sysList();
    v.textContent = '';
    var hd = el('div', 'cs2-head'); hd.appendChild(el('div', 'cs2-k', 'At a Glance')); hd.appendChild(el('h1', null, 'What Needs You and How Each System Is Doing')); v.appendChild(hd);
    var K = [['all', 'Needs You', L.length], ['rem', 'Reminders', 0], ['cn', 'Change Notices', 0], ['fail', 'Failed Jobs', 0], ['todo', 'To Rock Solid', 0]];
    L.forEach(function(x){ K.forEach(function(k){ if (k[0] === x.kind) k[2]++; }); });
    if (tFilter && !L.some(function(x){ return x.kind === tFilter; })) tFilter = null;
    var figs = el('div', 'cs2-figs');
    K.forEach(function(k){ var b = el('button', 'cs2-fig' + (k[0] === 'all' ? ' big' : '') + (k[2] && k[0] === 'all' ? ' you' : '')); b.type = 'button'; b.dataset.k = k[0];
      b.setAttribute('aria-pressed', String((tFilter || 'all') === k[0])); b.appendChild(el('b', null, String(k[2]))); b.appendChild(el('span', null, k[1]));
      b.disabled = !k[2] && k[0] !== 'all'; b.addEventListener('click', function(){ tFilter = k[0] === 'all' || tFilter === k[0] ? null : k[0]; paintToday(); }); figs.appendChild(b); });
    v.appendChild(figs);
    var wn = workingNow(); if (wn) v.appendChild(wn);
    var card = el('section', 'cs2-card'); var ch = el('div', 'cs2-ch'); ch.appendChild(el('h2', null, 'Needs You')); ch.appendChild(el('small', null, L.length ? 'Each one opens where you act on it.' : '')); card.appendChild(ch);
    var shown = L.filter(function(x){ return !tFilter || x.kind === tFilter; });
    if (!shown.length) card.appendChild(el('p', 'cs2-calm', 'Nothing is waiting on you. Every Change Notice, failed job, To Rock Solid item and relay request is with someone else or done.'));
    var list = el('div', 'ny-list');
    shown.forEach(function(x){ var r = el('div', 'ny-row ' + x.kind); r.dataset.kind = x.kind;
      var tx = el('div', 'tx'); var top = el('div', 'tt'); top.appendChild(el('span', 'ny-tag', x.tag)); top.appendChild(el('b', null, x.title)); tx.appendChild(top);
      if (x.text) tx.appendChild(el('p', null, x.text)); if (x.sub) tx.appendChild(el('small', null, x.sub)); r.appendChild(tx);
      var ac = el('div', 'ac');
      if (x.link) { var a = el('a', 'cs2-btn pri', x.act + ' ↗'); a.href = x.link; a.target = '_blank'; a.rel = 'noopener noreferrer'; ac.appendChild(a);
        var s2 = el('button', 'cs2-btn', 'See in History'); s2.type = 'button'; s2.addEventListener('click', x.go); ac.appendChild(s2); }
      else { var b = el('button', 'cs2-btn pri', x.act); b.type = 'button'; b.addEventListener('click', x.go); ac.appendChild(b); }
      r.appendChild(ac); list.appendChild(r); });
    if (shown.length) card.appendChild(list); v.appendChild(card);
    /* the health strip: one light per system */
    var hc = el('section', 'cs2-card'); var hh = el('div', 'cs2-ch'); hh.appendChild(el('h2', null, 'System Health'));
    var n = { red: 0, amber: 0, green: 0 }; S.forEach(function(s){ n[H[s.id].level]++; });
    var lg = el('div', 'hs-lg'); [['red', 'Red'], ['amber', 'Amber'], ['green', 'Green']].forEach(function(z){ var sp = el('span'); sp.appendChild(el('i', 'hs-dot ' + z[0])); sp.append(n[z[0]] + ' ' + z[1]); lg.appendChild(sp); });
    hh.appendChild(lg); hc.appendChild(hh);
    var strip = el('div', 'hs-strip'), R = { red: 0, amber: 1, green: 2 };
    var AO = areaOrder(); /* CN-199: red, then amber, then green; within each, area by area, most important first */
    S.slice().sort(function(a, b){ return R[H[a.id].level] - R[H[b.id].level] || (AO[a.id] - AO[b.id]) || a.name.localeCompare(b.name); }).forEach(function(s){ var h = H[s.id];
      var b = el('button', 'hs-l ' + h.level); b.type = 'button'; b.dataset.id = s.id; b.appendChild(el('i', 'hs-dot ' + h.level)); b.appendChild(el('span', null, s.name));
      b.title = h.why.length ? h.why.join(' ') : 'Nothing is failing now.'; b.setAttribute('aria-label', s.name + ', ' + h.level + (h.why.length ? ': ' + h.why.join(' ') : ''));
      b.addEventListener('click', function(){ show('systems/' + s.id); }); strip.appendChild(b); });
    hc.appendChild(strip);
    hc.appendChild(el('p', 'cs2-note', 'Red: a failed job of that system needs you, or its health report shows a red problem. Amber: something of it failed in the last 24 hours and isn’t fixed yet (not Resolved, Fixed Itself, Passed On or Not an Issue, and its job hasn’t run fine since), or its health report shows an amber problem, or a file in its own storage is over 70% of the save relay’s 1 MB limit. Point at a light for why; select it to open the system.'));
    v.appendChild(hc);
  }

  /* ---------- Systems: one page per system ---------- */
  var sysQ = '', syConn = 'both', syHist = { id: '', n: 5 };
  var ZONES = [['mba', 'MBA and Microsoft 365'], ['out', 'Outside MISMO'], ['eng', 'Engine Room']];
  function groupsOf(){ var cur = rec() || {}, A = cur.areas || {}, S = sysList(), G = [];
    Object.keys(A).forEach(function(a){ var L = S.filter(function(s){ return s.zone === 'apps' && s.area === a; }); if (L.length) G.push([A[a].name || a, L, A[a].c]); });
    var rest = S.filter(function(s){ return s.zone === 'apps' && !A[s.area]; }); if (rest.length) G.push(['Other Apps', rest, null]);
    ZONES.forEach(function(z){ var L = S.filter(function(s){ return s.zone === z[0]; }); if (L.length) G.push([z[1], L, null]); });
    var known = {}; G.forEach(function(g){ g[1].forEach(function(s){ known[s.id] = 1; }); }); var more = S.filter(function(s){ return !known[s.id]; }); if (more.length) G.push(['Other', more, null]);
    G.forEach(function(g){ g[1] = byRank(g[1]); }); return G; }
  function coverFor(id){ var cur = rec() || {}, K = cur.keyperson, out = [];
    ((K && K.people) || []).forEach(function(p){ var its = (p.items || []).filter(function(i){ return i && i.sys === id; }); if (its.length) out.push({ p: p, items: its }); }); return out; }
  function ownerOf(s, cov){
    if (s.owner) return String(s.owner);
    var acct = cov.filter(function(c){ return c.items.some(function(i){ return i.k === 'acct'; }); }).map(function(c){ return c.p.name; });
    if (acct.length) return acct.join(' and ');
    if (s.zone === 'mba') return 'MBA'; if (s.zone === 'out') return 'An outside service MISMO uses';
    return 'Jonna';
  }
  function paintSys(){
    var v = $('v-sys'), id = page.slice(8), s = sysBy(id), cur = rec() || {};
    v.textContent = '';
    var hd = el('div', 'cs2-head'); hd.appendChild(el('div', 'cs2-k', 'Systems')); hd.appendChild(el('h1', null, 'One Page per System')); v.appendChild(hd);
    var lay = el('div', 'sy-lay'); v.appendChild(lay);
    /* the list */
    var side = el('nav', 'sy-list'); side.setAttribute('aria-label', 'Every system');
    var f = el('label', 'cs2-find'); f.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>';
    var fi = el('input'); fi.type = 'search'; fi.placeholder = 'Find a system'; fi.setAttribute('aria-label', 'Find a system'); fi.value = sysQ; f.appendChild(fi); side.appendChild(f);
    var sel = el('select', 'sy-pick'); sel.setAttribute('aria-label', 'Choose a system');
    var box = el('div', 'sy-groups'); side.appendChild(sel); side.appendChild(box);
    var H = healthOf();
    var paintList = function(){ box.textContent = ''; var q = nk(sysQ);
      groupsOf().forEach(function(g){ var L = g[1].filter(function(x){ return !q || nk(x.name + ' ' + (x.what || '')).indexOf(q) >= 0; }); if (!L.length) return;
        box.appendChild(el('h3', null, g[0]));
        L.forEach(function(x){ var b = el('button', 'sy-it'); b.type = 'button'; b.dataset.id = x.id; if (x.id === id) b.setAttribute('aria-current', 'true');
          b.appendChild(el('i', 'hs-dot ' + (H[x.id] || {}).level)); b.appendChild(el('span', null, x.name)); b.addEventListener('click', function(){ show('systems/' + x.id); }); box.appendChild(b); }); });
      if (!box.children.length) box.appendChild(el('p', 'cs2-calm', 'No system matches “' + sysQ + '”.')); };
    fi.addEventListener('input', function(){ sysQ = fi.value; paintList(); });
    groupsOf().forEach(function(g){ var og = el('optgroup'); og.label = g[0]; g[1].forEach(function(x){ var o = el('option', null, x.name); o.value = x.id; if (x.id === id) o.selected = true; og.appendChild(o); }); sel.appendChild(og); });
    sel.addEventListener('change', function(){ show('systems/' + sel.value); });
    paintList(); lay.appendChild(side);
    var main = el('div', 'sy-main'); lay.appendChild(main);
    if (!s) { main.appendChild(el('p', 'cs2-calm', 'The map has no systems yet.')); return; }
    /* CN-209 (approved by Jonna, Dec 5, 2026: "i don't like all the big blank gaps on the systems page, can you reimagine
       please"). Every part is a full-width row, and the one pair (What It Does, Owner and Who Can Step In) stretches to the
       same height, so nothing ever sits beside a gap; a part with nothing in it is left out (never an empty card).
       1 the header band (with the six tiles, each jumping to its part), 2 Needs Attention (one list, most urgent first),
       3 Connections (one table, a row per partner in area order, Sends and Receives side by side), 4 the pair, 5 History. */
    var A = cur.areas || {}, by = {}; sysList().forEach(function(x){ by[x.id] = x; });
    var C = (cur.connections || []).filter(function(c){ return c && by[c.from] && by[c.to]; });
    var outs = C.filter(function(c){ return c.from === id && c.to !== id; }), ins = C.filter(function(c){ return c.to === id && c.from !== id; });
    var N = (cur.notices || []).filter(function(x){ return x && (nStat(x) === 'wait' || nStat(x) === 'jonna') && sameName(x.for, s.name); });
    var DN = (cur.notices || []).filter(function(x){ return x && (nStat(x) === 'done' || nStat(x) === 'nn') && sameName(x.for, s.name); });
    var F = (cur.failures || []).filter(function(x){ return x && failSys(x) === id; }).sort(function(a, b){ return fT(b.failed || b.at) - fT(a.failed || a.at); });
    var F30 = F.filter(function(x){ return Date.now() - fT(x.failed || x.at) < 30 * 864e5; });
    var NJ = (openFails() || []).filter(function(x){ return failSys(x) === id; });
    var T = []; (cur.todos || []).forEach(function(g){ if (g.sys === id) (g.items || []).forEach(function(it){ if (it && !it.done) T.push(it); }); });
    var rq = lastData && lastData.docs && lastData.docs.requests; ((rq && rq.items) || []).forEach(function(it){ if (it && !it.done && it.sys === id) T.push(Object.assign({ who: 'You', kind: 'Relay Request', __req: 1 }, it)); });
    var isKey = function(it){ return /\b(keys?|token)\b/i.test(it.t || ''); }, keys = T.filter(isKey), todo = T.filter(function(it){ return !isKey(it); });
    var cov = coverFor(id), h = H[id] || { level: 'green', why: [] }, empty = [];
    if (syHist.id !== id) { syHist = { id: id, n: 5 }; syConn = 'both'; }
    var jump = function(sel, then){ if (then) then(); var e = main.querySelector(sel); if (e) { e.scrollIntoView({ block: 'start', behavior: 'smooth' }); var f = e.querySelector('h3'); if (f) { f.tabIndex = -1; try { f.focus({ preventScroll: true }); } catch (x) {} } } };

    /* 1. the header band: area, name, status, owner, the light and its reason on one line, the map buttons, the six tiles */
    var top = el('section', 'sy-top'); top.id = 'sy-top'; top.style.setProperty('--ac', s.zone === 'apps' && A[s.area] ? 'var(' + A[s.area].c + ')' : 'var(--ink-3)');
    var hd = el('div', 'sy-hd');
    hd.appendChild(el('div', 'cs2-k', s.zone === 'apps' && A[s.area] ? A[s.area].name : (ZONES.filter(function(z){ return z[0] === s.zone; })[0] || [0, ''])[1]));
    hd.appendChild(el('h2', null, s.name));
    var meta = el('div', 'sy-meta'); meta.appendChild(el('span', 'cs2-tag ' + nk(s.status).replace(/ /g, '-'), s.status || 'Live'));
    meta.appendChild(el('span', 'sy-own', 'Owner: ' + ownerOf(s, cov)));
    var hl = el('span', 'sy-health'); hl.appendChild(el('i', 'hs-dot ' + h.level)); hl.append(h.level === 'green' ? 'Healthy' : h.level === 'amber' ? 'Worth a Look' : 'Needs You'); meta.appendChild(hl);
    var why = el('span', 'sy-why', h.why.length ? h.why.join(' ') : 'Nothing is failing now.'); why.title = why.textContent; meta.appendChild(why);
    hd.appendChild(meta); top.appendChild(hd);
    var acts = el('div', 'sy-acts');
    [['Show on the Full Map', 'map'], ['Show on the Focus Map', 'map/focus']].forEach(function(a){ var b = el('button', 'cs2-btn', a[0]); b.type = 'button'; b.addEventListener('click', function(){ SEL = id; show(a[1]); if (a[1] === 'map') setTimeout(function(){ var mw = wrap.querySelector('.cs-mapwrap'); if (mw) mw.scrollIntoView({ block: 'start' }); }, 80); }); acts.appendChild(b); });
    top.appendChild(acts);
    var figs = el('div', 'cs2-figs sm sy-tiles');
    [[outs.length, 'Sends', 'out', '#sy-conn'], [ins.length, 'Receives', 'in', '#sy-conn'], [N.length, 'Open Change Notices', 'cn', '#sy-na'], [F30.length, 'Failures in the Last 30 Days', 'fail', '#sy-hist'], [todo.length, 'To Rock Solid', 'todo', '#sy-na'], [keys.length, 'Keys', 'key', '#sy-na']].forEach(function(x){
      var d = el('button', 'cs2-fig'); d.type = 'button'; d.dataset.k = x[2]; d.appendChild(el('b', null, String(x[0]))); d.appendChild(el('span', null, x[1]));
      d.disabled = !x[0]; d.title = x[0] ? 'Go to ' + (x[3] === '#sy-conn' ? 'Connections' : x[3] === '#sy-hist' ? 'History' : 'Needs Attention') : 'None';
      d.addEventListener('click', function(){ jump(x[3], x[3] === '#sy-conn' ? function(){ syConn = x[2]; paintConn(); } : null); }); figs.appendChild(d); });
    top.appendChild(figs); main.appendChild(top);

    /* 2. Needs Attention: everything open for it in one list, most urgent first; one calm line when nothing is */
    var NA = [], whoOf = function(it){ return it.who === 'You' ? 'Jonna' : it.who === 'claude' ? claudeWho(s.id) : it.who || ''; };
    NJ.forEach(function(f){ if (isRem(f)) { NA.push({ u: 0, k: 'fail', tag: 'Reminder', t: f.workflow || 'A reminder', sub: 'Since ' + when(f.failed || f.at) + (f.cause ? ' · ' + gist(md(f.cause), 140) : ''), who: 'Needs Jonna', you: 1, go: function(){ openFail(f); } }); return; }
      NA.push({ u: 0, k: 'fail', tag: 'Failure', t: (f.workflow || f.wf || 'A job') + ' failed', sub: 'Failed ' + when(f.failed || f.at) + (f.cause ? ' · ' + gist(f.cause, 140) : ''), who: 'Needs Jonna', you: 1, go: function(){ openFail(f); } }); });
    N.forEach(function(x){ var j = nStat(x) === 'jonna'; NA.push({ u: j ? 1 : 4, k: 'cn', tag: 'Change Notice', t: x.n + ': ' + gist(plainWhat(x.what), 150), sub: 'Posted ' + (x.posted || '') + (x.from ? ' · From ' + x.from : ''), who: j ? 'Needs Jonna' : 'In Progress', you: j, go: function(){ openNotice(x); } }); });
    keys.forEach(function(it){ var d = dueOf(it), days = d ? (d - new Date()) / 864e5 : null, soon = d && days <= 60;
      NA.push({ u: soon ? 2 : 6, d: d ? +d : 9e15, k: 'key', tag: 'Key', t: it.t, sub: [it.kind, d ? (days < 0 ? 'ran out ' : 'due ') + fmtD(d) + (soon && days >= 0 ? ', within 60 days' : '') : 'no date'].filter(Boolean).join(' · '), who: whoOf(it), you: it.who === 'You' || (d && days < 0), sw: swWord(it), go: function(){ if (it.__req) openReq(it); else openTodo(it, id); } }); });
    todo.forEach(function(it){ var d = dueOf(it);
      NA.push({ u: it.who === 'You' ? 3 : 5, d: d ? +d : 9e15, k: it.__req ? 'req' : 'todo', tag: it.__req ? 'Relay Request' : 'To Rock Solid', t: it.t, sub: [it.kind, d ? 'due ' + fmtD(d) : ''].filter(Boolean).join(' · '), who: whoOf(it), you: it.who === 'You', sw: swWord(it), go: function(){ if (it.__req) openReq(it); else openTodo(it, id); } }); });
    NA.forEach(function(x, i){ x.i = i; if (x.d == null) x.d = 9e15; });
    NA.sort(function(a, b){ return a.u - b.u || (!!b.sw - !!a.sw) || a.d - b.d || a.i - b.i; });
    if (NA.length) {
      var na = el('section', 'cs2-card sy-na'); na.id = 'sy-na'; var nh = el('div', 'cs2-ch'); nh.appendChild(el('h3', null, 'Needs Attention')); nh.appendChild(el('em', null, String(NA.length))); nh.appendChild(el('small', null, 'Most urgent first. Select one for its detail.')); na.appendChild(nh);
      NA.forEach(function(x){ var r = el('button', 'na-row'); r.type = 'button'; r.dataset.kind = x.k;
        var k = el('span', 'na-k ' + x.k); k.appendChild(el('i')); k.append(x.tag); r.appendChild(k);
        var tx = el('span', 'tx'); tx.appendChild(el('b', null, x.t)); if (x.sub) tx.appendChild(el('small', null, x.sub)); r.appendChild(tx);
        var rt = el('span', 'rt'); if (x.who) rt.appendChild(el('span', 'cs2-tag' + (x.you ? ' you' : ''), x.who)); if (x.sw) rt.appendChild(el('span', 'cs2-tag sw', x.sw)); r.appendChild(rt);
        r.addEventListener('click', x.go); na.appendChild(r); });
      main.appendChild(na);
    } else { var calm = el('p', 'sy-calm', 'Nothing needs attention: no failure is waiting on Jonna, no Change Notice is open, nothing is left on To Rock Solid and no key is due.'); calm.id = 'sy-na'; main.appendChild(calm); }

    /* 3. Connections: one table, a row per partner (in area order), what it sends and receives side by side */
    var P = {}; outs.forEach(function(c){ (P[c.to] = P[c.to] || { o: [], i: [] }).o.push(c); }); ins.forEach(function(c){ (P[c.from] = P[c.from] || { o: [], i: [] }).i.push(c); });
    var AO = areaOrder(), pids = Object.keys(P).sort(function(a, b){ return (AO[a] != null ? AO[a] : 9999) - (AO[b] != null ? AO[b] : 9999) || by[a].name.localeCompare(by[b].name); });
    var HOW = { auto: 'Automatic', hand: 'By a Person', soon: 'Not Live Yet' };
    var cc = null, paintConn = function(){};
    if (pids.length) {
      cc = el('section', 'cs2-card sy-conn'); cc.id = 'sy-conn'; var chh = el('div', 'cs2-ch'); chh.appendChild(el('h3', null, 'Connections')); chh.appendChild(el('em', null, String(pids.length)));
      chh.appendChild(el('small', null, (pids.length === 1 ? '1 partner system' : pids.length + ' partner systems') + ', area by area. Select a name to open its page.'));
      var seg = el('div', 'cs2-seg sy-cf'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Show');
      [['both', 'Both'], ['out', 'Sends'], ['in', 'Receives']].forEach(function(f){ var b = el('button', null, f[1]); b.type = 'button'; b.dataset.f = f[0]; b.disabled = (f[0] === 'out' && !outs.length) || (f[0] === 'in' && !ins.length); b.addEventListener('click', function(){ syConn = f[0]; paintConn(); }); seg.appendChild(b); });
      chh.appendChild(seg); cc.appendChild(chh);
      var tw = el('div', 'sy-ctw'); cc.appendChild(tw);
      var ccell = function(L, cls, lbl){ var td = el('td', cls); td.dataset.l = lbl; if (!L.length) { td.classList.add('empty'); td.appendChild(el('span', 'none', 'Nothing')); return td; }
        var ul = el('ul'); L.forEach(function(x){ var li = el('li', null, x.what || ''); li.appendChild(el('span', 'cs2-tag how-' + (x.how || 'auto'), HOW[x.how] || HOW.auto)); ul.appendChild(li); }); td.appendChild(ul); return td; };
      paintConn = function(){
        if (['both', 'out', 'in'].indexOf(syConn) < 0 || (syConn === 'out' && !outs.length) || (syConn === 'in' && !ins.length)) syConn = 'both';
        [].forEach.call(seg.querySelectorAll('button'), function(b){ b.setAttribute('aria-pressed', String(b.dataset.f === syConn)); });
        tw.textContent = ''; var t = el('table', 'sy-ct f-' + syConn); t.setAttribute('aria-label', 'Connections of ' + s.name);
        var th = el('thead'), tr = el('tr'); [['Partner', 'c-p'], ['What It Sends', 'c-out'], ['What It Receives', 'c-in']].forEach(function(z){ var e = el('th', z[1], z[0]); e.scope = 'col'; tr.appendChild(e); }); th.appendChild(tr); t.appendChild(th);
        var tb = el('tbody');
        pids.forEach(function(pid){ var p = P[pid]; if ((syConn === 'out' && !p.o.length) || (syConn === 'in' && !p.i.length)) return;
          var row = el('tr'); row.dataset.id = pid; var ph = el('th', 'c-p'); ph.scope = 'row'; var pa = by[pid].zone === 'apps' && A[by[pid].area];
          var pb = el('button', 'sy-pn'); pb.type = 'button'; var dot = el('i', 'sy-ad'); dot.style.background = pa ? 'var(' + A[by[pid].area].c + ')' : 'var(--ink-3)'; pb.appendChild(dot); pb.append(by[pid].name);
          pb.addEventListener('click', function(){ show('systems/' + pid); }); ph.appendChild(pb);
          ph.appendChild(el('small', null, pa ? A[by[pid].area].name : (ZONES.filter(function(z){ return z[0] === by[pid].zone; })[0] || [0, ''])[1])); row.appendChild(ph);
          row.appendChild(ccell(p.o, 'c-out', 'Sends')); row.appendChild(ccell(p.i, 'c-in', 'Receives')); tb.appendChild(row); });
        t.appendChild(tb); tw.appendChild(t); };
      paintConn(); main.appendChild(cc);
    } else empty.push('sends nothing to and receives nothing from another system');

    /* 4. What It Does, and Owner and Who Can Step In, side by side at the same height */
    var pair = el('div', 'sy-pair'); main.appendChild(pair);
    var c1 = el('section', 'cs2-card'); c1.id = 'sy-what'; var h1 = el('div', 'cs2-ch'); h1.appendChild(el('h3', null, 'What It Does')); c1.appendChild(h1);
    c1.appendChild(el('p', null, s.what || 'The map doesn’t describe it yet.'));
    if (s.statusNote) c1.appendChild(el('p', 'sy-note', s.statusNote));
    var dl = el('dl', 'sy-dl'); [['Where', s.where], ['Replaced', s.replaced]].forEach(function(r){ if (!r[1]) return; dl.appendChild(el('dt', null, r[0])); dl.appendChild(el('dd', null, r[1])); }); if (dl.children.length) c1.appendChild(dl);
    pair.appendChild(c1);
    var c2 = el('section', 'cs2-card'); c2.id = 'sy-who'; var h2 = el('div', 'cs2-ch'); h2.appendChild(el('h3', null, 'Owner and Who Can Step In')); c2.appendChild(h2);
    c2.appendChild(el('p', null, 'Owner: ' + ownerOf(s, cov) + '.'));
    var KW = { acct: 'On their account', hands: 'Done by hand', cover: 'Can step in' };
    if (cov.length) cov.forEach(function(c){ var w = el('div', 'sy-cov'); var b = el('b', null, c.p.name); w.appendChild(b); if (c.p.role) w.appendChild(el('small', null, ' ' + c.p.role));
      var ul = el('ul'); c.items.forEach(function(i){ var li = el('li'); li.appendChild(el('span', 'cs2-tag', KW[i.k] || i.k)); li.append(' ' + (i.t || '')); if (i.d) li.appendChild(el('small', null, ' ' + gist(i.d, 160))); ul.appendChild(li); }); w.appendChild(ul);
      if (c.p.backup) w.appendChild(el('p', 'sy-note', 'Backup: ' + c.p.backup)); c2.appendChild(w); });
    else c2.appendChild(el('p', 'sy-note', 'Coverage doesn’t list it as leaning on one person.'));
    pair.appendChild(c2);

    /* 5. History, last and compact: failures and finished notices, one line each, newest first, 5 shown, Show More up to 20 */
    var HI = F.map(function(f){ return { t: fT(f.failed || f.at), k: 'fail', what: isRem(f) ? 'Reminder: ' + (f.workflow || 'something to do') : (f.workflow || f.wf || 'A job') + ' failed' + (f.cause ? ': ' + gist(f.cause, 140) : ''), tag: f.outcome || 'Looked Into', you: /needs jonna/i.test(f.outcome || ''), go: function(){ openFail(f); } }; })
      .concat(DN.map(function(x){ var m = /^(?:done|not needed)\D{0,12}?([A-Z][a-z]{2,8}\.? \d{1,2}, \d{4})/i.exec(String(x.status || '').trim()), t = Date.parse(m ? m[1] : x.posted || '');
        return { t: isNaN(t) ? 0 : t + 86399e3, k: 'cn', what: x.n + ': ' + gist(plainWhat(x.what), 140), tag: nWord(x), go: function(){ openNotice(x); } }; }));
    HI.sort(function(a, b){ return b.t - a.t; });
    if (HI.length) {
      var hc = el('section', 'cs2-card sy-hist'); hc.id = 'sy-hist'; var hh = el('div', 'cs2-ch'); hh.appendChild(el('h3', null, 'History')); hh.appendChild(el('em', null, String(HI.length))); hh.appendChild(el('small', null, 'Failures and finished Change Notices, newest first.')); hc.appendChild(hh);
      var hl2 = el('div', 'sy-hl'); hc.appendChild(hl2);
      var paintH = function(){ hl2.textContent = ''; var n = Math.min(syHist.n, HI.length);
        HI.slice(0, n).forEach(function(x){ var r = el('button', 'sy-hrow'); r.type = 'button'; r.dataset.kind = x.k; r.appendChild(el('time', null, x.t ? fmtD(new Date(x.t)) : ''));
          var w = el('span', 'wh', x.what); w.title = x.what; r.appendChild(w); r.appendChild(el('span', 'cs2-tag' + (x.you ? ' you' : ''), x.tag)); r.addEventListener('click', x.go); hl2.appendChild(r); });
        var ft = el('div', 'sy-hft');
        if (n < Math.min(HI.length, 20)) { var mb = el('button', 'cs2-btn', 'Show More'); mb.type = 'button'; mb.addEventListener('click', function(){ syHist.n = Math.min(syHist.n + 5, 20); paintH(); }); ft.appendChild(mb); }
        if (HI.length > n) { var ob = el('button', 'cs2-btn', 'And ' + (HI.length - n) + ' Older, in History'); ob.type = 'button'; ob.addEventListener('click', function(){ hKind = 'all'; hSys = id; hQ = ''; hShow = 60; show('history'); }); ft.appendChild(ob); }
        if (ft.children.length) hl2.appendChild(ft); };
      paintH(); main.appendChild(hc);
    } else empty.push('has no failures or finished Change Notices yet');
    if (empty.length) { var e = el('p', 'sy-none'); e.textContent = s.name + ' ' + empty.join(', and ') + '.'; main.appendChild(e); }
  }

  /* ---------- Focus Map and Where Work Flows (built from mismo-connections designs/connected-systems-focus-map.html) ---------- */
  var FOCUS = (function(){
    var host = $('v-focus'), sig = '', mode = 'map', D = null, S = {}, C = [], T = {}, stage, wg, rail, legend, q, flow;
    var howWord = { auto: 'automatic', hand: 'by a person', soon: 'not live yet' };
    /* one short line for the view that is showing (Jonna, Dec 5, 2026: the old line ran for both views and sat out of line) */
    var LEDE = { map: 'Pick any system to see everything it sends and receives. The rest steps back; the shared plumbing every app uses sits in the Engine Room underneath.',
      flow: 'Each square counts the hand-offs from the area on the left to the area across the top. Select a square to list them.' };
    function areaColor(a){ var A = D.areas || {}; return A[a] && A[a].c ? 'var(' + A[a].c + ')' : 'var(--ink-3)'; }
    function build(){
      var cur = rec(); if (!cur) return false;
      var s2 = JSON.stringify([cur.systems, cur.connections, cur.areas]); if (s2 === sig) return true; sig = s2;
      D = cur; S = {}; (cur.systems || []).forEach(function(s){ S[s.id] = s; });
      C = (cur.connections || []).filter(function(c){ return c && S[c.from] && S[c.to]; });
      host.textContent = '';
      var lede = el('p', 'fm-lede'); lede.id = 'fm-lede'; lede.textContent = LEDE.map;
      host.appendChild(lede);
      var bar = el('div', 'fm-bar');
      var sl = el('label', 'cs2-find fm-q'); sl.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>'; q = el('input'); q.type = 'search'; q.placeholder = 'Find a system'; q.setAttribute('aria-label', 'Find a system'); sl.appendChild(q); bar.appendChild(sl);
      host.appendChild(bar);
      var lay = el('div', 'fm-lay'); host.appendChild(lay);
      stage = el('section', 'fm-stage'); lay.appendChild(stage);
      rail = el('aside', 'fm-rail'); rail.setAttribute('aria-live', 'polite'); lay.appendChild(rail);
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'fm-wires'); svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = '<defs><marker id="fm-ah-in" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--fm-in)"/></marker><marker id="fm-ah-out" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--fm-out)"/></marker></defs><g></g>';
      stage.appendChild(svg); wg = svg.querySelector('g');
      var cols = el('div', 'fm-cols'); stage.appendChild(cols);
      var zm = el('div', 'fm-zone'); zm.appendChild(el('h3', null, 'MBA and Microsoft 365')); cols.appendChild(zm);
      var areas = el('div', 'fm-areas'); cols.appendChild(areas);
      var zo = el('div', 'fm-zone'); zo.appendChild(el('h3', null, 'Outside MISMO')); cols.appendChild(zo);
      var A = Object.keys(D.areas || {}), PLAN = [['mem', 'cert'], ['std'], ['evt', 'mkt'], ['ops']];
      var planned = PLAN.every(function(c){ return c.every(function(a){ return A.indexOf(a) >= 0; }); }) && A.every(function(a){ return PLAN.some(function(c){ return c.indexOf(a) >= 0; }); });
      var colsA = planned ? PLAN : [[], [], [], []]; if (!planned) A.forEach(function(a, i){ colsA[i % 4].push(a); });
      colsA.forEach(function(col){ var cd = el('div', 'fm-acol'); areas.appendChild(cd); col.forEach(function(a){
        var L = byRank((D.systems || []).filter(function(s){ return s.zone === 'apps' && s.area === a; })); if (!L.length) return; /* CN-199 */
        var box = el('div', 'fm-area'); box.style.setProperty('--ac', areaColor(a)); box.appendChild(el('h3', null, (D.areas[a] || {}).name || a));
        var t = el('div', 'fm-tiles'); L.forEach(function(s){ t.appendChild(tile(s)); }); box.appendChild(t); cd.appendChild(box); }); });
      (D.systems || []).filter(function(s){ return s.zone === 'apps' && !(D.areas || {})[s.area]; }).forEach(function(s){ zo.appendChild(tile(s)); });
      (D.systems || []).filter(function(s){ return s.zone === 'mba'; }).forEach(function(s){ zm.appendChild(tile(s)); });
      (D.systems || []).filter(function(s){ return s.zone === 'out'; }).forEach(function(s){ zo.appendChild(tile(s)); });
      var eng = el('div', 'fm-engine'); eng.appendChild(el('h3', null, 'Engine Room · Every App Runs on These')); var et = el('div', 'fm-tiles'); eng.appendChild(et);
      (D.systems || []).filter(function(s){ return s.zone === 'eng'; }).forEach(function(s){ et.appendChild(tile(s)); });
      eng.appendChild(el('div', 'fm-note', 'Pick one of these to see its own connections.')); stage.appendChild(eng);
      flow = el('div', 'fm-flow'); stage.appendChild(flow);
      legend = el('div', 'fm-legend');
      legend.innerHTML = '<span><i class="out"></i>Sends To</span><span><i class="in"></i>Receives From</span><span><i></i>Automatic</span><span><i class="hand"></i>By a Person</span><span><i class="soon"></i>Not Live Yet</span><span><b class="fm-dot"></b>Live</span><span><b class="fm-dot Launching"></b>Launching</span><span><b class="fm-dot Building"></b>Building</span>';
      stage.appendChild(legend);
      T = {}; [].forEach.call(stage.querySelectorAll('.fm-tile'), function(t){ T[t.dataset.id] = t; });
      q.addEventListener('input', function(){ var v = q.value.trim().toLowerCase(); [].forEach.call(stage.querySelectorAll('.fm-tile'), function(t){ t.classList.toggle('hit', !!v && S[t.dataset.id].name.toLowerCase().indexOf(v) >= 0); }); });
      q.addEventListener('keydown', function(e){ if (e.key !== 'Enter') return; var v = q.value.trim().toLowerCase(); if (!v) return; var hit = (D.systems || []).filter(function(s){ return s.name.toLowerCase().indexOf(v) >= 0; })[0]; if (hit) { if (mode !== 'map') show('map/focus'); pick(hit.id); } });
      return true;
    }
    function tile(s){
      var b = el('button', 'fm-tile'); b.type = 'button'; b.dataset.id = s.id;
      b.style.setProperty('--ac', s.zone === 'apps' ? areaColor(s.area) : 'var(--ink-3)');
      var n = C.filter(function(c){ return c.from === s.id || c.to === s.id; }).length;
      b.appendChild(el('span', 'fm-dot ' + String(s.status || '').replace(/[^A-Za-z]/g, ''))); b.appendChild(el('span', 'nm', s.name)); b.appendChild(document.createTextNode(' ')); var ct = el('span', 'ct', String(n)); ct.title = 'connections'; b.appendChild(ct);
      b.setAttribute('aria-label', s.name + ' ' + n + (n === 1 ? ' connection' : ' connections') + (s.status ? ', ' + s.status : '')); /* CN-244: starts with the tile's own words (name, then its count) */
      b.addEventListener('click', function(){ pick(SEL === s.id ? null : s.id); });
      b.addEventListener('mouseenter', function(){ if (!SEL && mode === 'map') draw(s.id, true); });
      b.addEventListener('mouseleave', function(){ if (!SEL && mode === 'map') draw(null); });
      return b;
    }
    function rel(e){ var r = e.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { l: r.left - s.left, t: r.top - s.top, w: r.width, h: r.height }; }
    function center(e){ var r = rel(e); return { x: r.l + r.w / 2, y: r.t + r.h / 2 }; }
    function anchor(e, to){ var r = rel(e), cx = r.l + r.w / 2, cy = r.t + r.h / 2, dx = to.x - cx, dy = to.y - cy;
      if (Math.abs(dx) * r.h > Math.abs(dy) * r.w) return { x: cx + Math.sign(dx) * r.w / 2, y: cy }; return { x: cx, y: cy + Math.sign(dy) * r.h / 2 }; }
    function draw(id, light){
      if (!wg) return; wg.textContent = ''; stage.classList.toggle('focus', !!id && !!T[id]);
      [].forEach.call(stage.querySelectorAll('.fm-tile'), function(t){ t.classList.remove('on', 'in', 'out', 'both', 'self'); });
      if (!id || !T[id] || mode !== 'map') return;
      T[id].classList.add('self'); /* CN-201: every connection, Engine Room ones included */
      var mine = C.filter(function(c){ return (c.from === id || c.to === id) && c.from !== c.to; });
      var dir = {}; mine.forEach(function(c){ var o = c.from === id ? c.to : c.from, k = c.from === id ? 'out' : 'in'; dir[o] = dir[o] && dir[o] !== k ? 'both' : k; });
      Object.keys(dir).forEach(function(o){ if (T[o]) T[o].classList.add('on', dir[o]); });
      var seen = {};
      mine.forEach(function(c){ var out = c.from === id, other = out ? c.to : c.from, key = other + (out ? '>' : '<'); if (seen[key]) return; seen[key] = 1;
        var a = T[c.from], b = T[c.to]; if (!a || !b) return;
        var pa = anchor(a, center(b)), pb = anchor(b, center(a)), off = dir[other] === 'both' ? (out ? -5 : 5) : 0;
        var mx = (pa.x + pb.x) / 2, my = (pa.y + pb.y) / 2, bend = Math.min(80, Math.hypot(pb.x - pa.x, pb.y - pa.y) * .18);
        var nx = -(pb.y - pa.y), ny = (pb.x - pa.x), L = Math.hypot(nx, ny) || 1, qx = mx + nx / L * (bend + off * 3), qy = my + ny / L * (bend + off * 3);
        var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.setAttribute('d', 'M' + (pa.x + off) + ',' + (pa.y + off) + ' Q' + qx + ',' + qy + ' ' + (pb.x + off) + ',' + (pb.y + off));
        var how = C.filter(function(x){ return x.from === c.from && x.to === c.to; }).map(function(x){ return x.how || 'auto'; });
        var st = how.indexOf('auto') >= 0 ? 'auto' : how.indexOf('hand') >= 0 ? 'hand' : 'soon';
        p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'var(--fm-' + (out ? 'out' : 'in') + ')'); p.setAttribute('stroke-width', light ? 1.6 : 2.2); p.setAttribute('stroke-linecap', 'round');
        p.setAttribute('class', 'fm-line ' + (out ? 'out' : 'in') + ' ' + st);
        if (st === 'hand') p.setAttribute('stroke-dasharray', '6 5'); if (st === 'soon') p.setAttribute('stroke-dasharray', '1.5 5');
        p.setAttribute('marker-end', 'url(#fm-ah-' + (out ? 'out' : 'in') + ')'); p.setAttribute('opacity', light ? .75 : .95); wg.appendChild(p); });
    }
    function group(list, k){ var g = {}; list.forEach(function(c){ (g[c[k]] = g[c[k]] || []).push(c); }); return Object.keys(g).map(function(x){ return [x, g[x]]; }).sort(function(a, b){ return b[1].length - a[1].length; }); }
    function partner(pid, list){ var w = el('div', 'fm-partner'); var b = el('button', null, S[pid].name); b.type = 'button'; b.addEventListener('click', function(){ pick(pid); }); w.appendChild(b);
      var ul = el('ul'); list.forEach(function(c){ var li = el('li', null, c.what || ''); if (c.how && c.how !== 'auto') li.appendChild(el('span', 'cs2-tag', howWord[c.how] || c.how)); ul.appendChild(li); }); w.appendChild(ul); return w; }
    function railFor(id){
      rail.textContent = ''; rail.appendChild(rwBtn('fm-wb'));
      if (mode === 'flow') { rail.appendChild(el('h2', null, 'Where Work Flows')); rail.appendChild(el('p', 'fm-empty', 'Select a square to list the hand-offs between two groups.')); return; }
      if (!id || !S[id]) {
        rail.appendChild(el('h2', null, 'Pick a System')); rail.appendChild(el('div', 'fm-sub', 'As of ' + longDate([D.checkedOn || '', D.asOf || ''].sort().pop())));   /* checkedOn: confirmed current today by the copy (Dec 19, 2026) */
        var p = el('p', 'fm-empty'); p.innerHTML = 'Select any box to see <b>what it sends</b>, <b>what it receives</b> and from whom, in plain words. Select it again, or press Esc, to step back.'; rail.appendChild(p);
        var st = el('div', 'fm-stats'); /* the same three numbers, counted the same way, as the Map's hero (Jonna, Dec 5, 2026: "these don't align") */ [[(D.systems || []).filter(function(s){ return s.zone === 'apps'; }).length, 'MISMO systems'], [C.filter(function(c){ return c.how !== 'hand' && c.how !== 'soon' && !c.quiet; }).length, 'automatic hand-offs'], [(D.automations || []).reduce(function(n, g){ return n + ((g && g.items) || []).length; }, 0), 'jobs that run on their own']].forEach(function(x){ var d = el('div'); d.appendChild(el('b', null, String(x[0]))); d.appendChild(el('span', null, x[1])); st.appendChild(d); });
        rail.appendChild(st); rail.appendChild(el('p', 'fm-empty', 'The number on each box counts all its connections.')); return; }
      var s = S[id]; /* CN-201: all of them, Engine Room ones included */
      var outs = C.filter(function(c){ return c.from === id && c.to !== id; }), ins = C.filter(function(c){ return c.to === id && c.from !== id; });
      rail.appendChild(el('h2', null, s.name)); var sub = el('div', 'fm-sub'); sub.appendChild(el('span', 'fm-dot ' + String(s.status || '').replace(/[^A-Za-z]/g, ''))); sub.append((s.status || '') + (s.area && D.areas[s.area] ? ' · ' + D.areas[s.area].name : '')); rail.appendChild(sub);
      rail.appendChild(el('p', null, s.what || ''));
      var h4 = function(cls, t, n){ var e = el('h4', cls); e.appendChild(el('span', null, t)); e.appendChild(el('span', null, String(n))); rail.appendChild(e); };
      h4('out', 'Sends To', outs.length); var g1 = group(outs, 'to'); g1.forEach(function(x){ rail.appendChild(partner(x[0], x[1])); }); if (!g1.length) rail.appendChild(el('p', 'fm-empty', 'Nothing.'));
      h4('in', 'Receives From', ins.length); var g2 = group(ins, 'from'); g2.forEach(function(x){ rail.appendChild(partner(x[0], x[1])); }); if (!g2.length) rail.appendChild(el('p', 'fm-empty', 'Nothing.'));
      var more = el('button', 'cs2-btn', 'Open ' + s.name + '’s Page'); more.type = 'button'; more.addEventListener('click', function(){ show('systems/' + id); }); rail.appendChild(more);
    }
    function groupOf(id){ var s = S[id]; return s.zone === 'apps' ? s.area : s.zone; }
    function flowView(){
      var GROUPS = Object.keys(D.areas || {}).map(function(a){ return [a, D.areas[a].name || a]; }).concat([['mba', 'MBA and Microsoft 365'], ['out', 'Outside MISMO'], ['eng', 'Engine Room']]);
      var m = {}, max = 0; C.forEach(function(c){ var k = groupOf(c.from) + '|' + groupOf(c.to); m[k] = (m[k] || 0) + 1; max = Math.max(max, m[k]); });
      flow.textContent = ''; flow.appendChild(el('p', null, 'Each square counts the hand-offs from the group on the left to the group across the top. Darker means more. Select a square to list them.'));
      var sc = el('div', 'fm-mscroll'), t = el('table', 'fm-matrix'), th = el('thead'), tr = el('tr'); tr.appendChild(el('th'));
      GROUPS.forEach(function(g){ var x = el('th'); x.appendChild(el('span', null, g[1])); tr.appendChild(x); }); th.appendChild(tr); t.appendChild(th);
      var tb = el('tbody'); GROUPS.forEach(function(a){ var r = el('tr'); r.appendChild(el('th', null, a[1]));
        GROUPS.forEach(function(b){ var n = m[a[0] + '|' + b[0]] || 0, td = el('td');
          if (!n) { td.className = 'z'; td.textContent = '·'; }
          else { var k = .12 + .88 * n / max; td.textContent = String(n); td.style.background = 'color-mix(in srgb, var(--navy-mid) ' + Math.round(k * 100) + '%, var(--surface))'; td.style.color = k > .5 ? '#fff' : 'var(--ink)';
            td.title = n + ' hand-off' + (n === 1 ? '' : 's'); td.tabIndex = 0; td.setAttribute('role', 'button'); td.setAttribute('aria-label', a[1] + ' to ' + b[1] + ': ' + td.title);
            var go = function(){ [].forEach.call(t.querySelectorAll('td.on'), function(x){ x.classList.remove('on'); }); td.classList.add('on'); square(a, b); };
            td.addEventListener('click', go); td.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); }
          r.appendChild(td); }); tb.appendChild(r); }); t.appendChild(tb); sc.appendChild(t); flow.appendChild(sc);
    }
    function square(a, b){
      var list = C.filter(function(c){ return groupOf(c.from) === a[0] && groupOf(c.to) === b[0]; });
      rail.textContent = ''; rail.appendChild(rwBtn('fm-wb')); rail.appendChild(el('h2', null, a[1] + ' → ' + b[1])); rail.appendChild(el('div', 'fm-sub', list.length + ' hand-off' + (list.length === 1 ? '' : 's')));
      group(list, 'from').forEach(function(x){ var w = el('div', 'fm-partner'); var nb = el('button', null, S[x[0]].name); nb.type = 'button'; nb.title = 'Pick it on the Focus Map'; nb.addEventListener('click', function(){ SEL = x[0]; show('map/focus'); }); w.appendChild(nb);
        var ul = el('ul'); x[1].forEach(function(c){ var li = el('li'); li.append('to '); var tb2 = el('button', 'fm-to', S[c.to].name); tb2.type = 'button'; tb2.addEventListener('click', function(){ SEL = c.to; show('map/focus'); }); li.appendChild(tb2); li.append(': ' + (c.what || '')); ul.appendChild(li); }); w.appendChild(ul); rail.appendChild(w); });
    }
    function pick(id){ SEL = id && S[id] ? id : null; draw(SEL); railFor(SEL); if (SEL && T[SEL] && T[SEL].scrollIntoView) { try { T[SEL].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} } }
    function open(m){
      if (!build()) return; mode = m; stage.classList.toggle('flowview', m === 'flow'); legend.hidden = m === 'flow';
      var ld = $('fm-lede'); if (ld) ld.textContent = m === 'flow' ? LEDE.flow : LEDE.map;
      if (m === 'flow') { flowView(); railFor(null); draw(null); }
      else requestAnimationFrame(function(){ draw(SEL); railFor(SEL); });
    }
    var rz; window.addEventListener('resize', function(){ clearTimeout(rz); rz = setTimeout(function(){ if (!host.hidden && mode === 'map') draw(SEL); }, 120); });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && !host.hidden && mode === 'map' && SEL && $('hdrawer').hidden) pick(null); });
    return { open: open, refresh: function(){ if (!host.hidden) open(mode); }, isOpen: function(){ return !host.hidden; } };
  })();

  /* ---------- Help: a panel over any page, with Help and Who Keeps the Systems Updated ---------- */
  var hd = $('hdrawer'), hs = $('hscrim'), hdFrom = null;
  /* Help is its own page (Jonna, Dec 5, 2026): #help, and #help/who for Who Keeps the Systems Updated */
  var lastNonHelp = 'map';
  function helpPaint(tab){ tab = tab === 'who' ? 'who' : 'help'; $('v-help').hidden = tab !== 'help'; $('v-who').hidden = tab !== 'who';
    [].forEach.call(hd.querySelectorAll('.hd-tabs button'), function(b){ b.setAttribute('aria-selected', String(b.dataset.h === tab)); }); }
  function openHelp(tab){ helpPaint(tab); if (drawn) show(tab === 'who' ? 'help/who' : 'help'); }
  function closeHelp(){ if (topOf(page) === 'help') show(lastNonHelp || 'map'); }
  [].forEach.call(hd.querySelectorAll('.hd-tabs button'), function(b){ b.addEventListener('click', function(){ openHelp(b.dataset.h); }); });
  /* each section's card on Help opens that section */
  [].forEach.call(hd.querySelectorAll('.hp-go[data-go]'), function(b){ b.addEventListener('click', function(){ var k = b.dataset.go; if (k === 'map') SEL = null; show(k); }); });
  window.__csHelp = { open: openHelp, close: closeHelp };

  function own(){ var t = topOf(page); if (t === 'today') paintToday(); else if (t === 'systems') paintSys(); else if (t === 'safety') paintSafe(); else if (t === 'relay') paintRelay(); else if (t === 'storage') paintStore(); else if (t === 'usage') paintUsage(); else if (t === 'history') paintHist(); else if (FOCUS.isOpen()) FOCUS.refresh(); }

  function boot(){
    var rs = window.ResourcesSession;
    if (!rs) { msg('Connected Systems Couldn’t Load', 'The resources.mismo.org sign-in didn’t load. Check your connection, then reload the page.'); return; }
    rs.requireAccess(KEY, { toolName: 'Connected Systems', eyebrow: 'MISMO' }).then(function(){
      var me = rs.current() && String(rs.current().email || '').toLowerCase();
      document.getElementById('edit-hq').hidden = !(EDITORS.indexOf(me) >= 0 || (rs.role && rs.role('team-hq') === 'admin'));
      return refresh();
    }).then(function(){
      if (!lastData || !lastData.docs || !lastData.docs.current) { msg('Connected Systems Isn’t Ready Yet', 'The map hasn’t been brought over yet. Try again in a few minutes.'); return; }
      var s = document.createElement('script'); s.src = '/team-hq/src/systems.js?v=' + BUILD + '-' + Math.floor(Date.now() / 36e5);
      s.onload = function(){ var CS = window.__hqSystems; if (!CS) { msg('Connected Systems Couldn’t Load', 'Reload the page to try again.'); return; }
        wrap.textContent = ''; wrap.appendChild(CS.page());
        CS.onChange(function(){ if (drawn && !wrap.hidden) apply(); });
        touch(); rwPanel(); new MutationObserver(function(){ touch(); rwPanel(); }).observe(wrap, { childList: true, subtree: true });
        drawn = true; var h = fromHash();
        /* reloading the page on a map view opens the Full Map with nothing picked (Jonna, Dec 5, 2026); a link to a view still opens it */
        var nt = ''; try { nt = (performance.getEntriesByType('navigation')[0] || {}).type || ''; } catch (e) {}
        if (nt === 'reload' && topOf(norm(h.k)) === 'map') { h = { k: 'map', help: h.help }; SEL = null; }
        show(h.k, true); if (h.at) goAt(h.k, h.at); if (h.help) openHelp(h.help);
        document.documentElement.setAttribute('data-cs-ready', '1');
        setInterval(tick, 60000); };
      s.onerror = function(){ msg('Connected Systems Couldn’t Load', 'Check your connection, then reload the page.'); };
      document.body.appendChild(s);
    }).catch(function(e){
      if (e && /signed out/.test(e.message)) return;
      if (e && e.rateLimited) { msg('Connected Systems Will Open in a Few Minutes', waitSay()); return; }
      if (e && e.code === 'NO_ACCESS') return;
      if (window.console) console.warn('Connected Systems: reading the map failed', e);
      msg('Connected Systems Couldn’t Load', 'The map didn’t open this time. Reload the page to try again.');
    });
  }
  /* the menu: five sections and Help */
  nav.addEventListener('click', function(e){ var b = e.target.closest('button[data-hq]'); if (!b) return; var k = b.dataset.hq;
    if (!drawn) return;
    /* Jonna, Dec 5, 2026: "make sure the map defaults to the full map all nothing clicked": the menu's Map always opens
       the Full Map with nothing picked, wherever you were */
    if (k === 'map') { SEL = null; show('map'); return; }
    show(k); });
  [].forEach.call($('mapbar').querySelectorAll('button'), function(b){ b.addEventListener('click', function(){ show(b.dataset.mv, true); }); });
  window.addEventListener('hashchange', function(){ if (!drawn) return; var h = fromHash(); if (norm(h.k) !== page) show(h.k); if (h.at) goAt(h.k, h.at); if (h.help) openHelp(h.help); });
  /* CN-200: the hero's "failed jobs need you" tile opens History's failures (Team HQ's own Failures tab isn't shown here) */
  wrap.addEventListener('click', function(e){ if (!e.target.closest('.cs-stat[data-k="fails"]')) return; e.stopPropagation(); e.preventDefault(); goAt('history', 'fail'); }, true);
  /* a story played on How Work Moves plays on the Full Map, and any "Show it on the map" item opens the Full Map with it picked */
  wrap.addEventListener('click', function(e){
    var t = topOf(page); if (t !== 'work') return;
    var story = e.target.closest('.cs-sb button'), item = !story && e.target.closest('.cs-band [tabindex], .cs-band li, .cs-band .cs-layer'), before = teamSel();
    if (!story && !item) return;
    setTimeout(function(){ var p = wrap.querySelector('.cs-panel');
      if (story && !(p && p.querySelector('.cs-story'))) return;
      if (!story) { var ts = teamSel(); if (!ts || (ts === before && !item.querySelector('.cs-gh'))) return; SEL = ts; }
      show('map', true); var mw = wrap.querySelector('.cs-mapwrap'); if (mw) window.scrollTo(0, Math.max(0, mw.getBoundingClientRect().top + window.scrollY - 80)); }, 60);
  });
  /* the browser's Back button (CN-033): the shared /assets/back.js makes each change of section, map view, Safety and
     History tab or system a step in the browser's history (MismoBack.pages, since a page here is more than its menu
     button). Back first closes what's open, one at a time: the Help panel, then the list under a headline number, then
     the system or story panel beside the map, each the way its own × does. */
  function press(sel){ var b = wrap.querySelector(sel); if (b) b.click(); }
  if (window.MismoBack) {
    MismoBack.pages({ current: function(){ return drawn ? page : ''; }, go: function(k){ show(k, true); } });
    MismoBack.layer({ isOpen: function(){ var d = wrap.querySelector('.cs-drill'); return !wrap.hidden && !!d && !d.hidden; },
      close: function(){ press('.cs-drill .cs-dh .cs-dx'); } });
    MismoBack.layer({ isOpen: function(){ if (wrap.hidden || page !== 'map') return false; var p = wrap.querySelector('.cs-panel'); return !!p && !!p.parentNode && !p.classList.contains('is-intro') && !p.parentNode.classList.contains('solo'); },
      close: function(){ press('.cs-panel .cs-krow .cs-all, .cs-panel .cs-ph > button.x'); } });
    MismoBack.layer({ isOpen: function(){ return !xr.hidden; }, close: closeRail });
  }
  window.__cs = { show: show, page: function(){ return page; }, isFull: function(){ return page === 'map'; }, sel: function(){ return SEL; }, data: function(){ return lastData && lastData.docs && lastData.docs.current; },
    hrNow: function(){ clearTimeout(hrT); hrSave(); } };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', boot) : boot();
})();
</script>
<script>
__RAIL__
</script>
<script>
/* ===== Phone: tab bar, More sheet and the full-screen map (Jonna, Nov 27, 2026) ===== */
(function(){
  'use strict';
  var ICONS = __ICONS__, root = document.documentElement;
  var Q = window.matchMedia('(max-width:700px), (max-height:500px) and (max-width:1000px)');
  var tab = document.getElementById('mtab'), sheet = document.getElementById('msheet'), scrim = document.getElementById('mscrim');
  var TABS = [['map','Map','map'],['work','Work','work'],['today','At a Glance','today'],['systems','Systems','systems'],['safety','Safety','safety']]; /* History is under More (CN-200) */
  var MORE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2"/></svg>';
  var ROT = '<svg class="ph-i" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/></svg>';
  function land(){ return window.innerWidth > window.innerHeight; }
  function cur(){ var b = document.querySelector('#nav button[aria-current="page"]'); return b ? b.dataset.hq : 'map'; }
  function go(k){ var b = document.querySelector('#nav button[data-hq="' + k.replace(/"/g,'') + '"]'); if (b) b.click(); closeSheet(); window.scrollTo(0,0); }
  function paintTab(){
    var c = cur(), inTabs = TABS.some(function(t){ return t[0] === c; });
    tab.textContent = '';
    TABS.forEach(function(t){ if (!document.querySelector('#nav button[data-hq="' + t[0] + '"]')) return;
      var b = document.createElement('button'); b.type = 'button'; b.innerHTML = ICONS[t[2]] || ''; var s = document.createElement('span'); s.textContent = t[1]; b.appendChild(s);
      if (t[0] === c) b.setAttribute('aria-current','page'); b.addEventListener('click', function(){ go(t[0]); }); tab.appendChild(b); });
    var m = document.createElement('button'); m.type = 'button'; m.innerHTML = MORE; var ms = document.createElement('span'); ms.textContent = 'More'; m.appendChild(ms);
    if (!inTabs) m.setAttribute('aria-current','page'); m.setAttribute('aria-haspopup','dialog'); m.addEventListener('click', openSheet); tab.appendChild(m);
    tab.style.gridTemplateColumns = 'repeat(' + tab.children.length + ',minmax(0,1fr))';
  }
  function openSheet(){
    var c = cur(); sheet.textContent = '';
    var g = document.createElement('div'); g.className = 'grab'; sheet.appendChild(g);
    var mh = document.createElement('div'); mh.className = 'mh'; var t = document.createElement('div'); t.innerHTML = '<b>Every Page</b>';
    var asof = document.getElementById('rail-upd-t').textContent; if (asof) { var sm = document.createElement('small'); sm.textContent = 'Map as of ' + asof; t.appendChild(sm); }
    mh.appendChild(t); var x = document.createElement('button'); x.className = 'mx'; x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label','Close'); x.addEventListener('click', closeSheet); mh.appendChild(x); sheet.appendChild(mh);
    var f = document.createElement('label'); f.className = 'mfind'; f.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>';
    var inp = document.createElement('input'); inp.type = 'search'; inp.placeholder = 'Find a system, story or section'; inp.setAttribute('aria-label','Find a system, story or section'); f.appendChild(inp); sheet.appendChild(f);
    var hits = document.createElement('div'); hits.className = 'mhits'; sheet.appendChild(hits);
    inp.addEventListener('input', function(){ hits.textContent = ''; var q = inp.value.trim().toLowerCase(); if (q.length < 2 || !window.__deskFind) return; var n = 0;
      window.__deskFind(q, function(grp, label, sub, fn){ if (n++ >= 8) return; var b = document.createElement('button'); b.type = 'button'; var l = document.createElement('span'); l.textContent = label; var s2 = document.createElement('small'); s2.textContent = sub || grp; b.appendChild(l); b.appendChild(s2);
        b.addEventListener('click', function(){ closeSheet(); fn(); }); hits.appendChild(b); }, function(){}); });
    var grid = document.createElement('div'); grid.className = 'mgrid';
    [].forEach.call(document.querySelectorAll('#nav button[data-hq]'), function(nb){ var k = nb.dataset.hq;
      var b = document.createElement('button'); b.type = 'button'; var ic = nb.querySelector('svg'); if (ic) b.appendChild(ic.cloneNode(true));
      var s = document.createElement('span'); s.textContent = (nb.querySelector('span') || nb).textContent; b.appendChild(s);
      if (k === c) b.setAttribute('aria-current','page'); b.addEventListener('click', function(){ go(k); }); grid.appendChild(b); });
    sheet.appendChild(grid);
    var ft = document.createElement('div'); ft.className = 'mfoot'; var tl = document.createElement('span'); tl.textContent = 'View only';
    var th = document.createElement('button'); th.type = 'button'; var dark = root.getAttribute('data-theme') === 'dark' || (!root.getAttribute('data-theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    th.innerHTML = dark ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>Light Mode' : '<svg viewBox="0 0 24 24"><path d="M12 3a6.4 6.4 0 009 9 9 9 0 11-9-9z"/></svg>Dark Mode';
    th.addEventListener('click', function(){ var tb = document.getElementById('theme-btn'); if (tb) tb.click(); openSheet(); });
    ft.appendChild(tl); ft.appendChild(th); sheet.appendChild(ft);
    sheet.classList.add('open'); scrim.classList.add('open'); sheet.scrollTop = 0;
  }
  function closeSheet(){ sheet.classList.remove('open'); scrim.classList.remove('open'); }
  scrim.addEventListener('click', closeSheet);
  /* a tap on a phone leaves the box "pointed at"; let go of it when its panel closes or the map is tapped between boxes */
  function unhover(){ [].forEach.call(document.querySelectorAll('#csw .cs-n'), function(n){ n.dispatchEvent(new MouseEvent('mouseleave')); }); }
  document.addEventListener('click', function(e){ if (!Q.matches) return; if (e.target.closest('.cs-panel .cs-ph .x')) setTimeout(unhover, 30); }, true);
  document.addEventListener('keydown', function(e){ if (e.key !== 'Escape') return; if (sheet.classList.contains('open')) closeSheet(); else if (MM.on) leaveMap(true); });

  /* ---------- the full-screen map ---------- */
  var MM = { on: false, auto: false, skip: false, s: 1, tx: 0, ty: 0, base: 0 };
  function grid(){ var w = document.querySelector('#csw .cs-mapwrap'); return w && w.parentNode; }
  function fit(){
    var g = grid(); if (!g || !MM.on) return; var mi = g.querySelector('.cs-mapin'), svg = mi && mi.querySelector('svg'); if (!svg) return;
    var vb = (svg.getAttribute('viewBox') || '0 0 1200 800').split(/\s+/).map(Number), ar = vb[3] / vb[2];
    var W = window.innerWidth - 12, H = window.innerHeight - (land() ? 22 : 120) - (g.classList.contains('mm-sel') && !g.classList.contains('solo') ? 64 : 0);
    var w = Math.min(W, H / ar); mi.style.width = Math.floor(w) + 'px'; MM.base = w; apply();
  }
  function apply(){ var g = grid(); if (!g) return; var mi = g.querySelector('.cs-mapin'); if (!mi) return;
    mi.style.transform = MM.s === 1 ? '' : 'translate(' + MM.tx + 'px,' + MM.ty + 'px) scale(' + MM.s + ')';
    var z = g.querySelector('.mm-zoom'); if (z) { z.textContent = Math.round(MM.s * 100) + '%'; z.classList.toggle('on', MM.s > 1.01); } }
  function clamp(){ MM.s = Math.max(1, Math.min(5, MM.s)); if (MM.s === 1) { MM.tx = 0; MM.ty = 0; return; }
    var g = grid(), mi = g && g.querySelector('.cs-mapin'); if (!mi) return; var w = mi.offsetWidth, h = mi.offsetHeight;
    var minX = w - w * MM.s, minY = h - h * MM.s; MM.tx = Math.min(w * .25, Math.max(minX - w * .25, MM.tx)); MM.ty = Math.min(h * .25, Math.max(minY - h * .25, MM.ty)); }
  function zoomAt(cx, cy, ns){ var g = grid(), mi = g.querySelector('.cs-mapin'), r = mi.getBoundingClientRect();
    var ox = (cx - r.left) / MM.s, oy = (cy - r.top) / MM.s; // the point under the finger, in map space
    var base = r.left - MM.tx, baseT = r.top - MM.ty; MM.s = Math.max(1, Math.min(5, ns)); MM.tx = cx - base - ox * MM.s; MM.ty = cy - baseT - oy * MM.s; clamp(); apply(); }
  function ui(g){
    if (g.querySelector('.mm-ui')) return;
    var mk = function(cls, html, label, fn){ var b = document.createElement('button'); b.type = 'button'; b.innerHTML = html; b.setAttribute('aria-label', label); b.addEventListener('click', fn); return b; };
    var L = document.createElement('div'); L.className = 'mm-ui l';
    L.appendChild(mk('', '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>Back', 'Leave the full-screen map', function(){ leaveMap(true); }));
    var R = document.createElement('div'); R.className = 'mm-ui r';
    R.appendChild(mk('', '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>Fit', 'Fit the whole map', fitAll));
    var key = mk('', '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h10M4 17h13"/></svg>Key', 'Show the key', function(){ var on = g.classList.toggle('mm-key'); key.setAttribute('aria-pressed', String(on)); });
    key.setAttribute('aria-pressed','false'); R.appendChild(key);
    var z = document.createElement('div'); z.className = 'mm-zoom'; z.setAttribute('aria-hidden','true');
    var w = g.querySelector('.cs-mapwrap'); w.appendChild(L); w.appendChild(R); w.appendChild(z);
    var pk = document.createElement('div'); pk.className = 'mm-peek'; pk.setAttribute('role','region'); pk.setAttribute('aria-label','Picked on the map'); w.appendChild(pk);
    var bk = document.createElement('button'); bk.type = 'button'; bk.className = 'mm-back'; bk.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>Map'; bk.setAttribute('aria-label','Back to the map'); bk.addEventListener('click', function(){ g.classList.remove('mm-det'); fit(); }); w.appendChild(bk);
    var pn = g.querySelector('.cs-panel');
    if (pn && !pn.__mmObs) { pn.__mmObs = new MutationObserver(function(){ peek(g); }); pn.__mmObs.observe(pn, { childList: true, subtree: true, characterData: true }); }
    if (!g.__mmObs) { g.__mmObs = new MutationObserver(function(){ peek(g); }); g.__mmObs.observe(g, { attributes: true, attributeFilter: ['class'] }); }
    peek(g);
  }
  /* Fit: back to the whole map, every time. It also undoes a zoom the phone itself made (a pinch that reached the page
     rather than the map), which is why Fit could look like it did nothing (Jonna, Nov 28, 2026) */
  var VP = document.querySelector('meta[name="viewport"]'), VP0 = VP ? VP.getAttribute('content') : '';
  var VPLOCK = 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';
  function lockZoom(on){ if (!VP) return; VP.setAttribute('content', on ? VPLOCK : VP0); }
  function fitAll(){
    var g = grid(); if (!g) return; var mi = g.querySelector('.cs-mapin');
    lockZoom(false); lockZoom(true); window.scrollTo(0, 0);
    if (mi) { mi.classList.add('mm-anim'); setTimeout(function(){ mi.classList.remove('mm-anim'); }, 320); }
    MM.s = 1; MM.tx = 0; MM.ty = 0; fit();
    var t = g.querySelector('.mm-toast'); if (t) t.remove(); t = document.createElement('div'); t.className = 'mm-toast'; t.textContent = 'The whole map'; g.querySelector('.cs-mapwrap').appendChild(t); setTimeout(function(){ t.remove(); }, 1300);
  }
  /* the slim bar for whatever is picked: its color, area, name and status, Details for the full story, × to let go */
  function peek(g){
    if (!MM.on || !g || !g.classList.contains('mm-on')) return;
    var solo = g.classList.contains('solo'), pk = g.querySelector('.mm-peek'), pn = g.querySelector('.cs-panel');
    /* change a class only when it differs: setting it anyway counts as a change and would wake this again */
    var was = g.classList.contains('mm-sel'); if (was === solo) g.classList.toggle('mm-sel', !solo); if (solo && g.classList.contains('mm-det')) g.classList.remove('mm-det');
    if (was !== !solo) fit();
    if (!pk || solo || !pn) return;
    var ph = pn.querySelector('.cs-ph'), h3 = pn.querySelector('h3,h2'), k = ph && ph.querySelector('.cs-k'), tag = ph && ph.querySelector('.cs-tag');
    var name = h3 ? h3.textContent : 'Details', key = name + '|' + (k ? k.textContent : '') + '|' + (tag ? tag.textContent : '');
    if (pk.dataset.k === key) return; pk.dataset.k = key; pk.textContent = '';
    if (ph) pk.style.setProperty('--pc', ph.style.getPropertyValue('--pc'));
    var sw = document.createElement('span'); sw.className = 'sw'; pk.appendChild(sw);
    var tx = document.createElement('div'); tx.className = 'tx'; if (k) { var sm = document.createElement('small'); sm.textContent = k.textContent; tx.appendChild(sm); }
    var b = document.createElement('b'); b.textContent = name; if (tag) { var st = document.createElement('span'); st.textContent = tag.textContent; b.appendChild(st); } tx.appendChild(b); pk.appendChild(tx);
    var go = document.createElement('button'); go.type = 'button'; go.className = 'go'; go.textContent = 'Details'; go.addEventListener('click', function(){ g.classList.add('mm-det'); pn.scrollTop = 0; }); pk.appendChild(go);
    var cl = document.createElement('button'); cl.type = 'button'; cl.className = 'cl'; cl.textContent = '×'; cl.setAttribute('aria-label','Let go of ' + name); cl.addEventListener('click', function(){ var x = pn.querySelector('.cs-ph .x, .x'); if (x) x.click(); }); pk.appendChild(cl);
  }
  function enterMap(auto){
    var g = grid(); if (!g || MM.on) return; MM.on = true; MM.auto = !!auto; MM.s = 1; MM.tx = 0; MM.ty = 0;
    if (window.__cs && !window.__cs.isFull()) window.__cs.show('map', true);
    lockZoom(true); root.classList.add('mapmode'); g.classList.add('mm-on'); ui(g); fit();
    if (!sessionStorage.getItem('cs-mm-hint')) { try { sessionStorage.setItem('cs-mm-hint','1'); } catch(e){} var hn = document.createElement('div'); hn.className = 'mm-hint'; hn.textContent = 'Pinch to zoom · drag to move · tap a box'; g.querySelector('.cs-mapwrap').appendChild(hn); setTimeout(function(){ hn.remove(); }, 4600); }
  }
  function leaveMap(byHand){
    var g = grid(); MM.on = false; if (byHand && land()) MM.skip = true;
    lockZoom(false); root.classList.remove('mapmode'); if (!g) return; g.classList.remove('mm-on','mm-key','mm-sel','mm-det');
    var mi = g.querySelector('.cs-mapin'); if (mi) { mi.style.width = ''; mi.style.transform = ''; }
    [].forEach.call(g.querySelectorAll('.mm-ui,.mm-zoom,.mm-hint,.mm-peek,.mm-back,.mm-toast'), function(x){ x.remove(); });
    var mw = g.querySelector('.cs-mapwrap'); if (byHand && mw) window.scrollTo(0, Math.max(0, mw.getBoundingClientRect().top + window.scrollY - 70));
  }
  /* pinch, drag and double-tap on the full-screen map; a plain tap still selects a box */
  var pts = {}, start = null, moved = false, lastTap = 0;
  document.addEventListener('pointerdown', function(e){ if (!MM.on || !e.target.closest('.mm-on .cs-mapbox')) return;
    pts[e.pointerId] = { x: e.clientX, y: e.clientY }; var k = Object.keys(pts);
    if (k.length === 1) { start = { x: e.clientX, y: e.clientY, tx: MM.tx, ty: MM.ty }; moved = false; }
    if (k.length === 2) { var a = pts[k[0]], b = pts[k[1]]; start = { d: Math.hypot(a.x - b.x, a.y - b.y), s: MM.s, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; moved = true; }
  }, true);
  document.addEventListener('pointermove', function(e){ if (!MM.on || !pts[e.pointerId] || !start) return; pts[e.pointerId] = { x: e.clientX, y: e.clientY }; var k = Object.keys(pts);
    if (k.length >= 2 && start.d) { var a = pts[k[0]], b = pts[k[1]]; var d = Math.hypot(a.x - b.x, a.y - b.y); zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, start.s * d / start.d); start.s = MM.s; start.d = d; return; }
    if (k.length === 1 && start.x != null) { var dx = e.clientX - start.x, dy = e.clientY - start.y; if (!moved && Math.hypot(dx, dy) < 8) return; moved = true;
      if (MM.s > 1) { MM.tx = start.tx + dx; MM.ty = start.ty + dy; clamp(); apply(); } }
  }, true);
  function up(e){ if (!pts[e.pointerId]) return; delete pts[e.pointerId]; var k = Object.keys(pts);
    if (!k.length) { if (!moved && MM.on && e.type === 'pointerup') { if (!e.target.closest('.cs-n')) unhover(); var now = Date.now(); if (now - lastTap < 300 && !e.target.closest('.cs-n')) { zoomAt(e.clientX, e.clientY, MM.s > 1.2 ? 1 : 2.4); lastTap = 0; } else lastTap = now; } start = null; }
    else { var p = pts[k[0]]; start = { x: p.x, y: p.y, tx: MM.tx, ty: MM.ty }; } }
  document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
  /* a drag must not also count as a tap on a box */
  document.addEventListener('click', function(e){ if (MM.on && moved && e.target.closest('.mm-on .cs-mapbox')) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);

  /* ---------- turning the phone ---------- */
  function rotBanner(){
    var w = document.querySelector('#csw .cs-mapwrap'); if (!w || w.querySelector('.mm-rot') || w.parentNode.previousElementSibling && w.parentNode.previousElementSibling.classList && w.parentNode.previousElementSibling.classList.contains('mm-rot')) return;
    var r = document.createElement('div'); r.className = 'mm-rot'; r.innerHTML = ROT + '<div><b>Turn Your Phone Sideways</b><span>The whole System Map opens full screen.</span></div>';
    var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Full Screen'; b.addEventListener('click', function(){ enterMap(false); }); r.appendChild(b);
    w.parentNode.parentNode.insertBefore(r, w.parentNode);
  }
  function sync(){
    var ph = Q.matches; root.classList.toggle('ph', ph); root.classList.toggle('land', land());
    if (!ph) { closeSheet(); if (MM.on) leaveMap(false); return; }
    paintTab(); rotBanner();
    if (land() && window.__cs && window.__cs.isFull() && !MM.on && !MM.skip && grid()) enterMap(true);
    if (!land()) { MM.skip = false; if (MM.on && MM.auto) leaveMap(false); }
    if (MM.on) fit();
  }
  var tmr; function later(){ clearTimeout(tmr); tmr = setTimeout(sync, 120); }
  window.addEventListener('resize', later); window.addEventListener('orientationchange', later);
  if (Q.addEventListener) Q.addEventListener('change', later);
  /* repaint the tab bar whenever the page changes or the map is redrawn */
  new MutationObserver(function(){ if (Q.matches) { paintTab(); rotBanner(); if (MM.on) { var g = grid(); if (g && !g.classList.contains('mm-on')) { g.classList.add('mm-on'); ui(g); fit(); } } else if (land() && window.__cs && window.__cs.isFull() && !MM.skip && grid()) enterMap(true); } })
    .observe(document.getElementById('nav'), { attributes: true, subtree: true, childList: true, attributeFilter: ['aria-current'] });
  new MutationObserver(function(){ if (Q.matches) later(); }).observe(document.getElementById('csw'), { childList: true });
  /* the browser's Back button closes the More sheet, then leaves the full-screen map (CN-033) */
  if (window.MismoBack) {
    MismoBack.layer({ isOpen: function(){ return MM.on; }, close: function(){ leaveMap(true); } });
    MismoBack.layer({ isOpen: function(){ var g = grid(); return MM.on && g && g.classList.contains('mm-det'); }, close: function(){ var g = grid(); if (g) { g.classList.remove('mm-det'); fit(); } } });
    MismoBack.layer({ isOpen: function(){ return sheet.classList.contains('open'); }, close: closeSheet });
  }
  window.__csPhone = { enterMap: enterMap, leaveMap: leaveMap, sync: sync, state: MM };
  sync();
})();
</script>
</body>
</html>
'''
import sys, datetime
build=sys.argv[1] if len(sys.argv)>1 else datetime.datetime.utcnow().strftime('%Y%m%d-%H%M')
out=page.replace('__ICONS__',json.dumps(ICONS)).replace('__META__',head_meta).replace('__CSS__',css_shell).replace('__DEFS__',defs).replace('__RAIL__',rail_js).replace('__BUILD__',build).replace('__ICONS__',json.dumps(ICONS))
out=re.sub(r'__I_([a-z]+)__',lambda m:ICONS[m.group(1)],out)
open(sys.argv[2] if len(sys.argv)>2 else __import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','index.html'),'w').write(out)
print('built',build,len(out))
