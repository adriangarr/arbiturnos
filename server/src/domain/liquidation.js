import { asignacionActiva } from './traffic.js';

// mes = 'YYYY-MM'. "causado" = partidos JUGADOS. "proyectado" = aún PROGRAMADOS.
export function liquidarMes({ mes, partidos, arbitros }) {
  const delMes = partidos.filter((p) => p.fecha.startsWith(`${mes}-`));
  const filas = arbitros.map((arb) => {
    const fila = { arbitroId: arb.id, nombre: arb.nombre, jugados: 0, causado: 0, programados: 0, proyectado: 0, detalle: [] };
    for (const p of delMes) {
      if (!p.asignaciones.some((a) => a.arbitroId === arb.id && asignacionActiva(a))) continue;
      if (p.estado === 'JUGADO') {
        fila.jugados += 1;
        fila.causado += p.tarifa;
        fila.detalle.push({ partidoId: p.id, fecha: p.fecha, hora: p.hora, canchaId: p.canchaId, tarifa: p.tarifa });
      } else if (p.estado === 'PROGRAMADO') {
        fila.programados += 1;
        fila.proyectado += p.tarifa;
      }
    }
    return fila;
  });
  filas.sort((a, b) => b.causado - a.causado || a.nombre.localeCompare(b.nombre, 'es'));
  const total = (k) => filas.reduce((s, f) => s + f[k], 0);
  return {
    mes,
    filas,
    totales: { jugados: total('jugados'), causado: total('causado'), programados: total('programados'), proyectado: total('proyectado') },
    pendientesPorCerrar: delMes.filter((p) => p.estado === 'PROGRAMADO').length,
  };
}
