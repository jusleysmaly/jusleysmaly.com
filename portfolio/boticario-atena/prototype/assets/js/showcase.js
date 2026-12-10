/* AEGIS · UI Craft Showcase — telas ao vivo (iframes escalados), recortes, estados e zoom. Sem dependências. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let bust = 0;

  /* ---------- Viewport escalado ---------- */
  function region(vp) {
    const small = innerWidth < 720 && vp.dataset.regionM;
    return (small ? vp.dataset.regionM : vp.dataset.region || '0,0,1440,900').split(',').map(Number);
  }
  function layout(vp) {
    const [x, y, w, h] = region(vp);
    vp.style.aspectRatio = w + ' / ' + h;
    const s = vp.clientWidth / w;
    const f = $('iframe', vp);
    if (f) f.style.transform = `translate(${-x * s}px, ${-y * s}px) scale(${s})`;
  }
  function mount(vp) {
    if (vp._m) return; vp._m = true;
    const f = document.createElement('iframe');
    f.title = vp.dataset.title || 'Interface AEGIS';
    f.style.height = (vp.dataset.h || 900) + 'px';
    f.tabIndex = vp.dataset.live !== undefined || vp.closest('.sc-zoom') ? 0 : -1;
    if (f.tabIndex < 0) f.setAttribute('aria-hidden', 'true');
    f.addEventListener('load', () => vp.classList.add('is-loaded'));
    f.src = vp.dataset.src;
    vp.appendChild(f);
    layout(vp);
    if (vp.dataset.live !== undefined) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'sc-vp__live'; b.textContent = 'Interact';
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        const on = vp.classList.toggle('is-live');
        b.textContent = on ? 'Interaction on · lock' : 'Interact';
        b.setAttribute('aria-pressed', on);
      });
      vp.appendChild(b);
    }
  }
  function setSrc(vp, url) {
    const f = $('iframe', vp); if (!f) { vp.dataset.src = url; return; }
    vp.classList.remove('is-loaded');
    const [path, hash = ''] = url.split('#');
    f.src = path + '?v=' + (++bust) + (hash ? '#' + hash : '');
  }

  const vps = $$('.sc-vp');
  const ro = new ResizeObserver((es) => es.forEach((e) => layout(e.target)));
  vps.forEach((v) => ro.observe(v));
  // carrega só perto da viewport; as telas do hero entram na hora
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { mount(e.target); io.unobserve(e.target); } }), { rootMargin: '600px 0px' });
  vps.forEach((v) => io.observe(v));

  /* ---------- Alternância Fila / Histórico ---------- */
  $$('.sc-sw').forEach((g) => g.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $$('button', g).forEach((x) => x.setAttribute('aria-pressed', x === b));
    setSrc(document.getElementById(b.dataset.target), b.dataset.src);
  }));

  /* ---------- Estados de interação ---------- */
  const ix = $('#sc-ix'), vpIx = $('#vp-ix'), states = $$('#sc-states .sc-ix__btn');
  const tagHTML = { r: '<span class="sc-tag">Rebuilt</span>', e: '<span class="sc-tag sc-tag--e">Evolution</span>', p: '<span class="sc-tag sc-tag--p">Proposal</span>' };
  const label = (src) => 'aegis · ' + (src.startsWith('regras') ? 'rules' : 'application #90272');
  let cur = 0, timer = null, playing = false;
  const DUR = 4800;
  function go(i, user) {
    cur = (i + states.length) % states.length;
    states.forEach((b, k) => b.setAttribute('aria-pressed', k === cur));
    const b = states[cur];
    vpIx.classList.remove('is-live'); const lb = $('.sc-vp__live', vpIx); if (lb) { lb.textContent = 'Interact'; lb.setAttribute('aria-pressed', 'false'); }
    setSrc(vpIx, b.dataset.src);
    $('#sc-ix-label').textContent = label(b.dataset.src);
    $('#sc-ix-tags').innerHTML = b.dataset.tags.split(',').map((t) => tagHTML[t]).join('');
    if (user && playing) stop();
    if (playing) restartProgress();
  }
  function restartProgress() { ix.classList.remove('is-playing'); void ix.offsetWidth; ix.classList.add('is-playing'); }
  function play() {
    playing = true; ix.style.setProperty('--dur', DUR + 'ms');
    $('#sc-play').setAttribute('aria-pressed', 'true'); $('#sc-play span:first-child').textContent = '❚❚'; $('#sc-play span:last-child').textContent = 'Pause sequence';
    restartProgress(); clearInterval(timer); timer = setInterval(() => go(cur + 1), DUR);
  }
  function stop() {
    playing = false; clearInterval(timer); ix.classList.remove('is-playing');
    $('#sc-play').setAttribute('aria-pressed', 'false'); $('#sc-play span:first-child').textContent = '▶'; $('#sc-play span:last-child').textContent = 'Play sequence';
  }
  states.forEach((b, i) => b.addEventListener('click', () => go(i, true)));
  $('#sc-play').addEventListener('click', () => (playing ? stop() : play()));
  $('#sc-states').addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); go(cur + (e.key === 'ArrowDown' ? 1 : -1), true); states[cur].focus(); }
  });
  // pausa a sequência quando a seção sai da tela ou o usuário assume o controle da tela
  new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting && playing) stop(); }), { threshold: 0.05 }).observe(ix);
  vpIx.addEventListener('click', (e) => { if (e.target.closest('.sc-vp__live') && playing) stop(); });
  go(0);

  /* ---------- Zoom dos recortes ---------- */
  const dlg = $('#sc-zoom'), box = $('#sc-zoom-box');
  function openZoom(lens) {
    const src = $('.sc-vp', lens), [, , w, h] = region(src);
    const caption = lens.parentElement.querySelector('h3');
    $('#sc-zoom-t').textContent = caption ? caption.textContent : '';
    box.innerHTML = ''; box.style.setProperty('--ar', w / h);
    const vp = document.createElement('div');
    vp.className = 'sc-vp'; vp.dataset.src = src.dataset.src; vp.dataset.region = src.dataset.region;
    vp.dataset.h = src.dataset.h || 900; vp.dataset.title = src.dataset.title;
    vp.classList.add('is-live'); box.appendChild(vp);
    dlg.showModal(); mount(vp); new ResizeObserver(() => layout(vp)).observe(vp); lastLens = lens;
  }
  let lastLens = null;
  const closeZoom = () => dlg.close();
  $$('.sc-lens').forEach((l) => {
    l.addEventListener('click', () => openZoom(l));
    l.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openZoom(l); } });
  });
  $('#sc-zoom-x').addEventListener('click', closeZoom);
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.classList.contains('sc-zoom__in')) closeZoom(); });
  dlg.addEventListener('close', () => { box.innerHTML = ''; lastLens && lastLens.focus(); });

  /* ---------- Paleta lida dos tokens ---------- */
  const cs = getComputedStyle(document.documentElement);
  const tok = (n) => cs.getPropertyValue('--' + n).trim();
  const light = (hex) => { const h = hex.replace('#', ''); const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16)); return (r * 299 + g * 587 + b * 114) / 1000 > 150; };
  const rows = [
    ['Brand', ['brand-50', 'brand-100', 'brand-300', 'brand-500', 'brand-600', 'brand-800', 'header-bg', 'aegis-navy']],
    ['Neutrals', ['ink-50', 'ink-200', 'ink-400', 'ink-600', 'ink-800', 'ink-950']],
    ['Semantic', ['success-700', 'danger-700', 'warning-700', 'info-700', 'signal']]
  ];
  $('#sc-pal').innerHTML = rows.map(([t, ns]) => `<div class="sc-pal__row"><small>${t}</small><div class="sc-strip">${ns.map((n) => { const v = tok(n); return `<div style="background:${v};color:${light(v) ? '#171A2B' : '#fff'}"><b>${n}</b>${v.toUpperCase()}</div>`; }).join('')}</div></div>`).join('');

  /* ---------- Navegação por seção e revelação ---------- */
  const links = $$('#sc-menu a');
  const secIO = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) links.forEach((a) => a.setAttribute('aria-current', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('[data-sec]').forEach((s) => secIO.observe(s));

  const rv = $$('.sc-rv');
  if (reduce || !('IntersectionObserver' in window)) rv.forEach((r) => r.classList.add('is-in'));
  else {
    const rio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); rio.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    rv.forEach((r) => rio.observe(r));
  }
})();
