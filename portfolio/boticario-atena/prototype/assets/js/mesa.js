/* Mesa de Decisões — R3 fila, R4 histórico, R5 caso, R6 decisão, R7 iniciar, R8 arquivos, R9 confirmação
   + P4 JSON, P5 relatório, P6 estados de erro/vazio. */
(function () {
  const { svg, toast, modal, sideDrawer, Dropdown } = window.AEGIS;
  const D = window.MESA_DATA;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = (n) => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const initials = (n) => n.split(' ').slice(0, 2).map((x) => x[0]).join('').toUpperCase();
  const digits = (s) => s.replace(/\D/g, '');
  const RISK_ORDER = { Baixo: 1, Médio: 2, Alto: 3 };
  function rel(d) { const m = Math.max(1, Math.round((D.NOW - d) / 60000)); if (m < 60) return `há ${m} min`; const h = Math.round(m / 60); return h < 48 ? `há ${h} h` : `há ${Math.round(h / 24)} d`; }
  const short = (d) => D.fmtDT(d).slice(0, 16);

  const st = {
    tab: 'dash', open: [], policy: 'a', mode: 'fila', q: '', risco: new Set(), status: new Set(),
    sort: { key: null, dir: 1 }, forms: {}, traceFilter: 'Todos', bureau: 'Receita Federal', barCollapsed: false
  };
  let motivoDD = null;

  /* ============================== Componentes de status ============================== */
  const riskHTML = (r) => `<span class="risk risk--${{ Baixo: 'low', Médio: 'mid', Alto: 'high' }[r]}"><span class="risk__bars"><i></i><i></i><i></i></span>${r}</span>`;
  const resultHTML = (r) => ({
    Aprovado: `<span class="status status--approved">${svg('circle-check')}Aprovado</span>`,
    Reprovado: `<span class="status status--rejected">${svg('circle-x')}Reprovado</span>`,
    Fraude: `<span class="status status--fraud">${svg('shield-alert')}Fraude</span>`
  }[r]);
  const caseStatusHTML = (c) => ({
    pendente: `<span class="status status--pending">${svg('clock')}Pendente</span>`,
    'em-atendimento': `<span class="status status--active"><span class="pulse"></span>Em atendimento</span>`,
    finalizado: `<span class="status status--done">${svg('check')}Finalizado</span>`
  }[c.status]);

  /* ============================== Dashboard: sub-navegação ============================== */
  const count = (b, mode) => D.casos.filter((c) => c.brand === b && (mode === 'fila' ? c.status !== 'finalizado' : c.status === 'finalizado')).length;
  function renderSubnav() {
    const link = (b, m) => `<a href="#" data-p="${b}" data-m="${m}" aria-current="${st.policy === b && st.mode === m}">${D.BRANDS[b]}<span class="count">${count(b, m)}</span></a>`;
    $('#subnav').innerHTML = `
      <div class="t-overline subnav__label">Políticas · fila</div>${link('a', 'fila')}${link('b', 'fila')}
      <div class="sep"></div>
      <div class="t-overline subnav__label">Histórico</div>${link('a', 'hist')}${link('b', 'hist')}`;
  }
  $('#subnav').addEventListener('click', (e) => {
    const a = e.target.closest('a[data-p]'); if (!a) return; e.preventDefault();
    st.policy = a.dataset.p; st.mode = a.dataset.m; st.status.clear(); ddStatus.clear(); st.sort = { key: null, dir: 1 };
    renderDash();
  });

  /* ============================== Dashboard: filtros ============================== */
  const ddRisco = Dropdown($('#dd-risco'), {
    label: 'Risco', placeholder: 'Selecione o risco',
    options: ['Baixo', 'Médio', 'Alto'].map((v) => ({ value: v, label: v })),
    onChange: (s) => { st.risco = s; renderDash(); }
  });
  const ddStatus = Dropdown($('#dd-status'), {
    label: 'Status', placeholder: 'Selecione o status',
    options: ['Aprovado', 'Reprovado', 'Fraude'].map((v) => ({ value: v, label: v })),
    onChange: (s) => { st.status = s; renderDash(); }
  });
  const input = $('#f-q'), fieldQ = $('#field-q');
  let tq;
  input.addEventListener('input', () => { fieldQ.classList.toggle('has-text', !!input.value); clearTimeout(tq); tq = setTimeout(() => { st.q = input.value.trim(); renderDash(); }, 220); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(tq); st.q = input.value.trim(); renderDash(); } });
  $('#q-clear').addEventListener('click', () => { input.value = ''; fieldQ.classList.remove('has-text'); st.q = ''; renderDash(); input.focus(); });
  $('#btn-buscar').addEventListener('click', () => { clearTimeout(tq); st.q = input.value.trim(); renderDash(); });
  document.querySelectorAll('[data-density]').forEach((b) => b.addEventListener('click', () => {
    $('#tabela').dataset.density = b.dataset.density;
    document.querySelectorAll('[data-density]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  }));

  function queue() {
    const q = st.q.toLowerCase(), qd = digits(st.q);
    let l = D.casos.filter((c) => c.brand === st.policy && (st.mode === 'fila' ? c.status !== 'finalizado' : c.status === 'finalizado')
      && (!st.q || String(c.id).includes(qd || '\u0000') || (qd && digits(c.cpf).includes(qd)) || c.nome.toLowerCase().includes(q))
      && (!st.risco.size || st.risco.has(c.risco))
      && (!st.status.size || st.status.has(c.resultado)));
    const { key, dir } = st.sort;
    const get = { pedido: (c) => +c.pedidoEm, nome: (c) => c.nome, valor: (c) => c.valor, risco: (c) => RISK_ORDER[c.risco], since: (c) => +(st.mode === 'fila' ? c.pendenteDesde : c.resultadoEm), resultado: (c) => c.resultado || '' };
    if (key) l = [...l].sort((a, b) => { const x = get[key](a), y = get[key](b); return (typeof x === 'string' ? x.localeCompare(y, 'pt-BR') : x - y) * dir; });
    else l = [...l].sort((a, b) => st.mode === 'fila' ? a.pendenteDesde - b.pendenteDesde : b.resultadoEm - a.resultadoEm);
    return l;
  }

  function renderHead() {
    const th = (key, label, cls = '') => `<th scope="col" class="${cls}" data-col="${key}" aria-sort="${st.sort.key === key ? (st.sort.dir === 1 ? 'ascending' : 'descending') : 'none'}"><button class="th-sort" type="button" data-sort="${key}">${label} ${svg('sort', 'i-sm')}</button></th>`;
    $('#thead').innerHTML = `<tr>${th('pedido', 'Pedido')}${th('nome', 'Proponente')}<th scope="col">CPF</th><th scope="col">Contato</th>${th('valor', 'Valor', 'num-r')}${th('risco', 'Risco')}${st.mode === 'fila' ? th('since', 'Pendente desde') : th('resultado', 'Resultado')}</tr>`;
  }
  $('#thead').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sort]'); if (!b) return;
    const k = b.dataset.sort;
    if (st.sort.key !== k) st.sort = { key: k, dir: 1 }; else if (st.sort.dir === 1) st.sort.dir = -1; else st.sort = { key: null, dir: 1 };
    renderDash();
  });

  function rowHTML(c) {
    const last = st.mode === 'fila'
      ? (c.status === 'em-atendimento' ? caseStatusHTML(c) : `<div class="since">${short(c.pendenteDesde)}<small>${rel(c.pendenteDesde)}</small></div>`)
      : `<div class="cell-2"><span>${resultHTML(c.resultado)}</span><span>${short(c.resultadoEm)}</span></div>`;
    return `<tr tabindex="0" data-id="${c.id}" aria-label="Pedido ${c.id}, ${esc(c.nome)}">
      <td class="c-pedido"><div class="cell-2"><span class="cell-order">#${c.id}</span><span>${short(c.pedidoEm)}</span></div></td>
      <td class="c-nome"><div class="cell-2"><span title="${esc(c.nome)}">${esc(c.nome)}</span><span>Cód. ${c.cod} · ${c.uf}</span></div></td>
      <td class="c-cpf"><span class="mono">${c.cpf}</span></td>
      <td class="c-contato"><div class="cell-2"><span title="${esc(c.email)}">${esc(c.email)}</span><span>${c.tel}</span></div></td>
      <td class="c-valor num-r">${money(c.valor)}</td>
      <td class="c-risco">${riskHTML(c.risco)}</td>
      <td class="c-status">${last}</td></tr>`;
  }

  function renderDash() {
    renderSubnav(); renderHead();
    const fila = st.mode === 'fila';
    $('#filtros-mesa').dataset.mode = st.mode;
    $('#dd-status').hidden = fila;
    $('#tbl-title').textContent = `${fila ? 'Fila' : 'Histórico'} · ${D.BRANDS[st.policy]}`;
    $('#tbl-caption').textContent = `${fila ? 'Pedidos pendentes' : 'Pedidos decididos'} da política ${D.BRANDS[st.policy]}`;
    const l = queue();
    $('#result-count').innerHTML = `<strong>${l.length}</strong> ${l.length === 1 ? 'pedido' : 'pedidos'}`;
    // chips
    const chips = [];
    if (st.q) chips.push(['q', 'Busca', `“${esc(st.q)}”`]);
    [...st.risco].forEach((r) => chips.push(['r:' + r, 'Risco', r]));
    [...st.status].forEach((r) => chips.push(['s:' + r, 'Status', r]));
    $('#chips').innerHTML = chips.map(([k, a, v]) => `<span class="chip">${a}: <strong>${v}</strong><button type="button" data-chip="${k}" aria-label="Remover filtro ${a}: ${v}">${svg('x', 'i-sm')}</button></span>`).join('') + (chips.length > 1 ? '<button class="link-btn" type="button" data-chip="all">Limpar tudo</button>' : '');
    const empty = $('#empty'), table = $('#tabela');
    if (!l.length) {
      table.hidden = true; empty.hidden = false;
      const filtered = chips.length > 0;
      empty.innerHTML = filtered
        ? `<div class="empty__icon">${svg('inbox')}</div><h2 class="t-h3">Nenhum pedido encontrado</h2><p>Nenhum pedido corresponde aos filtros aplicados. Revise o CPF, o número do pedido, o risco ou o status.</p><button class="btn btn--secondary" type="button" data-chip="all">Limpar filtros</button>`
        : `<div class="empty__icon">${svg('circle-check')}</div><h2 class="t-h3">Fila zerada</h2><p>Não há pedidos pendentes nesta política. Novos pedidos encaminhados para decisão manual aparecem aqui.</p>`;
    } else { table.hidden = false; empty.hidden = true; $('#rows').innerHTML = l.map(rowHTML).join(''); }
    A_notes();
  }
  $('#tbl-card').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-chip]');
    if (chip) {
      const k = chip.dataset.chip;
      if (k === 'all' || k === 'q') { st.q = ''; input.value = ''; fieldQ.classList.remove('has-text'); }
      if (k === 'all') { st.risco.clear(); st.status.clear(); ddRisco.clear(); ddStatus.clear(); }
      if (k.startsWith('r:')) { st.risco.delete(k.slice(2)); ddRisco.set(st.risco); }
      if (k.startsWith('s:')) { st.status.delete(k.slice(2)); ddStatus.set(st.status); }
      renderDash(); return;
    }
    const tr = e.target.closest('tr[data-id]'); if (tr) openCase(+tr.dataset.id);
  });
  $('#rows').addEventListener('keydown', (e) => {
    const tr = e.target.closest('tr[data-id]'); if (!tr || e.target !== tr) return;
    if (e.key === 'Enter') openCase(+tr.dataset.id);
    if (e.key === 'ArrowDown') { e.preventDefault(); tr.nextElementSibling?.focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); tr.previousElementSibling?.focus(); }
  });

  /* ============================== Abas ============================== */
  function renderTabs() {
    $('#tabs').innerHTML = `<button class="tab" role="tab" type="button" id="tab-dash" data-tab="dash" aria-selected="${st.tab === 'dash'}">Dashboard</button>`
      + st.open.map((id) => {
        const c = D.byId[id]; const dot = c.status === 'finalizado' ? 'tab-dot--done' : c.status === 'em-atendimento' ? 'tab-dot--active' : '';
        return `<div class="tab-case"><button class="tab" role="tab" type="button" data-tab="${id}" aria-selected="${st.tab === id}"><span class="tab-dot ${dot}" aria-hidden="true"></span><span class="t">#${id} · ${esc(c.nome)}</span></button><button class="tab__x" type="button" data-close="${id}" aria-label="Fechar aba do pedido ${id}">${svg('x', 'i-sm')}</button></div>`;
      }).join('');
  }
  $('#tabs').addEventListener('click', (e) => {
    const x = e.target.closest('[data-close]'); if (x) { closeCase(+x.dataset.close); return; }
    const t = e.target.closest('[data-tab]'); if (!t) return;
    t.dataset.tab === 'dash' ? showDash() : openCase(+t.dataset.tab);
  });
  $('#tabs').addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    const tabs = [...document.querySelectorAll('#tabs [role="tab"]')]; const i = tabs.indexOf(document.activeElement); if (i < 0) return;
    tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length].focus();
  });

  function showDash() { st.tab = 'dash'; history.replaceState(null, '', '#'); render(); }
  function openCase(id) { if (!st.open.includes(id)) st.open.push(id); st.tab = id; history.replaceState(null, '', '#caso=' + id); render(); window.scrollTo({ top: 0 }); }
  function closeCase(id) {
    const i = st.open.indexOf(id); if (i < 0) return;
    st.open.splice(i, 1);
    if (st.tab === id) { const n = st.open[i - 1] ?? st.open[i]; n ? openCase(n) : showDash(); } else render();
  }

  function render() {
    renderTabs();
    const dash = st.tab === 'dash';
    $('#view-dash').hidden = !dash; $('#view-case').hidden = dash;
    document.querySelector('main').classList.toggle('has-decision-bar', !dash);
    document.body.classList.toggle('case-open', !dash); document.body.classList.toggle('bar-collapsed', !dash && st.barCollapsed);
    document.querySelector('main').classList.toggle('bar-collapsed', !dash && st.barCollapsed);
    if (dash) renderDash(); else renderCase(D.byId[st.tab]);
  }

  /* ============================== Caso ============================== */
  const form = (c) => (st.forms[c.id] ||= { dec: null, motivo: null, nota: '' });

  function copyBtn(v, label) { return `<button class="copy-btn" type="button" data-copy="${esc(v)}" aria-label="Copiar ${label}" style="opacity:1">${svg('copy', 'i-sm')}</button>`; }

  function traceHTML(d) {
    const f = st.traceFilter;
    const items = d.trace.filter((t) => f === 'Todos' || t.tipo === f.toUpperCase());
    const ico = { APROVAR: 'circle-check', ALERTAR: 'alert', INFORMAR: 'info' };
    if (!items.length) return '<div class="trace-empty">Nenhum item para este filtro.</div>';
    return `<ol class="trace">${items.map((t) => `<li class="trace--${t.tipo}"><span class="trace__ico">${svg(ico[t.tipo])}</span><div><div class="trace__title">${esc(t.title)}</div><div class="trace__meta"><span>Tipo: <b>${t.tipo}</b></span><span>Prioridade: <b>${t.prioridade}</b></span></div><div class="trace__local">Local: ${esc(t.local)} (<code>${t.localId}</code>)</div></div></li>`).join('')}</ol>`;
  }

  function bureauHTML(c, d) {
    const b = st.bureau, r = d.receita;
    if (b === 'Receita Federal') return `
      <section><h4>Dados da consulta</h4><dl class="kv">
        <div><dt>Protocolo</dt><dd class="mono">${r.protocolo}</dd></div><div><dt>Data da consulta</dt><dd>${r.dataConsulta}</dd></div></dl></section>
      <section><h4>Dados do consumidor</h4><dl class="kv">
        <div><dt>Nome</dt><dd>${esc(r.nome)}</dd></div><div><dt>CPF</dt><dd class="mono">${r.cpf}</dd></div>
        <div><dt>Situação</dt><dd><span class="status status--approved">${svg('circle-check')}${r.situacao}</span></dd></div><div><dt>Data inscrição</dt><dd>${r.inscricao}</dd></div>
        <div><dt>Data/hora emissão</dt><dd>${r.emissao}</dd></div><div><dt>Código controle</dt><dd class="mono">${r.controle}</dd></div><div><dt>Dígito verificador</dt><dd class="mono">${r.digito}</dd></div></dl></section>`;
    if (b === 'Serasa') return `<section><h4>Resumo da consulta</h4><div class="score-grid">
        <div class="score"><small>Score Serasa</small><strong>${d.scores.serasa}</strong></div>
        <div class="score"><small>Ponto de corte do score</small><strong>${d.scores.pontoCorte}</strong></div></div>
        <p class="t-small muted" style="margin-top:var(--s-4)">Segmento do cliente: ${esc(d.scores.segmento)}</p></section>
        <p class="t-caption muted" style="margin-top:var(--s-6)">Resumo composto a partir dos itens da análise da regra.</p>`;
    if (b === 'Email Age') return `<section><h4>Resumo da consulta</h4><div class="score-grid">
        <div class="score"><small>Score EmailAge</small><strong>${d.scores.emailScore}</strong></div>
        <div class="score"><small>Risco EmailAge</small><strong>${d.scores.emailRisco}</strong></div></div></section>
        <p class="t-caption muted" style="margin-top:var(--s-6)">Resumo composto a partir dos itens da análise da regra.</p>`;
    if (b === 'Ofac' && d.falhaBlocklist) return `<div class="bureau-note bureau-note--warn">${svg('alert')}<div><strong>Consulta não concluída.</strong><br>Não foi possível consultar a lista restritiva neste pedido. Considere o alerta registrado na análise da regra antes de decidir.</div></div>`;
    return `<div class="bureau-note">${svg('inbox')}<div>Nenhum retorno registrado para esta consulta neste pedido.</div></div>`;
  }

  function decisionHTML(c) {
    const f = form(c), locked = c.status !== 'em-atendimento', fin = c.status === 'finalizado';
    const dec = fin ? c.resultado : f.dec;
    const radio = (v, cls, ico) => `<label class="choice"><input type="radio" name="dec" value="${v}" ${dec === v ? 'checked' : ''} ${locked ? 'disabled' : ''}><span class="status ${cls}">${svg(ico)}${v}</span></label>`;
    const hint = c.status === 'pendente' ? 'Inicie o atendimento para registrar a decisão.' : fin ? `Decidido por ${esc(c.analista)} em ${short(c.resultadoEm)}.` : 'Escolha a decisão e o motivo para salvar.';
    return `
      <div class="decision__inner">
        <div class="decision__head"><h3>Opções do atendimento <span class="decision__hint">${hint}</span></h3>
          <button class="icon-btn icon-btn--onlight decision__toggle" id="bar-toggle" type="button" aria-expanded="${!st.barCollapsed}" aria-label="${st.barCollapsed ? 'Expandir' : 'Recolher'} opções do atendimento">${svg('chevron-down')}</button></div>
        <div class="decision__body">
          <div class="decision__bio"><span class="form-label" style="margin:0">Biometria realizada?</span><div class="row">
            ${c.biometria ? '<span class="pill-ok"><i></i>Realizada</span>' : '<span class="pill-ok pill-no"><i></i>Não realizada</span>'}
            <button class="btn btn--secondary btn--sm" type="button" data-act="bio" ${c.biometria ? '' : 'disabled'}>${svg('eye', 'i-sm')}Visualizar</button></div></div>
          <fieldset class="choices" aria-label="Decisão escolhida"><legend class="form-label">Decisão escolhida</legend>
            ${radio('Aprovado', 'status--approved', 'circle-check')}${radio('Fraude', 'status--fraud', 'shield-alert')}${radio('Reprovado', 'status--rejected', 'circle-x')}</fieldset>
          <div><span class="form-label">Motivo</span><div id="dd-motivo"><button class="field field--select" type="button" aria-haspopup="listbox" aria-expanded="false"><span class="field__value">Selecione o motivo</span><i class="field__chev" data-icon="chevron-down" data-cls="i-sm"></i></button></div></div>
          <div><label class="form-label" for="nota">Nota <span class="muted" style="font-weight:400">(opcional)</span></label><textarea class="textarea" id="nota" rows="1" placeholder="Registre observações da análise" ${locked ? 'disabled' : ''}>${esc(fin ? c.nota : f.nota)}</textarea></div>
          <div class="decision__actions">${fin ? '' : `<button class="btn btn--secondary" type="button" data-act="cancelar" ${locked ? 'disabled' : ''}>Cancelar</button><button class="btn btn--primary" type="button" data-act="salvar" id="btn-salvar" disabled>Salvar</button>`}</div>
        </div>
      </div>`;
  }

  function renderCase(c) {
    const d = D.detail(c), f = form(c);
    const fin = c.status === 'finalizado';
    const counts = { Todos: d.trace.length, Alertar: 0, Informar: 0, Aprovar: 0 };
    d.trace.forEach((t) => counts[t.tipo[0] + t.tipo.slice(1).toLowerCase()]++);
    const action = c.status === 'pendente'
      ? `<button class="btn btn--primary" type="button" data-act="iniciar">${svg('user-check', 'i-sm')}Iniciar o atendimento</button>`
      : fin ? `<button class="btn btn--done" type="button" disabled>${svg('check', 'i-sm')}Atendimento finalizado</button>` : '';
    const tabs = ['SPC Brasil', 'Receita Federal', 'Email Age', 'Ofac', 'Serasa'];
    $('#view-case').innerHTML = `
      <div class="case-toolbar" id="c-toolbar"><div class="case-toolbar__left"><h2>Pedido #${c.id}</h2>${caseStatusHTML(c)}<span class="muted t-small">${D.BRANDS[c.brand]} · pendente desde ${short(c.pendenteDesde)}</span></div><div>${action}</div></div>
      <section class="card" id="c-head">
        <div class="case-meta">
          <div class="case-meta__result"><div class="t-overline">Detalhes da regra</div><span class="badge-lg">${d.regra}</span></div>
          <dl class="kv-i"><dt>Identificador</dt><dd><span class="mono" title="${d.identificador}">${d.identificador}</span>${copyBtn(d.identificador, 'identificador')}</dd></dl>
          <dl class="kv-i"><dt>Proposta</dt><dd><span class="mono">${d.proposta}</span>${copyBtn(d.proposta, 'proposta')}</dd></dl>
          <dl class="kv-i"><dt>Data</dt><dd><span class="mono">${d.data}</span></dd></dl>
        </div>
        <div class="case-prop">
          <div class="case-prop__who"><span class="avatar" aria-hidden="true">${initials(c.nome)}</span><dl><div><dt>Proponente</dt><dd>${esc(c.nome)}</dd></div><div><dt>Documento</dt><dd class="mono">${c.cpf}</dd></div></dl></div>
          <div class="case-prop__actions"><button class="btn btn--secondary btn--sm" id="btn-rel" type="button" data-act="relatorio">${svg('download', 'i-sm')}Baixar relatório</button><button class="btn btn--secondary btn--sm" id="btn-json" type="button" data-act="json">${svg('braces', 'i-sm')}Ver JSON</button></div>
        </div>
      </section>
      <div class="case-cols">
        <section class="card" id="c-trace" aria-label="Análise da regra"><div class="panel__head"><h3>Análise gerada pela regra de crédito</h3>
          <div class="seg seg--text" role="group" aria-label="Filtrar por tipo">${['Todos', 'Alertar', 'Informar', 'Aprovar'].map((k) => `<button type="button" data-tf="${k}" aria-pressed="${st.traceFilter === k}">${k}<span>${counts[k]}</span></button>`).join('')}</div></div>
          <div id="trace-list">${traceHTML(d)}</div></section>
        <section class="card" id="c-bureau" aria-label="Consultas externas"><div class="bureau-tabs" role="tablist" aria-label="Consultas externas">${tabs.map((t) => `<button class="tab" role="tab" type="button" data-bureau="${t}" aria-selected="${st.bureau === t}">${t}</button>`).join('')}</div>
          <div class="bureau-pane" id="bureau-pane" role="tabpanel">${bureauHTML(c, d)}</div></section>
      </div>
      <div class="decision ${st.barCollapsed ? 'is-collapsed' : ''}" id="decision">${decisionHTML(c)}</div>`;
    A_hydrate($('#view-case'));
    // dropdown de motivo
    motivoDD?.destroy();
    const dec = fin ? c.resultado : f.dec;
    motivoDD = Dropdown($('#dd-motivo'), {
      label: 'Motivo', multi: false, placeholder: 'Selecione o motivo',
      options: dec ? D.MOTIVOS[dec].map((m) => ({ value: m, label: m })) : [],
      onChange: (s) => { f.motivo = [...s][0] || null; sync(c); }
    });
    if (fin) { motivoDD.set([c.motivo]); motivoDD.setDisabled(true); }
    else { if (f.motivo) motivoDD.set([f.motivo]); motivoDD.setDisabled(c.status !== 'em-atendimento' || !dec); }
    sync(c);
    A_notes();
  }

  function sync(c) {
    const f = form(c), b = $('#btn-salvar'); if (b) b.disabled = !(c.status === 'em-atendimento' && f.dec && f.motivo);
  }

  /* delegação no caso */
  $('#view-case').addEventListener('click', (e) => {
    const c = D.byId[st.tab]; if (!c) return;
    const copy = e.target.closest('[data-copy]');
    if (copy) { navigator.clipboard?.writeText(copy.dataset.copy).catch(() => {}); copy.innerHTML = svg('check', 'i-sm'); setTimeout(() => { copy.innerHTML = svg('copy', 'i-sm'); }, 1300); return; }
    const tf = e.target.closest('[data-tf]');
    if (tf) { st.traceFilter = tf.dataset.tf; renderCase(c); return; }
    const bu = e.target.closest('[data-bureau]');
    if (bu) { st.bureau = bu.dataset.bureau; $('#c-bureau').querySelectorAll('[data-bureau]').forEach((x) => x.setAttribute('aria-selected', x === bu)); $('#bureau-pane').innerHTML = bureauHTML(c, D.detail(c)); return; }
    if (e.target.closest('#bar-toggle')) { st.barCollapsed = !st.barCollapsed; $('#decision').classList.toggle('is-collapsed', st.barCollapsed); document.querySelector('main').classList.toggle('bar-collapsed', st.barCollapsed); document.body.classList.toggle('bar-collapsed', st.barCollapsed); $('#bar-toggle').setAttribute('aria-expanded', !st.barCollapsed); return; }
    const act = e.target.closest('[data-act]')?.dataset.act; if (!act) return;
    ({ iniciar: () => startModal(c), bio: () => filesModal(c), json: () => jsonDrawer(c), relatorio: () => report(c, e.target.closest('[data-act]')), cancelar: () => { st.forms[c.id] = { dec: null, motivo: null, nota: '' }; renderCase(c); }, salvar: () => save(c, e.target.closest('[data-act]')) })[act]?.();
  });
  $('#view-case').addEventListener('change', (e) => {
    const c = D.byId[st.tab]; if (!c || e.target.name !== 'dec') return;
    const f = form(c); f.dec = e.target.value; f.motivo = null;
    motivoDD.setOptions(D.MOTIVOS[f.dec].map((m) => ({ value: m, label: m }))); motivoDD.setDisabled(false); sync(c);
    const h = document.querySelector('.decision__hint'); if (h) h.textContent = 'Agora selecione o motivo.';
  });
  $('#view-case').addEventListener('input', (e) => { const c = D.byId[st.tab]; if (c && e.target.id === 'nota') form(c).nota = e.target.value; });

  /* ---- R7: iniciar atendimento ---- */
  function startModal(c) {
    modal({
      title: 'Atendimento', size: 'sm',
      body: `<div class="modal__center"><div class="ico ico--brand">${svg('user-check')}</div><p>Deseja iniciar o atendimento para o CPF <strong class="mono" style="font-size:inherit">${c.cpf}</strong>?</p><p class="t-small muted">Pedido #${c.id} · ${esc(c.nome)}</p></div>`,
      actions: [{ label: 'Cancelar' }, { label: 'Iniciar', variant: 'btn--primary', onClick: () => { c.status = 'em-atendimento'; render(); toast(`Atendimento do pedido #${c.id} iniciado`, 'user-check'); setTimeout(() => document.querySelector('.choice input')?.focus(), 60); } }]
    });
  }

  /* ---- R6 → R9: salvar e confirmar ---- */
  function save(c, btn) {
    const f = form(c); btn.disabled = true; btn.innerHTML = '<span class="spinner" style="width:16px;height:16px;border-width:2px;border-top-color:#fff;border-color:rgba(255,255,255,.4)"></span>Salvando';
    setTimeout(() => {
      c.status = 'finalizado'; c.resultado = f.dec; c.motivo = f.motivo; c.nota = f.nota; c.analista = 'Helena Prado'; c.resultadoEm = D.NOW;
      render();
      modal({
        title: 'Atendimento', size: 'sm', dismissible: true,
        body: `<div class="modal__center"><div class="ico">${svg('check')}</div><p>Atendimento nº <strong>${c.id}</strong> finalizado com sucesso.</p><p><strong>Iniciar novo atendimento?</strong></p></div>`,
        actions: [{ label: 'Não' }, { label: 'Sim', variant: 'btn--primary', onClick: () => {
          const next = D.casos.filter((x) => x.brand === c.brand && x.status === 'pendente').sort((a, b) => a.pendenteDesde - b.pendenteDesde)[0];
          if (next) { openCase(next.id); } else { toast('Fila zerada: não há novos pedidos pendentes.', 'circle-check'); showDash(); }
        } }]
      });
    }, 700);
  }

  /* ---- R8: arquivos enviados (ilustrações, sem dados reais) ---- */
  const docFront = () => `<svg viewBox="0 0 320 200" role="img" aria-label="Frente do documento (ilustração)"><rect width="320" height="200" rx="12" fill="#DDEBE3"/><rect x="8" y="8" width="304" height="184" rx="8" fill="none" stroke="#7FB69A" stroke-width="3"/><rect x="24" y="22" width="150" height="10" rx="3" fill="#5E9C7C"/><rect x="24" y="38" width="110" height="6" rx="3" fill="#8DBEA5"/><rect x="24" y="62" width="88" height="112" rx="6" fill="#C9E0D3"/><circle cx="68" cy="100" r="20" fill="#9EC6B0"/><path d="M30 174c4-26 20-38 38-38s34 12 38 38z" fill="#9EC6B0"/><rect x="132" y="68" width="150" height="8" rx="3" fill="#8DBEA5"/><rect x="132" y="88" width="120" height="8" rx="3" fill="#8DBEA5"/><rect x="132" y="108" width="140" height="8" rx="3" fill="#8DBEA5"/><rect x="132" y="128" width="96" height="8" rx="3" fill="#8DBEA5"/><rect x="132" y="156" width="150" height="14" rx="3" fill="#5E9C7C" opacity=".5"/><text x="296" y="30" text-anchor="end" font-family="Space Grotesk, sans-serif" font-size="9" fill="#3E7A5C" font-weight="600" letter-spacing=".1em">EXEMPLO</text></svg>`;
  const docBack = () => `<svg viewBox="0 0 320 200" role="img" aria-label="Verso do documento (ilustração)"><rect width="320" height="200" rx="12" fill="#DDEBE3"/><rect x="8" y="8" width="304" height="184" rx="8" fill="none" stroke="#7FB69A" stroke-width="3"/><rect x="26" y="26" width="100" height="100" rx="6" fill="#C9E0D3"/><circle cx="76" cy="76" r="26" fill="none" stroke="#9EC6B0" stroke-width="4"/><circle cx="76" cy="76" r="14" fill="none" stroke="#9EC6B0" stroke-width="4"/><rect x="146" y="30" width="140" height="8" rx="3" fill="#8DBEA5"/><rect x="146" y="50" width="120" height="8" rx="3" fill="#8DBEA5"/><rect x="146" y="70" width="140" height="8" rx="3" fill="#8DBEA5"/><rect x="146" y="90" width="90" height="8" rx="3" fill="#8DBEA5"/>${Array.from({ length: 34 }, (_, i) => `<rect x="${28 + i * 8.4}" y="148" width="${i % 3 ? 3 : 5}" height="30" fill="#5E9C7C" opacity=".7"/>`).join('')}</svg>`;
  const selfieSVG = () => `<svg viewBox="0 0 240 300" role="img" aria-label="Selfie (ilustração)"><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4E7F7"/><stop offset="1" stop-color="#CBD1EF"/></linearGradient></defs><rect width="240" height="300" fill="url(#sg)"/><circle cx="120" cy="116" r="46" fill="#A8B0E3"/><path d="M28 300c6-70 46-100 92-100s86 30 92 100z" fill="#8892D3"/><text x="120" y="28" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="9" fill="#4F59AE" font-weight="600" letter-spacing=".1em">ILUSTRAÇÃO</text></svg>`;
  function filesModal(c) {
    const body = document.createElement('div');
    body.innerHTML = `<div class="files"><div><h3>Documento</h3><div class="files__doc"><div class="thumbs"><button class="thumb" type="button" data-side="f" aria-pressed="true" aria-label="Frente">${docFront()}</button><button class="thumb" type="button" data-side="v" aria-pressed="false" aria-label="Verso">${docBack()}</button></div><div class="preview" id="doc-prev">${docFront()}</div></div></div><div><h3>Selfie</h3><div class="preview" style="max-width:300px">${selfieSVG()}</div></div></div><p class="files__cap">Imagens ilustrativas. Nenhum documento ou foto real é exibido no protótipo.</p>`;
    body.addEventListener('click', (e) => { const t = e.target.closest('.thumb'); if (!t) return; body.querySelectorAll('.thumb').forEach((x) => x.setAttribute('aria-pressed', x === t)); body.querySelector('#doc-prev').innerHTML = t.dataset.side === 'f' ? docFront() : docBack(); });
    modal({ title: 'Arquivos enviados', size: 'lg', body, actions: [{ label: 'Fechar', variant: 'btn--primary' }] });
  }

  /* ---- P4: Ver JSON ---- */
  function jsonDrawer(c) {
    const d = D.detail(c);
    const obj = { identificador: d.identificador, proposta: d.proposta, data: d.data, resultado: d.regra,
      proponente: { nome: c.nome, documento: c.cpf },
      analise: d.trace.map((t) => ({ titulo: t.title, tipo: t.tipo, prioridade: t.prioridade, local: t.localId })),
      consultas: { receitaFederal: { protocolo: d.receita.protocolo, situacao: d.receita.situacao }, serasa: { score: d.scores.serasa }, emailAge: { score: d.scores.emailScore, risco: d.scores.emailRisco } } };
    const txt = JSON.stringify(obj, null, 2);
    const html = esc(txt).replace(/(&quot;[^&]*?&quot;)(\s*:)?|\b(true|false|null)\b|-?\d+(\.\d+)?/g, (m, s, colon, b) => s ? (colon ? `<span class="k">${s}</span>${colon}` : `<span class="s">${s}</span>`) : b ? `<span class="b">${m}</span>` : `<span class="n">${m}</span>`);
    const dr = sideDrawer({ title: `JSON da execução · #${c.id}`, body: `<pre class="json" tabindex="0">${html}</pre>`, footer: '<button class="btn btn--secondary" type="button" data-copy-json>Copiar JSON</button><button class="btn btn--primary" type="button" data-x2>Fechar</button>' });
    dr.el.querySelector('[data-copy-json]').addEventListener('click', (e) => { navigator.clipboard?.writeText(txt).catch(() => {}); e.target.textContent = 'Copiado'; setTimeout(() => { e.target.textContent = 'Copiar JSON'; }, 1400); });
    dr.el.querySelector('[data-x2]').addEventListener('click', dr.close);
  }

  /* ---- P5: Baixar relatório (simulado) ---- */
  function report(c, btn) {
    btn.disabled = true; const prev = btn.innerHTML; btn.innerHTML = '<span class="spinner" style="width:14px;height:14px;border-width:2px"></span>Gerando';
    setTimeout(() => { btn.disabled = false; btn.innerHTML = prev; toast(`Relatório do pedido #${c.id} gerado (simulação do protótipo)`, 'download'); }, 1100);
  }

  /* ============================== Anotações ============================== */
  function A_hydrate(root) { window.AEGIS.hydrateIcons(root); }
  function A_notes() {
    const dash = st.tab === 'dash';
    window.AEGIS.initNotes(dash ? [
      { at: '#subnav', pos: 'left:-34px; top:0;', kind: 'R', title: 'Sub-navegação', text: 'Seleção da política (Transacional) e acesso ao Histórico como menu da Mesa, conforme o fluxo desenhado com a PM.' },
      { at: '#filtros-mesa', pos: 'left:-13px; top:-13px;', kind: 'R', title: 'Filtros', text: 'CPF ou Nº do pedido, Risco e (no histórico) Status, com o botão Buscar do wireframe.' },
      { at: '#tbl-card', pos: 'left:-13px; top:-13px;', kind: 'E', title: 'Tabela consolidada', text: 'As 11 colunas do wireframe viraram 7 sem perder nenhum dado: pedido+data, proponente+código+UF, contato (e-mail+telefone). Menos rolagem horizontal, mesma informação.' },
      { at: '.table-bar__left', pos: 'right:-34px; top:0;', kind: 'E', title: 'Status e risco', text: 'Pontos coloridos viram ícones com forma e rótulo próprios: Fraude é distinto de Reprovado, inclusive em escala de cinza. Risco em medidor de três níveis.' },
      { at: '.table-bar__right', pos: 'left:-34px; top:0;', tip: 'left', kind: 'P', title: 'Estados vazio e fila zerada', text: 'Estados sem pedidos (fila zerada e busca sem resultado) não existiam nos wireframes.' }
    ] : [
      { at: '#c-toolbar', pos: 'left:-13px; top:-13px;', kind: 'R', title: 'Estados do atendimento', text: 'Pendente → “Iniciar o atendimento” → Em atendimento → “Atendimento finalizado” (botão desabilitado), como nos wireframes 2 e 5.' },
      { at: '#c-head', pos: 'left:-13px; top:-13px;', kind: 'R', title: 'Cabeçalho do caso', text: 'Resultado da regra, identificador, proposta, data e proponente, com cópia rápida e as ações Baixar relatório / Ver json.' },
      { at: '#btn-json', pos: 'left:-34px; top:2px;', kind: 'P', title: 'Ver JSON', text: 'O botão existia, mas não havia tela de destino. Proposta: gaveta lateral com JSON formatado e cópia.' },
      { at: '#c-trace', pos: 'left:-13px; top:-13px;', kind: 'E', title: 'Análise da regra', text: 'Mesma informação (tipo, prioridade, local) com ícone por severidade, filtro por tipo e contagem. Lê-se de relance o que exige atenção.' },
      { at: '#c-bureau', pos: 'right:-13px; top:-13px;', kind: 'R', title: 'Consultas externas', text: 'Abas SPC Brasil, Receita Federal, Email Age, Ofac e Serasa. Só Receita Federal tinha conteúdo no wireframe.' },
      { at: '.bureau-tabs', pos: 'left:-34px; top:11px;', kind: 'P', title: 'Abas sem conteúdo no wireframe', text: 'Serasa e Email Age mostram um resumo composto pelos itens da análise; SPC e Ofac mostram estado vazio ou de consulta não concluída.' },
      { at: '#decision', pos: 'right:var(--gutter); top:-13px;', kind: 'E', title: 'Opções do atendimento', text: 'Mesma barra do wireframe (biometria, decisão, motivo, cancelar, salvar), agora sempre visível e bloqueada até iniciar o atendimento. Nota opcional vem do wireframe 4.' }
    ]);
  }

  /* ============================== Início ============================== */
  const hp = window.AEGIS.hp;
  const m = location.hash.match(/caso=(\d+)/);
  if (hp.get('view') === 'hist') { st.mode = 'hist'; }
  if (m && D.byId[+m[1]]) { st.open.push(+m[1]); st.tab = +m[1]; }
  const demo = hp.get('demo');
  if (demo && st.tab !== 'dash') {
    const c = D.byId[st.tab];
    if (['decisao', 'confirmacao', 'arquivos', 'json'].includes(demo)) c.status = 'em-atendimento';
    if (demo === 'decisao' || demo === 'confirmacao') { st.forms[c.id] = { dec: 'Fraude', motivo: D.MOTIVOS.Fraude[0], nota: '' }; }
  }
  render();
  if (demo && st.tab !== 'dash') {
    const c = D.byId[st.tab];
    setTimeout(() => {
      if (demo === 'iniciar') startModal(c);
      if (demo === 'arquivos') filesModal(c);
      if (demo === 'json') jsonDrawer(c);
      if (demo === 'motivo') { c.status = 'em-atendimento'; st.forms[c.id] = { dec: 'Fraude', motivo: null, nota: '' }; render(); setTimeout(() => document.querySelector('#dd-motivo .field')?.click(), 120); }
      if (demo === 'confirmacao') save(c, document.createElement('button'));
    }, 350);
  }
})();
