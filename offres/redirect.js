/**
 * Door Waar — CSP-safe static offer redirect helper.
 * Reads <meta name="doorwaar:target"> and redirects smoothly without inline JS.
 */
(function () {
  var meta = document.querySelector('meta[name="doorwaar:target"]');
  var target = meta && meta.getAttribute('content');
  if (target && /^\.\.\/\.\.\/\?offre=/.test(target)) {
    window.location.replace(target);
  }
})();
