// _pagar.js — CONTAS A PAGAR / DESEMBOLSO da SKAL, apurado do RM (export CONTAS A
// PAGAR 2013–2026, deduplicado por ano, 106.184 títulos). Desembolso = valor BAIXADO
// (o que efetivamente saiu do caixa), não o valor de face. 2026 é PARCIAL (até dez/2026).
// Cruza com o faturamento (_vendas) para a leitura de caixa — com a ressalva de que aqui
// é PAGO e lá é EMITIDO (bases diferentes; não é margem contábil).
'use strict';

var COBERTURA = '2013–2026';

// Desembolso PAGO por ano (R$ mi). 2026 parcial (até dez/2026).
var ANUAL = [
  { ano:2013, v:7.81 },  { ano:2014, v:8.36 },  { ano:2015, v:8.35 },
  { ano:2016, v:6.01 },  { ano:2017, v:7.04 },  { ano:2018, v:8.78 },
  { ano:2019, v:11.13 }, { ano:2020, v:17.29 }, { ano:2021, v:15.62 },
  { ano:2022, v:21.48 }, { ano:2023, v:24.81 }, { ano:2024, v:32.48 },
  { ano:2025, v:35.22 }, { ano:2026, v:29.81 }
];

var PAGO2025 = 35.22;   // R$ mi — último ano completo
var TIT2025  = 12842;
var PAGO2026 = 29.81;   // R$ mi — parcial (até dez/2026)
var TIT2026  = 10997;
var ABERTO2026 = 6.73;  // R$ mi ainda a pagar em 2026 (saldo dos títulos de 2026)

// Faturamento emitido (de _vendas) p/ a leitura de caixa. 2025: 39,06 ; 2026: 36,84.
var FAT2025 = 39.06, FAT2026 = 36.84;

// Maiores fornecedores 2025 (R$ mi pago · % do desembolso). Nomes normalizados.
var TOP2025 = [
  { nome:'Cimento Apodi (CP V)',             v:5.34, pct:15.2 },
  { nome:'Ministério da Fazenda (federais)', v:2.98, pct:8.5 },
  { nome:'F G Inteligência Logística (frete)', v:1.98, pct:5.6 },
  { nome:'Salários e ordenados',             v:1.86, pct:5.3 },
  { nome:'Poli-Gyn (embalagem)',             v:1.83, pct:5.2 },
  { nome:'Sefaz-PI (ICMS)',                  v:1.45, pct:4.1 },
  { nome:'Banco do Brasil (financeiro)',     v:1.29, pct:3.7 },
  { nome:'Franklin Kalume Brígido',          v:1.14, pct:3.2 },
  { nome:'Global Trend Ind. Comércio',       v:1.13, pct:3.2 },
  { nome:'Petróleo São Paulo (óleo)',        v:0.98, pct:2.8 }
];

// Mix por categoria 2025 (% do desembolso pago). Classificado pelo histórico do RM.
var CAT2025 = [
  { cat:'Insumo (cimento, areia, resina, embalagem, aditivo)', pct:30.4 },
  { cat:'Outros / diversos (CAPEX, cartão, serviços, lucros)', pct:29.6 },
  { cat:'Tributos (federais + ICMS)',                          pct:19.3 },
  { cat:'Folha / RH',                                          pct:7.6 },
  { cat:'Combustível (óleo/gás do forno)',                     pct:4.9 },
  { cat:'Financeiro (juros, giro)',                            pct:4.3 },
  { cat:'Adiantamento a fornecedor',                           pct:1.4 },
  { cat:'Manutenção',                                          pct:1.3 }
];

function fmt(v){ return v.toFixed(2).replace('.',','); }

function bloco(){
  var L = [];
  L.push('CONTAS A PAGAR / DESEMBOLSO — SKAL, apurado do RM (' + COBERTURA + ', deduplicado por ano, 106.184 títulos). Desembolso = valor efetivamente pago (baixado). 2026 PARCIAL (até dez).');
  L.push('Desembolso pago por ano (R$ mi): ' + ANUAL.map(function(a){ return a.ano+' '+fmt(a.v); }).join(' → ') + '. Saiu de ~R$ 8 mi/ano (2013–18) para R$ 35,2 mi em 2025 — acompanha o crescimento do faturamento.');
  L.push('2025 (último ano completo): R$ ' + fmt(PAGO2025) + ' mi pagos em ' + TIT2025.toLocaleString('pt-BR') + ' títulos. 2026 (parcial): R$ ' + fmt(PAGO2026) + ' mi pagos + R$ ' + fmt(ABERTO2026) + ' mi ainda a pagar.');
  L.push('CAIXA (entrada emitida × saída paga — BASES DIFERENTES, não é margem contábil): 2025 faturou R$ ' + fmt(FAT2025) + ' mi e pagou R$ ' + fmt(PAGO2025) + ' mi → folga nominal ~R$ ' + fmt(FAT2025-PAGO2025) + ' mi. O desembolso inclui CAPEX, tributos, distribuição de lucros e financiamento — não é só custo de produção. Para a margem real, confrontar recebido×custo por competência.');
  L.push('Maiores fornecedores 2025 (R$ mi): ' + TOP2025.map(function(f){ return f.nome+' '+fmt(f.v)+' ('+f.pct.toFixed(1).replace('.',',')+'%)'; }).join('; ') + '.');
  L.push('CONCENTRAÇÃO: Cimento Apodi é o maior fornecedor isolado (~15% do desembolso, R$ 5,34 mi em 2025) e o cimento CP V é o 2º maior custo do saco — reajuste da Apodi bate direto na margem; negociar volume/prazo e avaliar 2ª fonte. Novo peso em 2025/26: F G Inteligência (frete) ~R$ 2 mi/ano.');
  L.push('Mix por categoria 2025 (% do pago): ' + CAT2025.map(function(c){ return c.cat+' '+c.pct.toFixed(1).replace('.',',')+'%'; }).join('; ') + '. Insumo + tributos já passam de 49% do desembolso.');
  return L.join('\n');
}

module.exports = { COBERTURA:COBERTURA, ANUAL:ANUAL, PAGO2025:PAGO2025, TIT2025:TIT2025,
  PAGO2026:PAGO2026, TIT2026:TIT2026, ABERTO2026:ABERTO2026, FAT2025:FAT2025, FAT2026:FAT2026,
  TOP2025:TOP2025, CAT2025:CAT2025, bloco:bloco };
