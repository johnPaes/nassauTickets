# Diagrama de casos de uso

```mermaid
flowchart LR
    AC([👤 Agente Cliente])
    AA([🧑‍⚕️ Agente Atendente])
    G([🧑‍💼 Gestor])
    AS([⚙️ Agente Sistema])

    subgraph nassauTickets
      UC01((UC01 Emitir senha))
      UC08((UC08 Acompanhar painel))
      UC02((UC02 Entrar no guichê))
      UC03((UC03 Chamar próxima))
      UC04((UC04 Chamar novamente))
      UC05((UC05 Iniciar atendimento))
      UC06((UC06 Finalizar atendimento))
      UC07((UC07 Não compareceu))
      UC09((UC09 Encerrar expediente))
      UC10((UC10 Gerar relatórios))
      UC11((UC11 Manter atendentes))
      UC12((UC12 Manter guichês))
      UC13((UC13 Simular dia))
    end

    AC --- UC01
    AC --- UC08
    AA --- UC02
    AA --- UC03
    AA --- UC04
    AA --- UC05
    AA --- UC06
    AA --- UC07
    G -. é um .-> AA
    G --- UC09
    G --- UC10
    G --- UC11
    G --- UC12
    G --- UC13
    AS --- UC09
    UC03 -. inclui .-> UC08
    UC04 -. inclui .-> UC08
```
