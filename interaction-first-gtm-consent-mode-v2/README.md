# Interaction-First GTM Loading with Consent Mode v2 (Core Web Vitals Recovery)

## The Problem
Loading Google Tag Manager (`gtm.js`) and a Consent Management Platform (e.g., Cookiebot `uc.js`) synchronously on initial page load introduces 350–450 KiB of third-party JavaScript during the critical rendering path. On mobile networks (Slow 4G), this creates multiple long main-thread tasks, degrades FCP/LCP, and drops Mobile PageSpeed Insights scores by 20+ points—directly hurting Google Ads Landing Page Experience and mobile bounce rates.

## The Fix
Defer injecting `gtm.js` until the first meaningful user interaction (`scroll`, `mousemove`, `touchstart`, `keydown`), paired with an idle fallback timer (`5.5s`) so passive visitors are still measured.

Because every high-intent conversion (form submission, CV download, outbound click) requires user interaction, GTM and Cookiebot Consent Mode v2 are always initialised before any conversion fires—while the initial render remains completely unblocked.

### Implementation Snippet (`<head>`)

```html
<!-- Google Tag Manager (Deferred for Core Web Vitals) -->
<script>
  window.dataLayer = window.dataLayer || [];
  function loadGTM() {
    if (window.__gtmLoaded) return;
    window.__gtmLoaded = true;
    (function (w, d, s, l, i) {
      w[l] = w[l] || [];
      w[l].push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      var f = d.getElementsByTagName(s)[0],
        j = d.createElement(s),
        dl = l !== 'dataLayer' ? '&l=' + l : '';
      j.async = true;
      j.src = '[https://www.googletagmanager.com/gtm.js?id=](https://www.googletagmanager.com/gtm.js?id=)' + i + dl;
      f.parentNode.insertBefore(j, f);
    })(window, document, 'script', 'dataLayer', 'GTM-XXXXXXX');
  }
  ['scroll', 'mousemove', 'touchstart', 'keydown'].forEach(function (evt) {
    window.addEventListener(evt, loadGTM, { once: true, passive: true });
  });
  setTimeout(loadGTM, 5500);
</script>
<!-- End Google Tag Manager -->
```

> **Note:** Remove any duplicate immediate GTM snippet from `<head>`. Ensure your CMP tag inside GTM fires on `Consent Initialization - All Pages` with default consent states set to `denied` and `wait_for_update: 2000`.

## Benchmark Impact (Production Test)
Tested on an Astro + Cloudflare Workers site (`jafarifar.com`) with Cookiebot CMP, GA4, and Microsoft Clarity:
- **Mobile PageSpeed Performance:** `76` → **`98`**
- **Desktop PageSpeed Performance:** `99` → **`100`**
- **Main-thread blocking from GTM/CMP on initial load:** Eliminated

## How to Verify
1. Open the site in an Incognito window with DevTools **Network** tab open (filter by `gtm.js`). Do not move the mouse or scroll; confirm `gtm.js` does **not** load immediately.
2. Scroll or move the cursor (or wait 5.5 seconds) and confirm `gtm.js`, Cookiebot, and GA4 load cleanly.
3. Open **Google Tag Assistant**, confirm `Consent Initialization` fires before `Container Loaded`, and verify consent updates (`denied` → `granted`) still behave normally.
4. Run **PageSpeed Insights** on Mobile and confirm third-party tag warnings disappear from the initial render audit.
