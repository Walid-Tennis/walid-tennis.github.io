/* RABWA — one page view per page load. No cookies, no IP, no third party. */
(function () {
  if (!window.fetch || document.prerendering) return;
  fetch('assets/backend.json', { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (c) {
      if (!c || !c.endpoint) return;
      var url = c.endpoint.replace(/\/register$/, '/hit');
      var body = JSON.stringify({ p: location.pathname });
      if (navigator.sendBeacon) {
        navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' }));
      } else {
        fetch(url, { method: 'POST', body: body, headers: { 'Content-Type': 'text/plain' }, keepalive: true })
          .catch(function () {});
      }
    })
    .catch(function () {});
})();
