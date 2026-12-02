# Diagrama de classes (modelo de domínio e camadas)

```mermaid
classDiagram
    direction LR
    class Senha {
      +int id
      +string numero
      +TipoSenha tipo
      +int sequencia
      +date dataRef
      +EstadoSenha estado
      +datetime emitidaEm
      +datetime chamada1Em
      +datetime chamada2Em
      +datetime inicioEm
      +datetime fimEm
      +int guiche
      +string motivoEncerramento
      +bool simulada
    }
    class Usuario {
      +int id
      +string nome
      +string login
      +string senhaHash
      +Perfil perfil
      +bool ativo
    }
    class Guiche {
      +int id
      +int numero
      +string descricao
      +bool ativo
    }
    class Chamada {
      +int id
      +string numero
      +int guiche
      +bool ultimaChamada
      +datetime chamadaEm
    }
    class HistoricoEstado {
      +int id
      +EstadoSenha anterior
      +EstadoSenha novo
      +datetime ocorridoEm
    }
    class TipoSenha {
      <<enumeration>>
      SP
      SG
      SE
    }
    class Perfil {
      <<enumeration>>
      ATENDENTE
      GESTOR
    }
    class EstadoSenha {
      <<enumeration>>
      EMITIDA
      AGUARDANDO
      CHAMADA
      CHAMADA_NOVAMENTE
      EM_ATENDIMENTO
      ATENDIDA
      NAO_COMPARECEU
    }

    Usuario "1" -- "0..*" Senha : atende
    Senha "1" -- "0..2" Chamada : gera
    Senha "1" -- "1..*" HistoricoEstado : registra
    Guiche "1" -- "0..*" Senha : atende em

    class SenhaService {
      +emitir(tipo)
    }
    class AtendimentoService {
      +chamarProxima(usuario)
      +chamarNovamente(usuario)
      +iniciar(usuario)
      +finalizar(usuario)
      +naoCompareceu(usuario)
      +painel()
    }
    class FilaService {
      +ordemDePrioridade(ultimoTipo)
      +escolherProxima(fila, ultimoTipo)
    }
    class ExpedienteService {
      +status()
      +encerrar(data)
    }
    class RelatorioService {
      +gerar(filtro)
    }
    class Repositorio {
      <<interface>>
      +transacao(fn)
      +primeiraAguardando(data, tipo)
      +inserirSenha(senha)
      +atualizarSenha(id, campos)
    }
    class RepositorioMySQL
    class RepositorioMemoria
    Repositorio <|.. RepositorioMySQL
    Repositorio <|.. RepositorioMemoria
    AtendimentoService ..> FilaService
    AtendimentoService ..> Repositorio
    SenhaService ..> Repositorio
    RelatorioService ..> Repositorio
    ExpedienteService ..> Repositorio
```
