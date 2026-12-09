let TEXT = [
  'main h2',
  'main .eyebrow',
  'section:not(.page-hero):not(.hero) .lead',
  '.facts li',
  '.card',
  '.practice li',
  '.steward-text p',
  '.asked > li',
  '.brief',
  '.sheet .tagline',
  '.sheet li',
  '.beliefs li:not(.belief-photo)',
  '.pairs li',
  '.logos li',
  '.after li',
  '.office dt',
  '.enquiry',
  '.closing .btn',
].join(', ');

let PHOTOS = '.photo, .sheet img, .keep > img';

let below = (el) => el.getBoundingClientRect().top > innerHeight * 0.9;

function splitHeadline() {
  let h1 = document.querySelector('h1');
  if (!h1) return;

  let words = h1.textContent.trim().split(/\s+/);
  h1.textContent = '';
  words.forEach((word, i) => {
    let span = document.createElement('span');
    span.className = 'word';
    span.style.setProperty('--i', i);
    span.textContent = word;
    h1.append(span, ' ');
  });
}

function addMist() {
  let picture = document.querySelector('.hero picture');
  if (!picture) return;

  let wrap = document.querySelector('.hero .wrap');
  for (let n = 0; n < 2; n++) {
    let mist = document.createElement('div');
    mist.className = 'mist';
    picture.parentNode.insertBefore(mist, wrap);
  }
}

function lightLines() {
  let lines = document.querySelector('.lines');
  if (!lines) return;

  let ring = lines.cloneNode();
  ring.src = lines.src.replace('lake-lines.svg', 'lake-lines-lit.svg');
  ring.classList.add('lines-lit');
  lines.after(ring);
  ring.addEventListener('animationend', () => ring.remove());

  if (!matchMedia('(hover: hover)').matches) return;

  let glow = lines.cloneNode();
  glow.src = ring.src;
  glow.classList.add('lines-lit', 'follow');
  lines.after(glow);

  let frame;
  lines.parentNode.addEventListener('pointermove', (e) => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      let box = glow.getBoundingClientRect();
      glow.style.setProperty('--x', `${e.clientX - box.left}px`);
      glow.style.setProperty('--y', `${e.clientY - box.top}px`);
    });
  });
}

function reveal(el, wait) {
  el.style.setProperty('--wait', `${wait}ms`);
  el.classList.remove('fx-off', 'fx-img-off');
  setTimeout(() => {
    el.classList.remove('fx', 'fx-img');
    el.style.removeProperty('--wait');
  }, wait + 1600);
}

function revealOnScroll() {
  let observer = new IntersectionObserver((entries) => {
    let n = 0;
    entries.forEach((entry) => {
      let el = entry.target;
      if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
      observer.unobserve(el);

      if (el.matches('.path')) {
        el.classList.remove('path-off');
        return;
      }
      reveal(el, Math.min(n++, 6) * 90);
    });
  }, { rootMargin: '0px 0px -10% 0px' });

  // only hide what starts below the fold
  document.querySelectorAll(TEXT).forEach((el) => {
    if (!below(el)) return;
    el.classList.add('fx', 'fx-off');
    observer.observe(el);
  });

  // clipped photos read as off-screen to the observer, so track them by position
  let closed = [...document.querySelectorAll(PHOTOS)].filter((el) => below(el) && !el.closest('.asked'));
  closed.forEach((el) => el.classList.add('fx-img', 'fx-img-off'));

  let openPhotos = () => {
    closed = closed.filter((el) => {
      if (below(el)) return true;
      reveal(el, 0);
      return false;
    });
  };
  addEventListener('scroll', openPhotos, { passive: true });
  addEventListener('resize', openPhotos);

  let path = document.querySelector('.path');
  if (path) {
    path.querySelectorAll('li').forEach((li, i) => li.style.setProperty('--i', i));
    if (below(path)) {
      path.classList.add('path-off');
      observer.observe(path);
    }
  }
}

export function initEffects() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;

  splitHeadline();
  addMist();
  lightLines();
  revealOnScroll();
}
