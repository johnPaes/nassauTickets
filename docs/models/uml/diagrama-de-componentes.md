# Arquitetura (componentes e implantação)

```mermaid
flowchart TB
    subgraph Navegadores
      TOTEM[Totem<br/>React]
      PAINEL[Painel TV<br/>React + Web Speech API]
      GUICHE[Guichê do atendente<br/>React]
      GESTAO[Gestão<br/>React]
    end
    subgraph Servidor["Servidor Node.js 22 (porta 3001)"]
      ROTAS[Rotas REST<br/>/api/...]
      MID[Middlewares<br/>CORS · autenticação · erros]
      SERV[Services<br/>regras de negócio]
      LOCK[Mutex da fila]
      AG[Agendador 17h]
      REPO[Repositórios<br/>MySQL | arquivo]
    end
    DB[(MySQL 8.0<br/>nassaudb)]
    ARQ[(dados/nassaudb.json<br/>modo demonstração)]

    TOTEM & PAINEL & GUICHE & GESTAO -->|HTTP/JSON via proxy Vite :5173| ROTAS
    ROTAS --> MID --> SERV
    SERV --> LOCK --> REPO
    AG --> SERV
    REPO --> DB
    REPO -.-> ARQ
```

**Camadas do backend:** `routes` (HTTP) → `services` (regras) → `repositories` (persistência). Assim a troca de MySQL por arquivo (ou outro banco) não altera as regras de negócio.

**Frontend:** `pages` (telas) usam `components` reutilizáveis, `hooks` (polling, fala, relógio, rota), `contexts` (autenticação) e `services/api.js` (fetch + JSON).
