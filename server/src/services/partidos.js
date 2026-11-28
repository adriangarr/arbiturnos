import { randomUUID } from 'node:crypto';
import { invalido, noEncontrado, conflicto } from '../domain/errors.js';
import { esFecha, esHora, aMinutos, aHora, intervalo, seCruzan, hora12 } from '../domain/time.js';
import { evaluarArbitro, asignacionActiva, partidoVigente } from '../domain/traffic.js';
import { entero, texto } from './canchas.js';

export const ESTADOS = ['PROGRAMADO', 'JUGADO', 'SUSPENDIDO', 'CANCELADO'];

export function buscarPartido(db, id) {
  const p = db.partidos.find((x) => x.id === id);
  if (!p) throw noEncontrado('El partido no existe.');
  return p;
}

function validarHorario(p) {
  if (!esFecha(p.fecha)) throw invalido('Fecha no válida (YYYY-MM-DD).');
  if (!esHora(p.hora)) throw invalido('Hora no válida (HH:mm).');
  if (intervalo(p).fin > 1440) throw invalido(`El partido de las ${hora12(p.hora)} terminaría después de la medianoche.`);
}

function sinChoqueDeCancha(db, p) {
  const choque = db.partidos.find((o) => o.id !== p.id && partidoVigente(o) &&
    o.canchaId === p.canchaId && o.fecha === p.fecha && seCruzan(intervalo(o), intervalo(p)));
  if (choque) {
    throw conflicto('CANCHA_OCUPADA', `La cancha ya tiene un partido a las ${hora12(choque.hora)} que se cruza con las ${hora12(p.hora)}.`);
  }
}

export function crearPartido(db, body) {
  const cancha = db.canchas.find((c) => c.id === body.canchaId);
  if (!cancha) throw invalido('Selecciona una cancha del catálogo.');
  if (!cancha.activa) throw invalido('La cancha está inactiva.');
  const partido = {
    id: `par-${randomUUID()}`,
    canchaId: cancha.id,
    fecha: body.fecha,
    hora: body.hora,
    duracionMin: cancha.duracionMin,
    equipoLocal: texto(body.equipoLocal || 'Por definir', 'Equipo local'),
    equipoVisitante: texto(body.equipoVisitante || 'Por definir', 'Equipo visitante'),
    arbitrosRequeridos: entero(body.arbitrosRequeridos ?? cancha.arbitrosPorDefecto, 1, 3, 'Árbitros requeridos'),
    tarifa: entero(body.tarifa ?? cancha.tarifa, 0, 1_000_000, 'Tarifa (COP)'),
    estado: 'PROGRAMADO',
    asignaciones: [],
  };
  validarHorario(partido);
  sinChoqueDeCancha(db, partido);
  db.partidos.push(partido);
  return partido;
}

// Bloque: N partidos en la misma cancha. Se crean todos o ninguno (usar dentro de tx).
export function crearBloque(db, { canchaId, fecha, horaInicio, cantidad, intervaloMin, encuentros = [], arbitrosRequeridos }) {
  const cancha = db.canchas.find((c) => c.id === canchaId);
  if (!cancha) throw invalido('Selecciona una cancha del catálogo.');
  if (!esHora(horaInicio)) throw invalido('Hora inicial no válida.');
  entero(cantidad, 1, 12, 'Cantidad de partidos');
  const paso = entero(intervaloMin ?? cancha.intervaloMin, 20, 360, 'Intervalo (min)');
  if (paso < cancha.duracionMin) {
    throw invalido(`El intervalo no puede ser menor que la duración del partido (${cancha.duracionMin} min).`);
  }
  if (!Array.isArray(encuentros)) throw invalido('encuentros debe ser una lista.');
  return Array.from({ length: cantidad }, (_, i) => {
    const inicio = aMinutos(horaInicio) + i * paso;
    if (inicio >= 1440) throw invalido('El bloque pasa de la medianoche.');
    return crearPartido(db, {
      canchaId, fecha, hora: aHora(inicio), arbitrosRequeridos,
      equipoLocal: encuentros[i]?.equipoLocal, equipoVisitante: encuentros[i]?.equipoVisitante,
    });
  });
}

