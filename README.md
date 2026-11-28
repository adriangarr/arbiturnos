# ArbiTurnos

Programación semanal, disponibilidad y liquidación de pagos para la asociación de árbitros de Tame, Arauca.

## Arranque

```bash
cd server && npm install && npm test && npm run dev     # API en :4000, Swagger en /api/docs
cd client && npm install && npm run dev                 # Web en :5173
```

| Rol | Usuario | Contraseña de prueba |
|---|---|---|
| Designador | `admin` | `admin123` |
| Árbitro | `malaver`, `godoy`, `ramirez`, `nunez`, `garcia`, `victor`, `camargo`, `vega`, `sanchez`, `troncos` | `arbi123` |

En desarrollo se crean partidos de ejemplo en el fin de semana de la semana actual (equipos ficticios). `npm run reset-db` los vuelve a generar al reiniciar.

El servidor no lee `.env` por sí solo. Con Node 20.6 o superior: `node --env-file=.env src/index.js`.

## Integrarlo en tu proyecto

Copia `server/src`, `server/test` y `client/src` a tu proyecto, y compara los dos `package.json`, `vite.config.js` (tiene el proxy de `/api`) e `index.html`. El código usa módulos ES (`"type": "module"`). Está escrito para Express 4, React 18 y React Router 6.

## Datos que debes confirmar

Son supuestos míos para que el sistema funcione. Los tres primeros se editan en "Canchas".

| Cancha | Duración | Intervalo | Árbitros | Tarifa por árbitro |
|---|---|---|---|---|
| Sintética Allianz | 60 min | 60 min | 2 | $30.000 |
| Grama Villa Olímpica | 150 min | 150 min | 3 | $40.000 |
| Grama Sifalu | 75 min | 75 min | 1 | $35.000 |

Las tarifas son inventadas. La duración la igualé a la frecuencia que describiste; si en Villa Olímpica el partido termina antes de las 2.5 horas, bájala, porque afecta los cruces y el margen de traslado.

También asumí que solo se pagan los partidos marcados como `JUGADO`, que central y línea ganan lo mismo y que un turno sin confirmar se paga si el partido se jugó.

## Reglas implementadas

Las franjas incluyen la hora inicial y excluyen la final, así que 4:00-5:00 y 5:00-6:00 no se cruzan. El color se decide en este orden:

| Resultado | Condición | ¿Se puede asignar? |
|---|---|---|
| Rojo | Una excepción del árbitro toca la franja del partido | No |
| Amarillo (cruce) | Otro partido se solapa, en cualquier cancha | No |
| Amarillo (traslado) | Menos de 30 min hasta un partido en otra cancha, antes o después | Sí, con confirmación |
| Verde | Ningún caso anterior | Sí |

La etiqueta "Misma cancha" aparece cuando el partido anterior del árbitro ese día fue en esa cancha, aunque haya una pausa (6:30 y luego 9:30). Si es el siguiente, dice "Sigue en esta cancha". Los verdes se ordenan por menos partidos en la semana (lunes a domingo) y, en empate, va primero quien tiene "Misma cancha".

Además:

- El servidor recalcula el semáforo al asignar.
- No se admiten dos partidos cruzados en una cancha, ni más árbitros que el cupo.
- Un bloque se crea completo o no se crea.
- Al reprogramar, el sistema avisa qué árbitros quedan en conflicto. Si aceptas, los quita y los demás deben confirmar de nuevo.
- Rechazar un turno pide motivo, libera el cupo y queda visible en la grilla.
- Un árbitro no puede bloquear una franja donde ya tiene turno ni cambiar fechas pasadas.
- Cada partido guarda su duración y tarifa. Cambiar la cancha no altera lo ya programado.
- No se puede marcar como jugado un partido que no ha empezado, ni borrar uno jugado.

## Modelo de datos

```jsonc
{
  "usuarios": [{ "id": "usr-godoy", "usuario": "godoy", "nombre": "Godoy", "rol": "arbitro", "arbitroId": "arb-godoy", "passwordHash": "sal:hash" }],
  "arbitros": [{ "id": "arb-godoy", "nombre": "Godoy", "activo": true }],
  "canchas": [{ "id": "can-allianz", "nombre": "Cancha Sintética Allianz", "superficie": "SINTETICA",
    "duracionMin": 60, "intervaloMin": 60, "arbitrosPorDefecto": 2, "tarifa": 30000, "activa": true }],
  "partidos": [{ "id": "par-…", "canchaId": "can-allianz", "fecha": "2026-12-05", "hora": "16:00",
    "duracionMin": 60, "equipoLocal": "Equipo A", "equipoVisitante": "Equipo B",
    "arbitrosRequeridos": 2, "tarifa": 30000,
    "estado": "PROGRAMADO",            // JUGADO | SUSPENDIDO | CANCELADO
    "asignaciones": [{ "arbitroId": "arb-godoy", "estado": "PENDIENTE", "motivo": null }] }],  // CONFIRMADO | RECHAZADO
  "disponibilidad": [{ "arbitroId": "arb-vega", "fecha": "2026-12-05",
    "reglas": [{ "tipo": "DISPONIBLE_DESPUES_DE", "hora": "19:00" }] }]
}
```

