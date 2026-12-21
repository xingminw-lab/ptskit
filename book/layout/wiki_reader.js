(() => {
  // Old shared links still lead to the full two-direction experiment.
  if(['#offsets','#link','#prediction','#corridor','#sensitivity'].includes(location.hash)){
    location.replace('#arterial');
  }
  const outline = document.getElementById('wr-outline');
  const toggle = document.getElementById('wr-toggle');
  const groups = [...outline.querySelectorAll('details')];
  // Promoted links can precede the first chapter in the menu, but follow it in the article.
  const order = new Map([...document.querySelectorAll('main section[id]')].map((s, i) => [s.id, i]));
  const links = [...outline.querySelectorAll('a')].sort((a, b) =>
    order.get(a.hash.slice(1)) - order.get(b.hash.slice(1)));
  const sections = links.map(a => document.getElementById(a.hash.slice(1)));
  const small = matchMedia('(max-width:1060px)');
  let active, pending = false;
  function panel(open) {
    outline.classList.toggle('wr-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? '关闭目录' : '目录';
  }
  function reveal(group) {
    for (const g of groups) g.open = g === group;
  }
  function follow() {
    pending = false;
    let i = 0;
    for (let k=0; k<sections.length; k++) {
      if (sections[k] && sections[k].getBoundingClientRect().top <= Math.max(110, innerHeight * .28)) i = k;
    }
    if (active === links[i]) return;
    const before = active?.closest('details');
    if (active) active.removeAttribute('aria-current');
    active = links[i];
    active.setAttribute('aria-current', 'location');
    const current = active.closest('details');
    before?.classList.remove('wr-active');
    current?.classList.add('wr-active');
    if (before !== current) reveal(current);
    if ((!current || current.open) && !small.matches) {
      const frame = outline.getBoundingClientRect(), box = active.getBoundingClientRect();
      if (box.top < frame.top || box.bottom > frame.bottom) outline.scrollTop += box.top - frame.top - frame.height * .5;
    }
  }
  function track() {
    if (!pending) { pending = true; requestAnimationFrame(follow); }
  }
  toggle.addEventListener('click', () => {
    const open = !outline.classList.contains('wr-open');
    panel(open);
    if (open && active) {
      reveal(active.closest('details'));
      outline.scrollTop += active.getBoundingClientRect().top - outline.getBoundingClientRect().top - outline.clientHeight * .45;
    }
  });
  for (const group of groups) group.addEventListener('toggle', () => { if (group.open) reveal(group); });
  document.getElementById('wr-collapse').onclick = () => reveal(null);
  document.addEventListener('click', e => {
    if (e.target.closest('#wr-outline a') || (!outline.contains(e.target) && e.target !== toggle)) panel(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && outline.classList.contains('wr-open')) { panel(false); toggle.focus(); }
  });
  small.addEventListener('change', () => panel(false));
  window.addEventListener('scroll', track, {passive:true});
  window.addEventListener('resize', track);
  window.addEventListener('load', track);
  follow();

  const dialog = document.getElementById('wr-zoom');
  for (const btn of document.querySelectorAll('.fullimg')) {
    btn.onclick = () => {
      const img = dialog.querySelector('img'), src = btn.querySelector('img');
      img.src=src.src; img.alt=src.alt; dialog.showModal(); dialog.scrollTo(0,0);
    };
  }
  dialog.onclick = () => dialog.close();
  const swaps = [...document.querySelectorAll('.swap')];
  for (const button of swaps) {
    const fig = button.closest('figure'), img = fig?.querySelector('img');
    const raw = document.getElementById('ori-' + fig?.id)?.querySelector('img');
    if (!img || !raw) continue;
    const original = img.src, alt = img.alt;
    button.onclick = () => {
      const show = button.getAttribute('aria-pressed') !== 'true';
      img.src = show ? raw.src : original;
      img.alt = show ? raw.alt : alt;
      button.setAttribute('aria-pressed', String(show));
      button.textContent = show ? '返回中文图' : '对照英文原图';
    };
  }
  let changed = [];
  window.addEventListener('beforeprint', () => {
    changed = swaps.filter(btn => btn.getAttribute('aria-pressed') === 'true');
    changed.forEach(btn => btn.click());
  });
  window.addEventListener('afterprint', () => { changed.forEach(btn => btn.click()); changed = []; });
})();
