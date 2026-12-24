// Everything about being an app on somebody's home screen.
(() => {
  const root = document.documentElement, nav = navigator;
  // opened from the home screen? then it's already full screen
  if (nav.standalone || matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches) root.classList.add('app');
  // on an iPhone home screen the page can end up slid or measured short, and then taps land beside the buttons. Put it back.
  const settle = () => { scrollTo(0, 0); root.scrollTop = document.body.scrollTop = 0; }, soon = () => { settle(); setTimeout(settle, 120); setTimeout(() => { settle(); dispatchEvent(new Event('settle')); }, 450); };
  for (const e of ['load', 'pageshow', 'orientationchange', 'resize']) addEventListener(e, soon); addEventListener('scroll', settle, {passive: true}); window.visualViewport?.addEventListener('resize', soon); document.addEventListener('visibilitychange', soon);
  // "Two controllers" shows on computers, on a tablet once a controller wakes up, and never on a phone
  const phone = /iPhone|iPod|Android.*Mobile/.test(nav.userAgent) || Math.min(screen.width, screen.height) < 600 && !matchMedia('(hover:hover)').matches, pad = () => phone || root.classList.add('pad');
  if (matchMedia('(hover:hover)').matches) pad(); addEventListener('gamepadconnected', pad);
  // don't let the screen fall asleep: nobody touches it when they're holding controllers
  let lock = null; const awake = async () => { if (lock || document.hidden || !nav.wakeLock) return; try { lock = await nav.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null); } catch (e) { lock = null; } };
  for (const e of ['pointerdown', 'keydown', 'gamepadconnected']) addEventListener(e, awake); document.addEventListener('visibilitychange', awake);
  // keep a copy of what's been loaded, so it still opens out on the lake with no signal
  if (window.top === window && 'serviceWorker' in nav && (/\.github\.io$/.test(location.hostname) || location.search === '?sw')) addEventListener('load', async () => { try { await nav.serviceWorker.register('sw.js'); const r = await nav.serviceWorker.ready; const tell = () => r.active.postMessage([location.href.split('#')[0], ...performance.getEntriesByType('resource').map(e => e.name)]); setTimeout(tell, 6000); } catch (e) {} });
})();
