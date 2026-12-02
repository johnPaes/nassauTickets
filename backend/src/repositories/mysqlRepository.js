/**
 * Repositorio MySQL 8.0 (driver mysql2).
 *
 * Concorrencia: as operacoes da fila rodam dentro de transacoes e usam
 * SELECT ... FOR UPDATE SKIP LOCKED, de modo que duas conexoes nunca
 * travam/pegam a mesma senha, mesmo com varias instancias do backend.
 */
const fs = require('node:fs');
const path = require('node:path');

const EM_ANDAMENTO = ['CHAMADA', 'CHAMADA_NOVAMENTE', 'EM_ATENDIMENTO'];

const CAMPOS = {
  usuarios: ['nome', 'login', 'senha_hash', 'perfil', 'ativo'],
  guiches: ['numero', 'descricao', 'ativo'],
  senhas: ['estado', 'chamada1_em', 'chamada2_em', 'inicio_em', 'fim_em', 'guiche',
    'atendente_id', 'motivo_encerramento'],
};

function montarSet(tabela, campos) {
  const permitidos = Object.keys(campos).filter((c) => CAMPOS[tabela].includes(c));
  if (!permitidos.length) return null;
  return {
    sql: permitidos.map((c) => `${c} = ?`).join(', '),
    valores: permitidos.map((c) => campos[c]),
  };
}

function lerScriptSchema() {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'database', 'schema.sql'), 'utf8');
  return sql
    .split('\n').filter((l) => !l.trim().startsWith('--')).join('\n')
    .split(';').map((s) => s.trim()).filter(Boolean);
}

class RepositorioMySQL {
  constructor(config, conexao = null, pool = null) {
    this.config = config;
    this.nome = 'mysql';
    this.con = conexao;
    this.pool = pool;
    this.pronto = Boolean(pool);
  }

  async init() {
    // carregado sob demanda: quem usa DB_DRIVER=arquivo nao precisa do mysql2
    // eslint-disable-next-line global-require
    const mysql = require('mysql2/promise');
    const { database, ...semBanco } = this.config;

    const admin = await mysql.createConnection({ ...semBanco, connectTimeout: 5000 });
    try {
      await admin.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4`);
    } catch (e) {
      // usuario sem permissao de CREATE: o banco precisa ter sido criado pelo DBA
      if (!['ER_DBACCESS_DENIED_ERROR', 'ER_SPECIFIC_ACCESS_DENIED_ERROR'].includes(e.code)) throw e;
    }
    await admin.end();

    this.pool = mysql.createPool({
      ...this.config,
      waitForConnections: true,
      connectionLimit: 10,
      dateStrings: true, // datas voltam como 'YYYY-MM-DD HH:MM:SS'
      timezone: 'local',
      connectTimeout: 5000,
    });
    for (const comando of lerScriptSchema()) {
      await this.pool.query(comando);
    }
    this.pronto = true;
  }

  async encerrar() {
    if (this.pool) await this.pool.end();
  }

  async q(sql, params = []) {
    const alvo = this.con || this.pool;
    const [resultado] = await alvo.query(sql, params);
    return resultado;
  }

  async saude() {
    await this.q('SELECT 1 AS ok');
    return true;
  }

  async transacao(fn) {
    const con = await this.pool.getConnection();
    try {
      await con.beginTransaction();
      const tx = new RepositorioMySQL(this.config, con, this.pool);
      const resultado = await fn(tx);
      await con.commit();
      return resultado;
    } catch (e) {
      await con.rollback().catch(() => {});
      throw e;
    } finally {
      con.release();
    }
  }

  async _primeiro(sql, params) {
    const linhas = await this.q(sql, params);
    return linhas[0] || null;
  }

  async _atualizar(tabela, id, campos) {
    const set = montarSet(tabela, campos);
    if (!set) return;
    await this.q(`UPDATE ${tabela} SET ${set.sql} WHERE id = ?`, [...set.valores, Number(id)]);
  }

  // ------------------------------------------------------------ usuarios
  obterUsuarioPorLogin(login) {
    return this._primeiro('SELECT * FROM usuarios WHERE login = ?', [login]);
  }

  obterUsuario(id) {
    return this._primeiro('SELECT * FROM usuarios WHERE id = ?', [Number(id)]);
  }

  listarUsuarios() {
    return this.q('SELECT * FROM usuarios ORDER BY nome');
  }

  async inserirUsuario(u) {
    const r = await this.q(
      'INSERT INTO usuarios (nome, login, senha_hash, perfil, ativo, criado_em) VALUES (?, ?, ?, ?, ?, ?)',
      [u.nome, u.login, u.senha_hash, u.perfil, u.ativo, u.criado_em],
    );
    return r.insertId;
  }

  atualizarUsuario(id, campos) { return this._atualizar('usuarios', id, campos); }

  // ------------------------------------------------------------- guiches
  listarGuiches() { return this.q('SELECT * FROM guiches ORDER BY numero'); }

  obterGuiche(id) { return this._primeiro('SELECT * FROM guiches WHERE id = ?', [Number(id)]); }

  obterGuichePorNumero(numero) {
    return this._primeiro('SELECT * FROM guiches WHERE numero = ?', [Number(numero)]);
  }

  async inserirGuiche(g) {
    const r = await this.q('INSERT INTO guiches (numero, descricao, ativo) VALUES (?, ?, ?)',
      [g.numero, g.descricao || null, g.ativo]);
    return r.insertId;
  }

  atualizarGuiche(id, campos) { return this._atualizar('guiches', id, campos); }

  // ---------------------------------------------------------- sequencias
  async proximaSequencia(dataRef, tipo) {
    const atual = await this._primeiro(
      'SELECT ultimo FROM sequencias WHERE data_ref = ? AND tipo = ? FOR UPDATE', [dataRef, tipo],
    );
    if (!atual) {
      await this.q('INSERT INTO sequencias (data_ref, tipo, ultimo) VALUES (?, ?, 1)', [dataRef, tipo]);
      return 1;
    }
    await this.q('UPDATE sequencias SET ultimo = ultimo + 1 WHERE data_ref = ? AND tipo = ?', [dataRef, tipo]);
    return Number(atual.ultimo) + 1;
  }

  // -------------------------------------------------------------- senhas
  async inserirSenha(s) {
    const r = await this.q(
      `INSERT INTO senhas (numero, tipo, sequencia, data_ref, estado, emitida_em, chamada1_em,
        chamada2_em, inicio_em, fim_em, guiche, atendente_id, motivo_encerramento, simulada)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [s.numero, s.tipo, s.sequencia, s.data_ref, s.estado, s.emitida_em, s.chamada1_em || null,
        s.chamada2_em || null, s.inicio_em || null, s.fim_em || null, s.guiche || null,
        s.atendente_id || null, s.motivo_encerramento || null, s.simulada || 0],
    );
    return r.insertId;
  }

