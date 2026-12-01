# gtm-recipes

Small, tested solutions to Google Tag Manager problems that come up in real measurement work.

Each recipe is self-contained: the problem, why it happens, the code, how to wire it up in GTM, and how to verify it actually works. All identifiers are placeholders — replace them with your own.

## Recipes

| Recipe | Problem it solves |
|---|---|
| [conversion-deduplication](./conversion-deduplication) | A conversion tag on a redirect/interstitial page fires again when the user hits browser Back, inflating conversion counts in GA4 and ad platforms. |
| [interaction-first-gtm-consent-mode-v2](./interaction-first-gtm-consent-mode-v2) | Synchronous GTM and CMP scripts block the main thread on Slow 4G mobile networks, dropping PageSpeed scores by 20+ points. |
| [server-verified-form-datalayer](./server-verified-form-datalayer) | Standard DOM form triggers fire on spam and failed submissions, feeding false-positive conversions into GA4 and ad bidding algorithms. |

## Conventions

- Variable and tag names use a short prefix (`LSI -` in the originals, shown here as `ORG -`) so custom assets sort together and are easy to spot in a crowded container.
- Every recipe includes a Preview-mode verification procedure. A tag that fires in Preview is not the same as a tag that works — verify the negative case too.
- Placeholders: `GTM-XXXXXXX`, `G-XXXXXXXXXX`, `example.com`.

## License

MIT — see [LICENSE](./LICENSE).
