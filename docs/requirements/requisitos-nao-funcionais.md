# Requisitos Não Funcionais — nassauTickets

| ID | Categoria | Requisito | Como foi atendido |
|----|-----------|-----------|-------------------|
| RNF01 | Tecnologia | Frontend em **React 19**; backend **Node.js 22 LTS + Express**; banco **MySQL 8.0** | `frontend/` (Vite + React), `backend/` (Express + mysql2) |
| RNF02 | Segurança | Senhas dos atendentes armazenadas com **hash** (nunca em texto puro) | `scrypt` com sal aleatório (`utils/seguranca.js`) |
| RNF03 | Segurança | Rotas de atendimento e gestão exigem **autenticação**; gestão exige perfil **GESTOR** | Token assinado HMAC-SHA256 com validade; middlewares `autenticar` e `exigirGestor` |
| RNF04 | Segurança | Proteção contra força bruta | Bloqueio de 5 min após 5 tentativas erradas (HTTP 429) |
| RNF05 | Segurança | Consultas SQL parametrizadas (sem SQL Injection) e cabeçalhos de segurança | `mysql2` com `?`; `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` |
| RNF06 | Disponibilidade | Se o banco cair, a API continua no ar, responde **503** com mensagem clara e **reconecta sozinha** | `repositories/index.js` (nova tentativa a cada 5 s) |
| RNF07 | Disponibilidade | Painel continua exibindo as últimas chamadas sem o backend | Cache em `localStorage` + faixa “Sem conexão” |
| RNF08 | Concorrência | Dois guichês chamando ao mesmo tempo **nunca** recebem a mesma senha | Mutex no backend + transação `SELECT ... FOR UPDATE SKIP LOCKED` |
| RNF09 | Auditoria | Toda mudança de estado registra data/hora, atendente e guichê | Tabela `historico_estados` + relatório de auditoria |
| RNF10 | Desempenho | Painel atualizado em até 2 s; respostas da API < 500 ms em uso normal | Polling de 2 s; índices `idx_senhas_fila`, `idx_senhas_guiche` |
| RNF11 | LGPD | O cliente é **anônimo**: nenhum dado pessoal é coletado no totem | Senha não tem nome/CPF; somente dados de atendentes (mínimos) |
| RNF12 | LGPD | Dados de acesso protegidos e expostos apenas a quem precisa | Hash de senha nunca sai da API; relatórios só para o gestor |
| RNF13 | Acessibilidade (Lei 13.146/2015 e WCAG) | Contraste adequado, fontes grandes, foco visível, navegação por teclado, `aria-live` no painel, áudio das chamadas, link “Pular para o conteúdo”, respeito a `prefers-reduced-motion` | `styles/global.css`, componentes com `aria-*` |
| RNF14 | Usabilidade | Botões do guichê aparecem conforme o estado da senha; mensagens claras de sucesso/erro | `Atendente.jsx` (renderização condicional) |
| RNF15 | Portabilidade | Roda em Windows, Linux e macOS com `npm install` + `npm run dev` | Sem dependências nativas; modo `DB_DRIVER=arquivo` para demonstração sem MySQL |
| RNF16 | Manutenibilidade | Código organizado em camadas e coberto por testes automatizados | `routes → services → repositories`; 31 testes (`npm test`) |
