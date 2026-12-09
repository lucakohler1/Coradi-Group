export function initNavigation() {
  let btn = document.querySelector('.menu-btn');
  let nav = document.querySelector('.site-nav');
  if (!btn || !nav) return;

  let setMenu = (open) => {
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open);
  };

  btn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      btn.focus();
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.site-header')) setMenu(false);
  });
}
