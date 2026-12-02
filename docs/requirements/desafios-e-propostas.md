# Desafios do laboratório e soluções implementadas

| Desafio da especificação | Solução no nassauTickets (Fase 2) |
|---|---|
| **Sistema de login** só para o AA, com um único AA com perfil adicional de gestor; AC anônimo | Tabela `usuarios` com `perfil` (`ATENDENTE`/`GESTOR`); regra de gestor único; senhas com hash `scrypt`; token assinado; totem e painel sem login. |
| **Dois ou mais AA chamam a próxima ao mesmo tempo** | Duas camadas: (1) *Mutex* no backend (`utils/lock.js`) processa as chamadas uma de cada vez; (2) no MySQL, transação com `SELECT ... FOR UPDATE SKIP LOCKED`, que impede duas conexões de travarem a mesma senha mesmo com mais de uma instância do backend. O teste automático nº 12 dispara 4 chamadas simultâneas e confirma 4 senhas diferentes. |
| **Quantificar e acompanhar o desempenho** | Aba *Relatórios e desempenho*: TM por tipo × referência, espera média, % de atendimentos dentro da meta (TM ≤ referência + 20%), taxa de não comparecimento, produtividade (atendimentos/hora), ranking por atendente e por guichê, gráficos por hora (diário) e por dia (mensal), exportação CSV. |
| **Áudio nas chamadas** (prioridade, sequência e guichê) | Web Speech API em pt-BR (`hooks/useFala.js`) precedida de um sinal sonoro. Ex.: “Senha prioritária, S P, 0 0 1. Dirija-se ao guichê 2.” Botão **Ativar som** (exigência dos navegadores). |
| **Botão “Chamar novamente”** com “Última chamada” | Gera nova chamada marcada `ultima_chamada = 1`; o painel mostra a faixa **ÚLTIMA CHAMADA** e o áudio começa com “Última chamada!”. |
| **Máquina de estados** | `EMITIDA → AGUARDANDO → CHAMADA → CHAMADA_NOVAMENTE → EM_ATENDIMENTO → ATENDIDA` e `NAO_COMPARECEU`; transições validadas em `models/estados.js` e gravadas em `historico_estados`. Ver [`maquina-de-estados.md`](../models/uml/maquina-de-estados.md). |
| **Recuperação de desastres** (backend ou banco falham) | **Backend:** se o MySQL cair, a API continua no ar, responde 503 com mensagem e reconecta a cada 5 s; transações garantem que nenhuma operação fique pela metade. **Frontend:** faixa vermelha “Sem conexão” / laranja “Banco indisponível”; o **painel mantém as últimas 5 chamadas** em cache local; o **totem bloqueia a emissão** e orienta o cliente a procurar a recepção; o atendente vê a última situação e as ações retornam erro claro. Ao voltar, tudo se atualiza sozinho. **Dados:** MySQL com InnoDB (transacional) + backup recomendado via `mysqldump` diário. |

## Infraestrutura escolhida (justificativa)
- **Node.js 22 LTS + Express:** mesma linguagem (JavaScript) no frontend e no backend, o que facilita o trabalho do grupo; leve e suportado pelo laboratório.
- **MySQL 8.0:** exigido pela infraestrutura do laboratório; suporta `SKIP LOCKED`, essencial para a concorrência.
- **React 19 + Vite:** frontend exigido pela disciplina; Vite dá recarga instantânea e build otimizado.
- **Modo `DB_DRIVER=arquivo`:** permite apresentar o sistema em qualquer computador sem instalar o MySQL (os dados ficam em `backend/dados/nassaudb.json`).
