(() => {
  const toggle = document.getElementById('freecad-nav-toggle');
  const panel = document.getElementById('freecad-dropdown');
  const wrap = toggle?.closest('.freecad-nav-wrap');
  if (!toggle || !panel || !wrap) return;

  const setOpen = (open, returnFocus = false) => {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (returnFocus) toggle.focus();
  };

  toggle.addEventListener('click', () => setOpen(panel.hidden));
  panel.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('click', (event) => {
    if (!wrap.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) setOpen(false, true);
  });
  document.querySelector('.site-header .menu')?.addEventListener('click', () => setOpen(false));
})();
