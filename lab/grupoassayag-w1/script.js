/* =========================================================================
   GRUPO ASSAYAG — WIREFRAME V1.1 · script.js
   Monta a one page a partir de window.GA_DATA (data/content.js) e controla
   as interações: navegação, filtros, modais de empresa, acordeões,
   seletor de contato e o modo de validação.
   Ordem da página: abertura → empresas → presença e áreas → história
   resumida (livro) → contato.
   Sem dependências externas.
   ========================================================================= */
(function () {
  "use strict";

  var D = window.GA_DATA;
  if (!D) { document.body.insertAdjacentHTML("afterbegin", '<p class="noscript">Dados não encontrados. Rode <code>python3 build-data.py</code>.</p>'); return; }
  var INST = D.institutional, HIST = D.history, COMP = D.companies;
  var companies = COMP.companies;
  var mainCompanies = companies.filter(function (c) { return !c.participation; });
  var byId = {}; companies.forEach(function (c) { byId[c.id] = c; });

  /* ---------------- Utilidades ---------------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]; }); }
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function ph(label, cls) { return '<div class="ph ' + (cls || "") + '" role="img" aria-label="' + esc(label.replace(/[\[\]]/g, "")) + '"><span>' + esc(label) + "</span></div>"; }
  function announce(msg) { var l = $("#live"); l.textContent = ""; setTimeout(function () { l.textContent = msg; }, 30); }
  var BADGE = { "DOCUMENTADO": "doc", "VERIFICADO": "doc", "PENDENTE DE VALIDAÇÃO": "pend", "A CONFIRMAR": "pend", "EM CONSTRUÇÃO": "na", "SUGESTÃO EDITORIAL": "sug", "NÃO DISPONÍVEL": "na" };
  function badge(status) { if (!status) return ""; return '<span class="vbadge vbadge--' + (BADGE[status] || "na") + '">' + esc(status) + "</span>"; }
  var NOTE_LABEL = { documentado: "Documentado", pendente: "Pendente", decisao: "Decisão de Victor" };
  function notesHtml(notes) {
    if (!notes || !notes.length) return "";
    return '<div class="vnote"><strong>Notas de validação</strong><ul>' + notes.map(function (n) { return "<li><strong>" + esc(NOTE_LABEL[n.type] || n.type) + ":</strong> " + esc(n.text) + "</li>"; }).join("") + "</ul></div>";
  }
  function vsec(key, label) {
    var n = INST.sectionNotes[key]; if (!n) return "";
    return '<aside class="vsection" aria-label="Anotações de validação: ' + esc(label) + '">' +
      '<div class="vsection__tag"><span>Validação · ' + esc(label) + "</span><span>Wireframe V1.1</span></div>" +
      "<div><h4>Objetivo</h4>" + esc(n.goal) + "</div>" +
      "<div><h4>Origem do conteúdo</h4>" + esc(n.origin) + "</div>" +
      "<div><h4>Pendências</h4><ul>" + n.pending.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul></div></aside>";
  }
  var store = { get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} } };
  function website(c) { return (c.links || []).filter(function (l) { return l.type === "Website oficial" && l.url && l.status === "VERIFICADO"; })[0]; }
  function extLink(url, label, cls) { return '<a class="' + (cls || "") + '" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + ' <span class="ext" aria-hidden="true"></span><span class="sr-only">(abre em nova aba)</span></a>'; }

  /* =====================================================================
     RENDER
     ===================================================================== */

  /* ---------- S01 Abertura ---------- */
  function renderHero() {
    var h = INST.hero;
    $("#hero-root").innerHTML = vsec("hero", "Abertura") +
      '<div class="grid hero__grid"><div class="hero__text">' +
      '<p class="eyebrow">' + esc(h.eyebrow) + "</p>" +
      '<h1 id="hero-title">' + esc(h.headline) + ' <span class="vbadge vbadge--sug">Headline provisória</span></h1>' +
      '<p class="hero__intro">' + esc(h.intro) + "</p>" +
      '<div class="hero__ctas"><a class="btn" href="#nossas-empresas">Conheça as empresas</a><a class="btn btn--ghost" href="#contato">Fale com o grupo</a><button type="button" class="btn--link" data-open="group-more">Conheça mais sobre o grupo <span class="arrow" aria-hidden="true"></span></button></div>' +
      '<div class="hero__facts">' + h.facts.map(function (f) { return "<div><strong>" + esc(f.value) + "</strong><span>" + esc(f.label) + "</span></div>"; }).join("") + "</div>" +
      '</div><div class="hero__media">' + ph(h.image) + "</div></div>";
  }

  /* ---------- S02 Empresas ---------- */
  function renderCompanies() {
    var counts = {}; mainCompanies.forEach(function (c) { c.segments.forEach(function (s) { counts[s] = (counts[s] || 0) + 1; }); });
    var html = vsec("companies", "Empresas do grupo");
    html += '<div class="section-head section-head--row"><div><p class="eyebrow">Empresas do grupo</p><h2 class="section-title" id="companies-title">' + esc(COMP.intro.title) + '</h2><p class="lead">' + esc(COMP.intro.lead) + "</p></div></div>";
    html += '<div class="filters" role="group" aria-label="Filtrar empresas por área de atuação"><button type="button" class="chip" data-filter="todas" aria-pressed="true">Todas <span class="n">' + mainCompanies.length + "</span></button>" +
      COMP.segments.map(function (s) { return '<button type="button" class="chip" data-filter="' + s.id + '" aria-pressed="false">' + esc(s.name) + ' <span class="n">' + (counts[s.id] || 0) + "</span></button>"; }).join("") + "</div>";
    html += '<ul class="cards" id="cards">' + mainCompanies.map(function (c) {
      var pend = (c.notes || []).filter(function (n) { return n.type !== "documentado"; }).length;
      var site = website(c);
      var hasChannels = (c.links || []).some(function (l) { return l.url; }) || (c.contacts || []).length;
      return '<li data-segs="' + c.segments.join(" ") + '"><article class="card" aria-labelledby="card-' + c.id + '">' +
        '<div class="card__body"><div class="card__top">' + ph("[Marca " + c.name + "]", "ph--logo") + '<span class="card__level">' + esc(c.level) + "</span></div>" +
        '<h3 id="card-' + c.id + '">' + esc(c.name) + '</h3><span class="card__seg">' + esc(c.segmentLabel) + "</span>" +
        "<p>" + esc(c.summary) + "</p>" +
        '<dl class="card__aud"><dt>Atende</dt><dd>' + esc(c.audience) + "</dd></dl>" +
        (pend ? '<span class="vbadge vbadge--pend">' + pend + " pendência" + (pend > 1 ? "s" : "") + "</span>" : "") +
        '<div class="card__actions"><button type="button" class="btn btn--ghost" data-company="' + c.id + '">Conheça a empresa <span class="arrow" aria-hidden="true"></span></button>' +
        ((site || hasChannels) ? '<span class="card__links">' + (site ? extLink(site.url, "Site oficial", "btn--link") : "") + (hasChannels ? '<a class="btn--link" href="#contato" data-contact="' + c.id + '">Contato</a>' : "") + "</span>" : "") +
        "</div></div></article></li>";
    }).join("") + "</ul>";
    html += '<p class="structure-note">' + esc(COMP.intro.structureNote) + "</p>";
    var part = companies.filter(function (c) { return c.participation; })[0];
    if (part) html += '<div class="participation vonly vonly-outline"><div><span class="subsection__label">Outras participações · exibido apenas na validação</span><h3>' + esc(part.name) + "</h3><p>" + esc(part.summary) + '</p></div><button type="button" class="btn btn--ghost" data-company="' + part.id + '">Ver detalhes</button></div>';
    $("#companies-root").innerHTML = html;
  }
  function applyFilter(f) {
    var shown = 0;
    $$(".chip").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.filter === f); });
    $$("#cards > li").forEach(function (li) { var ok = f === "todas" || li.dataset.segs.split(" ").indexOf(f) > -1; li.hidden = !ok; if (ok) shown++; });
    announce(shown + (shown === 1 ? " empresa exibida" : " empresas exibidas"));
  }

  /* ---------- S03 Presença e áreas de atuação ---------- */
  function renderPresence() {
    var p = INST.presence;
    var html = vsec("presence", "Presença e áreas de atuação");
    html += '<div class="section-head"><p class="eyebrow">Presença e áreas de atuação</p><h2 class="section-title" id="presence-title">' + esc(p.title) + '</h2><p class="lead">' + esc(p.lead) + "</p></div>";
    html += '<ul class="indicators">' + INST.indicators.map(function (k) {
      return '<li class="' + (k.visibility === "validation" ? "vonly" : "") + '"><div class="ind__value">' + esc(k.value) + '</div><p class="ind__label">' + esc(k.label) + '</p><p class="ind__ctx">' + esc(k.context) + '</p><span class="ind__ref">Referência: ' + esc(k.ref) + "</span> " + badge(k.status) + "</li>";
    }).join("") +
      "</ul>" +
      '<ul class="territories" aria-label="Territórios">' + p.territories.map(function (t) { return "<li><strong>" + esc(t.name) + "</strong><p>" + esc(t.text) + "</p></li>"; }).join("") + "</ul>";
    html += '<p class="vnote">Indicadores hachurados só aparecem na visão de validação. O mapa institucional foi retirado da rolagem até haver endereços validados de todas as unidades.</p>';

    // Áreas de atuação: complemento às empresas (descrição do segmento + atalho para o filtro)
    html += '<div class="subsection subsection--tight"><div class="subsection__head"><div><span class="subsection__label">Áreas de atuação</span><h3 class="subsection__title">Cinco áreas, um mesmo conjunto</h3></div><span class="vbadge vbadge--sug">Classificação editorial</span></div>' +
      '<ul class="areas">' + INST.segments.map(function (s) {
        var names = s.companies.map(function (id) { return byId[id] ? byId[id].name : ""; }).filter(Boolean).join(" · ");
        return '<li><h4>' + esc(s.name) + "</h4><p>" + esc(s.description) + '</p><span class="areas__cos">' + esc(names) + '</span><button type="button" class="btn--link" data-area="' + s.id + '">Ver empresas <span class="arrow" aria-hidden="true"></span></button></li>';
      }).join("") + "</ul></div>";

    // Unidades (acordeão)
    var withUnits = companies.filter(function (c) { return c.units && c.units.length; });
    html += '<div class="subsection subsection--tight"><div class="subsection__head"><div><span class="subsection__label">Unidades</span><h3 class="subsection__title">Onde as empresas estão</h3></div></div><div class="acc">' + withUnits.map(function (c, i) {
      return '<div class="acc__item"><h4 style="margin:0"><button type="button" class="acc__btn" aria-expanded="false" aria-controls="acc-' + i + '" id="acc-btn-' + i + '">' + esc(c.name) + '<span class="acc__meta">' + c.units.length + (c.units.length > 1 ? " endereços" : " endereço") + '</span></button></h4><div class="acc__panel" id="acc-' + i + '" role="region" aria-labelledby="acc-btn-' + i + '" hidden><ul class="unit-list">' +
        c.units.map(function (u) { return "<li><strong>" + esc(u.name) + "</strong><span>" + esc(u.address) + "</span></li>"; }).join("") + '</ul><button type="button" class="btn--link" data-company="' + c.id + '">Conheça a empresa <span class="arrow" aria-hidden="true"></span></button></div></div>';
    }).join("") + "</div></div>";
    $("#presence-root").innerHTML = html;
  }

  /* ---------- S04 História resumida + livro ---------- */
  function renderHistory() {
    var h = HIST.compact;
    $("#history-root").innerHTML = vsec("history", "Nossa história") +
      '<div class="grid hist-compact"><div class="hist-compact__media"><figure>' + ph(h.image) + "<figcaption>" + esc(h.imageCaption) + "</figcaption></figure></div>" +
      '<div class="hist-compact__body"><p class="eyebrow">Nossa história</p><h2 class="section-title" id="history-title">Do comércio do Centro de Manaus a um grupo de empresas</h2>' +
      "<p>" + esc(h.text) + "</p>" +
      '<div class="hist-compact__cta"><a class="btn" href="' + esc(h.bookFile) + '" download>Conheça nossa história <span aria-hidden="true">↓</span></a><span class="small muted">' + esc(h.bookMeta) + "</span></div>" +
      '<p class="vnote"><strong>Pendente:</strong> o arquivo é a V4 (28/11/2026), ainda em revisão pela família. Substituir pela versão aprovada antes de publicar. Linha do tempo, capítulos e acervo ficam reservados em <em>data/history.json</em> para uma futura página de história.</p></div></div>';
  }

  /* ---------- S05 Contato ---------- */
  function renderContact() {
    var c = INST.contact;
    $("#contact-root").innerHTML = vsec("contact", "Contato") +
      '<div class="section-head"><p class="eyebrow">Contato</p><h2 class="section-title" id="contact-title">Fale com o grupo ou com uma das empresas</h2><p class="lead">' + esc(c.lead) + "</p></div>" +
      '<div class="grid"><div class="contact__co"><span class="subsection__label">Contato comercial · empresas</span><div class="field"><label for="co-select">Com qual empresa você quer falar?</label><select id="co-select"><option value="">Selecione uma empresa</option>' +
      mainCompanies.map(function (o) { return '<option value="' + o.id + '">' + esc(o.name) + "</option>"; }).join("") + '</select></div><div id="co-channel" aria-live="polite"></div></div>' +
      '<div class="contact__inst"><span class="subsection__label">Contato institucional · Grupo Assayag</span><dl>' +
      c.institutional.map(function (i) { return "<dt>" + esc(i.label) + '</dt><dd><span class="ph-text">' + esc(i.value) + "</span> " + badge(i.status) + "</dd>"; }).join("") +
      '</dl><span class="subsection__label" style="margin-top:8px">Para</span><ul class="contact__audiences">' + c.audiences.map(function (a) { return "<li>" + esc(a) + "</li>"; }).join("") + "</ul>" +
      '<form class="form-ph" id="form-ph" novalidate aria-describedby="form-note"><span class="subsection__label">Mensagem institucional</span><div class="form-ph__grid">' +
      '<div class="field"><label for="f-nome">Nome</label><input id="f-nome" name="nome" autocomplete="name"></div>' +
      '<div class="field"><label for="f-email">E-mail</label><input id="f-email" name="email" type="email" autocomplete="email"></div>' +
      '<div class="field full"><label for="f-assunto">Assunto</label><select id="f-assunto"><option>Institucional</option><option>Imprensa</option><option>Fornecedores e parceiros</option><option>Outro</option></select></div>' +
      '<div class="field full"><label for="f-msg">Mensagem</label><textarea id="f-msg" name="mensagem"></textarea></div></div>' +
      '<button type="submit" class="btn">Enviar mensagem</button><p class="form-ph__note" id="form-note">Protótipo: o formulário não envia dados nesta fase.</p></form></div></div>';
  }
  function renderChannel(id) {
    var box = $("#co-channel"); var c = byId[id];
    if (!c) { box.innerHTML = ""; return; }
    var items = (c.links || []).map(function (l) {
      return "<li><span>" + esc(l.type) + "</span>" + (l.url ? extLink(l.url, l.label) : '<span class="muted">' + esc(l.label) + " · indisponível</span>") + " " + badge(l.status) + "</li>";
    }).concat((c.contacts || []).map(function (k) {
      return "<li><span>" + esc(k.label) + "</span>" + (k.href ? '<a href="' + esc(k.href) + '">' + esc(k.value) + "</a>" : "<span>" + esc(k.value) + "</span>") + " " + badge(k.status) + "</li>";
    }));
    box.innerHTML = '<div class="co-channel"><h3>' + esc(c.name) + '</h3><p class="small muted">' + esc(c.segmentLabel) + "</p>" +
      (items.length ? "<ul>" + items.join("") + "</ul>" : '<p class="co-empty">Os canais desta empresa ainda serão publicados. Enquanto isso, use o contato institucional do grupo.</p><p class="vnote"><strong>Pendente:</strong> confirmar site, redes e contatos públicos.</p>') +
      '<button type="button" class="btn--link" data-company="' + c.id + '">Conheça a empresa <span class="arrow" aria-hidden="true"></span></button></div>';
  }

  /* ---------- Footer ---------- */
  function renderFooter() {
    var f = INST.footer;
    $("#footer-root").innerHTML = vsec("footer", "Rodapé") +
      '<div class="footer__grid"><div class="footer__about"><div class="brand"><span class="brand__mark" aria-hidden="true">GA</span><span class="brand__name">Grupo Assayag</span></div><p style="margin-top:12px">' + esc(f.about) + "</p></div>" +
      '<div><h2>Navegação</h2><ul><li><a href="#inicio">O Grupo</a></li><li><a href="#nossas-empresas">Nossas Empresas</a></li><li><a href="#areas-de-atuacao">Áreas de Atuação</a></li><li><a href="#nossa-historia">Nossa História</a></li><li><a href="#contato">Contato</a></li></ul></div>' +
      "<div><h2>Nossas empresas</h2><ul>" + mainCompanies.map(function (c) { return '<li><button type="button" class="btn--link" data-company="' + c.id + '">' + esc(c.name) + "</button></li>"; }).join("") + "</ul></div>" +
      '<div><h2>Canais oficiais</h2><ul><li>' + extLink("https://postos3000.com.br", "Postos 3000") + "</li><li>" + extLink("https://petromar4000.com.br", "Petromar 4000") + '</li><li><span class="muted">LinkedIn do grupo · a definir</span></li></ul><h2 style="margin-top:20px">Contato</h2><ul><li><a href="#contato">Fale com o grupo</a></li></ul></div></div>' +
      '<div class="footer__bottom"><span>' + esc(f.rights) + '</span><button type="button" class="btn--link" data-open="privacy" style="min-height:0;font-size:inherit;font-weight:400">Política de privacidade</button></div>';
  }

  /* =====================================================================
     DIÁLOGOS (modal, drawer) — foco, ESC, trava de rolagem
     ===================================================================== */
  var dlg = null, lastFocus = null, savedY = 0;
  var FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';
  function openDialog(o) {
    if (!dlg) { lastFocus = document.activeElement; savedY = window.scrollY; }
    else dlg.remove();
    var el = document.createElement("div");
    el.className = "dialog dialog--" + (o.kind === "drawer" ? "drawer" : "modal" + (o.kind === "reading" ? " dialog--reading" : o.kind === "small" ? " dialog--small" : ""));
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "dlg-title");
    el.innerHTML = '<div class="dialog__head"><p class="dialog__crumb">' + esc(o.crumb || "") + '</p><button type="button" class="icon-btn dialog__close" data-close aria-label="Fechar">✕</button></div>' +
      '<div class="dialog__body" tabindex="-1">' + o.html + "</div>" + (o.foot ? '<div class="dialog__foot">' + o.foot + "</div>" : "");
    $("#dialog-host").appendChild(el); dlg = el;
    $("#overlay").hidden = false; document.body.classList.add("is-locked");
    var t = $("#dlg-title", el); if (t && !t.hasAttribute("tabindex")) t.setAttribute("tabindex", "-1");
    (t || $(".dialog__close", el)).focus({ preventScroll: true });
    $(".dialog__body", el).scrollTop = 0;
  }
  function closeDialog() {
    if (!dlg) return; dlg.remove(); dlg = null;
    $("#overlay").hidden = true; document.body.classList.remove("is-locked");
    window.scrollTo(0, savedY);
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }
  document.addEventListener("keydown", function (e) {
    if (!dlg) return;
    if (e.key === "Escape") { e.preventDefault(); closeDialog(); return; }
    if (e.key === "Tab") {
      var f = $$(FOCUSABLE, dlg).filter(function (x) { return x.offsetParent !== null || x === document.activeElement; });
      if (!f.length) return; var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !dlg.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  $("#overlay").addEventListener("click", closeDialog);

  /* ---------- Modal: empresa (minipágina) ---------- */
  function openCompany(id) {
    var c = byId[id]; if (!c) return;
    var blocks = [];
    function add(key, title, inner) { if (inner) blocks.push({ key: key, title: title, inner: inner }); }
    add("apresentacao", "Apresentação", '<div class="co-intro"><div>' + c.presentation.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") + "</div><figure>" + ph(c.image) + "</figure></div>");
    var ap = (c.activities.length ? '<div><h4 class="subsection__label">Principais atividades</h4><ul class="co-list">' + c.activities.map(function (a) { return "<li>" + esc(a) + "</li>"; }).join("") + "</ul></div>" : "") +
             (c.products.length ? '<div><h4 class="subsection__label">Produtos e serviços</h4><ul class="co-list">' + c.products.map(function (a) { return "<li>" + esc(a) + "</li>"; }).join("") + "</ul></div>" : "");
    add("atuacao", "Atuação", ap ? '<div class="co-cols">' + ap + "</div>" : "");
    add("historico", "Histórico", c.history.length ? '<ul class="co-hist">' + c.history.map(function (h) { return "<li><strong>" + esc(h.year) + "</strong><span>" + esc(h.text) + "</span></li>"; }).join("") + "</ul>" : "");
    var st = (c.structure.length ? '<div><h4 class="subsection__label">Estrutura operacional</h4><ul class="co-list">' + c.structure.map(function (a) { return "<li>" + esc(a) + "</li>"; }).join("") + "</ul></div>" : "") +
             '<div><h4 class="subsection__label">Presença geográfica</h4><p>' + esc(c.geography) + "</p></div>";
    add("estrutura", "Estrutura e presença", '<div class="co-cols">' + st + "</div>");
    add("unidades", "Unidades", c.units.length ? '<ul class="unit-list">' + c.units.map(function (u) { return "<li><strong>" + esc(u.name) + "</strong><span>" + esc(u.address) + "</span></li>"; }).join("") + "</ul>" : "");
    add("galeria", "Galeria", c.gallery.length ? '<div class="co-gal">' + c.gallery.map(function (g) { return ph(g); }).join("") + "</div>" : "");
    add("indicadores", "Indicadores", c.indicators.length ? '<ul class="co-ind">' + c.indicators.map(function (k) { return '<li class="' + (k.status !== "DOCUMENTADO" ? "vonly" : "") + '"><strong>' + esc(k.value) + "</strong><span>" + esc(k.label) + "</span><small>" + esc(k.ref) + "</small> " + badge(k.status) + "</li>"; }).join("") + "</ul>" + (c.indicators.some(function (k) { return k.status !== "DOCUMENTADO"; }) ? '<p class="vnote">Indicadores pendentes ficam ocultos na visão do visitante.</p>' : "") : "");
    var lk = (c.links || []).map(function (l) { return '<li><span><span class="type">' + esc(l.type) + "</span><br>" + (l.url ? extLink(l.url, l.label) : '<span class="muted">' + esc(l.label) + " · indisponível</span>") + "</span>" + badge(l.status) + "</li>"; })
      .concat((c.contacts || []).map(function (k) { return '<li><span><span class="type">' + esc(k.label) + "</span><br>" + (k.href ? '<a href="' + esc(k.href) + '">' + esc(k.value) + "</a>" : esc(k.value)) + "</span>" + badge(k.status) + "</li>"; }));
    add("canais", "Website, redes e contato", lk.length ? '<ul class="co-links">' + lk.join("") + "</ul>" : '<p class="co-empty">Os canais desta empresa ainda serão publicados. Use o <a href="#contato" data-close-go>contato institucional do grupo</a>.</p>');

    var site = website(c);
    var html = '<div class="co-page"><div class="co-page__head">' + ph("[Marca " + c.name + "]", "ph--logo") + '<div><h2 id="dlg-title">' + esc(c.name) + '</h2><p class="co-page__seg">' + esc(c.segmentLabel) + " · desde " + esc(c.since) + '</p><p class="co-page__entity">' + esc(c.level) + " · " + esc(c.entity) + "</p></div></div>" +
      '<dl class="co-page__aud"><div><dt>O que faz</dt><dd>' + esc(c.summary) + "</dd></div><div><dt>Atende</dt><dd>" + esc(c.audience) + "</dd></div></dl>" +
      (site ? '<div class="co-page__ctas">' + extLink(site.url, "Visitar o site oficial", "btn") + '<a class="btn btn--ghost" href="#co-canais" data-inner>Canais de contato</a></div>' : "") +
      notesHtml(c.notes) +
      '<nav class="co-page__nav" aria-label="Seções da empresa">' + blocks.map(function (b) { return '<a href="#co-' + b.key + '" data-inner>' + esc(b.title) + "</a>"; }).join("") + "</nav>" +
      blocks.map(function (b) { return '<section class="co-block" id="co-' + b.key + '" aria-labelledby="co-h-' + b.key + '"><h3 id="co-h-' + b.key + '">' + esc(b.title) + "</h3>" + b.inner + "</section>"; }).join("") + "</div>";
    var idx = mainCompanies.indexOf(c), n = mainCompanies.length;
    var foot = idx > -1 ? '<button type="button" class="btn btn--ghost" data-company="' + mainCompanies[(idx - 1 + n) % n].id + '">← <span>' + esc(mainCompanies[(idx - 1 + n) % n].name) + '</span></button><button type="button" class="btn btn--ghost" data-company="' + mainCompanies[(idx + 1) % n].id + '"><span>' + esc(mainCompanies[(idx + 1) % n].name) + "</span> →</button>" : "";
    openDialog({ kind: "modal", crumb: "Nossas Empresas · " + c.name, html: html, foot: foot });
  }

  /* ---------- Modais simples ---------- */
  function openGroupMore() {
    var m = INST.group.more;
    openDialog({ kind: "reading", crumb: "O Grupo", html: '<article class="reading"><p class="reading__num">O Grupo</p><h2 id="dlg-title">' + esc(m.title) + "</h2>" + m.sections.map(function (s) { return "<h3>" + esc(s.subtitle) + "</h3><p>" + esc(s.text) + "</p>"; }).join("") + '<p class="vnote"><strong>Sugestão editorial.</strong> A divisão de gestão e o escritório unificado vêm do kickoff (11/11/2026) e precisam de autorização para publicação.</p></article>' });
  }
  function openPrivacy() {
    openDialog({ kind: "small", crumb: "Política de privacidade", html: '<h2 id="dlg-title" style="font-size:1.375rem;margin-bottom:12px">Política de privacidade</h2><p>Documento em elaboração.</p><p class="vnote"><strong>Pendente:</strong> a política de privacidade ainda não existe. Definir responsável e texto antes da publicação, inclusive para o formulário de contato.</p>' });
  }
  function openPendencias() {
    var groups = {}; INST.questions.forEach(function (q) { (groups[q.section] = groups[q.section] || []).push(q.text); });
    var html = '<h2 id="dlg-title" style="font-size:1.375rem;margin-bottom:6px">Questões para Victor</h2><p class="small muted">' + INST.questions.length + " perguntas que precisam de resposta antes da próxima versão. A lista completa, com fontes, está em CONTENT-VALIDATION.md.</p>" +
      Object.keys(groups).map(function (k) { return '<div class="pend-group"><h3>' + esc(k) + '</h3><ol class="pend-list">' + groups[k].map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ol></div>"; }).join("") +
      '<h2 style="font-size:1.125rem;margin:28px 0 8px">Pendências por seção</h2>' +
      Object.keys(INST.sectionNotes).map(function (k) { var n = INST.sectionNotes[k]; return '<div class="pend-group"><h3>' + esc(k) + '</h3><ul class="pend-list" style="list-style:disc">' + n.pending.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul></div>"; }).join("");
    openDialog({ kind: "drawer", crumb: "Wireframe V1.1 · Pendências", html: html });
  }
  function openLegenda() {
    openDialog({ kind: "small", crumb: "Wireframe V1.1 · Legenda", html: '<h2 id="dlg-title" style="font-size:1.375rem;margin-bottom:16px">Como ler a visão de validação</h2><ul class="legend-list">' +
      "<li>" + badge("DOCUMENTADO") + "<span>Informação encontrada numa fonte (documento, livro, site oficial ou declaração registrada).</span></li>" +
      "<li>" + badge("PENDENTE DE VALIDAÇÃO") + "<span>Informação que precisa de confirmação ou autorização de Victor.</span></li>" +
      "<li>" + badge("SUGESTÃO EDITORIAL") + "<span>Texto criado para organizar ou comunicar informações existentes.</span></li>" +
      "<li>" + badge("NÃO DISPONÍVEL") + "<span>Informação ainda não encontrada.</span></li>" +
      '<li><span class="vnote" style="display:block;margin:0">Nota</span><span>Anotações contextuais: origem, pendências e decisões. Somem na visão do visitante.</span></li>' +
      '<li><span class="ph" style="min-height:48px"><span>[Imagem]</span></span><span>Placeholder de imagem com a identificação da foto prevista.</span></li></ul>' });
  }

  /* =====================================================================
     MODO DE VALIDAÇÃO
     ===================================================================== */
  function setMode(mode, silent) {
    var v = mode === "validation";
    document.body.classList.toggle("mode-validation", v);
    document.documentElement.classList.toggle("mode-validation", v);
    document.body.classList.toggle("mode-visitor", !v);
    $$(".seg__btn").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.mode === mode); });
    store.set("ga-wf-mode", mode);
    if (!silent) announce(v ? "Visão de validação ativada" : "Visão do visitante ativada");
  }

  /* =====================================================================
     NAVEGAÇÃO
     ===================================================================== */
  function goTo(id, focusSel) {
    var t = document.getElementById(id); if (!t) return;
    t.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    if (history.replaceState) history.replaceState(null, "", "#" + id);
    var h = (focusSel && $(focusSel)) || t.querySelector("h1, h2") || t;
    if (!h.matches("button, a, select, input") && !h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1");
    setTimeout(function () { h.focus({ preventScroll: true }); }, 450);
  }
  function initNav() {
    var toggle = $("#nav-toggle"), menu = $("#mobile-menu");
    function setMenu(open) { toggle.setAttribute("aria-expanded", open); menu.hidden = !open; toggle.querySelector(".nav-toggle__label").textContent = open ? "Fechar" : "Menu"; }
    toggle.addEventListener("click", function () { setMenu(menu.hidden); });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden && !dlg) { setMenu(false); toggle.focus(); } });
    window.addEventListener("resize", function () { if (window.innerWidth > 960 && !menu.hidden) setMenu(false); });

    var links = $$(".nav__list a, .mobile-menu a");
    var sections = $$("main > section[id]");
    function onScroll() {
      var y = window.scrollY + $(".site-header").offsetHeight + 80, cur = null;
      sections.forEach(function (s) { if (s.offsetTop <= y) cur = s.id; });
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) cur = "contato";
      links.forEach(function (a) { var on = a.getAttribute("href") === "#" + cur; a.classList.toggle("is-active", on); if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
      $("#to-top").classList.toggle("is-visible", window.scrollY > 800);
    }
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

    document.addEventListener("click", function (e) {
      var a = e.target.closest('a[href^="#"]'); if (!a || a.hasAttribute("data-inner") || a.hasAttribute("data-contact") || a.hasAttribute("data-close-go")) return;
      var id = a.getAttribute("href").slice(1); if (!document.getElementById(id)) return;
      e.preventDefault(); goTo(id);
    });
  }

  /* =====================================================================
     EVENTOS DELEGADOS
     ===================================================================== */
  function initEvents() {
    document.addEventListener("click", function (e) {
      var t;
      if ((t = e.target.closest("[data-close-go]"))) { e.preventDefault(); closeDialog(); goTo("contato"); return; }
      if ((t = e.target.closest("[data-close]"))) { closeDialog(); return; }
      if ((t = e.target.closest("[data-contact]"))) { e.preventDefault(); var sel = $("#co-select"); sel.value = t.dataset.contact; renderChannel(t.dataset.contact); goTo("contato", "#co-select"); return; }
      if ((t = e.target.closest("[data-company]"))) { openCompany(t.dataset.company); return; }
      if ((t = e.target.closest("[data-open]"))) { ({ "group-more": openGroupMore, "privacy": openPrivacy })[t.dataset.open](); return; }
      if ((t = e.target.closest("[data-area]"))) { applyFilter(t.dataset.area); goTo("nossas-empresas", '.chip[data-filter="' + t.dataset.area + '"]'); return; }
      if ((t = e.target.closest(".chip"))) { applyFilter(t.dataset.filter); return; }
      if ((t = e.target.closest(".acc__btn"))) { var open = t.getAttribute("aria-expanded") === "true"; t.setAttribute("aria-expanded", !open); document.getElementById(t.getAttribute("aria-controls")).hidden = open; return; }
      if ((t = e.target.closest(".seg__btn"))) { setMode(t.dataset.mode); return; }
      if ((t = e.target.closest("#proto-pill"))) { setMode("validation"); $(".seg__btn[data-mode=validation]").focus(); return; }
      if ((t = e.target.closest("#open-pendencias"))) { openPendencias(); return; }
      if ((t = e.target.closest("#open-legenda"))) { openLegenda(); return; }
      if ((t = e.target.closest("a[data-inner]")) && dlg) { e.preventDefault(); var target = dlg.querySelector(t.getAttribute("href")); if (target) { target.scrollIntoView({ behavior: "smooth", block: "start" }); var hh = target.querySelector("h3"); if (hh) { hh.setAttribute("tabindex", "-1"); hh.focus({ preventScroll: true }); } } return; }
    });
    $("#co-select").addEventListener("change", function (e) { renderChannel(e.target.value); });
    $("#form-ph").addEventListener("submit", function (e) { e.preventDefault(); announce("Protótipo: o formulário não envia dados nesta fase."); var n = $("#form-note"); n.textContent = "Protótipo: nenhuma mensagem foi enviada. O envio real será implementado na versão definitiva."; n.style.color = "#111"; });
  }

  /* =====================================================================
     INIT
     ===================================================================== */
  renderHero(); renderCompanies(); renderPresence(); renderHistory(); renderContact(); renderFooter();
  $("#pend-count").textContent = INST.questions.length;
  setMode(store.get("ga-wf-mode") || "validation", true);
  initNav(); initEvents();
  if (location.hash) { var t0 = document.getElementById(location.hash.slice(1)); if (t0) setTimeout(function () { t0.scrollIntoView(); }, 50); }
})();
