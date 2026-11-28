export const estadoInicial = (lunes) => ({ lunes, partidoId: null, aviso: null, version: 0 });

export function programacionReducer(estado, accion) {
  switch (accion.type) {
    case 'SEMANA': return { ...estado, lunes: accion.lunes, partidoId: null, aviso: null };
    case 'SELECCIONAR': return { ...estado, partidoId: accion.id, aviso: null };
    case 'CAMBIO': return { ...estado, version: estado.version + 1, aviso: accion.aviso ?? null };
    case 'AVISO': return { ...estado, aviso: accion.aviso };
    default: return estado;
  }
}
