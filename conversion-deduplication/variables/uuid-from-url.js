/**
 * GTM Custom JavaScript Variable — "ORG - UUID from URL"
 *
 * Extracts the unique identifier from the interstitial page URL.
 * Used by the cookie-writing tag, and useful on its own: the value shows
 * up in Preview's Variables tab, which makes debugging much faster.
 *
 * Returns an empty string when no identifier is present, so callers can
 * check for it and exit early.
 *
 * ADJUST: the URL pattern to match your setup.
 */
function() {
  var match = window.location.href.match(/auto-login\/([a-f0-9\-]{36})/i);
  return match ? match[1] : '';
}
