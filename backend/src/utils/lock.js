/**
 * Mutex simples baseado em Promises.
 *
 * Resolve o desafio de concorrencia: quando dois ou mais atendentes clicam
 * em "Chamar proxima" praticamente ao mesmo tempo, as requisicoes entram
 * numa fila e sao processadas UMA DE CADA VEZ. Assim duas mesas nunca
 * recebem a mesma senha. No MySQL ainda ha uma segunda protecao:
 * SELECT ... FOR UPDATE SKIP LOCKED dentro de uma transacao.
 */
class Mutex {
  constructor() {
    this.fila = Promise.resolve();
    this.pendentes = 0;
  }

  executar(tarefa) {
    this.pendentes += 1;
    const resultado = this.fila.then(() => tarefa());
    // a proxima tarefa espera esta terminar, com sucesso ou erro
    this.fila = resultado.catch(() => {}).finally(() => { this.pendentes -= 1; });
    return resultado;
  }
}

// Mutex unico para operacoes que alteram a fila de senhas
const mutexFila = new Mutex();

module.exports = { Mutex, mutexFila };
