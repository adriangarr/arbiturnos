const hora = { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$', example: '16:00' };
const fecha = { type: 'string', format: 'date', example: '2026-12-05' };
const str = { type: 'string' };
const int = { type: 'integer' };
const bool = { type: 'boolean' };
const obj = (properties, required = []) => ({ type: 'object', properties, ...(required.length && { required }) });
const ref = (n) => ({ $ref: `#/components/schemas/${n}` });

function op(tag, summary, { body, query = [], status = 200, publico = false } = {}) {
  return {
    tags: [tag], summary,
    ...(publico && { security: [] }),
    ...(body && { requestBody: { required: true, content: { 'application/json': { schema: body } } } }),
    parameters: query.map((name) => ({ in: 'query', name, schema: str })),
    responses: {
      [status]: { description: 'Correcto' },
      ...(!publico && { 401: { description: 'No autenticado' }, 403: { description: 'Sin permiso' } }),
      400: { description: 'Datos no válidos' },
      409: { description: 'Regla de negocio incumplida', content: { 'application/json': { schema: ref('Error') } } },
    },
  };
}
const conId = (ruta, metodos) => {
  const params = [...ruta.matchAll(/\{(\w+)\}/g)].map((m) => ({ in: 'path', name: m[1], required: true, schema: str }));
  for (const m of Object.values(metodos)) m.parameters = [...params, ...m.parameters];
  return metodos;
};

const paths = {
  '/auth/login': { post: op('Auth', 'Iniciar sesión', { publico: true, body: obj({ usuario: str, password: str }, ['usuario', 'password']) }) },
  '/auth/me': { get: op('Auth', 'Usuario autenticado') },
  '/admin/canchas': {
    get: op('Canchas', 'Catálogo maestro'),
    post: op('Canchas', 'Crear cancha', { body: ref('Cancha'), status: 201 }),
  },
  '/admin/canchas/{id}': { put: op('Canchas', 'Editar o desactivar cancha', { body: ref('Cancha') }) },
  '/admin/arbitros': { get: op('Árbitros', 'Lista de árbitros') },
  '/admin/partidos': {
    get: op('Partidos', 'Partidos de un rango (por defecto, semana actual)', { query: ['desde', 'hasta'] }),
    post: op('Partidos', 'Crear un partido', { status: 201, body: obj({ canchaId: str, fecha, hora, equipoLocal: str, equipoVisitante: str, arbitrosRequeridos: int, tarifa: int }, ['canchaId', 'fecha', 'hora']) }),
  },
  '/admin/partidos/bloque': {
    post: op('Partidos', 'Crear un bloque (todo o nada)', { status: 201, body: obj({ canchaId: str, fecha, horaInicio: hora, cantidad: int, intervaloMin: int, arbitrosRequeridos: int, encuentros: { type: 'array', items: obj({ equipoLocal: str, equipoVisitante: str }) } }, ['canchaId', 'fecha', 'horaInicio', 'cantidad']) }),
  },
  '/admin/partidos/{id}': {
    patch: op('Partidos', 'Editar o reprogramar', { body: obj({ fecha, hora, equipoLocal: str, equipoVisitante: str, arbitrosRequeridos: int, tarifa: int, liberarConflictos: bool }) }),
    delete: op('Partidos', 'Eliminar (no aplica a jugados)', { status: 204 }),
  },
  '/admin/partidos/{id}/estado': { patch: op('Partidos', 'Cambiar estado', { body: obj({ estado: { type: 'string', enum: ['PROGRAMADO', 'JUGADO', 'SUSPENDIDO', 'CANCELADO'] } }, ['estado']) }) },
  '/admin/partidos/{id}/semaforo': { get: op('Asignación', 'Semáforo de los árbitros para el partido') },
  '/admin/partidos/{id}/asignaciones': { post: op('Asignación', 'Asignar árbitro', { status: 201, body: obj({ arbitroId: str, forzar: bool }, ['arbitroId']) }) },
  '/admin/partidos/{id}/asignaciones/{arbitroId}': { delete: op('Asignación', 'Quitar árbitro') },
  '/admin/programacion/whatsapp': { get: op('Programación', 'Texto para WhatsApp', { query: ['desde', 'hasta'] }) },
  '/admin/liquidaciones/{mes}': { get: op('Liquidación', 'Liquidación mensual (YYYY-MM)') },
  '/me/resumen': { get: op('Mi panel', 'Resumen del árbitro') },
  '/me/partidos': { get: op('Mi panel', 'Mi agenda', { query: ['mes'] }) },
  '/me/disponibilidad': { get: op('Mi panel', 'Mis excepciones', { query: ['mes'] }) },
  '/me/disponibilidad/{fecha}': { put: op('Mi panel', 'Reemplazar las reglas de un día ([] = disponible)', { body: obj({ reglas: { type: 'array', items: ref('Regla') } }, ['reglas']) }) },
  '/me/partidos/{partidoId}/confirmacion': { patch: op('Mi panel', 'Confirmar o rechazar turno', { body: obj({ respuesta: { type: 'string', enum: ['CONFIRMADO', 'RECHAZADO'] }, motivo: str }, ['respuesta']) }) },
};
for (const [ruta, metodos] of Object.entries(paths)) conId(ruta, metodos);

export const openapi = {
  openapi: '3.0.3',
  info: { title: 'ArbiTurnos API', version: '1.0.0' },
  servers: [{ url: '/api' }],
  security: [{ bearer: [] }],
  components: {
    securitySchemes: { bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Cancha: obj({ nombre: str, superficie: { type: 'string', enum: ['SINTETICA', 'GRAMA', 'OTRA'] }, duracionMin: int, intervaloMin: int, arbitrosPorDefecto: { type: 'integer', minimum: 1, maximum: 3 }, tarifa: int, activa: bool }),
      Regla: obj({ tipo: { type: 'string', enum: ['DISPONIBLE_TODO_EL_DIA', 'NO_DISPONIBLE_TODO_EL_DIA', 'DISPONIBLE_DESPUES_DE', 'DISPONIBLE_ANTES_DE', 'NO_DISPONIBLE_ENTRE'] }, hora, desde: hora, hasta: hora }, ['tipo']),
      Error: obj({ error: obj({ codigo: str, mensaje: str, detalles: {} }) }),
    },
  },
  paths,
};
