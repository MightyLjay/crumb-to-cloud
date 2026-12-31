// The way back to the front door, added to every place. It also remembers which place you were in last.
(() => {
  const place = /\/(shop|kitchen|town)\//.exec(location.pathname)?.[1];
  if (!place) return;
  try {
    localStorage.setItem('crumb-last', place);
    localStorage.setItem(`crumb-been-${place}`, '1');
  } catch { /* storage is switched off: the front door then starts at the shop */ }
  // The kitchen and the town have their own menu in the top left corner, so the sign hangs right under it
  const where = place === 'shop' ? 'left:12px;bottom:12px' : 'left:10px;top:64px';
  const link = document.createElement('a');
  link.href = `../#${place}`;
  link.id = 'way-back';
  link.setAttribute('aria-label', 'Back to Crumb');
  link.innerHTML = '<svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true"><path d="M8 2 2 8l6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>Crumb';
  link.style.cssText = `position:fixed;${where};z-index:60;display:flex;align-items:center;gap:9px;height:44px;padding:0 14px 1px 13px;border-radius:12px;background:#0e7c86;color:#fff;font:800 17px/1 'Gabarito Variable',Gabarito,system-ui,sans-serif;text-decoration:none;box-shadow:0 3px 10px rgb(18 48 58/.24)`;
  document.body.append(link);
})();
