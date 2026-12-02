# Requisitos Funcionais — nassauTickets

> Fonte: documento *Sistema para controle de atendimento* (v06) e enunciado da atividade.
> Status da **Fase 2 (final)**: todos os requisitos abaixo estão implementados e testados.

| ID | Requisito | Ator | Onde está implementado | Status |
|----|-----------|------|------------------------|--------|
| RF01 | Emitir senha no totem escolhendo o tipo: **SP** (Prioritária), **SG** (Geral) ou **SE** (Retirada de Exames) | AC | `frontend/src/pages/Totem.jsx` · `POST /api/senhas` · `senhaService.emitir` | ✅ |
| RF02 | Numerar a senha no padrão **YYMMDD-PPSQ** com sequência por tipo e reinício diário (ex.: `261202-SP001`) | AS | `senhaService.montarNumero` · tabela `sequencias` | ✅ |
| RF03 | Colocar a senha emitida na fila (estado `EMITIDA` → `AGUARDANDO`) | AS | `senhaService.emitir` | ✅ |
| RF04 | Login do atendente com escolha do guichê | AA | `pages/Login.jsx` · `POST /api/auth/login` | ✅ |
| RF05 | **Chamar próxima** senha respeitando a prioridade `[SP] → [SE\|SG] → [SP] → [SE\|SG]` | AA/AS | `atendimentoService.chamarProxima` · `filaService.ordemDePrioridade` | ✅ |
| RF06 | **Chamar novamente** (2ª e última chamada), repetindo o áudio precedido de “Última chamada” | AA | `POST /api/atendimento/chamar-novamente` · `Painel.jsx` | ✅ |
| RF07 | **Iniciar** o atendimento quando o cliente chega ao guichê | AA | `POST /api/atendimento/iniciar` | ✅ |
| RF08 | **Finalizar** o atendimento | AA | `POST /api/atendimento/finalizar` | ✅ |
| RF09 | Registrar **não comparecimento** após duas chamadas (senha abandonada) | AA/AS | `POST /api/atendimento/nao-compareceu` e automático ao chamar a próxima | ✅ |
| RF10 | Painel com as **5 últimas senhas chamadas** e guichê, **sem mostrar a próxima** | AS | `pages/Painel.jsx` · `GET /api/painel` | ✅ |
| RF11 | **Áudio** na chamada informando prioridade, senha e guichê | AS | `hooks/useFala.js` (Web Speech API, pt-BR) | ✅ |
| RF12 | Controle do **expediente 7h–17h**; descarte das senhas que sobrarem | AS | `expedienteService` (agendador automático + botão na Gestão) | ✅ |
| RF13 | Relatório **diário** e **mensal**: emitidas, atendidas, por prioridade | Gestor | `relatorioService.gerar` · `pages/gestao/Relatorios.jsx` | ✅ |
| RF14 | Relatório **detalhado** (número, tipo, emissão, atendimento, guichê; em branco se não atendida) | Gestor | idem | ✅ |
| RF15 | Relatório do **TM** (tempo médio de atendimento) por tipo | Gestor | idem | ✅ |
| RF16 | Relatório de **auditoria** (AA, guichê, senha, 1ª e 2ª chamada, início e fim) | Gestor | idem | ✅ |
| RF17 | **Cadastro de atendentes** (criar, editar, inativar, redefinir senha) | Gestor | `pages/gestao/Atendentes.jsx` · `/api/gestao/usuarios` | ✅ |
| RF18 | **Cadastro de guichês** (criar, ativar/inativar) | Gestor | `pages/gestao/Guiches.jsx` · `/api/gestao/guiches` | ✅ |
| RF19 | **Indicadores de desempenho** por atendente, guichê, hora e dia | Gestor | `relatorioService.desempenho` | ✅ |
| RF20 | Exportar relatórios em **CSV** e imprimir/salvar em **PDF** | Gestor | `utils/formatar.baixarCSV` · `window.print()` | ✅ |
| RF21 | **Simular** um dia de atendimento (TM aleatório e 5% de não comparecimento) | Gestor | `simulacaoService` · aba Operação | ✅ |
| RF22 | Histórico de estados de cada senha (máquina de estados) | AS | tabela `historico_estados` · `GET /api/gestao/senhas/:id/historico` | ✅ |
| RF23 | Exibir aviso e manter o último estado conhecido quando backend/banco falhar | AS | `StatusConexao.jsx` · cache do painel · `GET /api/saude` | ✅ |
