/* R1 — Regras (lista, filtros, ordenação, rolagem infinita, menu de linha) */
(function () {
  const { svg, toast, showPop, closePop, Dropdown } = window.AEGIS;
  const { regras, UNIDADES, FUNCOES } = window.AEGIS_DATA;
  const PAGE = 30;

  const $ = (s, r = document) => r.querySelector(s);
  const fmt = new Intl.NumberFormat('pt-BR');
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const state = { q: '', uns: new Set(), funcs: new Set(), sort: { key: null, dir: 1 }, density: 'comfortable', shown: 0, list: [], loading: false };

  const tbody = $('#rows');
  const table = $('#tabela');
  const footEl = $('#table-foot');
  const countEl = $('#result-count');
  const chipsEl = $('#chips');
  const input = $('#f-q');
  const fieldQ = $('#field-q');

  /* ---- Dropdowns ---- */
  const countBy = (key, val) => regras.filter((r) => r[key] === val).length;
  const ddUN = Dropdown($('#dd-un'), {
    label: 'Unidade de Negócio', placeholder: 'Selecione a UN',
    options: UNIDADES.map((u) => ({ value: u, label: u, meta: countBy('un', u) })),
    onChange: (s) => { state.uns = s; apply(); }
  });
  const ddFn = Dropdown($('#dd-fn'), {
    label: 'Função', placeholder: 'Selecione a função da regra',
    options: FUNCOES.map((f) => ({ value: f, label: f, meta: countBy('funcao', f) })),
    onChange: (s) => { state.funcs = s; apply(); }
  });

  /* ---- Busca textual ---- */
  let t;
  input.addEventListener('input', () => {
    fieldQ.classList.toggle('has-text', !!input.value);
    clearTimeout(t); t = setTimeout(() => { state.q = input.value.trim(); apply(); }, 220);
  });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(t); state.q = input.value.trim(); apply(); } });
  $('#q-clear').addEventListener('click', () => { input.value = ''; fieldQ.classList.remove('has-text'); state.q = ''; apply(); input.focus(); });
  $('#btn-buscar').addEventListener('click', () => { clearTimeout(t); state.q = input.value.trim(); apply(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); input.focus(); }
  });

  /* ---- Ordenação ---- */
  document.querySelectorAll('[data-sort]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.sort;
    if (state.sort.key !== k) state.sort = { key: k, dir: 1 };
    else if (state.sort.dir === 1) state.sort.dir = -1;
    else state.sort = { key: null, dir: 1 };
    document.querySelectorAll('th[data-col]').forEach((th) => {
      const on = th.dataset.col === state.sort.key;
      th.setAttribute('aria-sort', on ? (state.sort.dir === 1 ? 'ascending' : 'descending') : 'none');
    });
    apply(false);
  }));

  /* ---- Densidade ---- */
  document.querySelectorAll('[data-density]').forEach((b) => b.addEventListener('click', () => {
    state.density = b.dataset.density;
    table.dataset.density = state.density;
    document.querySelectorAll('[data-density]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  }));

  /* ---- Filtro + render ---- */
  function compute() {
    const q = norm(state.q);
    let l = regras.filter((r) =>
      (!q || norm(r.nome).includes(q) || norm(r.id).includes(q) || norm(r.identificador).includes(q)) &&
      (!state.uns.size || state.uns.has(r.un)) &&
      (!state.funcs.size || state.funcs.has(r.funcao)));
    const { key, dir } = state.sort;
    if (key) {
      const get = { nome: (r) => r.nome, funcao: (r) => r.funcao, un: (r) => r.un, identificador: (r) => r.identificador }[key];
      l = [...l].sort((a, b) => get(a).localeCompare(get(b), 'pt-BR') * dir || a.nome.localeCompare(b.nome));
    }
    return l;
  }

  function hl(text) {
    const q = state.q;
    if (!q) return esc(text);
    const i = norm(text).indexOf(norm(q));
    if (i < 0) return esc(text);
    return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
  }

  function rowHTML(r) {
    return `<tr tabindex="0" data-id="${r.id}" aria-label="Regra ${esc(r.nome)}">
      <td><div class="cell-name"><span class="cell-name__title" title="${esc(r.nome)}">${hl(r.nome)}</span><span class="cell-name__id">${hl(r.id)}</span></div></td>
      <td><span class="tag" data-cat="${r.funcao}">${r.funcao}</span></td>
      <td>${r.un}</td>
      <td><span class="cell-ident"><span class="mono">${hl(r.identificador)}</span><button class="copy-btn" type="button" data-copy="${esc(r.identificador)}" aria-label="Copiar identificador ${esc(r.identificador)}">${svg('copy', 'i-sm')}</button></span></td>
      <td class="row-actions"><button class="icon-btn icon-btn--onlight" type="button" data-menu-row aria-haspopup="menu" aria-expanded="false" aria-label="Ações da regra ${esc(r.nome)}">${svg('more')}</button></td>
    </tr>`;
  }

  function skeleton(n = 8) {
    const w = () => 40 + Math.floor(Math.random() * 45);
    return Array.from({ length: n }, () => `<tr class="skel-row" aria-hidden="true">
      <td><span class="skel" style="width:${w()}%"></span></td><td><span class="skel" style="width:70px"></span></td>
      <td><span class="skel" style="width:60px"></span></td><td><span class="skel" style="width:${w()}%"></span></td><td></td></tr>`).join('');
  }

  function renderChips() {
    const chips = [];
    if (state.q) chips.push(['q', 'Busca', `“${esc(state.q)}”`]);
    state.uns.forEach((u) => chips.push(['un:' + u, 'UN', u]));
    FUNCOES.filter((f) => state.funcs.has(f)).forEach((f) => chips.push(['fn:' + f, 'Função', f]));
    chipsEl.innerHTML = chips.map(([k, l, v]) => `<span class="chip">${l}: <strong>${v}</strong><button type="button" data-chip="${k}" aria-label="Remover filtro ${l}: ${v}">${svg('x', 'i-sm')}</button></span>`).join('')
      + (chips.length > 1 ? '<button class="link-btn" type="button" data-chip="all">Limpar tudo</button>' : '');
  }
  chipsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-chip]'); if (!b) return;
    const k = b.dataset.chip;
    if (k === 'all' || k === 'q') { input.value = ''; fieldQ.classList.remove('has-text'); state.q = ''; }
    if (k === 'all') { state.uns.clear(); state.funcs.clear(); ddUN.clear(); ddFn.clear(); }
    if (k.startsWith('un:')) { state.uns.delete(k.slice(3)); ddUN.set(state.uns); }
    if (k.startsWith('fn:')) { state.funcs.delete(k.slice(3)); ddFn.set(state.funcs); }
    apply();
  });

  function apply(withSkeleton = true) {
    renderChips();
    state.list = compute();
    state.shown = 0;
    countEl.innerHTML = `<strong>${fmt.format(state.list.length)}</strong> ${state.list.length === 1 ? 'regra' : 'regras'}`;
    if (withSkeleton) {
      state.loading = true;
      tbody.innerHTML = skeleton();
      footEl.innerHTML = '';
      setTimeout(() => { state.loading = false; paint(); }, 380);
    } else paint();
  }

  function paint() {
    tbody.innerHTML = '';
    if (!state.list.length) {
      $('#empty').hidden = false; table.hidden = true; footEl.innerHTML = '';
      return;
    }
    $('#empty').hidden = true; table.hidden = false;
    more(true);
  }

  function more(initial) {
    if (state.loading && !initial) return;
    const next = state.list.slice(state.shown, state.shown + PAGE);
    if (!next.length) return;
    tbody.insertAdjacentHTML('beforeend', next.map(rowHTML).join(''));
    state.shown += next.length;
    footState();
  }
  function footState() {
    if (state.shown >= state.list.length) {
      footEl.innerHTML = `<span>Fim da lista · ${fmt.format(state.list.length)} ${state.list.length === 1 ? 'regra' : 'regras'}</span>`;
    } else {
      footEl.innerHTML = '<div class="spinner" role="status" aria-label="Carregando mais regras"></div>';
    }
  }

  /* Rolagem infinita */
  let busy = false;
  new IntersectionObserver((es) => {
    if (!es[0].isIntersecting || busy || state.loading || state.shown >= state.list.length || state.shown === 0) return;
    busy = true;
    setTimeout(() => { more(); busy = false; }, 520);
  }, { rootMargin: '120px' }).observe(footEl);

  /* ---- Interações de linha ---- */
  const rowMenu = document.createElement('div');
  rowMenu.className = 'popover'; rowMenu.hidden = true; rowMenu.setAttribute('role', 'menu');
  rowMenu.innerHTML = `
    <button class="menu-item" role="menuitem" data-act="open">Abrir ${svg('open', 'i-sm')}</button>
    <button class="menu-item" role="menuitem" data-act="ext">Abrir externamente ${svg('external', 'i-sm')}</button>`;
  document.body.appendChild(rowMenu);
  let menuFor = null;

  function openRule(id, ext) {
    const r = regras.find((x) => x.id === id);
    toast(`${ext ? 'Abrindo em nova aba' : 'Abrindo'} ${r.nome} · ${r.id} — detalhe da regra previsto para a Fase 3`, 'open');
  }

  tbody.addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-id]'); if (!tr) return;
    const copy = e.target.closest('[data-copy]');
    if (copy) {
      navigator.clipboard?.writeText(copy.dataset.copy).catch(() => {});
      copy.dataset.done = 'true'; copy.innerHTML = svg('check', 'i-sm');
      setTimeout(() => { copy.dataset.done = 'false'; copy.innerHTML = svg('copy', 'i-sm'); }, 1400);
      return;
    }
    const mb = e.target.closest('[data-menu-row]');
    if (mb) { menuFor = tr.dataset.id; showPop(rowMenu, mb, { align: 'end' }); if (!rowMenu.hidden) rowMenu.querySelector('.menu-item').focus(); return; }
    openRule(tr.dataset.id);
  });
  tbody.addEventListener('keydown', (e) => {
    const tr = e.target.closest('tr[data-id]'); if (!tr || e.target !== tr) return;
    if (e.key === 'Enter') openRule(tr.dataset.id);
    if (e.key === 'ArrowDown') { e.preventDefault(); tr.nextElementSibling?.focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); tr.previousElementSibling?.focus(); }
  });
  rowMenu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    closePop(); openRule(menuFor, b.dataset.act === 'ext');
  });
  rowMenu.addEventListener('keydown', (e) => {
    const items = [...rowMenu.querySelectorAll('.menu-item')];
    const i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  });

  $('#btn-home').addEventListener('click', () => toast('Página inicial — tela prevista para a Fase 3', 'alert'));
  $('#empty-clear').addEventListener('click', () => {
    input.value = ''; fieldQ.classList.remove('has-text'); state.q = '';
    state.uns.clear(); state.funcs.clear(); ddUN.clear(); ddFn.clear(); apply();
  });

  apply();

  /* demo (showcase): #embed&demo=menu | filtro */
  const demo = window.AEGIS.hp.get('demo');
  if (demo) setTimeout(() => {
    if (demo === 'menu') { const b = tbody.querySelector('[data-menu-row]'); b && b.click(); }
    if (demo === 'filtro') { document.querySelector('#dd-fn .field')?.click(); }
  }, 900);
})();
