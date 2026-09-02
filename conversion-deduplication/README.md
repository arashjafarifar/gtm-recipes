# Conversion deduplication on interstitial pages

Stop a conversion tag from firing twice when the user navigates back to a redirect page.

## The problem

A common funnel pattern looks like this:

```
form submit  →  /redirect?url=...  →  destination app
                (interstitial)
```

The interstitial is a "please wait" page that fires the conversion tags and then immediately forwards the user on. Firing on Page View is the natural choice, because reaching that URL is itself proof the step succeeded — an invalid code or an incomplete form never gets there.

The problem shows up one step later. Once the user is on the destination, pressing browser Back returns them to the interstitial. That is a full page load: GTM initialises from scratch, the Page View condition matches again, and every conversion tag fires a second time. And because the interstitial immediately redirects forward again, users bounce between the two pages more often than you would expect — each round trip adding another conversion.

GTM has no memory across page loads. It cannot know this user converted two seconds ago.

### Why it matters more than the raw number suggests

Inflated totals in your analytics are the visible symptom. The expensive part is that ad platforms optimise on these signals. When the same user appears to convert two or three times, the platform learns from a pattern that never happened and shifts budget accordingly. Fixing this before a campaign launches costs nothing; fixing it after means discarding a learning phase.

### Evidence from the original case

Two independent confirmations:

- **GTM Preview.** One session, one Back press, conversion tag reported `Fired 2 times`.
- **GA4.** The pre-existing conversion event on the same page showed 962 events across 426 sessions over 90 days — 2.26 events per session, for an event that cannot legitimately exceed 1.

## The solution

Write a flag when the conversion fires, and check that flag before firing again.

The flag is a cookie holding the unique identifier already present in the interstitial URL. That identifier is per-user and per-transaction, so the check is precise: a different user, or the same user starting a new application, produces a different value and converts normally.

Three pieces:

1. A **Custom JavaScript variable** that reads the URL and the cookie, compares them, and returns `yes` or `no`.
2. A **Custom HTML tag** that writes the cookie, firing on the same trigger as the conversion tags.
3. A **blocking trigger** checking the variable, added as an exception on every conversion tag.

### Why the comparison lives in JavaScript

The obvious approach is a GTM trigger condition comparing two variables directly:

```
{{URL UUID}}  equals  {{Cookie flag}}
```

This is possible, but brittle. GTM's condition fields do not all treat `{{...}}` the same way — the left-hand field resolves variable references differently from the right-hand value field, and a mismatch fails silently. There is no error, no warning; the tag simply fires when it should not, and nothing in the interface tells you why.

Doing the comparison inside a Custom JavaScript variable removes the ambiguity. The trigger then does the simplest possible thing: compare one variable to one literal string. It also makes debugging trivial, because the variable's value appears directly in Preview's Variables tab — `yes` or `no` tells you immediately whether the logic or the wiring is at fault.

This was learned the hard way. Several debugging rounds were spent on a condition that looked correct in the read-only view.

## Setup

Adjust the URL pattern and cookie domain to match your site, then create these four assets.

### 1. Variable — `ORG - Already Converted`

Type: **Custom JavaScript**
Code: [`variables/already-converted.js`](./variables/already-converted.js)

Returns `yes` when the current URL's identifier matches the stored cookie, `no` otherwise. Returns `no` when no identifier is present, so pages outside the funnel are never blocked.

### 2. Variable — `ORG - UUID from URL`

Type: **Custom JavaScript**
Code: [`variables/uuid-from-url.js`](./variables/uuid-from-url.js)

Used by the cookie-writing tag. Not strictly required for the blocking logic — `ORG - Already Converted` extracts the identifier independently — but keeping it separate makes the value visible in Preview, which is worth the extra asset.

### 3. Tag — `ORG - Utility - Set Conversion Flag`

Type: **Custom HTML**
Code: [`tags/set-conversion-flag.html`](./tags/set-conversion-flag.html)
Trigger: your conversion trigger (the same one the conversion tags use)
Advanced Settings → Tag firing priority: `0`

Writes the cookie on the parent domain with a leading dot, so it is readable across subdomains. Exits early if no identifier is found.

### 4. Trigger — `ORG - Blocking - Already Converted`

Type: **Page View** → **Some Page Views**

| Field | Value |
|---|---|
| Variable | `{{ORG - Already Converted}}` |
| Operator | equals |
| Value | `yes` |

The value is the literal string `yes` — no braces.

### 5. Wire it up

On **every** conversion tag on that page (GA4, LinkedIn, Meta, Google Ads — all of them):

- Triggering → **Exceptions** → add `ORG - Blocking - Already Converted`
- Advanced Settings → Tag firing priority: `10`

The priority values ensure conversion tags evaluate before the cookie is written. In practice GTM evaluates exception conditions once at the start of the event, so this is belt-and-braces — but it costs nothing.

## Verification

Preview mode proves the tag fires. It does not prove the tag stops firing. Test both.

**Before starting:** delete the flag cookie in DevTools → Application → Cookies. A stale cookie from a previous test makes the first pass block when it should not, which is confusing.

**First pass — should fire**

1. Enter Preview and walk the full funnel to the interstitial.
2. Tags tab: all conversion tags `Fired 1 time`, plus the cookie tag.
3. Variables tab: `ORG - Already Converted` = `no`.
4. DevTools → Application → Cookies: the flag exists, value matches the URL identifier, domain has the leading dot, expiry is roughly 30 days out.

**Second pass — should block**

5. Press browser Back to return to the interstitial.
6. Tags tab: all conversion tags now under **Tags Not Fired**. Click one and confirm the reason is the blocking trigger.
7. Variables tab: `ORG - Already Converted` = `yes`.

If step 7 shows `yes` but step 6 shows the tag fired, the exception is not attached — check the tag's Triggering section. If step 7 shows `no`, the cookie was not written or the domain is wrong — go back to step 4.

## Privacy notes

- **Consent.** The cookie is written by a tag, and that tag only fires with the user's consent. Reject means no conversion and no cookie. Under GDPR the cookie inherits the lawful basis of the tag that writes it.
- **Identifier choice.** Reusing an identifier already present in the URL avoids generating anything new. Do not send it on to analytics platforms as an event parameter unless you have a reason — it is a per-person identifier and doing so widens your data footprint for no measurement gain.
- **Cookie lifetime.** Thirty days is a compromise: long enough to cover Back navigation and a returning session, short enough not to persist indefinitely. Shorten it if your funnel is single-session.

## Limitations

- Fails open. If cookies are unavailable or the user clears them, the conversion fires again. Correct behaviour — better an occasional duplicate than a missed conversion.
- Only deduplicates when the identifier is stable. If your interstitial generates a new identifier per visit, this approach will not work; you would need a session-scoped flag instead.
- Client-side only. Server-side tagging needs its own deduplication, usually via a stable event ID.
