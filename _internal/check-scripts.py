#!/usr/bin/env python3
"""Forms and shared pages: every script is valid and no key or token is in a published file (CN-232, Dec 6, 2026).
Run: python3 _internal/check-scripts.py   (needs Node)

Checks the shared files (assets/, site-chrome/), the pages with a page safety list and the scripts they load from this
repository: each .js file and each inline <script> must parse, and no file may hold a GitHub token, an AWS key or a
private key. The flows' public addresses (Power Automate links) are meant to be on the forms and are not keys.
"""
import importlib.util, os, re, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('ps', os.path.join(ROOT, '_internal', 'page-safety.py'))
ps = importlib.util.module_from_spec(spec); spec.loader.exec_module(ps)

JS_DIRS = ['assets', 'site-chrome', 'forms', 'portal', 'certified', 'submit-an-idea']
SECRET = re.compile(r'(ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|gh[osur]_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16}'
                    r'|-----BEGIN [A-Z ]*PRIVATE KEY-----|xox[baprs]-[A-Za-z0-9-]{10,}|sk-[A-Za-z0-9]{32,})')
fails = []


def node_check(code, name, module=False):
    with tempfile.NamedTemporaryFile('w', suffix='.mjs' if module else '.js', delete=False, encoding='utf-8') as f:
        f.write(code)
    r = subprocess.run(['node', '--check', f.name], capture_output=True, text=True)
    os.unlink(f.name)
    if r.returncode:
        fails.append(name); print('FAIL ' + name + '  ' + (r.stderr.strip().splitlines() or [''])[-1][:200])


files = []
for d in JS_DIRS:
    for base, dirs, names in os.walk(os.path.join(ROOT, d)):
        dirs[:] = [x for x in dirs if x not in ('node_modules', '_build')]
        files += [os.path.join(base, n) for n in names if n.endswith(('.js', '.mjs', '.html', '.json', '.css'))]
files += [os.path.join(ROOT, p) for p in list(ps.PAGES) + ps.OWN_LIST]
files = sorted(set(files))

js = 0
for f in files:
    rel = os.path.relpath(f, ROOT)
    text = open(f, encoding='utf-8', errors='replace').read()
    if SECRET.search(text):
        fails.append(rel); print('FAIL ' + rel + '  holds what looks like a key or token')
    if f.endswith(('.js', '.mjs')):
        js += 1; node_check(text, rel, f.endswith('.mjs'))
for page in sorted(ps.PAGES) + ps.OWN_LIST:
    html = ps.read(page)
    for i, m in enumerate(ps.SCRIPT_RE.finditer(html)):
        attrs, body = m.group(1), m.group(2)
        if re.search(r'\bsrc\s*=', attrs) or not body.strip():
            continue
        t = re.search(r'\btype\s*=\s*["\']?([^"\'\s>]+)', attrs)
        kind = t.group(1).lower() if t else ''
        if kind in ('', 'text/javascript', 'application/javascript', 'module'):
            js += 1; node_check(body, '%s inline script %d' % (page, i + 1), kind == 'module')
print('%d files and %d scripts checked, %d failed' % (len(files), js, len(fails)))
sys.exit(1 if fails else 0)
