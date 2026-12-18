(() => {
  const endpoint = '/api/analytics/event';

  function track(event, details = {}) {
    const payload = JSON.stringify({
      event,
      path: window.location.pathname,
      referrer: document.referrer || '',
      tool: details.tool || ''
    });

    if (navigator.sendBeacon) {
      navigator.sendBeacon(endpoint, new Blob([payload], {type: 'application/json'}));
      return;
    }
    fetch(endpoint, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: payload,
      keepalive: true,
      credentials: 'same-origin'
    }).catch(() => {});
  }

  window.PDFaspectAnalytics = {track};
  track('page_view');

  // Record only the presence of interaction, never keys, coordinates or content.
  let interacted = false;
  function onInteraction(event) {
    if (interacted || !event.isTrusted || document.visibilityState !== 'visible') return;
    interacted = true;
    track('interaction');
    for (const type of ['click', 'keydown', 'wheel', 'touchmove']) {
      window.removeEventListener(type, onInteraction, true);
    }
  }
  for (const type of ['click', 'keydown', 'wheel', 'touchmove']) {
    window.addEventListener(type, onInteraction, {capture: true, passive: true});
  }

  // Count 15 seconds of visible page time; hidden tabs do not count.
  let remaining = 15000;
  let started = null;
  let timer = null;
  let sent = false;
  function visibilityChanged() {
    if (sent) return;
    if (started !== null) {
      remaining -= performance.now() - started;
      clearTimeout(timer);
      started = null;
    }
    if (document.visibilityState !== 'visible') return;
    if (remaining <= 0) {
      sent = true;
      track('visible_15s');
      document.removeEventListener('visibilitychange', visibilityChanged);
      return;
    }
    started = performance.now();
    timer = setTimeout(visibilityChanged, remaining);
  }
  document.addEventListener('visibilitychange', visibilityChanged);
  visibilityChanged();
})();
