"""The test clock for Forms and shared pages' browser checks (CN-292, Dec 6, 2026): no check may depend on today's date.

Each check builds its sample dates from TODAY (never a typed year or month), and every page it opens runs on the same
clock. Normally that is the real date; set MISMO_TEST_DATE=YYYY-MM-DD to run the checks as if it were that day, e.g.

  MISMO_TEST_DATE=2027-01-31 python3 _internal/check-cert-forms.py     (the last day of a month)
  MISMO_TEST_DATE=2026-12-31 python3 _internal/check-cert-forms.py     (Dec 31)

  import test_clock; br = test_clock.patch(p.chromium.launch())   # every page and context opened from br uses TODAY
"""
import datetime, os, time

_env = os.environ.get('MISMO_TEST_DATE', '').strip()
TODAY = datetime.date.fromisoformat(_env) if _env else datetime.date.today()
FIXED = bool(_env)
_offset = 0.0  # seconds the pages' clock is ahead of the real one


def now():
    """The pages' clock, in Unix seconds: use it for any time a stand-in sends the page (a reset time, an expiry)."""
    return time.time() + _offset


def _set(target):
    global _offset
    if FIXED:  # pages see TODAY at noon UTC, and time runs on from there (timers are untouched)
        start = datetime.datetime(TODAY.year, TODAY.month, TODAY.day, 12, 0, tzinfo=datetime.timezone.utc)
        target.clock.set_system_time(start)
        _offset = start.timestamp() - time.time()
    return target


def patch(browser):
    """Make every new_page and new_context on this browser run on the test clock."""
    np, nc = browser.new_page, browser.new_context
    browser.new_page = lambda *a, **k: _set(np(*a, **k))
    browser.new_context = lambda *a, **k: _set(nc(*a, **k))
    return browser
