// _cobranca.js — COBRANÇA DA SKAL apurada do RM em 12/12/2026 (195.704 títulos
// reprocessados linha a linha). Fonte: export CONTAS A RECEBER 2000–2027 (TOTVS RM),
// classificado por natureza e marcação de status do próprio RM (40=vencido, 56=a vencer).
// Sem banco externo — estes literais É que alimentam o card e a cadeira de Cobrança.
'use strict';

var APUR = '12/12/2026';

// INADIMPLÊNCIA DE CLIENTE (status 40 = vencido em aberto) — total e aging.
// 4 faixas reconciliam com o total.
var HOJE = {
  data: APUR,
  total: 1910000,      // cliente vencido em aberto
  f0_30: 285500,
  f31_60: 103200,
  f61_90: 43900,
  f90: 1477400         // +90 (77%) — dívida antiga, não gira com régua
};
// Série (só o retrato atual; não há histórico diário no export).
var HIST = [ HOJE ];
var ANT = null;

// ACIONÁVEL agora (cliente, vencido, status 40) = R$ 636,0 mil / 317 tít / 128 clientes.
var ACIONAVEL = 636000;
var ACIONAVEL_TIT = 317;
var ACIONAVEL_CLI = 128;
var AGING_ACIONAVEL = [        // a régua de fato
  { faixa:'0-30',    s:285500, n:92 },
  { faixa:'31-60',   s:103200, n:62 },
  { faixa:'61-90',   s:43900,  n:26 },
  { faixa:'91-180',  s:66500,  n:57 },
  { faixa:'181-365', s:136900, n:80 }
];

// FALHAS / SANEAMENTO detectados no vencido em aberto (status 40) e no resíduo.
var FALHAS = {
  adiantamento: 1640000,   // adiantamento a fornecedor lançado como "a receber" — estornar
  permuta:      819200,    // permuta (contábil, não cobrança)
  acordo:       366800,    // em acordo
  intragrupo:   302500,    // encontro de contas
  ruido_baixa:  163000,    // baixa não lançada (status 40)
  residuo_morto: 20790000  // título velho vencido NUNCA baixado (status != 40/56) — sanear
};

// A VENCER (cliente, status 56).
var AVENCER = 3460000;
var AVENCER_TIT = 1370;

// MAIORES ACIONÁVEIS por raiz de CNPJ (12/12) — vencido.
var TOP = [
  { cliente:'Engecopi Comércio de Materiais de Construção Ltda', vencido:106300 },
  { cliente:'SPE HCXXI Unique Humberto Parentes Ltda',           vencido:35000 },
  { cliente:'MRV Engenharia e Participações S/A',                vencido:32300 },
  { cliente:'Rivello 03 Cidade Reserva Ltda',                    vencido:26100 },
  { cliente:'A C Construções',                                   vencido:22400 },
  { cliente:'GM Construções Ltda. ME',                          vencido:17900 },
  { cliente:'M. do S. da C. Sousa - EPP',                        vencido:16400 },
  { cliente:'SPE Rivello 10 Paradise Ltda',                      vencido:14100 },
  { cliente:'Larissa Silva de Oliveira',                         vencido:13300 },
  { cliente:'Edilson Emérson Sousa Marinho',                     vencido:13200 },
  { cliente:'E F M Moreira de Sousa Eireli',                     vencido:12700 },
  { cliente:'A de Oliveira Silva Ltda',                          vencido:12100 }
];

// 3 casos de alto impacto a tratar à parte (não régua comum).
var CASOS = [
  { cliente:'Engecopi (5 filiais, raiz 07.483.654)', total:106300, nota:'maior acionável; unificar as filiais na mesma cobrança destacando os CNPJs' },
  { cliente:'Grupo Rivello (SPEs 03/10/…)',           total:40200,  nota:'várias SPEs; o grupo também pede NOVA permuta — permuta não é caixa, requer aval da diretoria' },
  { cliente:'MRV (3 filiais, raiz 08.343.492)',       total:32300,  nota:'construtora nacional; cobrança corporativa unificada por grupo' }
];

