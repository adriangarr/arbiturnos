import { fechaLarga, hora12, aMinutos } from './time.js';
import { asignacionActiva, partidoVigente } from './traffic.js';

const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);

export function formatearGrilla({ partidos, canchas, arbitros }) {
  const lista = partidos.filter(partidoVigente)
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || aMinutos(a.hora) - aMinutos(b.hora));
  if (!lista.length) return '';
  const nombre = (id) => arbitros.find((a) => a.id === id)?.nombre ?? '¿?';
  // WhatsApp interpreta * _ ~ ` como formato: se quitan de los textos libres.
  const limpio = (t) => String(t).replace(/[*_~`\r\n]/g, ' ').trim();
  const lineas = ['⚽ *PROGRAMACIÓN ARBITRAL · TAME*'];

  for (const fecha of [...new Set(lista.map((p) => p.fecha))]) {
    lineas.push('', `📅 *${mayus(fechaLarga(fecha))}*`);
    const delDia = lista.filter((p) => p.fecha === fecha);
    for (const canchaId of [...new Set(delDia.map((p) => p.canchaId))]) {
      const cancha = canchas.find((c) => c.id === canchaId);
      lineas.push('', `🏟️ *${limpio(cancha?.nombre ?? 'Cancha')}*`);
      for (const p of delDia.filter((x) => x.canchaId === canchaId)) {
        const activos = p.asignaciones.filter(asignacionActiva).map((a) => nombre(a.arbitroId));
        const faltan = p.arbitrosRequeridos - activos.length;
        const jueces = [...activos, ...Array(Math.max(0, faltan)).fill('_por asignar_')].join(' / ');
        lineas.push(`• ${hora12(p.hora)}  ${limpio(p.equipoLocal)} vs ${limpio(p.equipoVisitante)}`, `   👤 ${jueces}`);
      }
    }
  }
  lineas.push('', 'Por favor confirmen su turno en ArbiTurnos.');
  return lineas.join('\n');
}
