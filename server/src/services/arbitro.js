// Operaciones que el árbitro hace sobre sus propios datos.
import { invalido, conflicto, noEncontrado } from '../domain/errors.js';
import { validarDia, bloqueoQueAfecta, describir } from '../domain/availability.js';
import { intervalo, hora12 } from '../domain/time.js';
import { partidosDe, asignacionActiva } from '../domain/traffic.js';
import { liquidarMes } from '../domain/liquidation.js';
import { buscarPartido, evaluar } from './partidos.js';

export function guardarDisponibilidad(db, arbitroId, fecha, reglas, ahora) {
  const limpias = validarDia(fecha, reglas);
  if (fecha < ahora.fecha) throw invalido('No se puede cambiar la disponibilidad de fechas pasadas.');
  const choques = partidosDe(arbitroId, db.partidos)
    .filter((p) => p.fecha === fecha && p.estado === 'PROGRAMADO' && bloqueoQueAfecta(limpias, intervalo(p)));
  if (choques.length) {
    throw conflicto('BLOQUEO_CON_TURNOS',
      `Ya tienes turno a las ${choques.map((p) => hora12(p.hora)).join(', ')}. Rechaza el turno en "Mis partidos" o habla con el designador.`,
      choques.map((p) => p.id));
  }
  db.disponibilidad = db.disponibilidad.filter((d) => !(d.arbitroId === arbitroId && d.fecha === fecha));
  if (limpias.length) db.disponibilidad.push({ arbitroId, fecha, reglas: limpias });
  return { fecha, reglas: limpias };
}

export const disponibilidadDe = (db, arbitroId, mes) =>
  db.disponibilidad
    .filter((d) => d.arbitroId === arbitroId && (!mes || d.fecha.startsWith(`${mes}-`)))
    .map((d) => ({ fecha: d.fecha, reglas: d.reglas.map((r) => ({ ...r, descripcion: describir(r) })) }));

export function responderTurno(db, arbitroId, partidoId, { respuesta, motivo }, ahora) {
  const p = buscarPartido(db, partidoId);
  const a = p.asignaciones.find((x) => x.arbitroId === arbitroId);
  if (!a) throw noEncontrado('No tienes este turno.');
  if (p.estado !== 'PROGRAMADO' || p.fecha < ahora.fecha) throw conflicto('PARTIDO_CERRADO', 'Este turno ya no admite cambios.');
  if (!['CONFIRMADO', 'RECHAZADO'].includes(respuesta)) throw invalido('Respuesta no válida.');
  if (!asignacionActiva(a)) throw conflicto('TURNO_RECHAZADO', 'Ya rechazaste este turno. El designador debe reasignarte.');
  if (respuesta === 'RECHAZADO' && !String(motivo ?? '').trim()) throw invalido('Escribe el motivo del rechazo.');
  a.estado = respuesta;
  a.motivo = respuesta === 'RECHAZADO' ? String(motivo).trim().slice(0, 200) : null;
  return a;
}

export function agendaDe(db, arbitroId, mes) {
  const nombre = (id) => db.arbitros.find((a) => a.id === id)?.nombre;
  return partidosDe(arbitroId, db.partidos)
    .filter((p) => !mes || p.fecha.startsWith(`${mes}-`))
    .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora))
    .map((p) => {
      const mia = p.asignaciones.find((a) => a.arbitroId === arbitroId);
      return {
        id: p.id, fecha: p.fecha, hora: p.hora, duracionMin: p.duracionMin, estado: p.estado,
        equipoLocal: p.equipoLocal, equipoVisitante: p.equipoVisitante, tarifa: p.tarifa,
        cancha: db.canchas.find((c) => c.id === p.canchaId)?.nombre,
        confirmacion: mia.estado,
        companeros: p.asignaciones.filter((a) => a.arbitroId !== arbitroId && asignacionActiva(a))
          .map((a) => ({ nombre: nombre(a.arbitroId), estado: a.estado })),
        aviso: p.estado === 'PROGRAMADO' && evaluar(db, p, arbitroId).color === 'AMARILLO' ? 'Poco margen de traslado' : null,
      };
    });
}

export function resumenDe(db, arbitroId, ahora) {
  const mes = ahora.fecha.slice(0, 7);
  const agenda = agendaDe(db, arbitroId);
  const proximos = agenda.filter((p) => p.estado === 'PROGRAMADO' && p.fecha + p.hora >= ahora.fecha + ahora.hora);
  const fila = liquidarMes({ mes, partidos: db.partidos, arbitros: db.arbitros.filter((a) => a.id === arbitroId) }).filas[0];
  return {
    mes,
    proximosAsignados: proximos.length,
    porConfirmar: proximos.filter((p) => p.confirmacion === 'PENDIENTE').length,
    proximo: proximos[0] ?? null,
    jugadosMes: fila.jugados,
    acumulado: fila.causado,
    proyectado: fila.proyectado,
  };
}
