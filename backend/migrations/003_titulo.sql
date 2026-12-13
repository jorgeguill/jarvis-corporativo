-- R.A.D.A.R. — Migração 003 · TÍTULOS (contas a receber nível documento)
-- Carrega a lista COMPLETA do TOTVS RM (CONTAS_A_RECEBER, ~195,7 mil títulos) para
-- o app fazer as TRATATIVAS em tempo real (unificar filiais por raiz de CNPJ,
-- sugerir grupo econômico, detectar falhas: adiantamento mal-lançado, baixa não
-- lançada/já pago, NG×NFe, cadastro repetido). Postgres puro (Neon). Idempotente.
--
-- CARGA (roda no navegador do Jorge — o sandbox não escreve no Neon):
--   1) rode este arquivo (cria as tabelas).
--   2) TRUNCATE titulo;                      -- snapshot completo, recarrega limpo
--   3) \copy titulo(doc,raiz,nome,doc_classe,tipo_raw,num_doc,emissao,vencimento,
--        valor_original,valor_baixado,saldo,status_rm,situacao_cob,natureza,
--        representante,historico) FROM 'titulos.csv' CSV HEADER
--      (psql conectado à DATABASE_URL do Neon). empresa_codigo e data_base usam default.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS titulo (
  id             bigserial PRIMARY KEY,
  empresa_codigo text NOT NULL DEFAULT 'SKAL',
  data_base      date NOT NULL DEFAULT DATE '2026-12-12',  -- data-base do retrato RM
  doc            text,            -- CNPJ/CPF só dígitos
  raiz           text,            -- raiz do CNPJ (8 díg) = mesma empresa/FILIAIS; CPF inteiro = pessoa
  nome           text,
  doc_classe     text,            -- 'NG' | 'NFE' | 'OUTRO' (sequências de numeração DISTINTAS)
  tipo_raw       text,            -- Tipo de Documento cru do RM (85=adiantamento, etc.)
  num_doc        text,
  emissao        date,
  vencimento     date,
  valor_original numeric NOT NULL DEFAULT 0,
  valor_baixado  numeric NOT NULL DEFAULT 0,
  saldo          numeric NOT NULL DEFAULT 0,
  status_rm      int,             -- 3=baixado 40=vencido aberto 56=a vencer 29=vence hoje 15=parcial 18=cancelado 10/14=rec. anos ant.
  situacao_cob   text,            -- 'Vencido' (RM marca cobrança ativa) etc.
  natureza       text,            -- CLIENTE|ADIANTAMENTO|INTRAGRUPO|PERMUTA|ACORDO|RUIDO_BAIXA
  representante  text,
  historico      text,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_titulo_raiz    ON titulo (empresa_codigo, raiz);
CREATE INDEX IF NOT EXISTS idx_titulo_status  ON titulo (empresa_codigo, status_rm);
CREATE INDEX IF NOT EXISTS idx_titulo_venc    ON titulo (empresa_codigo, vencimento);
CREATE INDEX IF NOT EXISTS idx_titulo_nat     ON titulo (empresa_codigo, natureza);
CREATE INDEX IF NOT EXISTS idx_titulo_cob     ON titulo (empresa_codigo, situacao_cob);

-- Override de GRUPO ECONÔMICO: quando o mesmo cliente tem CNPJs de raízes diferentes
-- (SPEs/coligadas, ex. Rivello) a diretoria CONFIRMA aqui que cobram juntos. O app
-- usa COALESCE(grupo_override, raiz) para unificar. Filiais (mesma raiz) já unificam
-- sozinhas e NÃO precisam de linha aqui.
CREATE TABLE IF NOT EXISTS cliente_grupo (
  id             bigserial PRIMARY KEY,
  empresa_codigo text NOT NULL DEFAULT 'SKAL',
  raiz           text NOT NULL,            -- raiz (ou CPF) que pertence ao grupo
  grupo          text NOT NULL,            -- rótulo do grupo econômico (ex.: 'RIVELLO')
  nota           text,
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (empresa_codigo, raiz)
);
