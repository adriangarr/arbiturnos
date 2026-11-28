import { AppError } from '../domain/errors.js';
import { leerToken } from '../services/security.js';

export const autenticar = ({ store, secreto }) => (req, _res, next) => {
  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  let payload = null;
  try { payload = leerToken(token, secreto); } catch { /* token corrupto */ }
  const usuario = payload && store.db.usuarios.find((u) => u.id === payload.sub);
  if (!usuario) return next(new AppError(401, 'NO_AUTENTICADO', 'Inicia sesión de nuevo.'));
  req.usuario = usuario;
  next();
};

export const requiereRol = (rol) => (req, _res, next) =>
  next(req.usuario.rol === rol ? undefined : new AppError(403, 'SIN_PERMISO', 'No tienes permiso para esta acción.'));
