/* AEGIS — dados de demonstração. 100% fictícios.
   Unidades de negócio anonimizadas (Brand A/B/C). Nenhum dado real de cliente. */
(function () {
  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  const rand = rng(20261209);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];

  const UNIDADES = ['Brand A', 'Brand B', 'Brand C'];
  const FUNCOES = ['Originação', 'Consulta', 'Majoração'];

  const BASES = {
    'Originação': ['ValidaIdentidade', 'AnaliseCadastroInicial', 'DefineLimiteInicial', 'AvaliaRendaDeclarada', 'ChecagemListaRestritiva', 'ClassificaSegmentoCliente'],
    'Consulta': ['ConsultaBureauCredito', 'ConsultaSituacaoCadastral', 'ConsultaScoreExterno', 'ConsultaEmailAge', 'ConsultaListaSancoes', 'ConsultaHistoricoPagamento'],
    'Majoração': ['MajoraLimiteRecorrente', 'AvaliaElegibilidadeMajoracao', 'RevisaLimiteAtivo', 'CalculaPontoDeCorte', 'ValidaComportamentoPagamento']
  };
  const VARIANTES = ['', '', 'Pf', 'Pj', 'Online', 'Loja'];

  // Peso: mais Originação/Consulta que Majoração, como numa base realista
  const pesos = ['Originação', 'Originação', 'Consulta', 'Consulta', 'Consulta', 'Majoração'];

  const regras = [];
  const usados = new Set();
  let n = 0;
  while (regras.length < 486 && n++ < 5000) {
    const funcao = pick(pesos);
    const base = pick(BASES[funcao]);
    const nome = base + pick(VARIANTES);
    const un = pick(UNIDADES);
    const chave = nome + un;
    if (usados.has(chave)) continue;
    usados.add(chave);
    const id = 'RG-' + String(100000 + Math.floor(rand() * 899999));
    regras.push({ id, nome, funcao, un, identificador: nome + 'Idt' });
  }
  // IDs únicos
  const ids = new Set();
  regras.forEach((r) => { while (ids.has(r.id)) r.id = 'RG-' + String(100000 + Math.floor(rand() * 899999)); ids.add(r.id); });

  window.AEGIS_DATA = { regras, UNIDADES, FUNCOES };
})();
