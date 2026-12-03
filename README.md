# nassauTickets

**Sistema de Controle de Atendimento para um Laboratório de Análises Clínicas** — projeto da disciplina (UNINASSAU), Fase 2 (final).

🎬 **Vídeo de apresentação:** [`apresentacao (1).mp4`](apresentacao%20(1).mp4)

![Painel de chamadas](docs/mockups/08_painel_ultima.png)

## Descrição

O nassauTickets organiza a fila de atendimento do laboratório com três agentes:

- **AC – Agente Cliente:** retira a senha no **totem**, sem se identificar, e acompanha o **painel**.
- **AA – Agente Atendente:** entra no **guichê**, chama, chama novamente, inicia e finaliza atendimentos. Um único atendente tem o perfil adicional de **gestor** (cadastros e relatórios).
- **AS – Agente Sistema:** emite as senhas, aplica as regras de prioridade, atualiza o painel com áudio, controla o expediente e grava a auditoria.

## Objetivo

Reduzir a espera e dar transparência ao atendimento, aplicando as regras de prioridade do laboratório e gerando relatórios diários e mensais de quantidade, tempo médio (TM), auditoria e desempenho.

## Funcionalidades

| Módulo | O que faz |
|--------|-----------|
| **Totem** (`#/totem`) | Emite senhas **SP** (Prioritária), **SE** (Retirada de Exames) e **SG** (Geral) no padrão **`YYMMDD-PPSQ`** (ex.: `261202-SP001`), com impressão. |
| **Painel** (`#/painel`) | Mostra as **5 últimas chamadas** (nunca a próxima), anuncia por **voz** senha, prioridade e guichê, destaca **“ÚLTIMA CHAMADA”** e funciona em tela cheia. |
| **Atendente** (`#/atendente`) | Chamar próxima · Chamar novamente · Iniciar · Finalizar · Não compareceu; fila por tipo e contadores do dia. |
| **Gestão** (`#/gestao`) | Relatórios **diário e mensal** (emitidas/atendidas gerais e por prioridade, detalhado, TM, auditoria), **desempenho** por atendente/guichê/hora/dia, gráficos, **CSV** e **PDF**; cadastro de **atendentes** e **guichês**; **simulação** de um dia; encerramento do expediente. |

### Regras de negócio principais
- Prioridade **`[SP] → [SE|SG] → [SP] → [SE|SG]`**: após uma SP procura SE, depois SG; caso contrário procura SP primeiro. Dentro do tipo, ordem de chegada.
- Cada senha é chamada **no máximo 2 vezes**; sem comparecimento vira **`NAO_COMPARECEU`**.
- Expediente **07:00–17:00**; às 17:00 as senhas que ainda aguardam são **descartadas** (atendimentos iniciados continuam até serem finalizados).
- Máquina de estados: `EMITIDA → AGUARDANDO → CHAMADA → CHAMADA_NOVAMENTE → EM_ATENDIMENTO → ATENDIDA` e `NAO_COMPARECEU`.
- **Concorrência:** dois guichês nunca recebem a mesma senha (mutex + `SELECT ... FOR UPDATE SKIP LOCKED`).

Documentação completa em [`docs/requirements`](docs/requirements).

## Tecnologias

| Camada | Tecnologia | Justificativa |
|--------|------------|---------------|
| Frontend | **React 19** + **Vite 6** | Exigência da disciplina; componentes, hooks e recarga rápida. Sem bibliotecas extras (roteamento por hash, gráficos em CSS). |
| Backend | **Node.js 22 LTS** + **Express 4** | Suportado pelo laboratório; mesma linguagem (JavaScript) em todo o projeto, o que facilita o trabalho do grupo. |
| Banco | **MySQL 8.0** (driver `mysql2`) | Infraestrutura do laboratório; transações InnoDB e `SKIP LOCKED` para concorrência. |
| Testes | `node:test` (nativo do Node) | 31 testes automatizados sem dependências extras. |
| Segurança | `crypto` nativo | Hash `scrypt` das senhas e tokens assinados HMAC-SHA256. |

## Arquitetura

```
Navegador (React)                         Servidor Node.js (porta 3001)                 MySQL 8.0
 Totem · Painel · Atendente · Gestão ──►  routes → middlewares → services → repositories ──► nassaudb
            (fetch/JSON em /api)           (regras de negócio)   (MySQL | arquivo)
```

