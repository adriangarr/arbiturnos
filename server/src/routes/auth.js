import { Router } from 'express';
import { AppError } from '../domain/errors.js';
import { verificarPassword, firmarToken } from '../services/security.js';
import { autenticar } from '../middleware/auth.js';

const publico = ({ id, usuario, nombre, rol, arbitroId }) => ({ id, usuario, nombre, rol, arbitroId });

export function authRoutes(deps) {
  const r = Router();
  const intentos = new Map(); // freno básico contra fuerza bruta

  r.post('/login', (req, res) => {
    const { usuario, password } = req.body || {};
    const clave = `${req.ip}|${String(usuario).toLowerCase()}`;
    const previo = intentos.get(clave);
    if (previo && previo.n >= 5 && Date.now() - previo.t < 60_000) {
      throw new AppError(429, 'DEMASIADOS_INTENTOS', 'Demasiados intentos. Espera un minuto.');
    }
    const u = deps.store.db.usuarios.find((x) => x.usuario === String(usuario || '').trim().toLowerCase());
    if (!u || typeof password !== 'string' || !verificarPassword(password, u.passwordHash)) {
      intentos.set(clave, { n: previo && Date.now() - previo.t < 60_000 ? previo.n + 1 : 1, t: Date.now() });
      throw new AppError(401, 'CREDENCIALES', 'Usuario o contraseña incorrectos.');
    }
    intentos.delete(clave);
    res.json({ token: firmarToken({ sub: u.id, rol: u.rol }, deps.secreto), usuario: publico(u) });
  });

  r.get('/me', autenticar(deps), (req, res) => res.json(publico(req.usuario)));
  return r;
}
