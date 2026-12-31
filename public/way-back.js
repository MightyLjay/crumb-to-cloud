// The way back to the front door, added to every place.
(() => {
  const link = document.createElement('a');
  link.href = '../';
  link.id = 'way-back';
  link.textContent = 'Back to Crumb';
  link.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:2147483000;padding:12px 16px;border-radius:999px;background:#ff5d73;color:#1d0a10;font:700 15px/1.2 Gabarito,system-ui,sans-serif;text-decoration:none;box-shadow:0 6px 18px rgb(18 48 58/.28)';
  document.body.append(link);
})();
