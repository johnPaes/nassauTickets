-- =============================================================
-- nassauTickets - Script do banco de dados (MySQL 8.0)
-- O backend executa este script automaticamente ao iniciar
-- (CREATE ... IF NOT EXISTS), mas ele tambem pode ser rodado
-- manualmente:  mysql -u root -p -e "CREATE DATABASE nassaudb"  &&  mysql -u root -p nassaudb < backend/src/database/schema.sql
-- =============================================================

CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  login VARCHAR(40) NOT NULL UNIQUE,
  senha_hash VARCHAR(255) NOT NULL,
  perfil VARCHAR(20) NOT NULL DEFAULT 'ATENDENTE',
  ativo TINYINT(1) NOT NULL DEFAULT 1,
  criado_em DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS guiches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  numero INT NOT NULL UNIQUE,
  descricao VARCHAR(60) NULL,
  ativo TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sequencias (
  data_ref DATE NOT NULL,
  tipo CHAR(2) NOT NULL,
  ultimo INT NOT NULL DEFAULT 0,
  PRIMARY KEY (data_ref, tipo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS senhas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  numero VARCHAR(12) NOT NULL UNIQUE,
  tipo CHAR(2) NOT NULL,
  sequencia INT NOT NULL,
  data_ref DATE NOT NULL,
  estado VARCHAR(20) NOT NULL,
  emitida_em DATETIME NOT NULL,
  chamada1_em DATETIME NULL,
  chamada2_em DATETIME NULL,
  inicio_em DATETIME NULL,
  fim_em DATETIME NULL,
  guiche INT NULL,
  atendente_id INT NULL,
  motivo_encerramento VARCHAR(40) NULL,
  simulada TINYINT(1) NOT NULL DEFAULT 0,
  INDEX idx_senhas_fila (data_ref, estado, tipo, id),
  INDEX idx_senhas_guiche (guiche, estado),
  CONSTRAINT fk_senhas_usuario FOREIGN KEY (atendente_id) REFERENCES usuarios (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS chamadas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  senha_id INT NOT NULL,
  numero VARCHAR(12) NOT NULL,
  tipo CHAR(2) NOT NULL,
  guiche INT NOT NULL,
  ultima_chamada TINYINT(1) NOT NULL DEFAULT 0,
  chamada_em DATETIME NOT NULL,
  INDEX idx_chamadas_data (chamada_em),
  CONSTRAINT fk_chamadas_senha FOREIGN KEY (senha_id) REFERENCES senhas (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS historico_estados (
  id INT AUTO_INCREMENT PRIMARY KEY,
  senha_id INT NOT NULL,
  estado_anterior VARCHAR(20) NULL,
  estado_novo VARCHAR(20) NOT NULL,
  usuario_id INT NULL,
  guiche INT NULL,
  ocorrido_em DATETIME NOT NULL,
  INDEX idx_historico_senha (senha_id),
  CONSTRAINT fk_historico_senha FOREIGN KEY (senha_id) REFERENCES senhas (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS controle (
  chave VARCHAR(60) PRIMARY KEY,
  valor VARCHAR(255) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
