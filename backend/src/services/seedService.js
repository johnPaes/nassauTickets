/** Cria os dados iniciais na primeira execucao (usuarios de exemplo e guiches). */
const { agora } = require('../utils/relogio');
const { dataHoraSQL } = require('../utils/datas');
const { gerarHashSenha } = require('../utils/seguranca');

const USUARIOS_INICIAIS = [
  { nome: 'Ana Souza', login: 'ana', perfil: 'GESTOR' },
  { nome: 'Bruno Lima', login: 'bruno', perfil: 'ATENDENTE' },
  { nome: 'Carla Mendes', login: 'carla', perfil: 'ATENDENTE' },
];
const SENHA_INICIAL = 'senha123';

async function popular(repositorio) {
  if ((await repositorio.listarUsuarios()).length === 0) {
    for (const u of USUARIOS_INICIAIS) {
      await repositorio.inserirUsuario({
        ...u, senha_hash: gerarHashSenha(SENHA_INICIAL), ativo: 1, criado_em: dataHoraSQL(agora()),
      });
    }
    console.log(`[seed] Usuarios criados: ana (gestor), bruno, carla - senha "${SENHA_INICIAL}"`);
  }
  if ((await repositorio.listarGuiches()).length === 0) {
    for (let n = 1; n <= 4; n += 1) {
      await repositorio.inserirGuiche({ numero: n, descricao: `Guichê ${n}`, ativo: 1 });
    }
    console.log('[seed] Guichês 1 a 4 criados.');
  }
}

module.exports = { popular, USUARIOS_INICIAIS, SENHA_INICIAL };
