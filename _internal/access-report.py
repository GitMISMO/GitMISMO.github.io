"""Forms and shared pages: quarterly access report and the one leaver step (CN-479, signin-access).

  python3 _internal/access-report.py                 who can open what, from what this repository holds
  python3 _internal/access-report.py --leaver <email> every place in this repository that names that address

Report: every tool in assets/tools.json (its relay key, and the keys it also gives), and every named-address list in
_internal/projects.json (membersOnly, alertSenders, mediaReviewers and the like). Who holds each tool's access is kept
in People & Access (Initiative Hub), not here, so the report says so; open People & Access for the sign-in lists.
Prints to the screen only: it saves no file and sends nothing. Run each quarter by the "Quarterly Access Report"
workflow (the run's summary), and by hand any time.

Leaver step: when someone leaves, (1) run --leaver with their address, (2) remove every line it names from
_internal/projects.json and save to main, (3) in People & Access (Initiative Hub) remove them, which takes them off
every tool at once, and press Save Access. Aptify, Higher Logic, Outlook and Mailchimp are MBA's and the vendors' to clear.
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EMAIL = re.compile(r'[\w.+-]+@[\w-]+(?:\.[\w-]+)+')


def load(p):
    with open(os.path.join(ROOT, p), encoding='utf-8') as f:
        return json.load(f)


def addresses(node, path=''):
    """Yield (path, [addresses]) for every list of addresses in a project entry."""
    if isinstance(node, dict):
        for k, v in node.items():
            yield from addresses(v, f'{path}.{k}' if path else k)
    elif isinstance(node, list):
        found = [x for x in node if isinstance(x, str) and EMAIL.fullmatch(x)]
        if found:
            yield path, found


def report():
    tools = load('assets/tools.json')
    rows = tools.get('tools', tools) if isinstance(tools, dict) else tools
    print('Tools with their own access (assets/tools.json):')
    for t in rows if isinstance(rows, list) else []:
        extra = ', '.join(t.get('also', [])) or '-'
        print(f"  {t.get('key')}: {t.get('label', '')}  also: {extra}" + ('  (archived)' if t.get('archived') else ''))
    print('\nNamed-address lists in _internal/projects.json:')
    for proj, entry in load('_internal/projects.json').items():
        for path, found in addresses(entry):
            print(f'  {proj}.{path}: ' + ', '.join(found))
    print('\nWho holds each tool is in People & Access (Initiative Hub); check it against the list of current staff.')


def leaver(addr):
    addr = addr.lower()
    hits = 0
    for proj, entry in load('_internal/projects.json').items():
        for path, found in addresses(entry):
            if addr in (x.lower() for x in found):
                hits += 1
                print(f'  _internal/projects.json: {proj}.{path}')
    print(f'{hits} place(s) here name that address. Then remove them in People & Access (Initiative Hub) and press Save Access.')


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['--leaver'] and len(a) == 2:
        leaver(a[1])
    elif not a:
        report()
    else:
        sys.exit(__doc__)
