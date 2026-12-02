# Diagramas de sequência

## Emitir senha (totem)
```mermaid
sequenceDiagram
    actor AC as Cliente
    participant T as Totem (React)
    participant API as API Express
    participant S as SenhaService
    participant DB as MySQL
    AC->>T: toca em "Prioritária"
    T->>API: POST /api/senhas {tipo:"SP"}
    API->>S: emitir("SP")
    S->>S: verifica expediente (07h–17h)
    S->>DB: BEGIN; SELECT ultimo FROM sequencias ... FOR UPDATE
    S->>DB: INSERT senha (EMITIDA) + histórico
    S->>DB: UPDATE estado = AGUARDANDO + histórico; COMMIT
    API-->>T: 201 {numero:"261202-SP001"}
    T-->>AC: exibe/imprime a senha
```

## Chamar próxima com dois guichês ao mesmo tempo (concorrência)
```mermaid
sequenceDiagram
    actor A1 as Atendente guichê 1
    actor A2 as Atendente guichê 2
    participant API as API Express
    participant M as Mutex (lock.js)
    participant DB as MySQL
    participant P as Painel
    A1->>API: POST /atendimento/chamar-proxima
    A2->>API: POST /atendimento/chamar-proxima
    API->>M: executar(chamada A1)
    API->>M: executar(chamada A2) (aguarda)
    M->>DB: BEGIN; SELECT ... WHERE estado='AGUARDANDO' AND tipo='SP' ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED
    M->>DB: UPDATE senha → CHAMADA (guichê 1); INSERT chamada; COMMIT
    M->>DB: (A2) BEGIN; ... ultimo tipo = SP → procura SE, depois SG ... FOR UPDATE SKIP LOCKED
    M->>DB: UPDATE outra senha → CHAMADA (guichê 2); COMMIT
    API-->>A1: senha SP001
    API-->>A2: senha SE001
    P->>API: GET /api/painel (a cada 2 s)
    API-->>P: 5 últimas chamadas
    P->>P: fala "Senha prioritária, S P 0 0 1, guichê 1"
```
