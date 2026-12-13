// GET /api/cobranca — TRATATIVAS DE COBRANÇA EM TEMPO REAL sobre a tabela `titulo`
// (lista completa do RM carregada no Neon). O APP é que faz o trabalho:
//   · unifica FILIAIS por raiz de CNPJ (automático) e GRUPO ECONÔMICO por override;
//   · detecta FALHAS (adiantamento mal-lançado como receber, baixa não lançada/já
//     pago, NG×NFe, cadastro repetido na mesma raiz);
//   · monta o aging/régua do acionável.
// Autenticado (authOk) — dado sensível. Sem banco/sem tabela: cai no módulo literal
// _cobranca.js e marca a fonte. NUNCA derruba o painel.
'use strict';
var auth = require('./_auth');
var lit  = require('./_cobranca');

var EMP = 'SKAL';

async function q(neon, sql, params){ return await neon.neonQuery(sql, params||[]); }
function n(x){ var v=Number(x); return isFinite(v)?v:0; }

async function tratativas(neon){
  // 1) posição em aberto por status × natureza
  var pos = await q(neon,
    "SELECT status_rm, natureza, count(*)::int n, round(sum(saldo)::numeric,2) s "+
    "FROM titulo WHERE empresa_codigo=$1 AND status_rm IN (40,56,29,15) AND saldo>0.005 "+
    "GROUP BY status_rm, natureza", [EMP]);

  // 2) ACIONÁVEL (vencido, cliente, RM marca 'Vencido') unificado por GRUPO (override) / RAIZ
  var grupos = await q(neon,
    "WITH f AS ("+
    "  SELECT t.*, COALESCE(g.grupo, t.raiz) grupo_key "+
    "  FROM titulo t LEFT JOIN cliente_grupo g "+
    "    ON g.empresa_codigo=t.empresa_codigo AND g.raiz=t.raiz "+
    "  WHERE t.empresa_codigo=$1 AND t.status_rm=40 AND t.natureza='CLIENTE' "+
    "    AND t.situacao_cob='Vencido' AND t.saldo>0.005) "+
    "SELECT grupo_key, max(nome) nome, count(*)::int tit, "+
    "       count(DISTINCT doc)::int ndoc, count(DISTINCT raiz)::int nraiz, "+
    "       round(sum(saldo)::numeric,2) saldo, "+
    "       string_agg(DISTINCT doc, ';') docs, "+
    "       min(vencimento)::text venc_antigo, max(vencimento)::text venc_novo "+
    "FROM f GROUP BY grupo_key ORDER BY saldo DESC", [EMP]);

  // 3) aging/régua do acionável (faixas por dias de atraso vs data_base)
  var aging = await q(neon,
    "SELECT CASE "+
    "  WHEN (data_base - vencimento) <= 30  THEN '0-30' "+
    "  WHEN (data_base - vencimento) <= 60  THEN '31-60' "+
    "  WHEN (data_base - vencimento) <= 90  THEN '61-90' "+
    "  WHEN (data_base - vencimento) <= 180 THEN '91-180' "+
    "  WHEN (data_base - vencimento) <= 365 THEN '181-365' "+
    "  ELSE '+365' END faixa, count(*)::int n, round(sum(saldo)::numeric,2) s "+
    "FROM titulo WHERE empresa_codigo=$1 AND status_rm=40 AND natureza='CLIENTE' "+
    "  AND situacao_cob='Vencido' AND saldo>0.005 AND vencimento IS NOT NULL "+
    "GROUP BY faixa", [EMP]);

  // 4) FALHAS detectadas pelo app
  var falhas = await q(neon,
    "SELECT "+
    " (SELECT round(sum(saldo)::numeric,2) FROM titulo WHERE empresa_codigo=$1 AND status_rm=40 AND natureza='ADIANTAMENTO') adiant_val,"+
    " (SELECT count(*)::int        FROM titulo WHERE empresa_codigo=$1 AND status_rm=40 AND natureza='ADIANTAMENTO') adiant_n,"+
    " (SELECT round(sum(saldo)::numeric,2) FROM titulo WHERE empresa_codigo=$1 AND status_rm IN (40,56) AND natureza='RUIDO_BAIXA') ruido_val,"+
    " (SELECT count(*)::int        FROM titulo WHERE empresa_codigo=$1 AND status_rm IN (40,56) AND natureza='RUIDO_BAIXA') ruido_n,"+
    " (SELECT round(sum(saldo)::numeric,2) FROM titulo WHERE empresa_codigo=$1 AND status_rm=40 AND natureza='PERMUTA') perm_val,"+
    " (SELECT round(sum(saldo)::numeric,2) FROM titulo WHERE empresa_codigo=$1 AND status_rm=40 AND natureza='INTRAGRUPO') intra_val,"+
    " (SELECT round(sum(saldo)::numeric,2) FROM titulo WHERE empresa_codigo=$1 AND status_rm IN (40,56) AND doc_classe='NG') ng_val,"+
    " (SELECT count(*)::int        FROM titulo WHERE empresa_codigo=$1 AND status_rm IN (40,56) AND doc_classe='NG') ng_n", [EMP]);

  // 5) FILIAIS (mesma raiz, >1 CNPJ) com acionável — unificação certa
  var filiais = await q(neon,
    "WITH f AS (SELECT raiz, doc, saldo, nome FROM titulo "+
    "  WHERE empresa_codigo=$1 AND status_rm=40 AND natureza='CLIENTE' AND situacao_cob='Vencido' AND saldo>0.005 AND length(raiz)=8) "+
    "SELECT raiz, max(nome) nome, count(DISTINCT doc)::int ndoc, round(sum(saldo)::numeric,2) saldo, string_agg(DISTINCT doc,';') docs "+
    "FROM f GROUP BY raiz HAVING count(DISTINCT doc)>1 ORDER BY saldo DESC", [EMP]);

  var acionavel = grupos.reduce(function(a,g){ return a+n(g.saldo); }, 0);
  return { fonte:'neon', data_base:'2026-12-12',
    acionavel_total: Math.round(acionavel*100)/100,
    grupos: grupos.slice(0,30), aging: aging, posicao: pos, falhas: falhas[0]||{}, filiais: filiais };
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type, x-radar-auth');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  if (!auth.authOk(req)) { res.statusCode = 401; return res.end(JSON.stringify({ ok:false, auth:true, erro:'Faça login.' })); }
  try {
    if (!process.env.DATABASE_URL) throw new Error('NO_DB');
    var neon = require('./_neon');
    // tabela existe e tem linhas?
    var chk = await q(neon, "SELECT count(*)::int c FROM titulo WHERE empresa_codigo=$1", [EMP]);
    if (!chk || !chk[0] || n(chk[0].c) === 0) throw new Error('VAZIO');
    var out = await tratativas(neon);
    out.ok = true; out.titulos = n(chk[0].c);
    res.statusCode = 200; return res.end(JSON.stringify(out));
  } catch (e) {
    // fallback: módulo literal (snapshot), marcado
    res.statusCode = 200;
    return res.end(JSON.stringify({ ok:true, fonte:'literal',
      motivo: String(e && e.message || e).slice(0,60),
      bloco: lit.bloco(), hoje: lit.HOJE }));
  }
};