  obterSenha(id) { return this._primeiro('SELECT * FROM senhas WHERE id = ?', [Number(id)]); }

  atualizarSenha(id, campos) { return this._atualizar('senhas', id, campos); }

  primeiraAguardando(dataRef, tipo) {
    return this._primeiro(
      `SELECT * FROM senhas
        WHERE data_ref = ? AND estado = 'AGUARDANDO' AND tipo = ?
        ORDER BY id LIMIT 1
        FOR UPDATE SKIP LOCKED`,
      [dataRef, tipo],
    );
  }

  listarSenhasPeriodo(inicio, fim) {
    return this.q('SELECT * FROM senhas WHERE data_ref BETWEEN ? AND ? ORDER BY id', [inicio, fim]);
  }

  listarAguardandoAte(dataRef) {
    return this.q(
      "SELECT * FROM senhas WHERE estado = 'AGUARDANDO' AND data_ref <= ? ORDER BY id FOR UPDATE",
      [dataRef],
    );
  }

  senhaEmAndamentoDoGuiche(guiche) {
    return this._primeiro(
      'SELECT * FROM senhas WHERE guiche = ? AND estado IN (?) ORDER BY id DESC LIMIT 1 FOR UPDATE',
      [Number(guiche), EM_ANDAMENTO],
    );
  }

  async contarFila(dataRef) {
    const linhas = await this.q(
      `SELECT tipo, COUNT(*) AS total FROM senhas
        WHERE data_ref = ? AND estado = 'AGUARDANDO' GROUP BY tipo`,
      [dataRef],
    );
    const r = { SP: 0, SE: 0, SG: 0 };
    for (const l of linhas) r[l.tipo] = Number(l.total);
    return r;
  }

  async removerSimuladas(dataRef) {
    const filtro = 'SELECT id FROM senhas WHERE data_ref = ? AND simulada = 1';
    await this.q(`DELETE FROM chamadas WHERE senha_id IN (${filtro})`, [dataRef]);
    await this.q(`DELETE FROM historico_estados WHERE senha_id IN (${filtro})`, [dataRef]);
    const r = await this.q('DELETE FROM senhas WHERE data_ref = ? AND simulada = 1', [dataRef]);
    return r.affectedRows;
  }

  // ------------------------------------------------------------ chamadas
  async inserirChamada(c) {
    const r = await this.q(
      `INSERT INTO chamadas (senha_id, numero, tipo, guiche, ultima_chamada, chamada_em)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [c.senha_id, c.numero, c.tipo, c.guiche, c.ultima_chamada, c.chamada_em],
    );
    return r.insertId;
  }

  ultimasChamadas(limite) {
    return this.q('SELECT * FROM chamadas ORDER BY id DESC LIMIT ?', [Number(limite)]);
  }

  // ----------------------------------------------------------- historico
  async inserirHistorico(h) {
    const r = await this.q(
      `INSERT INTO historico_estados (senha_id, estado_anterior, estado_novo, usuario_id, guiche, ocorrido_em)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [h.senha_id, h.estado_anterior, h.estado_novo, h.usuario_id || null, h.guiche || null, h.ocorrido_em],
    );
    return r.insertId;
  }

  listarHistorico(senhaId) {
    return this.q('SELECT * FROM historico_estados WHERE senha_id = ? ORDER BY id', [Number(senhaId)]);
  }

  // ------------------------------------------------------------ controle
  async obterControle(chave) {
    const l = await this._primeiro('SELECT valor FROM controle WHERE chave = ? FOR UPDATE', [chave]);
    return l ? l.valor : null;
  }

  async salvarControle(chave, valor) {
    const existe = await this._primeiro('SELECT chave FROM controle WHERE chave = ?', [chave]);
    if (existe) await this.q('UPDATE controle SET valor = ? WHERE chave = ?', [valor, chave]);
    else await this.q('INSERT INTO controle (chave, valor) VALUES (?, ?)', [chave, valor]);
  }
}

module.exports = { RepositorioMySQL, lerScriptSchema };