Un día sin registro significa disponible. Solo "No disponible entre" admite varias franjas el mismo día. El semáforo y la liquidación se calculan al consultarlos y no se guardan.

## Endpoints (prefijo `/api`)

| Método y ruta | Uso |
|---|---|
| `POST /auth/login`, `GET /auth/me` | Sesión (JWT, 12 horas) |
| `GET, POST /admin/canchas`, `PUT /admin/canchas/:id` | Catálogo maestro |
| `GET /admin/arbitros` | Lista de árbitros |
| `GET, POST /admin/partidos` | Consultar por rango y crear |
| `POST /admin/partidos/bloque` | Crear un bloque |
| `PATCH, DELETE /admin/partidos/:id` | Editar o eliminar |
| `PATCH /admin/partidos/:id/estado` | Jugado, suspendido, cancelado |
| `GET /admin/partidos/:id/semaforo` | Semáforo del turno |
| `POST /admin/partidos/:id/asignaciones` | Asignar (`arbitroId`, `forzar`) |
| `DELETE /admin/partidos/:id/asignaciones/:arbitroId` | Quitar |
| `GET /admin/programacion/whatsapp?desde&hasta` | Texto de la grilla |
| `GET /admin/liquidaciones/:mes` | Liquidación `YYYY-MM` |
| `GET /me/resumen`, `GET /me/partidos` | Panel del árbitro |
| `GET /me/disponibilidad`, `PUT /me/disponibilidad/:fecha` | Excepciones (`reglas: []` borra) |
| `PATCH /me/partidos/:partidoId/confirmacion` | Confirmar o rechazar |

`/admin` exige rol de designador. `/me` toma el árbitro del token. Los errores llegan como `{ "error": { "codigo", "mensaje", "detalles" } }`.

## Estructura

```
server/
  src/
    domain/      reglas puras: semáforo, disponibilidad, liquidación, WhatsApp, horas
    services/    operaciones y validaciones; hash y JWT
    routes/      auth, admin, me
    middleware/  sesión, roles, errores
    data/        semilla y persistencia en JSON
    docs/        OpenAPI 3.0
  test/          pruebas de reglas (node:test)
client/src/
  api/ context/ hooks/ utils/ styles/ components/
  pages/         Login, admin/, arbitro/
```

## Mejoras propuestas (pendientes)

En orden de prioridad:

1. **Cambio de contraseña**, con clave temporal por árbitro. Hoy no existe y todos los árbitros comparten la clave inicial, así que uno podría entrar como otro.
2. **Base de datos real** (SQLite o PostgreSQL). El archivo JSON sirve para una sola instancia. En un hosting con disco temporal se pierde en cada despliegue. Mientras tanto, haz copias de `data/db.json`.
3. **Cierre de mes**: congelar la liquidación, registrar quién cobró y cuándo, y manejar ajustes o descuentos.
4. **Bitácora** de quién asignó, quitó o cambió un estado. Ayuda cuando hay reclamos por pagos.
5. **Borrador y publicar jornada**, para que los árbitros no vean una programación a medias.
6. **Roles de central y línea** con rotación, y tarifa distinta si aplica.
7. **Traslado por par de canchas**, en lugar de 30 minutos fijos.
8. **PWA** para instalarla en el celular y consultar la agenda con mala señal, y luego avisos de turnos nuevos.
9. **Excepciones repetidas** ("todos los martes antes de las 5").

## Antes de publicar

Usa HTTPS (sin él, el botón de WhatsApp muestra el texto para copiarlo a mano). Define `NODE_ENV=production`, `JWT_SECRET`, `ADMIN_PASSWORD`, `ARBITRO_PASSWORD` y `CORS_ORIGIN`. Si la web y la API quedan en dominios distintos, compila el cliente con `VITE_API_URL=https://tu-api/api`. El hosting debe responder `index.html` en todas las rutas del cliente.

El límite de intentos de acceso vive en memoria y es básico. Detrás de un proxy hay que configurar la IP real. El token se guarda en `localStorage`.
