# Modelo Entidade-Relacionamento — nassaudb (MySQL 8.0)

```mermaid
erDiagram
    USUARIOS ||--o{ SENHAS : "atende"
    SENHAS ||--o{ CHAMADAS : "gera"
    SENHAS ||--|{ HISTORICO_ESTADOS : "registra"
    USUARIOS ||--o{ HISTORICO_ESTADOS : "executa"
    GUICHES ||--o{ SENHAS : "atende em (numero)"

    USUARIOS {
      int id PK
      varchar nome
      varchar login UK
      varchar senha_hash
      varchar perfil "ATENDENTE ou GESTOR"
      tinyint ativo
      datetime criado_em
    }
    GUICHES {
      int id PK
      int numero UK
      varchar descricao
      tinyint ativo
    }
    SENHAS {
      int id PK
      varchar numero UK "YYMMDD-PPSQ"
      char tipo "SP, SG ou SE"
      int sequencia
      date data_ref
      varchar estado
      datetime emitida_em
      datetime chamada1_em
      datetime chamada2_em
      datetime inicio_em
      datetime fim_em
      int guiche
      int atendente_id FK
      varchar motivo_encerramento
      tinyint simulada
    }
    SEQUENCIAS {
      date data_ref PK
      char tipo PK
      int ultimo
    }
    CHAMADAS {
      int id PK
      int senha_id FK
      varchar numero
      char tipo
      int guiche
      tinyint ultima_chamada
      datetime chamada_em
    }
    HISTORICO_ESTADOS {
      int id PK
      int senha_id FK
      varchar estado_anterior
      varchar estado_novo
      int usuario_id
      int guiche
      datetime ocorrido_em
    }
    CONTROLE {
      varchar chave PK
      varchar valor
    }
```

## Dicionário de dados
| Tabela | Finalidade |
|--------|-----------|
| `usuarios` | Atendentes (AA). `perfil = GESTOR` identifica o único atendente com acesso a cadastros e relatórios. Senha em hash `scrypt`. |
| `guiches` | Guichês de atendimento; qualquer guichê atende qualquer tipo. |
| `senhas` | Cada senha emitida e todo o seu ciclo (horários de emissão, 1ª/2ª chamada, início, fim, guichê e atendente). Base dos relatórios detalhado, TM e auditoria. |
| `sequencias` | Último número usado por **dia + tipo** (garante `SQ` com reinício diário sem duplicidade; linha travada com `FOR UPDATE`). |
| `chamadas` | Eventos exibidos no painel (as 5 mais recentes). `ultima_chamada = 1` indica “Chamar novamente”. |
| `historico_estados` | Trilha de auditoria de cada transição da máquina de estados. |
| `controle` | Pares chave/valor: último tipo chamado no dia (alternância de prioridade) e marca de expediente encerrado. |

**Índices:** `idx_senhas_fila (data_ref, estado, tipo, id)` acelera a escolha da próxima senha; `idx_senhas_guiche (guiche, estado)` acelera a tela do guichê.