```
nassauTickets/
├── backend/
│   ├── src/
│   │   ├── config/         # leitura do .env
│   │   ├── database/       # schema.sql e script db:init
│   │   ├── middlewares/    # autenticação, CORS, erros
│   │   ├── models/         # tipos de senha, máquina de estados
│   │   ├── repositories/   # MySQL e arquivo (mesma interface)
│   │   ├── routes/         # API REST
│   │   ├── services/       # regras de negócio
│   │   ├── utils/          # datas, mutex, segurança, TM aleatório
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/              # testes automatizados
│   ├── docker-compose.yml  # MySQL 8.0 opcional via Docker
│   └── .env.example
├── docs/
│   ├── branding/           # logo e identidade visual
│   ├── mer/                # MER e script nassaudb.sql
│   ├── mockups/            # telas do sistema
│   ├── models/uml/         # casos de uso, classes, sequência, estados, componentes
│   └── requirements/       # RF, RNF, regras, casos de uso, desafios, plano de testes
├── frontend/
│   ├── public/             # logo/favicon
│   └── src/
│       ├── components/     # CartaoSenha, BotaoTipoSenha, Tabela, GraficoBarras...
│       ├── contexts/       # AuthContext (login)
│       ├── hooks/          # usePolling, useFala, useRota, useRelogio...
│       ├── pages/          # Inicio, Totem, Painel, Login, Atendente, Gestao
│       ├── services/       # api.js (fetch + JSON)
│       ├── styles/
│       └── utils/
├── .gitignore
├── apresentacao.mp4
├── LICENSE
└── README.md
```

## Instalação

Pré-requisitos: **Node.js 22 LTS** (`node -v`), **Git** e, para o banco, **MySQL 8.0**.

```bash
git clone https://github.com/<usuario>/nassauTickets.git
cd nassauTickets
```

### 1) Banco de dados MySQL 8.0 (escolha uma opção)

**Opção A – MySQL instalado (MySQL Installer / Workbench).** No terminal do MySQL (ou Workbench), como `root`:
```sql
CREATE DATABASE nassaudb CHARACTER SET utf8mb4;
CREATE USER 'nassau'@'localhost' IDENTIFIED BY 'nassau123';
GRANT ALL PRIVILEGES ON nassaudb.* TO 'nassau'@'localhost';
```
**Opção B – Docker:** `cd backend && docker compose up -d`

> As **tabelas são criadas automaticamente** quando o backend inicia. O script também está em [`docs/mer/nassaudb.sql`](docs/mer/nassaudb.sql).
> MariaDB do XAMPP antigo (anterior à 10.6) **não** suporta `SKIP LOCKED`; use MySQL 8.0 ou o modo arquivo abaixo.

**Opção C – Sem MySQL (só para demonstração):** no `.env` use `DB_DRIVER=arquivo`. Os dados ficam em `backend/dados/nassaudb.json`.

### 2) Backend
```bash
cd backend
cp .env.example .env        # no Windows (cmd): copy .env.example .env
npm install
npm test                    # 31 testes devem passar
npm run dev                 # API em http://localhost:3001
```
Mensagem esperada: `nassauTickets API rodando em http://localhost:3001` e `[banco] Conectado (mysql).`

### 3) Frontend (outro terminal)
```bash
cd frontend
npm install
npm run dev                 # abre em http://localhost:5173
```

## Configuração (`backend/.env`)

| Variável | Padrão | Descrição |
|----------|--------|-----------|
| `PORT` | `3001` | Porta da API |
| `DB_DRIVER` | `mysql` | `mysql` ou `arquivo` (sem `.env` o backend sobe em `arquivo`) |
| `DB_HOST` / `DB_PORT` | `localhost` / `3306` | Servidor MySQL |
| `DB_USER` / `DB_PASSWORD` / `DB_NAME` | `nassau` / `nassau123` / `nassaudb` | Credenciais e banco |
| `TOKEN_SECRET` | — | Segredo dos tokens de login (**troque em produção**) |
| `TOKEN_HORAS` | `10` | Validade do login |
| `EXPEDIENTE_INICIO` / `EXPEDIENTE_FIM` | `07:00` / `17:00` | Horário de atendimento |
| `IGNORAR_EXPEDIENTE` | `true` | `true` libera emitir/chamar fora do horário (útil para apresentar à noite). Em produção use `false`. |
| `CORS_ORIGIN` | `http://localhost:5173` | Origem do frontend |

No frontend, `VITE_API_URL` (opcional, `frontend/.env`) aponta para outra API; em desenvolvimento o Vite repassa `/api` para a porta 3001.

## Como usar (roteiro de demonstração)

| Usuário | Senha | Perfil |
|---------|-------|--------|
| `ana` | `senha123` | Atendente + **Gestora** |
| `bruno` | `senha123` | Atendente |
| `carla` | `senha123` | Atendente |

1. Abra **Painel** em uma aba e clique **Ativar som**.
2. Em outra aba, no **Totem**, emita 2 Gerais, 1 Exames e 1 Prioritária.
3. Em outra aba, **Entrar** com `bruno`, guichê 2 → **Chamar próxima** (sai a SP, o painel fala) → **Chamar novamente** (“Última chamada”) → **Iniciar** → **Finalizar**.
4. Chame de novo: sai a **SE** (regra SP → SE|SG).
5. Entre com `ana` sem guichê → **Gestão → Operação → Simular** → **Relatórios** (diário/mensal, CSV, PDF).
6. Pare o backend (Ctrl+C): painel e totem mostram o aviso e o painel mantém as últimas chamadas; ao subir de novo, tudo volta sozinho.

