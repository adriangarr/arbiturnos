// Semáforo de disponibilidad. Funciones puras: sin Express ni base de datos.
import { intervalo, seCruzan, semanaDe, hora12 } from './time.js';
import { bloqueoQueAfecta, describir } from './availability.js';

export const MARGEN_TRASLADO_MIN = 30;

export const asignacionActiva = (a) => a.estado !== 'RECHAZADO';
export const partidoVigente = (p) => p.estado === 'PROGRAMADO' || p.estado === 'JUGADO';

export function partidosDe(arbitroId, partidos) {
  return partidos.filter(
    (p) => partidoVigente(p) &&
      p.asignaciones.some((a) => a.arbitroId === arbitroId && asignacionActiva(a)),
  );
}

export function evaluarArbitro({ arbitroId, partido, partidos, disponibilidad, canchas, margen = MARGEN_TRASLADO_MIN }) {
  const franja = intervalo(partido);
  const nombreCancha = (id) => canchas.find((c) => c.id === id)?.nombre ?? 'otra cancha';
  const propios = partidosDe(arbitroId, partidos);
  const { desde, hasta } = semanaDe(partido.fecha);
  const partidosSemana = propios.filter((p) => p.fecha >= desde && p.fecha <= hasta).length;
  const otrosDelDia = propios.filter((p) => p.fecha === partido.fecha && p.id !== partido.id);
  const asignado = partido.asignaciones?.some((a) => a.arbitroId === arbitroId && asignacionActiva(a)) ?? false;
  const rechazo = partido.asignaciones?.find((a) => a.arbitroId === arbitroId && a.estado === 'RECHAZADO');

  // Partido inmediatamente anterior y siguiente del mismo día.
  const anterior = otrosDelDia
    .filter((p) => intervalo(p).fin <= franja.inicio)
    .sort((a, b) => intervalo(b).fin - intervalo(a).fin)[0];
  const siguiente = otrosDelDia
    .filter((p) => intervalo(p).inicio >= franja.fin)
    .sort((a, b) => intervalo(a).inicio - intervalo(b).inicio)[0];

  const etiquetas = [];
  if (anterior?.canchaId === partido.canchaId) etiquetas.push('Misma cancha');
  else if (siguiente?.canchaId === partido.canchaId) etiquetas.push('Sigue en esta cancha');
  if (rechazo) etiquetas.push('Rechazó este turno');

  const base = { arbitroId, partidosSemana, asignado, etiquetas };

  const reglas = disponibilidad
    .filter((d) => d.arbitroId === arbitroId && d.fecha === partido.fecha)
    .flatMap((d) => d.reglas);
  const bloqueo = bloqueoQueAfecta(reglas, franja);
  if (bloqueo) {
    return { ...base, color: 'ROJO', motivo: describir(bloqueo), forzable: false };
  }

  const cruce = otrosDelDia.find((p) => seCruzan(intervalo(p), franja));
  if (cruce) {
    return {
      ...base, color: 'AMARILLO', forzable: false,
      motivo: `Cruce: ${hora12(cruce.hora)} en ${nombreCancha(cruce.canchaId)}`,
    };
  }

  const sinMargen = otrosDelDia.find((p) => {
    if (p.canchaId === partido.canchaId) return false;
    const o = intervalo(p);
    const hueco = o.fin <= franja.inicio ? franja.inicio - o.fin : o.inicio - franja.fin;
    return hueco < margen;
  });
  if (sinMargen) {
    return {
      ...base, color: 'AMARILLO', forzable: true,
      motivo: `Sin ${margen} min de traslado: ${hora12(sinMargen.hora)} en ${nombreCancha(sinMargen.canchaId)}`,
    };
  }

  return { ...base, color: 'VERDE', motivo: 'Disponible', forzable: false };
}

const ORDEN = { VERDE: 0, AMARILLO: 1, ROJO: 2 };

export function calcularSemaforo({ arbitros, ...ctx }) {
  return arbitros
    .map((a) => ({ ...evaluarArbitro({ ...ctx, arbitroId: a.id }), nombre: a.nombre }))
    .sort((a, b) =>
      ORDEN[a.color] - ORDEN[b.color] ||
      a.partidosSemana - b.partidosSemana ||
      Number(b.etiquetas.includes('Misma cancha')) - Number(a.etiquetas.includes('Misma cancha')) ||
      a.nombre.localeCompare(b.nombre, 'es'),
    );
}
