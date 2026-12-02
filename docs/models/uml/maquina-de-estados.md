# Máquina de estados da senha

```mermaid
stateDiagram-v2
    [*] --> EMITIDA: AC toca no totem
    EMITIDA --> AGUARDANDO: AS coloca na fila
    AGUARDANDO --> CHAMADA: AA clica "Chamar próxima"
    AGUARDANDO --> NAO_COMPARECEU: fim do expediente (descartada)
    CHAMADA --> CHAMADA_NOVAMENTE: AA clica "Chamar novamente"
    CHAMADA --> EM_ATENDIMENTO: AA clica "Iniciar"
    CHAMADA_NOVAMENTE --> EM_ATENDIMENTO: AA clica "Iniciar"
    CHAMADA_NOVAMENTE --> NAO_COMPARECEU: 2 chamadas sem comparecer
    EM_ATENDIMENTO --> ATENDIDA: AA clica "Finalizar"
    ATENDIDA --> [*]
    NAO_COMPARECEU --> [*]
```

| De | Para | Quem dispara | Dados gravados |
|----|------|--------------|----------------|
| — | EMITIDA | Totem (AC) | `emitida_em`, número, sequência |
| EMITIDA | AGUARDANDO | AS | — |
| AGUARDANDO | CHAMADA | AA | `chamada1_em`, guichê, atendente; registro no painel |
| CHAMADA | CHAMADA_NOVAMENTE | AA | `chamada2_em`; registro “Última chamada” no painel |
| CHAMADA / CHAMADA_NOVAMENTE | EM_ATENDIMENTO | AA | `inicio_em` |
| EM_ATENDIMENTO | ATENDIDA | AA | `fim_em` |
| CHAMADA_NOVAMENTE | NAO_COMPARECEU | AA ou AS | motivo `NAO_COMPARECEU` |
| AGUARDANDO | NAO_COMPARECEU | AS (17h) | motivo `DESCARTADA_FIM_EXPEDIENTE` |

Qualquer outra transição é recusada com HTTP 409 (`models/estados.js`). Toda transição gera uma linha em `historico_estados` (auditoria).
