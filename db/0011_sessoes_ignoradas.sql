-- Datas de sessões de horário apagadas à mão: o gerador automático não as volta a criar.
CREATE TABLE sessoes_ignoradas (
  modelo_sessao_id integer NOT NULL REFERENCES modelos_sessao(id) ON DELETE CASCADE,
  data date NOT NULL,
  PRIMARY KEY (modelo_sessao_id, data)
);
