# Casos de Uso — nassauTickets

**Atores:** AC – Agente Cliente · AA – Agente Atendente · Gestor (AA com perfil adicional) · AS – Agente Sistema.
Diagrama: [`../models/uml/diagrama-casos-de-uso.md`](../models/uml/diagrama-casos-de-uso.md)

## UC01 – Emitir senha (AC)
- **Pré-condição:** expediente aberto e sistema disponível.
- **Fluxo principal:** 1) AC toca no tipo (SP, SE ou SG) no totem; 2) AS gera o número `YYMMDD-PPSQ`; 3) AS grava `EMITIDA` → `AGUARDANDO`; 4) o totem mostra a senha (pode imprimir) e volta à tela inicial em 10 s.
- **Alternativos:** fora do expediente → mensagem com o horário; backend/banco indisponível → “Totem temporariamente indisponível, dirija-se à recepção”.

## UC02 – Entrar no guichê (AA)
- **Fluxo:** informa usuário, senha e guichê → recebe token. **Exceções:** credenciais inválidas (401), 5 erros → bloqueio de 5 min (429), guichê em uso (409).

## UC03 – Chamar próxima senha (AA/AS)
- **Pré-condição:** AA logado em um guichê, sem atendimento em andamento.
- **Fluxo:** AS escolhe a senha pela regra de prioridade (RN03–RN05), muda para `CHAMADA`, registra a 1ª chamada, publica no painel e o painel anuncia por áudio.
- **Alternativos:** fila vazia → aviso; senha anterior chamada 2× sem comparecer → marcada `NAO_COMPARECEU` automaticamente; atendimento em andamento → bloqueado.

## UC04 – Chamar novamente (AA)
- `CHAMADA` → `CHAMADA_NOVAMENTE`; painel repete o áudio com “Última chamada”. Uma terceira chamada é recusada.

## UC05 – Iniciar atendimento (AA)
- `CHAMADA`/`CHAMADA_NOVAMENTE` → `EM_ATENDIMENTO`, grava o horário de início.

## UC06 – Finalizar atendimento (AA)
- `EM_ATENDIMENTO` → `ATENDIDA`, grava o horário de fim (base do TM).

## UC07 – Registrar não comparecimento (AA)
- Somente após a 2ª chamada: `CHAMADA_NOVAMENTE` → `NAO_COMPARECEU`.

## UC08 – Acompanhar painel (AC/AS)
- O painel consulta a API a cada 2 s, mostra as 5 últimas chamadas e toca o áudio. Sem conexão, mantém os últimos dados e mostra um aviso.

## UC09 – Encerrar expediente (AS/Gestor)
- Automático às 17:00 (ou manual na Gestão): senhas `AGUARDANDO` → `NAO_COMPARECEU` (motivo `DESCARTADA_FIM_EXPEDIENTE`).

## UC10 – Gerar relatórios (Gestor)
- Escolhe diário (data) ou mensal (mês) → vê quantitativos, TM, detalhado, auditoria e desempenho; exporta CSV ou imprime/PDF.

## UC11 – Manter atendentes (Gestor)
- Cadastrar, renomear, redefinir senha, inativar/reativar. Regras: login único, um único gestor, não pode inativar a si mesmo.

## UC12 – Manter guichês (Gestor)
- Cadastrar e ativar/inativar (não inativa guichê com atendimento em andamento).

## UC13 – Simular dia de atendimento (Gestor)
- Gera senhas fictícias marcadas como simuladas para testar relatórios; podem ser removidas.
