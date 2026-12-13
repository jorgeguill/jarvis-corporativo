// GET /api/cobranca — COBRANÇA DA SKAL no painel, SEM banco externo.
// Lê os números REAIS que vivem no próprio código (_cobranca.js): o retrato
// ACOMPCOB mais recente (total + aging) e a carteira por cliente (o "quem").
// Público, igual /api/data (o painel é por link secreto e já mostra nomes/dívidas).
// NUNCA depende de Neon/Postgres — se um dia quiser base ao vivo, é outra história.
'use strict';
var lit = require('./_cobranca');

function num(x){ var v=Number(x); return isFinite(v)?v:0; }

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type, x-radar-auth');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  try {
    var H = lit.HOJE;
    var aging = [
      { faixa:'0-30',  s:num(H.f0_30) },
      { faixa:'31-60', s:num(H.f31_60) },
      { faixa:'61-90', s:num(H.f61_90) },
      { faixa:'+90',   s:num(H.f90) }
    ];
    // Maiores devedores com VALOR VENCIDO (o acionável de verdade), top 10.
    var maiores = (lit.TOP || [])
      .filter(function(c){ return num(c.vencido) > 0.005; })
      .sort(function(a,b){ return num(b.vencido) - num(a.vencido); })
      .slice(0, 10)
      .map(function(c){
        var ab = num(c.aberto);
        return { nome:c.cliente, saldo:num(c.vencido), aberto:ab, docs:c.docs,
          pv: ab>0 ? Math.round(num(c.vencido)/ab*100) : 0 };
      });
    var vencidoTop = maiores.reduce(function(a,c){ return a + num(c.saldo); }, 0);
    var payload = {
      ok: true,
      fonte: 'rm',                  // apurado do RM (literais computados), sem banco externo
      data: H.data,                 // data da apuração
      cart: lit.CORTE_CART,
      total: num(H.total),          // inadimplência de cliente (vencido em aberto)
      aging: aging,
      acionavel: num(lit.ACIONAVEL),
      acionavel_tit: num(lit.ACIONAVEL_TIT),
      acionavel_cli: num(lit.ACIONAVEL_CLI),
      avencer: num(lit.AVENCER),
      avencer_tit: num(lit.AVENCER_TIT),
      falhas: lit.FALHAS || {},
      maiores: maiores,
      vencido_top: Math.round(vencidoTop*100)/100,
      casos: (lit.CASOS || []).map(function(c){ return { cliente:c.cliente, total:num(c.total), nota:c.nota }; }),
      operacional: num(lit.OPERACIONAL_RELATORIO),
      notas: lit.NOTAS || [],
      bloco: lit.bloco()            // texto para o drawer/IA
    };
    res.statusCode = 200;
    return res.end(JSON.stringify(payload));
  } catch (e) {
    res.statusCode = 200;
    return res.end(JSON.stringify({ ok:false, erro:String(e && e.message || e).slice(0,80) }));
  }
};