var CORTE_CART = APUR;
var OPERACIONAL_RELATORIO = 636000;  // = acionável

function mil(n){
  var s = n<0 ? '-' : ''; n = Math.abs(n);
  if (n >= 1000000) return s+'R$ ' + (Math.round(n/10000)/100).toLocaleString('pt-BR') + ' mi';
  return s+'R$ ' + (Math.round(n/100)/10).toLocaleString('pt-BR') + 'k';
}

var NOTAS = [
  'Acionável agora = R$ 636,0 mil (317 títulos, 128 clientes); o +90 de R$ 1,48 mi é acordo/permuta/jurídico, não régua.',
  'SANEAR (infla a carteira, não é dívida viva): adiantamento a fornecedor lançado como receber '+mil(FALHAS.adiantamento)+' (estornar); permuta '+mil(FALHAS.permuta)+'; intragrupo '+mil(FALHAS.intragrupo)+'; e R$ 20,79 mi de título velho nunca baixado (baixa não lançada).',
  'Unificar FILIAIS por raiz de CNPJ (Engecopi, MRV, Rivello) — mesma cobrança, destacando cada CNPJ.'
];

function bloco(){
  var L = [];
  L.push('COBRANÇA — SKAL, apurado do RM em '+HOJE.data+' (195.704 títulos reprocessados):');
  L.push('Inadimplência de CLIENTE (vencida em aberto): '+mil(HOJE.total)+'. Por idade: 0–30 '+mil(HOJE.f0_30)+'; 31–60 '+mil(HOJE.f31_60)+'; 61–90 '+mil(HOJE.f61_90)+'; +90 '+mil(HOJE.f90)+' (77% — dívida antiga).');
  L.push('ACIONÁVEL agora (a régua) = '+mil(ACIONAVEL)+', '+ACIONAVEL_TIT+' títulos, '+ACIONAVEL_CLI+' clientes. Faixas: ' +
    AGING_ACIONAVEL.map(function(a){ return a.faixa+' '+mil(a.s)+' ('+a.n+')'; }).join('; ') + '.');
  L.push('A VENCER (cliente): '+mil(AVENCER)+' em '+AVENCER_TIT+' títulos.');
  L.push('MAIORES ACIONÁVEIS (por raiz de CNPJ): ' + TOP.slice(0,8).map(function(c){ return c.cliente+' '+mil(c.vencido); }).join('; ') + '.');
  L.push('FALHAS A SANEAR (não é cobrança de cliente): adiantamento '+mil(FALHAS.adiantamento)+' (estornar); permuta '+mil(FALHAS.permuta)+'; acordo '+mil(FALHAS.acordo)+'; intragrupo '+mil(FALHAS.intragrupo)+'; baixa não lançada '+mil(FALHAS.ruido_baixa)+'; resíduo morto (título velho nunca baixado) '+mil(FALHAS.residuo_morto)+'.');
  L.push('RECONCILIAÇÃO: ' + NOTAS.join(' '));
  return L.join('\n');
}

module.exports = { HIST:HIST, HOJE:HOJE, ANT:ANT, CASOS:CASOS, TOP:TOP, NOTAS:NOTAS,
  ACIONAVEL:ACIONAVEL, ACIONAVEL_TIT:ACIONAVEL_TIT, ACIONAVEL_CLI:ACIONAVEL_CLI,
  AGING_ACIONAVEL:AGING_ACIONAVEL, FALHAS:FALHAS, AVENCER:AVENCER, AVENCER_TIT:AVENCER_TIT,
  OPERACIONAL_RELATORIO:OPERACIONAL_RELATORIO, CORTE_CART:CORTE_CART, APUR:APUR, bloco:bloco };
