/* Mesa de Decisões — dados de demonstração. 100% fictícios.
   - Nomes, e-mails (domínio reservado example.com) e telefones inventados.
   - CPFs gerados com dígito verificador INVÁLIDO de propósito: não pertencem a ninguém.
   - Unidades anonimizadas: Brand A / Brand B. */
(function () {
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const R = rng(5551776);
  const pick = (a, r = R) => a[Math.floor(r() * a.length)];
  const NOW = new Date(2026, 11, 9, 15, 0, 0);

  const NOMES = ['Marina', 'Rafael', 'Beatriz', 'Lucas', 'Camila', 'Thiago', 'Larissa', 'Bruno', 'Fernanda', 'Gustavo', 'Juliana', 'Eduardo', 'Patrícia', 'Diego', 'Aline', 'Felipe', 'Renata', 'Vinícius', 'Carolina', 'André', 'Natália', 'Matheus', 'Isabela', 'Rodrigo'];
  const SOBRENOMES = ['Albuquerque', 'Moreira', 'Nogueira', 'Teixeira', 'Cardoso', 'Barbosa', 'Ribeiro', 'Carvalho', 'Mendes', 'Pacheco', 'Siqueira', 'Lacerda', 'Vasconcelos', 'Azevedo', 'Queiroz', 'Xavier', 'Brandão', 'Cavalcante', 'Medeiros', 'Freitas'];
  const CIDADES = { SP: ['Campinas', 'Sorocaba', 'Ribeirão Preto'], RJ: ['Niterói', 'Petrópolis'], MG: ['Uberlândia', 'Contagem'], RS: ['Pelotas'], CE: ['Sobral'], AM: ['Manaus'], PE: ['Caruaru'], BA: ['Feira de Santana'], PR: ['Londrina'], SC: ['Joinville'] };
  const UFS = ['SP', 'SP', 'SP', 'RJ', 'RJ', 'MG', 'RS', 'CE', 'AM', 'PE', 'BA', 'PR', 'SC'];
  const ANALISTAS = ['Helena Prado', 'Caio Ferraz', 'Débora Lins'];
  const BRANDS = { a: 'Transacional Brand A', b: 'Transacional Brand B' };

  const MOTIVOS = {
    Aprovado: ['Documento e biometria validados', 'Dados consistentes nas consultas', 'Risco aceitável após análise manual'],
    Reprovado: ['Dados cadastrais inconsistentes', 'Restritivo identificado nas consultas', 'Documento ilegível ou incompleto'],
    Fraude: ['Selfie não corresponde ao documento', 'Documento com indício de adulteração', 'Indício de fraude de identidade']
  };

  /* ---------- geradores ---------- */
  function cpf() {
    const d = Array.from({ length: 9 }, () => Math.floor(R() * 10));
    const dv = (arr, len) => { let s = 0; for (let i = 0; i < len; i++) s += arr[i] * (len + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
    let d1 = dv(d, 9); const d2 = dv([...d, d1], 10);
    d1 = (d1 + 1) % 10; // invalida de propósito
    const all = [...d, d1, d2].join('');
    return `${all.slice(0, 3)}.${all.slice(3, 6)}.${all.slice(6, 9)}-${all.slice(9)}`;
  }
  const hex = (n, r = R) => Array.from({ length: n }, () => '0123456789ABCDEF'[Math.floor(r() * 16)]).join('');
  const pad = (n) => String(n).padStart(2, '0');
  const fmtDT = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const fmtDTs = (d) => `${fmtDT(d)}:${pad(d.getSeconds())}`;
  const fmtISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  const fmtD = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]+/g, '.');

  const usedIds = new Set([55776, 55202]);
  function newId() { let id; do { id = 40000 + Math.floor(R() * 59999); } while (usedIds.has(id)); usedIds.add(id); return id; }

  function mkCase(id, brand, status, over = {}) {
    const nome = over.nome || `${pick(NOMES)} ${pick(SOBRENOMES)}`;
    const [pn, sn] = nome.split(' ');
    const uf = over.uf || pick(UFS);
    const r = R();
    const pedidoEm = new Date(NOW.getTime() - (status === 'pendente' ? (20 + R() * 4200) : (3000 + R() * 60000)) * 60000);
    const c = {
      id, brand, status, nome,
      cod: 10000 + Math.floor(R() * 89999),
      cpf: cpf(),
      email: `${slug(pn)}.${slug(sn)}${Math.floor(R() * 90 + 10)}@example.com`.replace(/\.\./g, '.'),
      tel: `(${pick(['11', '21', '31', '51', '85', '92', '81', '71', '41', '47'])}) 90000-${String(Math.floor(R() * 10000)).padStart(4, '0')}`,
      uf, valor: Math.round((150 + R() * 2250) * 100) / 100,
      risco: over.risco || (r < .3 ? 'Baixo' : r < .8 ? 'Médio' : 'Alto'),
      pedidoEm,
      pendenteDesde: new Date(pedidoEm.getTime() + (4 + R() * 14) * 60000),
      biometria: R() > .14,
      resultado: null, resultadoEm: null, motivo: null, nota: '', analista: null
    };
    if (status === 'finalizado') {
      const x = R();
      c.resultado = x < .55 ? 'Aprovado' : x < .85 ? 'Reprovado' : 'Fraude';
      c.resultadoEm = new Date(c.pendenteDesde.getTime() + (8 + R() * 70) * 60000);
      c.motivo = pick(MOTIVOS[c.resultado]);
      c.analista = pick(ANALISTAS);
    }
    return c;
  }

  const casos = [];
  // Casos de destaque (equivalentes aos dos wireframes, com dados fictícios)
  casos.push(mkCase(55776, 'a', 'pendente', { nome: 'Marina Albuquerque', uf: 'SP', risco: 'Alto' }));
  casos.push(mkCase(55202, 'a', 'pendente', { nome: 'Rafael Moreira', uf: 'SP', risco: 'Médio' }));
  for (let i = 0; i < 12; i++) casos.push(mkCase(newId(), 'a', 'pendente'));
  for (let i = 0; i < 15; i++) casos.push(mkCase(newId(), 'b', 'pendente'));
  for (let i = 0; i < 44; i++) casos.push(mkCase(newId(), 'a', 'finalizado'));
  for (let i = 0; i < 38; i++) casos.push(mkCase(newId(), 'b', 'finalizado'));
  const byId = Object.fromEntries(casos.map((c) => [c.id, c]));

  /* ---------- detalhe do caso (análise da regra + consultas) ---------- */
  function detail(c) {
    if (c._d) return c._d;
    const r = rng(c.id * 7919 + 13);
    const limite = pick([400, 500, 600, 800, 1000, 1200, 1500], r);
    const pontoCorte = pick([450, 470, 485, 500, 520], r);
    const scoreSerasa = 600 + Math.floor(r() * 300);
    const scoreEmail = 40 + Math.floor(r() * 55);
    const riscoEmail = 1 + Math.floor(r() * 4);
    const riscoLimMax = 1 + Math.floor(r() * 5);
    const falhaBlocklist = c.id === 55776 ? true : r() < .5;
    const cidade = pick(CIDADES[c.uf] || ['—'], r);
    const brl = (n) => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2 });
    const L = {
      limite: ['Definir Limite', 'sOpc1DefineLimite'], block: ['Consultar Blocklist', 'stBlocklist'], input: ['Validar Dados Input', 'stDadosInput'],
      seg: ['Definir Segmento Estratégia e Ponto de Corte', 'sOp1DefinirEstategiaPontoCorte'], email: ['Validar EmailAge', 'sOp1EmailAge']
    };
    const t = (title, tipo, prioridade, loc) => ({ title, tipo, prioridade, local: L[loc][0], localId: L[loc][1] });
    const trace = [
      t('Aprovado', 'APROVAR', 40, 'limite'),
      falhaBlocklist ? t('Não foi possível consultar BLOCKLIST.', 'ALERTAR', 30, 'block') : t('Blocklist consultada: sem ocorrências.', 'INFORMAR', 20, 'block'),
      t(`Valor limite arbitrado de ${brl(limite)}.`, 'ALERTAR', 30, 'limite'),
      t('Canal Origem: online', 'INFORMAR', 20, 'input'),
      t(`UF: ${c.uf}`, 'INFORMAR', 20, 'input'),
      t(`Cidade: ${cidade.toUpperCase()}`, 'INFORMAR', 20, 'input'),
      t('Segmento do Cliente: 4 - Sem restritivo Serasa Demais UF', 'INFORMAR', 20, 'seg'),
      t(`Ponto de corte do score: ${pontoCorte}`, 'INFORMAR', 20, 'seg'),
      t(`Score Serasa: ${scoreSerasa}`, 'INFORMAR', 20, 'seg'),
      t(`Score EmailAge: ${scoreEmail}`, 'INFORMAR', 20, 'email'),
      t('Score Limite Cidade: null', 'INFORMAR', 20, 'email'),
      t(`Risco EmailAge: ${riscoEmail}`, 'INFORMAR', 20, 'email'),
      t(`Risco Limite Maximo: ${riscoLimMax}`, 'INFORMAR', 20, 'email')
    ];
    const emissao = new Date(c.pendenteDesde.getTime() - 61 * 1000);
    const inscricao = new Date(1990 + Math.floor(r() * 20), Math.floor(r() * 12), 1 + Math.floor(r() * 27));
    const hx = (n) => hex(n, r);
    c._d = {
      identificador: hx(40).toLowerCase().replace(/^(..)/, (m) => m.toUpperCase()),
      proposta: String(25000000 + Math.floor(r() * 999999)),
      data: fmtISO(new Date(c.pedidoEm.getTime() + 2000)),
      regra: 'APROVAR',
      trace, falhaBlocklist,
      scores: { serasa: scoreSerasa, segmento: '4 - Sem restritivo Serasa Demais UF', pontoCorte, emailScore: scoreEmail, emailRisco: riscoEmail },
      receita: {
        protocolo: hx(40), dataConsulta: fmtDTs(new Date(emissao.getTime() + 1000)),
        nome: c.nome.toUpperCase(), cpf: c.cpf, situacao: 'REGULAR', inscricao: fmtD(inscricao),
        emissao: fmtDTs(emissao), controle: `${hx(4)}.${hx(4)}.${hx(4)}`, digito: '00'
      }
    };
    return c._d;
  }

  window.MESA_DATA = { casos, byId, detail, BRANDS, MOTIVOS, ANALISTAS, NOW, fmtDT, fmtDTs, fmtD };
})();
