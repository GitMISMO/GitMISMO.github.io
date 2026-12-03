# Submit an Idea on mismo.org

The public Submit an Idea form moves onto a page of mismo.org, as the Business Glossary does (Perry, 13 November 2026). It follows the same plan and the same rules: see the glossary's `docs/embed.md`. The form keeps sending to the relay as before. From mismo.org, that needs relay request 11 plus `"formOrigins"` on `hub-requests` in `_internal/projects.json`.

## What the Website Loads

All of these live at `https://resources.mismo.org/submit-an-idea/`. Folders starting `_` are not published.

| File | What It Is |
|---|---|
| `embed.js` | The loader. Its address never changes, and it's kept by hand. |
| `version.json` | Which app files are current |
| `app-<fingerprint>.js` and `.css` | The form, built from `_src/` |

**The website's block,** for its Submit an Idea page:

```html
<div id="mm-submit-idea"></div>
<script>
  window.MISMO_SUBMIT_IDEA = { options: {
    headerOffset: function(){ return document.querySelector('<the sticky header>').offsetHeight; }
  } };
</script>
<script src="https://resources.mismo.org/submit-an-idea/embed.js"></script>
```

- **Options:** the same as the glossary's (`headerOffset`, `base`, `embedded`).
- **Global:** `window.MISMO_SUBMIT_IDEA`, with `mount` and `version`.
- **Ids:** every id inside the box starts `si-`.
- **Share Your Idea:** it scrolls to the form below the website's header without changing the address. An old link ending `#tell` still lands on the form.

## GitHub's Hourly Limit (CN-117, Nov 29, 2026)

Every MISMO tool saves through the relay's one GitHub account and its 5,000 calls an hour. If the idea, or an
attachment, gets a rate-limit answer (HTTP 429, error `RATE_LIMITED`, or a message containing "rate limit exceeded"),
nothing is lost: the answers stay on the page, a quiet line says it will send on its own at about a given time, and
the same thing is sent again after 5 minutes, or at the reset time the answer gives. The form reads nothing from the
relay, so there is nothing to slow down. The line never names GitHub, the relay or its limit (CN-120, Nov 30, 2026): it says the idea, or the
file, is taking a little longer and will send on its own at about a given time. The check forces a 429 on the idea and on an attachment and checks both go.

## The "I'm Not a Robot" Check (CN-160, Dec 3, 2026)

Cloudflare Turnstile sits just above Submit (Jonna approved it Dec 3, 2026; the site key from Marlon Dyer, MBA IT, Nov 30).
The form loads `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit` itself and draws the widget with
site key `0x4AAAAAAGZ04dm-MXsV7nnC` (public). IT limited the key to resources.mismo.org, so on any other site (the
www.mismo.org embed included) the widget shows an error and the form sends without a token.

- **The token** goes with the idea in an `X-Turnstile-Token` header; attachments need none (they carry the idea's ticket).
- **One use, 5 minutes:** after any send that didn't go (a refusal, a 429, no connection) the widget is reset, so the
  next try, by hand or on its own after a 429, carries a new token.
- **The relay's answers** in plain words: `CHECK_NEEDED` (finish the check), `CHECK_FAILED` (do the check again) and
  `CHECK_UNAVAILABLE` (nothing was sent; try again in a minute).
- **Until the relay checks it:** the relay ignores the token until `"turnstile": true` is set on hub-requests (CN-163).
  The relay live on Dec 3 (request 11) doesn't yet allow the header in its preflight (request 12 does), so a send the
  browser refuses because of the header goes again once without it, and the form works as before.
- **No safety list here:** the form adds none to the website, and the standalone page has none. A page that adds one
  must allow `challenges.cloudflare.com` in `script-src` and `frame-src`.
- **Globals:** Cloudflare's script makes one of its own, `window.turnstile`; the check allows that one besides
  `MISMO_SUBMIT_IDEA`. The check stands in for Cloudflare's script, so it runs anywhere.

## Changing the Form

resources.mismo.org publishes this repository as it stands, with no build step, so the built files are committed:

1. Edit `_src/idea.js` or `_src/idea.css`.
2. Run `python3 submit-an-idea/_build/build.py`.
3. Run `python3 submit-an-idea/_build/check.py` (37 checks, on the stand-in website in `_build/test-page.html`). The
   picture checks need IBM Plex Sans installed (the form uses the website's font and loads none of its own).
4. Commit the built files with the change.

The standalone page, `index.html`, loads the same built files with its own copy of the website's header and footer, until go-live.
