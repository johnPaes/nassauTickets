/**
 * Repositorio em memoria, com gravacao opcional em arquivo JSON.
 *
 *  - DB_DRIVER=arquivo  -> os dados sobrevivem ao reinicio do backend
 *  - DB_DRIVER=memoria  -> usado pelos testes automatizados
 *
 * Implementa exatamente a mesma interface do repositorio MySQL.
 */
const fs = require('node:fs');
const path = require('node:path');

const EM_ANDAMENTO = ['CHAMADA', 'CHAMADA_NOVAMENTE', 'EM_ATENDIMENTO'];

function estruturaVazia() {
  return {
    seq: { usuarios: 0, guiches: 0, senhas: 0, chamadas: 0, historico: 0 },
    usuarios: [],
    guiches: [],
    sequencias: {},
    senhas: [],
    chamadas: [],
    historico: [],
    controle: {},
  };
}

const copia = (o) => (o ? { ...o } : null);

class RepositorioMemoria {
  constructor({ arquivo = null } = {}) {
    this.arquivo = arquivo;
    this.nome = arquivo ? 'arquivo' : 'memoria';
    this.dados = estruturaVazia();
    this.emTransacao = false;
    this.pronto = false;
  }

  async init() {
    if (this.arquivo && fs.existsSync(this.arquivo)) {
      const conteudo = JSON.parse(fs.readFileSync(this.arquivo, 'utf8'));
      this.dados = { ...estruturaVazia(), ...conteudo };
    }
    this.pronto = true;
  }

  async encerrar() { this._gravar(); }

  async saude() { return true; }

  _gravar() {
    if (!this.arquivo) return;
    fs.mkdirSync(path.dirname(this.arquivo), { recursive: true });
    const tmp = `${this.arquivo}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.dados));
    fs.renameSync(tmp, this.arquivo);
  }

  _alterado() {
    if (!this.emTransacao) this._gravar();
  }

  async transacao(fn) {
    const fotografia = structuredClone(this.dados);
    this.emTransacao = true;
    try {
      const resultado = await fn(this);
      this.emTransacao = false;
      this._gravar();
      return resultado;
    } catch (e) {
      this.dados = fotografia; // rollback
      this.emTransacao = false;
      throw e;
    }
  }

  _novoId(tabela) {
    this.dados.seq[tabela] += 1;
    return this.dados.seq[tabela];
  }

  // ------------------------------------------------------------ usuarios
  async obterUsuarioPorLogin(login) {
    return copia(this.dados.usuarios.find((u) => u.login === login));
  }

  async obterUsuario(id) {
    return copia(this.dados.usuarios.find((u) => u.id === Number(id)));
  }

  async listarUsuarios() {
    return this.dados.usuarios.map(copia).sort((a, b) => a.nome.localeCompare(b.nome));
  }

  async inserirUsuario(u) {
    const id = this._novoId('usuarios');
    this.dados.usuarios.push({ id, ...u });
    this._alterado();
    return id;
  }

  async atualizarUsuario(id, campos) {
    const u = this.dados.usuarios.find((x) => x.id === Number(id));
    if (u) Object.assign(u, campos);
    this._alterado();
  }

  // ------------------------------------------------------------- guiches
  async listarGuiches() {
    return this.dados.guiches.map(copia).sort((a, b) => a.numero - b.numero);
  }

  async obterGuiche(id) {
    return copia(this.dados.guiches.find((g) => g.id === Number(id)));
  }

  async obterGuichePorNumero(numero) {
    return copia(this.dados.guiches.find((g) => g.numero === Number(numero)));
  }

  async inserirGuiche(g) {
    const id = this._novoId('guiches');
    this.dados.guiches.push({ id, ...g });
    this._alterado();
    return id;
  }

  async atualizarGuiche(id, campos) {
    const g = this.dados.guiches.find((x) => x.id === Number(id));
    if (g) Object.assign(g, campos);
    this._alterado();
  }

  // ---------------------------------------------------------- sequencias
  async proximaSequencia(dataRef, tipo) {
    const chave = `${dataRef}|${tipo}`;
    this.dados.sequencias[chave] = (this.dados.sequencias[chave] || 0) + 1;
    this._alterado();
    return this.dados.sequencias[chave];
  }

  // -------------------------------------------------------------- senhas
  async inserirSenha(s) {
    const id = this._novoId('senhas');
    this.dados.senhas.push({
      chamada1_em: null, chamada2_em: null, inicio_em: null, fim_em: null,
      guiche: null, atendente_id: null, motivo_encerramento: null, simulada: 0,
      id, ...s,
    });
    this._alterado();
    return id;
  }

  async obterSenha(id) {
    return copia(this.dados.senhas.find((s) => s.id === Number(id)));
  }

  async atualizarSenha(id, campos) {
    const s = this.dados.senhas.find((x) => x.id === Number(id));
    if (s) Object.assign(s, campos);
    this._alterado();
  }

  async primeiraAguardando(dataRef, tipo) {
    return copia(this.dados.senhas.find(
      (s) => s.data_ref === dataRef && s.estado === 'AGUARDANDO' && s.tipo === tipo,
    ));
  }

  async listarSenhasPeriodo(inicio, fim) {
    return this.dados.senhas
      .filter((s) => s.data_ref >= inicio && s.data_ref <= fim)
      .map(copia);
  }

  async listarAguardandoAte(dataRef) {
    return this.dados.senhas
      .filter((s) => s.estado === 'AGUARDANDO' && s.data_ref <= dataRef)
      .map(copia);
  }

  async senhaEmAndamentoDoGuiche(guiche) {
    const lista = this.dados.senhas.filter(
      (s) => s.guiche === Number(guiche) && EM_ANDAMENTO.includes(s.estado),
    );
    return copia(lista[lista.length - 1]);
  }

  async contarFila(dataRef) {
    const r = { SP: 0, SE: 0, SG: 0 };
    for (const s of this.dados.senhas) {
      if (s.data_ref === dataRef && s.estado === 'AGUARDANDO') r[s.tipo] += 1;
    }
    return r;
  }

  async removerSimuladas(dataRef) {
    const ids = new Set(this.dados.senhas
      .filter((s) => s.data_ref === dataRef && s.simulada === 1).map((s) => s.id));
    this.dados.senhas = this.dados.senhas.filter((s) => !ids.has(s.id));
    this.dados.chamadas = this.dados.chamadas.filter((c) => !ids.has(c.senha_id));
    this.dados.historico = this.dados.historico.filter((h) => !ids.has(h.senha_id));
    this._alterado();
    return ids.size;
  }

  // ------------------------------------------------------------ chamadas
  async inserirChamada(c) {
    const id = this._novoId('chamadas');
    this.dados.chamadas.push({ id, ...c });
    this._alterado();
    return id;
  }

  async ultimasChamadas(limite) {
    return this.dados.chamadas.slice(-limite).reverse().map(copia);
  }

  // ----------------------------------------------------------- historico
  async inserirHistorico(h) {
    const id = this._novoId('historico');
    this.dados.historico.push({ id, ...h });
    this._alterado();
    return id;
  }

  async listarHistorico(senhaId) {
    return this.dados.historico.filter((h) => h.senha_id === Number(senhaId)).map(copia);
  }

  // ------------------------------------------------------------ controle
  async obterControle(chave) {
    return Object.prototype.hasOwnProperty.call(this.dados.controle, chave)
      ? this.dados.controle[chave] : null;
  }

  async salvarControle(chave, valor) {
    this.dados.controle[chave] = valor;
    this._alterado();
  }
}

module.exports = { RepositorioMemoria };
