"""Forms and shared pages: storage watch (CN-292, approved by Jonna Dec 6, 2026).

Every file this system's jobs save is checked against 70% of the save relay's 1 MB limit (716,800 bytes), so none
ever hits the ceiling by surprise. A file over it fails the check with a plain message naming the file and its size;
the job's run then fails and the Failure Watcher picks it up (never a banner, never an email from here).

  python3 _internal/check-storage.py            every saved data file of this system (the list below)
  python3 _internal/check-storage.py <file> ... just those files (each feed job checks what it just built)

Run by Publish the Site on every change and every 3 hours, and by each feed job before it saves. None of these files
is a log that only grows: each feed is rewritten whole every time (the current episodes, webinars, sponsors and
agenda), so there is nothing to roll by month.
"""
import glob, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIMIT = 716_800  # 70% of 1 MB (1,024,000 bytes, the relay's ceiling)
SAVED = [  # what this system's jobs and people save in this repository
    'podcast/*.json', 'webinars/*.json', 'sponsors/*.json', 'summit-agenda/*.json', 'dmrc/*.json',
    'assets/*.json', '_internal/projects.json', 'forms/*.json', 'forms/**/*.json', 'certified/*.json',
    'submit-an-idea/*.json', 'portal/**/*.json', 'cert-completions/**/*.json', 'news-media/*.json',
]


def main(argv):
    if argv:
        files = [f for a in argv for f in (glob.glob(a) or [a])]
    else:
        files = sorted({f for pat in SAVED for f in glob.glob(os.path.join(ROOT, pat), recursive=True)})
    over, seen = [], 0
    for f in files:
        if not os.path.isfile(f):
            continue
        seen += 1
        size = os.path.getsize(f)
        if size > LIMIT:
            over.append((os.path.relpath(f, ROOT), size))
    for name, size in over:
        print(f'::error::Storage watch: {name} is {size:,} bytes, over 70% of the 1 MB save limit ({LIMIT:,} bytes). '
              f'Split it or roll it by month before it reaches 1 MB.')
    print(f'Storage watch: {seen} file(s) checked, {len(over)} over {LIMIT:,} bytes.')
    return 1 if over else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
