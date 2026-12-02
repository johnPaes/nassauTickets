/**
 * Hash de senhas (scrypt) e tokens assinados (HMAC-SHA256),
 * usando apenas o modulo nativo "crypto" do Node.js.
 */
const crypto = require('node:crypto');

function gerarHashSenha(senha) {
  const sal = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(senha), sal, 64).toString('hex');
  return `scrypt$${sal}$${hash}`;
}

function conferirSenha(senha, armazenado) {
  const [alg, sal, hash] = String(armazenado || '').split('$');
  if (alg !== 'scrypt' || !sal || !hash) return false;
  const calculado = crypto.scryptSync(String(senha), sal, 64);
  const esperado = Buffer.from(hash, 'hex');
  return esperado.length === calculado.length && crypto.timingSafeEqual(esperado, calculado);
}

const b64url = (buf) => Buffer.from(buf).toString('base64url');

function assinarToken(dados, segredo, horas) {
  const corpo = { ...dados, exp: Date.now() + horas * 3600 * 1000 };
  const payload = b64url(JSON.stringify(corpo));
  const assinatura = crypto.createHmac('sha256', segredo).update(payload).digest('base64url');
  return `${payload}.${assinatura}`;
}

function verificarToken(token, segredo) {
  if (!token || !token.includes('.')) return null;
  const [payload, assinatura] = token.split('.');
  const esperada = crypto.createHmac('sha256', segredo).update(payload).digest('base64url');
  const a = Buffer.from(assinatura || '');
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const dados = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!dados.exp || dados.exp < Date.now()) return null;
    return dados;
  } catch {
    return null;
  }
}

module.exports = { gerarHashSenha, conferirSenha, assinarToken, verificarToken };
