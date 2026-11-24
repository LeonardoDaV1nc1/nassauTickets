-- =====================================================================
-- Sistema nassauTickets - Laboratório de Análises Clínicas
-- DDL para MySQL 8.0 (Compatibilidade com UTF-8 MB4 e InnoDB)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS nassautickets_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE nassautickets_db;

-- 1. Tabela de Usuários / Agentes Atendentes (AA)
CREATE TABLE IF NOT EXISTS tb_usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  login VARCHAR(50) NOT NULL UNIQUE,
  senha_hash VARCHAR(255) NOT NULL,
  nome VARCHAR(100) NOT NULL,
  papel ENUM('ATENDENTE', 'GESTOR') NOT NULL DEFAULT 'ATENDENTE',
  guiche_padrao INT NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Tabela de Guichês
CREATE TABLE IF NOT EXISTS tb_guiches (
  numero INT PRIMARY KEY,
  nome VARCHAR(50) NOT NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

-- 3. Tabela de Senhas
CREATE TABLE IF NOT EXISTS tb_senhas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  numero VARCHAR(20) NOT NULL UNIQUE, -- Formato: YYMMDD-PPSQ (ex: 261124-SP001)
  data_referencia DATE NOT NULL,      -- Para controle do reinício diário da sequência SQ
  tipo ENUM('SP', 'SE', 'SG') NOT NULL,
  sequencial INT NOT NULL,            -- Sequência numérica diária (SQ)
  status ENUM(
    'EMITIDA',
    'AGUARDANDO',
    'CHAMADA',
    'CHAMADA_NOVAMENTE',
    'EM_ATENDIMENTO',
    'ATENDIDA',
    'NAO_COMPARECEU',
    'DESCARTADA'
  ) NOT NULL DEFAULT 'EMITIDA',
  qtd_chamadas INT NOT NULL DEFAULT 0,
  
  -- Timestamps do ciclo de vida
  data_hora_emissao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  data_hora_chamada1 TIMESTAMP NULL,
  data_hora_chamada2 TIMESTAMP NULL,
  data_hora_inicio_atendimento TIMESTAMP NULL,
  data_hora_fim_atendimento TIMESTAMP NULL,

  -- Vínculos de atendimento
  guiche INT NULL,
  atendente_id INT NULL,
  
  -- Métricas calculadas (em segundos para precisão)
  tempo_espera_segundos INT NULL,
  tempo_atendimento_segundos INT NULL,
  
  INDEX idx_data_tipo (data_referencia, tipo),
  INDEX idx_status (status),
  INDEX idx_data_hora_emissao (data_hora_emissao),
  CONSTRAINT fk_senha_guiche FOREIGN KEY (guiche) REFERENCES tb_guiches(numero) ON DELETE SET NULL,
  CONSTRAINT fk_senha_atendente FOREIGN KEY (atendente_id) REFERENCES tb_usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 4. Tabela de Auditoria de Atendimentos
CREATE TABLE IF NOT EXISTS tb_auditoria_atendimentos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  senha_id INT NOT NULL,
  numero_senha VARCHAR(20) NOT NULL,
  tipo_senha ENUM('SP', 'SE', 'SG') NOT NULL,
  atendente_id INT NULL,
  atendente_nome VARCHAR(100) NULL,
  guiche INT NULL,
  horario_emissao TIMESTAMP NOT NULL,
  horario_chamada1 TIMESTAMP NULL,
  horario_chamada2 TIMESTAMP NULL,
  horario_inicio TIMESTAMP NULL,
  horario_fim TIMESTAMP NULL,
  status_final ENUM('ATENDIDA', 'NAO_COMPARECEU', 'DESCARTADA') NOT NULL,
  duracao_espera_segundos INT NULL,
  duracao_atendimento_segundos INT NULL,
  registrado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_senha FOREIGN KEY (senha_id) REFERENCES tb_senhas(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Carga inicial de Guichês
INSERT INTO tb_guiches (numero, nome, ativo) VALUES
  (1, 'Guichê 01 - Coleta e Triagem', TRUE),
  (2, 'Guichê 02 - Coleta e Triagem', TRUE),
  (3, 'Guichê 03 - Retirada e Cadastro', TRUE),
  (4, 'Guichê 04 - Atendimento Geral', TRUE)
ON DUPLICATE KEY UPDATE nome = VALUES(nome);

-- Carga inicial de Usuários (AA e AA Gestor)
-- Senhas padrão: "123456" (para avaliação e testes rápidos)
INSERT INTO tb_usuarios (login, senha_hash, nome, papel, guiche_padrao) VALUES
  ('atendente1', '123456', 'Ana Paula Silva (AA)', 'ATENDENTE', 1),
  ('atendente2', '123456', 'Carlos Eduardo Lima (AA)', 'ATENDENTE', 2),
  ('atendente3', '123456', 'Mariana Souza (AA)', 'ATENDENTE', 3),
  ('gestor', 'admin123', 'Dra. Beatriz Santos (AA Gestor)', 'GESTOR', 4)
ON DUPLICATE KEY UPDATE nome = VALUES(nome);
