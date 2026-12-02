# Histórico de versões

| Versão | Data | Descrição |
|--------|------|-----------|
| 1.0 | 10/2026 | **Fase 1** – estrutura do repositório, documentação (requisitos, UML, MER, mockups, identidade visual), backend Express com dados em memória, frontend React (Totem, Painel, Atendente, Gestão) e 20 testes. |
| 2.0 | 12/2026 | **Fase 2 (final)** – persistência em **MySQL 8.0** (com modo `arquivo` para demonstração), concorrência com `SELECT ... FOR UPDATE SKIP LOCKED`, hash `scrypt` e bloqueio de força bruta, gestor único, guichê exclusivo, cadastros completos (editar/inativar atendentes, guichês), relatórios diário/mensal com desempenho, gráficos, auditoria, exportação CSV e impressão/PDF, simulação de dia, encerramento automático às 17h, recuperação de falhas (API 503 + reconexão + cache do painel), 31 testes automatizados, vídeo de apresentação. |
