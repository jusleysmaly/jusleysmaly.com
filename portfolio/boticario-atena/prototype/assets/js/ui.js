/* AEGIS — UI kit: ícones, popover, dropdown, menu lateral, toast, anotações.
   Sem dependências. Exposto em window.AEGIS. */
(function () {
  const ICONS = {
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    home: '<path d="m3 11 9-8 9 8"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'chevron-right': '<path d="m9 6 6 6-6 6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    more: '<circle cx="12" cy="5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="19" r="1.2"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    'user-circle': '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="3"/><path d="M6.2 18.6a7 7 0 0 1 11.6 0"/>',
    'arrow-left': '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    open: '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
    sort: '<path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/>',
    'sort-asc': '<path d="m7 14 5-5 5 5"/>',
    rows: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18"/>',
    'rows-compact': '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 8h18M3 12h18M3 16h18"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    layout: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    gavel: '<path d="m14 13-7.5 7.5a2.1 2.1 0 0 1-3-3L11 10"/><path d="m16 16 6-6"/><path d="m8 8 6-6"/><path d="m9 7 8 8"/><path d="m21 11-8-8"/>',
    rules: '<path d="M4 6h10"/><path d="M4 12h16"/><path d="M4 18h7"/><circle cx="18" cy="6" r="2"/><circle cx="15" cy="18" r="2"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4.5"/><path d="M12 17.5h.01"/>',
    note: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8Z"/>',
    'circle-check': '<circle cx="12" cy="12" r="10"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/>',
    'circle-x': '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
    'shield-alert': '<path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/><path d="M12 8v4M12 16h.01"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    'user-check': '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="m16 11 2 2 4-4"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M22 20a7 7 0 0 0-4.5-6.5"/>',
    camera: '<path d="M14.5 4h-5L8 6H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3Z"/><circle cx="12" cy="13" r="3.5"/>',
    braces: '<path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5a2 2 0 0 0 2 2h1"/><path d="M16 21h1a2 2 0 0 0 2-2v-5a2 2 0 0 1 2-2 2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>'
  };
  const svg = (name, cls = '') =>
    `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;

  // Hidratar <i data-icon="x" data-cls="i-sm">
  function hydrateIcons(root = document) {
    root.querySelectorAll('[data-icon]').forEach((el) => {
      const tpl = document.createElement('template');
      tpl.innerHTML = svg(el.dataset.icon, el.dataset.cls || '');
      el.replaceWith(tpl.content.firstChild);
    });
  }

  /* ---------- Toast ---------- */
  function toast(msg, icon = 'check') {
    let region = document.querySelector('.toast-region');
    if (!region) {
      region = document.createElement('div');
      region.className = 'toast-region';
      region.setAttribute('role', 'status');
      region.setAttribute('aria-live', 'polite');
      document.body.appendChild(region);
    }
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = svg(icon, 'i-sm') + `<span>${msg}</span>`;
    region.appendChild(t);
    setTimeout(() => { t.classList.add('toast--out'); setTimeout(() => t.remove(), 220); }, 2800);
  }

  /* ---------- Popover ancorado ---------- */
  let openPop = null;
  function place(pop, anchor, align = 'start', matchWidth = false) {
    const r = anchor.getBoundingClientRect();
    pop.hidden = false;
    if (matchWidth) pop.style.minWidth = r.width + 'px';
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    let left = align === 'end' ? r.right - pw : r.left;
    left = Math.max(8, Math.min(left, window.innerWidth - pw - 8));
    let top = r.bottom + 6;
    if (top + ph > window.innerHeight - 8 && r.top - ph - 6 > 8) top = r.top - ph - 6;
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }
  function closePop() {
    if (!openPop) return;
    const { pop, anchor, onClose } = openPop;
    pop.hidden = true;
    anchor.setAttribute('aria-expanded', 'false');
    openPop = null;
    onClose && onClose();
  }
  function showPop(pop, anchor, opts = {}) {
    if (openPop && openPop.pop === pop) { closePop(); return; }
    closePop();
    anchor.setAttribute('aria-expanded', 'true');
    place(pop, anchor, opts.align, opts.matchWidth);
    openPop = { pop, anchor, onClose: opts.onClose };
  }
  document.addEventListener('mousedown', (e) => {
    if (openPop && !openPop.pop.contains(e.target) && !openPop.anchor.contains(e.target)) closePop();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && openPop) { const a = openPop.anchor; closePop(); a.focus(); }
  });
  window.addEventListener('resize', closePop);
  window.addEventListener('scroll', () => { if (openPop) closePop(); }, { passive: true });

  /* ---------- Dropdown de seleção (single/multi) ---------- */
  function Dropdown(root, { options, multi = true, placeholder, label, onChange }) {
    const btn = root.querySelector('.field--select');
    const valueEl = root.querySelector('.field__value');
    const selected = new Set();
    const pop = document.createElement('div');
    pop.className = 'popover';
    pop.hidden = true;
    pop.setAttribute('role', 'listbox');
    pop.setAttribute('aria-label', label);
    if (multi) pop.setAttribute('aria-multiselectable', 'true');
    document.body.appendChild(pop);

    function renderOptions() {
      pop.innerHTML = options.map((o, i) => `
        <button type="button" class="option" role="option" data-i="${i}" aria-selected="${selected.has(o.value)}" tabindex="-1">
          <span class="option__check">${svg('check')}</span>
          <span>${o.label}</span>
          ${o.meta != null ? `<span class="option__meta">${o.meta}</span>` : ''}
        </button>`).join('');
    }
    function renderValue() {
      const vals = options.filter((o) => selected.has(o.value));
      if (!vals.length) {
        valueEl.textContent = placeholder; valueEl.classList.remove('has-value');
        btn.querySelector('.field__count')?.remove();
      } else {
        valueEl.textContent = vals.length === 1 ? vals[0].label : vals.map((v) => v.label).join(', ');
        valueEl.classList.add('has-value');
        let c = btn.querySelector('.field__count');
        if (vals.length > 1) {
          if (!c) { c = document.createElement('span'); c.className = 'field__count'; btn.insertBefore(c, btn.querySelector('.field__chev')); }
          c.textContent = vals.length;
        } else c?.remove();
      }
    }
    function toggle(i) {
      const v = options[i].value;
      if (multi) { selected.has(v) ? selected.delete(v) : selected.add(v); }
      else { selected.clear(); selected.add(v); }
      renderOptions(); renderValue();
      if (!multi) closePop();
      onChange && onChange(new Set(selected));
      pop.querySelector(`[data-i="${i}"]`)?.focus();
    }
    function focusOpt(delta) {
      const opts = [...pop.querySelectorAll('.option')];
      const idx = opts.indexOf(document.activeElement);
      const next = opts[(idx + delta + opts.length) % opts.length] || opts[0];
      next.focus();
    }
    function open() {
      renderOptions();
      showPop(pop, btn, { matchWidth: true });
      if (openPop) (pop.querySelector('[aria-selected="true"]') || pop.querySelector('.option')).focus();
    }
    btn.addEventListener('click', open);
    btn.addEventListener('keydown', (e) => {
      if (['ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); open(); }
    });
    pop.addEventListener('click', (e) => { const o = e.target.closest('.option'); if (o) toggle(+o.dataset.i); });
    pop.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); focusOpt(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); focusOpt(-1); }
      else if (e.key === 'Tab') closePop();
    });
    renderValue();
    return {
      get: () => new Set(selected),
      set(vals) { selected.clear(); vals.forEach((v) => selected.add(v)); renderValue(); },
      clear() { selected.clear(); renderValue(); },
      setOptions(next) { options = next; selected.clear(); renderValue(); },
      setDisabled(on) { btn.disabled = !!on; btn.classList.toggle('is-disabled', !!on); },
      destroy() { if (openPop && openPop.pop === pop) closePop(); pop.remove(); }
    };
  }

  /* ---------- Modal ---------- */
  function modal({ title, body, actions = [], size = 'sm', onClose, dismissible = true }) {
    const last = document.activeElement;
    const scrim = document.createElement('div'); scrim.className = 'modal-scrim';
    const dlg = document.createElement('div'); dlg.className = `modal modal--${size}`;
    dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true');
    const id = 'm' + Math.random().toString(36).slice(2, 7);
    dlg.setAttribute('aria-labelledby', id);
    dlg.innerHTML = `<div class="modal__head"><h2 id="${id}" class="modal__title">${title}</h2><button class="icon-btn icon-btn--onlight" type="button" data-x aria-label="Fechar">${svg('x')}</button></div><div class="modal__body"></div><div class="modal__foot"></div>`;
    const bodyEl = dlg.querySelector('.modal__body');
    if (typeof body === 'string') bodyEl.innerHTML = body; else bodyEl.appendChild(body);
    const foot = dlg.querySelector('.modal__foot');
    actions.forEach((a) => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'btn ' + (a.variant || 'btn--secondary'); b.textContent = a.label;
      b.addEventListener('click', () => { const r = a.onClick && a.onClick(api); if (r !== false) close(); });
      foot.appendChild(b);
    });
    if (!actions.length) foot.remove();
    scrim.appendChild(dlg); document.body.appendChild(scrim); document.body.classList.add('modal-open');
    requestAnimationFrame(() => scrim.classList.add('is-open'));
    const focusables = () => [...dlg.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])')];
    function key(e) {
      if (e.key === 'Escape' && dismissible) { e.stopPropagation(); close(); }
      if (e.key === 'Tab') {
        const f = focusables(); if (!f.length) return;
        const first = f[0], end = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); end.focus(); }
        else if (!e.shiftKey && document.activeElement === end) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener('keydown', key, true);
    dlg.querySelector('[data-x]').addEventListener('click', () => close());
    scrim.addEventListener('mousedown', (e) => { if (e.target === scrim && dismissible) close(); });
    let closed = false;
    function close() {
      if (closed) return; closed = true;
      document.removeEventListener('keydown', key, true);
      scrim.classList.remove('is-open'); document.body.classList.remove('modal-open');
      setTimeout(() => scrim.remove(), 180);
      last && last.focus && last.focus(); onClose && onClose();
    }
    const api = { close, el: dlg };
    (dlg.querySelector('.modal__foot .btn--primary') || dlg.querySelector('[data-x]')).focus();
    return api;
  }

  /* ---------- Gaveta lateral direita ---------- */
  function sideDrawer({ title, body, footer }) {
    const last = document.activeElement;
    const scrim = document.createElement('div'); scrim.className = 'scrim';
    const d = document.createElement('aside'); d.className = 'drawer drawer--right';
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', title);
    d.innerHTML = `<div class="drawer__bar"><h2 class="t-h3">${title}</h2><button class="icon-btn icon-btn--onlight" type="button" data-x aria-label="Fechar">${svg('x')}</button></div><div class="drawer__body"></div>${footer ? '<div class="drawer__actions"></div>' : ''}`;
    const bodyEl = d.querySelector('.drawer__body'); if (typeof body === 'string') bodyEl.innerHTML = body; else bodyEl.appendChild(body);
    if (footer) { const f = d.querySelector('.drawer__actions'); if (typeof footer === 'string') f.innerHTML = footer; else f.appendChild(footer); }
    document.body.append(scrim, d);
    requestAnimationFrame(() => { scrim.classList.add('is-open'); d.classList.add('is-open'); });
    function key(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', key);
    let closed = false;
    function close() {
      if (closed) return; closed = true;
      document.removeEventListener('keydown', key);
      scrim.classList.remove('is-open'); d.classList.remove('is-open');
      setTimeout(() => { scrim.remove(); d.remove(); }, 220);
      last && last.focus && last.focus();
    }
    scrim.addEventListener('click', close); d.querySelector('[data-x]').addEventListener('click', close);
    d.querySelector('[data-x]').focus();
    return { close, el: d };
  }

  /* ---------- Menu lateral (P7) ---------- */
  function initNav(current) {
    const scrim = document.createElement('div');
    scrim.className = 'scrim';
    const drawer = document.createElement('aside');
    drawer.className = 'drawer';
    drawer.id = 'nav-drawer';
    drawer.setAttribute('aria-label', 'Menu principal');
    drawer.innerHTML = `
      <div class="drawer__head">
        <a class="brand" href="regras.html">${markSVG()}</a>
        <button class="icon-btn" type="button" data-close aria-label="Fechar menu">${svg('x')}</button>
      </div>
      <nav class="drawer__nav">
        <div class="t-overline nav-label">Operação</div>
        <a class="nav-item" href="#" data-soon="Início — dashboard geral">${svg('layout')}Início</a>
        <a class="nav-item" href="mesa.html" ${current === 'mesa' ? 'aria-current="page"' : ''}>${svg('gavel')}Mesa de Decisões</a>
        <div class="t-overline nav-label">Configuração</div>
        <a class="nav-item" href="regras.html" ${current === 'regras' ? 'aria-current="page"' : ''}>${svg('rules')}Regras</a>
      </nav>
      <div class="drawer__foot">Protótipo de reconstrução · dados fictícios</div>`;
    document.body.append(scrim, drawer);
    const menuBtn = document.querySelector('[data-menu]');
    let last;
    const open = () => { last = document.activeElement; drawer.classList.add('is-open'); scrim.classList.add('is-open'); menuBtn?.setAttribute('aria-expanded', 'true'); drawer.querySelector('[data-close]').focus(); };
    const close = () => { drawer.classList.remove('is-open'); scrim.classList.remove('is-open'); menuBtn?.setAttribute('aria-expanded', 'false'); (last || menuBtn)?.focus(); };
    menuBtn?.addEventListener('click', open);
    scrim.addEventListener('click', close);
    drawer.querySelector('[data-close]').addEventListener('click', close);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drawer.classList.contains('is-open')) close(); });
    drawer.querySelectorAll('[data-soon]').forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault(); close(); toast(`${a.dataset.soon} — tela prevista para a Fase 3`, 'alert');
    }));
  }

  function markSVG() {
    return '<img src="assets/img/aegis-logo-white.png" srcset="assets/img/aegis-logo-white.png 1x, assets/img/aegis-logo-white@3x.png 3x" alt="AEGIS" width="105" height="33">';
  }

  /* ---------- Anotações de portfólio ---------- */
  const KIND = { R: 'Reconstruído', E: 'Evolução', P: 'Proposta (extensão)' };
  let notesReady = false;
  function setNotes(notes) {
    document.querySelectorAll('.note').forEach((n) => n.remove());
    notes.forEach((n, i) => {
      const host = document.querySelector(n.at);
      if (!host) return;
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      const el = document.createElement('button');
      el.className = 'note'; el.type = 'button';
      el.style.cssText = n.pos;
      if (n.tip) el.dataset.tip = n.tip;
      el.setAttribute('aria-label', `Anotação ${i + 1}: ${n.title}`);
      el.innerHTML = `${i + 1}<span class="note__tip"><b>${KIND[n.kind]}</b>${n.text}</span>`;
      host.appendChild(el);
    });
  }
  function initNotes(notes) {
    if (!notesReady) {
      notesReady = true;
      const legend = document.createElement('div');
      legend.className = 'note-legend';
      legend.innerHTML = '<span><b>R</b> Reconstruído a partir da tela/wireframe original</span><span><b>E</b> Evolução de design proposta</span><span><b>P</b> Proposta de extensão (não existia nos wireframes)</span>';
      const btn = document.createElement('button');
      btn.className = 'note-toggle'; btn.type = 'button'; btn.setAttribute('aria-pressed', 'false');
      btn.innerHTML = svg('note', 'i-sm') + 'Anotações de design';
      btn.addEventListener('click', () => {
        const on = document.body.classList.toggle('show-notes');
        btn.setAttribute('aria-pressed', on);
      });
      document.body.append(legend, btn);
    }
    setNotes(notes || []);
  }

  /* Modo embed/demo: usado pelo showcase (showcase.html) via hash, ex.: #embed&caso=90272&demo=json */
  const hp = new URLSearchParams(location.hash.replace(/^#/, ''));
  if (hp.has('embed')) document.documentElement.classList.add('embed');

  window.AEGIS = { hp, svg, hydrateIcons, toast, showPop, closePop, Dropdown, modal, sideDrawer, initNav, initNotes, setNotes, markSVG };
  document.addEventListener('DOMContentLoaded', () => hydrateIcons());
})();