export function editarPartido(db, id, body) {
  const p = buscarPartido(db, id);
  if (p.estado === 'JUGADO') throw conflicto('PARTIDO_CERRADO', 'Reabre el partido antes de editarlo.');
  const antes = { fecha: p.fecha, hora: p.hora };
  if (body.fecha !== undefined) p.fecha = body.fecha;
  if (body.hora !== undefined) p.hora = body.hora;
  if (body.equipoLocal !== undefined) p.equipoLocal = texto(body.equipoLocal, 'Equipo local');
  if (body.equipoVisitante !== undefined) p.equipoVisitante = texto(body.equipoVisitante, 'Equipo visitante');
  if (body.tarifa !== undefined) p.tarifa = entero(body.tarifa, 0, 1_000_000, 'Tarifa (COP)');
  if (body.arbitrosRequeridos !== undefined) {
    const n = entero(body.arbitrosRequeridos, 1, 3, 'Árbitros requeridos');
    const activos = p.asignaciones.filter(asignacionActiva).length;
    if (n < activos) throw conflicto('CUPO_MENOR', `Hay ${activos} árbitros asignados. Quita primero los que sobran.`);
    p.arbitrosRequeridos = n;
  }
  validarHorario(p);
  const cambioHorario = antes.fecha !== p.fecha || antes.hora !== p.hora;
  if (cambioHorario) {
    if (partidoVigente(p)) sinChoqueDeCancha(db, p);
    const afectados = p.asignaciones.filter(asignacionActiva)
      .map((a) => ({ a, ev: evaluar(db, p, a.arbitroId) }))
      .filter(({ ev }) => ev.color !== 'VERDE');
    if (afectados.length && !body.liberarConflictos) {
      throw conflicto('REPROGRAMACION_CON_CONFLICTOS', 'El nuevo horario genera conflictos con árbitros asignados.',
        afectados.map(({ a, ev }) => ({ arbitroId: a.arbitroId, color: ev.color, motivo: ev.motivo })));
    }
    const fuera = new Set(afectados.map(({ a }) => a.arbitroId));
    p.asignaciones = p.asignaciones
      .filter((a) => !fuera.has(a.arbitroId) && asignacionActiva(a))
      .map((a) => ({ ...a, estado: 'PENDIENTE', motivo: null })); // deben reconfirmar
  }
  return p;
}

export function cambiarEstado(db, id, estado, ahora) {
  const p = buscarPartido(db, id);
  if (!ESTADOS.includes(estado)) throw invalido('Estado no válido.');
  if (estado === 'JUGADO') {
    if (p.fecha > ahora.fecha || (p.fecha === ahora.fecha && p.hora > ahora.hora)) {
      throw conflicto('PARTIDO_FUTURO', 'No se puede marcar como jugado un partido que no ha empezado.');
    }
    if (!p.asignaciones.some(asignacionActiva)) throw conflicto('SIN_ARBITROS', 'El partido no tiene árbitros asignados.');
  }
  const reactivando = !partidoVigente(p) && (estado === 'PROGRAMADO' || estado === 'JUGADO');
  if (reactivando) {
    sinChoqueDeCancha(db, p);
    const malos = p.asignaciones.filter(asignacionActiva).filter((a) => {
      const ev = evaluar(db, p, a.arbitroId);
      return ev.color === 'ROJO' || (ev.color === 'AMARILLO' && !ev.forzable);
    });
    if (malos.length) p.asignaciones = p.asignaciones.filter((a) => !malos.includes(a));
  }
  p.estado = estado;
  return p;
}

export function eliminarPartido(db, id) {
  const p = buscarPartido(db, id);
  if (p.estado === 'JUGADO') throw conflicto('PARTIDO_CERRADO', 'Un partido jugado no se elimina: afecta la liquidación.');
  db.partidos = db.partidos.filter((x) => x.id !== id);
}

export const evaluar = (db, partido, arbitroId) =>
  evaluarArbitro({ arbitroId, partido, partidos: db.partidos, disponibilidad: db.disponibilidad, canchas: db.canchas });

// El servidor SIEMPRE recalcula el semáforo: no confía en lo que muestre el navegador.
export function asignar(db, partidoId, { arbitroId, forzar = false }) {
  const p = buscarPartido(db, partidoId);
  if (p.estado !== 'PROGRAMADO') throw conflicto('PARTIDO_CERRADO', 'Solo se asigna en partidos programados.');
  if (!db.arbitros.some((a) => a.id === arbitroId && a.activo)) throw noEncontrado('El árbitro no existe o está inactivo.');
  const activos = p.asignaciones.filter(asignacionActiva);
  if (activos.some((a) => a.arbitroId === arbitroId)) throw conflicto('YA_ASIGNADO', 'El árbitro ya está en este partido.');
  if (activos.length >= p.arbitrosRequeridos) throw conflicto('CUPO_LLENO', 'El partido ya tiene el cupo completo.');
  const ev = evaluar(db, p, arbitroId);
  if (ev.color === 'ROJO') throw conflicto('NO_DISPONIBLE', ev.motivo);
  if (ev.color === 'AMARILLO' && !(ev.forzable && forzar === true)) {
    throw conflicto(ev.forzable ? 'REQUIERE_CONFIRMACION' : 'CRUCE_HORARIO', ev.motivo);
  }
  p.asignaciones = p.asignaciones.filter((a) => a.arbitroId !== arbitroId);
  p.asignaciones.push({ arbitroId, estado: 'PENDIENTE', motivo: null });
  return p;
}

export function desasignar(db, partidoId, arbitroId) {
  const p = buscarPartido(db, partidoId);
  if (p.estado === 'JUGADO') throw conflicto('PARTIDO_CERRADO', 'Reabre el partido antes de cambiar la terna.');
  p.asignaciones = p.asignaciones.filter((a) => a.arbitroId !== arbitroId);
  return p;
}
