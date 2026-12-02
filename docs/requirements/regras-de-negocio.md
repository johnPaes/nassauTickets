# Regras de Negócio — nassauTickets

| ID | Regra |
|----|-------|
| RN01 | Existem três tipos de senha: **SP** (Prioritária), **SG** (Geral) e **SE** (Retirada de Exames). |
| RN02 | A numeração segue **YYMMDD-PPSQ**: ano, mês e dia com 2 dígitos, tipo com 2 letras e sequência com 3 dígitos **por tipo**, reiniciando a cada dia. Limite: 999 senhas por tipo/dia. |
| RN03 | A cada novo atendimento deve ser chamada uma prioridade diferente da anterior: `[SP] → [SE\|SG] → [SP] → [SE\|SG]`. |
| RN04 | Depois de uma SP procura-se **SE**; não havendo SE, **SG**; não havendo nenhuma das duas, outra **SP**. Depois de uma SE/SG (ou no início do dia) procura-se **SP**, depois SE, depois SG. |
| RN05 | Dentro do mesmo tipo vale a ordem de chegada (a senha mais antiga primeiro). |
| RN06 | Qualquer guichê pode atender qualquer tipo de senha. |
| RN07 | Uma senha pode ser chamada **no máximo duas vezes**. A segunda chamada é anunciada como **“Última chamada”**. |
| RN08 | Após duas chamadas sem comparecimento a senha é considerada **abandonada** (`NAO_COMPARECEU`) — pelo botão “Não compareceu” ou automaticamente ao chamar a próxima. |
| RN09 | Não é possível chamar outra senha enquanto houver atendimento **em andamento** no guichê. |
| RN10 | O expediente para emissão e chamada é das **07:00 às 17:00**. Fora dele o totem e o botão “Chamar próxima” ficam bloqueados (exceto com `IGNORAR_EXPEDIENTE=true`, usado em demonstrações). |
| RN11 | Às 17:00 as senhas que ainda estão `AGUARDANDO` são **descartadas**; atendimentos já iniciados devem ser concluídos pelo atendente. |
| RN12 | O painel mostra apenas as **5 últimas chamadas**; a próxima senha **nunca** é exibida. |
| RN13 | TM de referência: SG = 5 min (±3, uniforme); SP = 15 min (±5, uniforme); SE = 1 min em 95% e 5 min em 5% dos atendimentos. |
| RN14 | Cerca de **5%** das senhas emitidas não são atendidas por responsabilidade do cliente (usado na simulação). |
| RN15 | Somente atendentes autenticados operam o guichê. Existe **um único** atendente com perfil adicional de **gestor**, responsável por cadastros e relatórios. |
| RN16 | O cliente (AC) interage **anonimamente** apenas com o totem. |
| RN17 | Um guichê só pode estar em uso por um atendente por vez. |
| RN18 | Atendentes não são excluídos (para preservar a auditoria); são **inativados**. |
