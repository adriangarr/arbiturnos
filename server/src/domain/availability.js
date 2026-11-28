import { aMinutos, esFecha, esHora, hora12, seCruzan } from './time.js';
import { invalido } from './errors.js';

export const TIPOS = [
  'DISPONIBLE_TODO_EL_DIA',
  'NO_DISPONIBLE_TODO_EL_DIA',
  'DISPONIBLE_DESPUES_DE',
  'DISPONIBLE_ANTES_DE',
  'NO_DISPONIBLE_ENTRE',
];

// Traduce una excepción a la franja BLOQUEADA, en minutos.
export function bloqueoDe(r) {
  switch (r.tipo) {
    case 'NO_DISPONIBLE_TODO_EL_DIA': return { inicio: 0, fin: 1440 };
    case 'DISPONIBLE_DESPUES_DE': return { inicio: 0, fin: aMinutos(r.hora) };
    case 'DISPONIBLE_ANTES_DE': return { inicio: aMinutos(r.hora), fin: 1440 };
    case 'NO_DISPONIBLE_ENTRE': return { inicio: aMinutos(r.desde), fin: aMinutos(r.hasta) };
    default: return null;
  }
}

export function describir(r) {
  switch (r.tipo) {
    case 'NO_DISPONIBLE_TODO_EL_DIA': return 'No disponible todo el día';
    case 'DISPONIBLE_DESPUES_DE': return `Disponible después de las ${hora12(r.hora)}`;
    case 'DISPONIBLE_ANTES_DE': return `Disponible antes de las ${hora12(r.hora)}`;
    case 'NO_DISPONIBLE_ENTRE': return `No disponible de ${hora12(r.desde)} a ${hora12(r.hasta)}`;
    default: return 'Disponible todo el día';
  }
}

export function validarRegla(r = {}) {
  if (!TIPOS.includes(r.tipo)) throw invalido('Tipo de disponibilidad no válido.');
  const regla = { tipo: r.tipo };
  if (r.tipo === 'DISPONIBLE_DESPUES_DE' || r.tipo === 'DISPONIBLE_ANTES_DE') {
    if (!esHora(r.hora)) throw invalido('Indica la hora en formato HH:mm.');
    regla.hora = r.hora;
  }
  if (r.tipo === 'NO_DISPONIBLE_ENTRE') {
    if (!esHora(r.desde) || !esHora(r.hasta) || r.desde >= r.hasta) {
      throw invalido('La franja necesita una hora inicial anterior a la final.');
    }
    regla.desde = r.desde;
    regla.hasta = r.hasta;
  }
  return regla;
}

// Reglas de un día. Solo "No disponible entre" admite varias (varias franjas).
export function validarDia(fecha, reglas) {
  if (!esFecha(fecha)) throw invalido('Fecha no válida.');
  if (!Array.isArray(reglas) || reglas.length > 6) throw invalido('Envía entre 0 y 6 reglas.');
  const limpias = reglas.map(validarRegla);
  if (limpias.length > 1 && limpias.some((r) => r.tipo !== 'NO_DISPONIBLE_ENTRE')) {
    throw invalido('Solo se pueden combinar varias franjas "No disponible entre".');
  }
  return limpias.filter((r) => r.tipo !== 'DISPONIBLE_TODO_EL_DIA');
}

export function bloqueoQueAfecta(reglas, franja) {
  return reglas.find((r) => {
    const b = bloqueoDe(r);
    return b && seCruzan(b, franja);
  });
}
