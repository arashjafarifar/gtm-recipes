/**
 * GTM Custom JavaScript Variable — "ORG - Already Converted"
 *
 * Returns 'yes' if this conversion has already been recorded in this browser,
 * 'no' otherwise. Used by a blocking trigger set as an exception on the
 * conversion tags.
 *
 * Doing the comparison here rather than in a GTM trigger condition avoids
 * variable-to-variable comparison, which behaves inconsistently across GTM's
 * condition fields and fails silently when it goes wrong.
 *
 * ADJUST: the URL pattern and the cookie name to match your setup.
 */
function() {
  // Pull the unique identifier out of the current URL.
  // Pattern below matches a UUID after '/auto-login/'.
  var match = window.location.href.match(/auto-login\/([a-f0-9\-]{36})/i);
  var uuid = match ? match[1] : '';

  // No identifier means we are not on the conversion page.
  // Return 'no' so nothing outside the funnel is ever blocked.
  if (!uuid) {
    return 'no';
  }

  // Read the flag cookie directly rather than via a GTM cookie variable,
  // so the whole comparison happens in one place.
  var cookieMatch = document.cookie.match(/(?:^|;\s*)org_conv_flag=([^;]+)/);
  var storedFlag = cookieMatch ? decodeURIComponent(cookieMatch[1]) : '';

  return (storedFlag === uuid) ? 'yes' : 'no';
}
