# Plano de Testes — nassauTickets (Fase 2)

## 1. Testes automatizados (`cd backend && npm test`)
Executados com o *test runner* nativo do Node.js (`node:test`). Resultado esperado: **31 aprovados, 1 ignorado** (o arquivo `mysql.test.js` só roda com `TESTAR_MYSQL=true`).

| Nº | Cenário | Resultado |
|----|---------|-----------|
| 1 | Ordem de prioridade SP → SE\|SG → SP | ☑ |
| 2 | Numeração YYMMDD-PPSQ, sequência por tipo e reinício diário | ☑ |
| 3 | Tipo de senha inválido é recusado | ☑ |
| 4 | Senha emitida vai para AGUARDANDO com histórico | ☑ |
| 5 | Alternância SP → SE → SP → SG → SG | ☑ |
| 6 | Sem SP, SE é chamada antes de SG | ☑ |
| 7 | Chamar novamente (máximo 2 chamadas) e “Última chamada” no painel | ☑ |
| 8 | “Não compareceu” só após duas chamadas | ☑ |
| 9 | Chamar a próxima após 2 chamadas abandona a senha anterior | ☑ |
| 10 | Bloqueio de nova chamada com atendimento em andamento | ☑ |
| 11 | Iniciar/finalizar gravam horários e estado ATENDIDA | ☑ |
| 12 | **Concorrência:** 4 guichês simultâneos recebem senhas diferentes | ☑ |
| 13 | Painel com só 5 chamadas e sem a próxima senha | ☑ |
| 14 | Expediente 07h–17h bloqueia emissão e chamada | ☑ |
| 15 | Fim do expediente descarta a fila e preserva atendimento em andamento | ☑ |
| 16 | Máquina de estados recusa transições inválidas | ☑ |
| 17 | TM aleatório dentro das faixas (SE 5 min ≈ 5%) | ☑ |
| 18 | Relatório diário: quantitativos, detalhado em branco, TM e auditoria | ☑ |
| 19 | Relatório mensal e validação de parâmetros | ☑ |
| 20 | Simulação: ~5% não comparecem; TM SP ≈ 15 e SG ≈ 5 min | ☑ |
| 21 | Login: senha errada, bloqueio, guichê ocupado, token adulterado | ☑ |
| 22 | Cadastro: gestor único, login duplicado, inativação | ☑ |
| 23 | Limite de 999 senhas por tipo/dia com rollback | ☑ |
| 24 | Modo arquivo persiste após reiniciar o backend | ☑ |
| 25–31 | API REST: saúde, totem, 401/403, fluxo do guichê, gestão, **banco fora do ar → 503**, rota inexistente | ☑ |

Para rodar os mesmos 23 cenários num MySQL real (use um banco de teste, pois os dados são apagados):
```bash
TESTAR_MYSQL=true DB_NAME=nassaudb_teste npm test     # Linux/macOS/Git Bash
```

## 2. Testes manuais (roteiro de validação — executado em 02/12/2026)
| Nº | Passo | Esperado | OK |
|----|-------|----------|----|
| M1 | Abrir `http://localhost:5173` | Tela inicial com status “API ok · Banco ok” | ☑ |
| M2 | Totem: emitir SP, SG, SE, SG, SP | Cada senha exibida com número `YYMMDD-PPSQ` | ☑ |
| M3 | Login `bruno` / `senha123`, guichê 2 | Tela do guichê 2 com fila SP 2, SE 1, SG 2 | ☑ |
| M4 | Chamar próxima | Sai **SP001**; painel mostra e fala a senha | ☑ |
| M5 | Chamar novamente | Painel mostra **ÚLTIMA CHAMADA** | ☑ |
| M6 | Iniciar e finalizar; chamar mais 3 vezes | Ordem **SP001 → SE001 → SP002 → SG001** | ☑ |
| M7 | Abrir outro navegador e tentar o guichê 2 | Guichê aparece “em uso por Bruno Lima” | ☑ |
| M8 | Login `ana` sem guichê → Gestão → Operação → Simular (160 senhas) | Mensagem com atendidas/não compareceram | ☑ |
| M9 | Relatórios → Gerar (diário) e (mensal) | Indicadores, gráfico, tabelas; exportar CSV abre no Excel | ☑ |
| M10 | Cadastrar atendente “diego” | Aparece na lista | ☑ |
| M11 | Atendente `bruno` acessa `#/gestao` | “Acesso restrito” | ☑ |
| M12 | Parar o backend (Ctrl+C) | Painel mantém as 5 chamadas com faixa “Sem conexão”; totem bloqueia emissão | ☑ |
| M13 | Subir o backend novamente | Faixa some sozinha; dados preservados | ☑ |
