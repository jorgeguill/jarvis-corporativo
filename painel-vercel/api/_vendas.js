// _vendas.js — VENDAS / FATURAMENTO da SKAL, apurado do RM em 12/12/2026
// (195.704 títulos do export CONTAS A RECEBER 2000–2027). Faturamento = venda,
// valor de face EMITIDO (valor_original), EXCLUINDO adiantamento a fornecedor
// (que não é venda). NG e NFe são sequências SEPARADAS — nunca somar/dedup cruzado.
'use strict';

var APUR = '12/12/2026';

// Faturamento bruto emitido por ANO (R$ mi). 2026 parcial (até 12/12).
var ANUAL = [
  { ano:2019, v:11.66 }, { ano:2020, v:12.64 }, { ano:2021, v:17.58 },
  { ano:2022, v:22.24 }, { ano:2023, v:27.24 }, { ano:2024, v:35.70 },
  { ano:2025, v:39.06 }, { ano:2026, v:36.84 }
];

// 2026 por mês (R$ mi). Dez parcial.
var MES2026 = [
  { m:'Jan', v:3.25 }, { m:'Fev', v:2.73 }, { m:'Mar', v:3.79 }, { m:'Abr', v:2.77 },
  { m:'Mai', v:2.81 }, { m:'Jun', v:3.84 }, { m:'Jul', v:3.57 }, { m:'Ago', v:3.41 },
  { m:'Set', v:2.99 }, { m:'Out', v:3.23 }, { m:'Nov', v:3.20 }, { m:'Dez', v:1.25 }
];
var FAT2026 = 36.84;      // R$ mi (parcial)
var TIT2026 = 16300;      // nº de títulos faturados
var TICKET  = 2300;       // ticket médio (R$)

// Curva ABC — top clientes 2026 (R$ mil). MRV aparecia em 2 cadastros (grafia) → unificado.
var TOPCLI = [
  { nome:'Engecopi Comércio de Materiais de Construção', v:1950, pct:5.3 },
  { nome:'C. C. de Vasconcelos - EPP',                   v:1060, pct:2.9 },
  { nome:'LB Comércio de Material de Construção',         v:1010, pct:2.7 },
  { nome:'Banco do Nordeste do Brasil SA',               v:602,  pct:1.6 },
  { nome:'Piauí Materiais de Construções',               v:493,  pct:1.3 },
  { nome:'Construtora e Imobiliária Triunfo',            v:469,  pct:1.3 },
  { nome:'ENGIPEC - Comércio',                           v:466,  pct:1.3 },
  { nome:'Kildary Araújo de Carvalho',                   v:458,  pct:1.2 },
  { nome:'MRV Engenharia (2 cadastros → unificar)',       v:807,  pct:2.2 },
  { nome:'GM Construções',                               v:360,  pct:1.0 }
];

// Por representante 2026 (R$ mi + % do faturamento).
var REP2026 = [
  { nome:'P E dos Santos & Cia',      v:9.05, pct:24.6 },
  { nome:'Klesio Kennedy',            v:4.53, pct:12.3 },
  { nome:'SKAL (venda direta)',       v:4.08, pct:11.1 },
  { nome:'Juvêncio Representações',   v:3.71, pct:10.1 },
  { nome:'Francisco José de Sousa',   v:3.62, pct:9.8 },
  { nome:'(sem representante)',       v:2.70, pct:7.3 },
  { nome:'Coopercon PI',             v:2.32, pct:6.3 }
];

// NG × NFe × OUTRO 2026 — SEQUÊNCIAS SEPARADAS.
var CLASSE = [
  { cl:'NFe',   n:14745, v:33.20 },   // R$ mi — fiscal (o grosso)
  { cl:'OUTRO', n:878,   v:2.74 },    // adiantamentos de cliente, outros
  { cl:'NG',    n:677,   v:0.898 }    // nota gerencial — sequência própria
];

function bloco(){
  var L = [];
  L.push('VENDAS / FATURAMENTO — SKAL, apurado do RM em '+APUR+' (valor emitido, ex-adiantamento):');
  L.push('Faturamento por ano (R$ mi): ' + ANUAL.map(function(a){ return a.ano+' '+a.v.toFixed(2).replace('.',','); }).join(' → ') + ' (2026 parcial até 12/12).');
  L.push('2026: R$ '+FAT2026.toFixed(2).replace('.',',')+' mi em '+TIT2026.toLocaleString('pt-BR')+' títulos; ticket médio ~R$ 2,3 mil. Mês a mês (R$ mi): ' + MES2026.map(function(x){ return x.m+' '+x.v.toFixed(2).replace('.',','); }).join('; ') + '. Roda ~R$ 3,3 mi/mês — não desacelerou.');
  L.push('Curva ABC (top clientes 2026, R$ mil): ' + TOPCLI.map(function(c){ return c.nome+' '+c.v; }).join('; ') + '. Carteira PULVERIZADA — o top 10 é só ~22% do faturamento (baixa dependência de cliente único; MRV tinha 2 cadastros por grafia → unificar).');
  L.push('Por representante 2026 (% do faturamento): ' + REP2026.map(function(r){ return r.nome+' '+r.pct.toFixed(1).replace('.',',')+'%'; }).join('; ') + '. P E dos Santos concentra 1/4 das vendas.');
  L.push('NG × NFe (SEQUÊNCIAS SEPARADAS, nunca casar número cruzado): NFe '+CLASSE[0].n.toLocaleString('pt-BR')+' docs R$ '+CLASSE[0].v.toFixed(2).replace('.',',')+' mi; NG '+CLASSE[2].n+' docs R$ 898 mil; Outros '+CLASSE[1].n+' docs R$ '+CLASSE[1].v.toFixed(2).replace('.',',')+' mi.');
  return L.join('\n');
}

module.exports = { APUR:APUR, ANUAL:ANUAL, MES2026:MES2026, FAT2026:FAT2026,
  TIT2026:TIT2026, TICKET:TICKET, TOPCLI:TOPCLI, REP2026:REP2026, CLASSE:CLASSE, bloco:bloco };
