# Server-Verified Form Conversion Tracking (`200 OK` Gated DataLayer)

## The Problem
Standard GTM Form Submission triggers and GA4 Enhanced Measurement (`form_submit`) fire on DOM submit events—before the server validates the payload or checks bot protection. This inflates `generate_lead` and `newsletter_signup` counts with spam bots, validation errors, and failed API calls, feeding dirty conversion signals into Smart Bidding algorithms.

## The Fix
Disable GA4 Enhanced Measurement **Form interactions** and push conversion events to `window.dataLayer` **only after** the backend API (e.g., Cloudflare Worker + Turnstile + Resend/Buttondown) returns a confirmed HTTP `200 OK` response.

### 1. Client-Side Handler (Push Only on Verified `200 OK`)

```javascript
async function handleFormSubmit(form, endpoint, source) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    // Do NOT push conversion event on 4xx/5xx or failed bot verification
    return;
  }

  window.dataLayer = window.dataLayer || [];

  if (endpoint === '/api/contact') {
    window.dataLayer.push({
      event: 'generate_lead',
      form_location: source, // e.g., home_contact, about_page, case_studies_page
    });
  } else if (endpoint === '/api/subscribe') {
    window.dataLayer.push({
      event: 'newsletter_signup',
      form_location: source, // e.g., insights_archive, insight_article
      article_slug: getArticleSlug(), // slug or 'none'
    });
  }
}
```

### 2. GTM Configuration
- **Data Layer Variables (v2):**
  - `DLV - form_location` → `form_location`
  - `DLV - article_slug` → `article_slug`
- **Custom Event Triggers:**
  - `CE - generate_lead` → Event name equals `generate_lead`
  - `CE - newsletter_signup` → Event name equals `newsletter_signup`
- **GA4 Event Tags:**
  - `GA4 - Event - generate_lead` → Parameter: `form_location = {{DLV - form_location}}`
  - `GA4 - Event - newsletter_signup` → Parameters: `form_location = {{DLV - form_location}}`, `article_slug = {{DLV - article_slug}}`

### 3. GA4 Hygiene
- Register `form_location` and `article_slug` as **Event-scoped Custom Dimensions**.
- Mark `generate_lead` and `newsletter_signup` as **Key Events**.
- Turn **off** `Form interactions` in *Admin → Data streams → Enhanced measurement*.

## How to Verify
1. Connect **Google Tag Assistant** to the site.
2. Submit the form with an invalid email or blocked Turnstile token (forcing a `400`/`403` response). Confirm **no** `generate_lead` or `newsletter_signup` event appears in the Data Layer.
3. Submit a valid form and confirm the `200 OK` network response triggers the exact `dataLayer.push` and fires the corresponding GA4 Event tag with populated `form_location` (and `article_slug`).