## API REST (resumo)

| Método | Rota | Acesso | Descrição |
|--------|------|--------|-----------|
| GET | `/api/saude` | público | Status da API, do banco e do expediente |
| POST | `/api/senhas` | público (totem) | Emite senha `{ "tipo": "SP" \| "SE" \| "SG" }` |
| GET | `/api/painel` | público | 5 últimas chamadas |
| GET | `/api/guiches` | público | Guichês ativos (tela de login) |
| POST | `/api/auth/login` · `/api/auth/logout` | — / atendente | Login com guichê |
| GET | `/api/atendimento` | atendente | Situação do guichê e da fila |
| POST | `/api/atendimento/chamar-proxima` · `/chamar-novamente` · `/iniciar` · `/finalizar` · `/nao-compareceu` | atendente | Operações do guichê |
| GET/POST/PUT | `/api/gestao/usuarios[/:id[/senha]]` | gestor | Cadastro de atendentes |
| GET/POST/PUT | `/api/gestao/guiches[/:id]` | gestor | Cadastro de guichês |
| GET | `/api/gestao/relatorios?tipo=diario&data=AAAA-MM-DD` ou `?tipo=mensal&mes=AAAA-MM` | gestor | Relatórios |
| POST/DELETE | `/api/gestao/simulacao` | gestor | Simular / limpar dia simulado |
| POST | `/api/gestao/expediente/encerrar` | gestor | Descartar senhas que aguardam |

Erros sempre em JSON: `{ "erro": "mensagem", "codigo": "CODIGO" }` (400, 401, 403, 404, 409, 429, 503).

## Segurança, LGPD, acessibilidade e recuperação de falhas
- **Segurança:** hash `scrypt`, token HMAC com validade, bloqueio após 5 tentativas, SQL parametrizado, cabeçalhos de segurança, perfis atendente/gestor.
- **LGPD:** o cliente é anônimo; só são guardados dados mínimos dos atendentes; o hash de senha nunca sai da API.
- **Acessibilidade:** contraste AA, foco visível, teclado, `aria-live` no painel, áudio das chamadas, fontes grandes, “Pular para o conteúdo”.
- **Falhas:** banco fora → API responde 503 e reconecta a cada 5 s; frontend mostra faixa de aviso; painel mantém as últimas chamadas em cache; totem bloqueia a emissão e orienta o cliente. Detalhes em [`desafios-e-propostas.md`](docs/requirements/desafios-e-propostas.md).

## Testes
```bash
cd backend
npm test                                         # 31 testes (regras, concorrência, relatórios, API, falha do banco)
TESTAR_MYSQL=true DB_NAME=nassaudb_teste npm test   # mesmos cenários num MySQL real (apaga o banco de teste)
```
Plano e resultados: [`docs/requirements/plano-de-testes.md`](docs/requirements/plano-de-testes.md).

## Branches

| Branch | Uso |
|--------|-----|
| `dev` | Desenvolvimento do dia a dia: todos os commits entram primeiro aqui. |
| `main` | Versão estável: recebe a `dev` por **Pull Request com merge commit** (Fase 1 em out/2026 e Fase 2 em dez/2026). |

Padrão de commits: `feat:`, `fix:`, `docs:`, `test:`, `chore:`, `style:`, `refactor:`.

## Documentação
- Requisitos: [funcionais](docs/requirements/requisitos-funcionais.md) · [não funcionais](docs/requirements/requisitos-nao-funcionais.md) · [regras de negócio](docs/requirements/regras-de-negocio.md) · [casos de uso](docs/requirements/casos-de-uso.md) · [desafios](docs/requirements/desafios-e-propostas.md) · [plano de testes](docs/requirements/plano-de-testes.md)
- UML: [casos de uso](docs/models/uml/diagrama-casos-de-uso.md) · [classes](docs/models/uml/diagrama-de-classes.md) · [sequência](docs/models/uml/diagrama-de-sequencia.md) · [máquina de estados](docs/models/uml/maquina-de-estados.md) · [componentes](docs/models/uml/diagrama-de-componentes.md)
- [MER e dicionário de dados](docs/mer/mer.md) · [Telas](docs/mockups/README.md) · [Identidade visual](docs/branding/identidade-visual.md) · [Histórico de versões](docs/historico-de-versoes.md) · [Roteiro do vídeo](docs/roteiro-video.md)

## Membros

| Nome | Matrícula | Papel |
|------|-----------|-------|
| Priscilla Ferreira Moura | 01044267 | Scrum Master |
| Edieyson Morato de Oliveira | 01345936 | Documentador |
| Alexandre Cavalcanti Dantas Layme | 01883323 | Documentador |
| João Victor Souza Lins | 01887445 | Desenvolvedor |
| Jonathas Paes Barreto Silva | 01920308 | Desenvolvedor |

## Licença

Distribuído sob a licença **MIT** — veja [`LICENSE`](LICENSE).
