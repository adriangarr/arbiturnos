// Hash de contraseñas (scrypt) y JWT HS256 con el módulo crypto de Node.
import { randomBytes, scryptSync, timingSafeEqual, createHmac } from 'node:crypto';

export function hashPassword(password) {
  const sal = randomBytes(16).toString('hex');
  return `${sal}:${scryptSync(password, sal, 32).toString('hex')}`;
}

export function verificarPassword(password, guardado) {
  const [sal, hash] = guardado.split(':');
  return timingSafeEqual(scryptSync(password, sal, 32), Buffer.from(hash, 'hex'));
}

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const firma = (datos, secreto) => createHmac('sha256', secreto).update(datos).digest('base64url');

export function firmarToken(payload, secreto, horas = 12) {
  const ahora = Math.floor(Date.now() / 1000);
  const datos = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ ...payload, iat: ahora, exp: ahora + horas * 3600 })}`;
  return `${datos}.${firma(datos, secreto)}`;
}

export function leerToken(token, secreto) {
  const [h, p, f] = String(token).split('.');
  if (!h || !p || !f) return null;
  const esperada = Buffer.from(firma(`${h}.${p}`, secreto));
  const recibida = Buffer.from(f);
  if (esperada.length !== recibida.length || !timingSafeEqual(esperada, recibida)) return null;
  const payload = JSON.parse(Buffer.from(p, 'base64url').toString());
  return payload.exp > Date.now() / 1000 ? payload : null;
}
