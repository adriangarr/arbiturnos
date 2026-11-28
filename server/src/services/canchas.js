import { randomUUID } from 'node:crypto';
import { invalido, noEncontrado, conflicto } from '../domain/errors.js';

export function entero(v, min, max, campo) {
  if (!Number.isInteger(v) || v < min || v > max) throw invalido(`${campo}: debe ser un entero entre ${min} y ${max}.`);
  return v;
}
export function texto(v, campo, max = 80) {
  const t = typeof v === 'string' ? v.trim() : '';
  if (!t || t.length > max) throw invalido(`${campo}: es obligatorio (máximo ${max} caracteres).`);
  return t;
}

function validar(c) {
  if (!['SINTETICA', 'GRAMA', 'OTRA'].includes(c.superficie)) throw invalido('Superficie no válida.');
  if (typeof c.activa !== 'boolean') throw invalido('activa debe ser true o false.');
  return {
    nombre: texto(c.nombre, 'Nombre'),
    superficie: c.superficie,
    duracionMin: entero(c.duracionMin, 20, 240, 'Duración (min)'),
    intervaloMin: entero(c.intervaloMin, 20, 360, 'Intervalo entre partidos (min)'),
    arbitrosPorDefecto: entero(c.arbitrosPorDefecto, 1, 3, 'Cupo de árbitros'),
    tarifa: entero(c.tarifa, 0, 1_000_000, 'Tarifa (COP)'),
    activa: c.activa,
  };
}

function sinDuplicado(db, nombre, id) {
  if (db.canchas.some((c) => c.id !== id && c.nombre.toLowerCase() === nombre.toLowerCase())) {
    throw conflicto('CANCHA_DUPLICADA', 'Ya existe una cancha con ese nombre.');
  }
}

export function crearCancha(db, body) {
  const datos = validar({ activa: true, intervaloMin: body.duracionMin, ...body });
  sinDuplicado(db, datos.nombre);
  const cancha = { id: `can-${randomUUID()}`, ...datos };
  db.canchas.push(cancha);
  return cancha;
}

// Los cambios NO alteran partidos ya creados: cada partido guarda su duración y tarifa.
export function editarCancha(db, id, body) {
  const cancha = db.canchas.find((c) => c.id === id);
  if (!cancha) throw noEncontrado('La cancha no existe.');
  const datos = validar({ ...cancha, ...body });
  sinDuplicado(db, datos.nombre, id);
  return Object.assign(cancha, datos);
}
