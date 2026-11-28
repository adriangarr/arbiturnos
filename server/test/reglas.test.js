import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearSemilla } from '../src/data/seed.js';
import { calcularSemaforo } from '../src/domain/traffic.js';
import { liquidarMes } from '../src/domain/liquidation.js';
import { formatearGrilla } from '../src/domain/whatsapp.js';
import { semanaDe, ahoraLocal, esFecha } from '../src/domain/time.js';
import * as p from '../src/services/partidos.js';
import { guardarDisponibilidad, responderTurno, resumenDe } from '../src/services/arbitro.js';
import { crearStore } from '../src/data/store.js';

const DIA = '2026-12-05';
const AHORA = { fecha: '2026-12-01', hora: '08:00' };
const LUEGO = { fecha: '2026-12-07', hora: '08:00' };
const nueva = () => crearSemilla({ hoy: DIA, conDemo: false });
const en = (db, canchaId, hora, extra = {}) => p.crearPartido(db, { canchaId, fecha: DIA, hora, ...extra });
const luz = (db, partido, arb) => p.evaluar(db, partido, `arb-${arb}`);
const pon = (db, partido, arb, extra) => p.asignar(db, partido.id, { arbitroId: `arb-${arb}`, ...extra });
const codigo = (c) => (e) => e.codigo === c;

test('semilla: 10 árbitros, 3 canchas, todos en verde', () => {
  const db = nueva();
  const m = en(db, 'can-allianz', '16:00');
  const s = calcularSemaforo({ arbitros: db.arbitros, partido: m, partidos: db.partidos, disponibilidad: [], canchas: db.canchas });
  assert.equal(db.canchas.length, 3);
  assert.equal(s.length, 10);
  assert.ok(s.every((x) => x.color === 'VERDE'));
});

test('bloque Allianz 4 a 8 p. m. y turnos seguidos en la misma cancha', () => {
  const db = nueva();
  const b = p.crearBloque(db, { canchaId: 'can-allianz', fecha: DIA, horaInicio: '16:00', cantidad: 5 });
  assert.deepEqual(b.map((x) => x.hora), ['16:00', '17:00', '18:00', '19:00', '20:00']);
  pon(db, b[0], 'malaver');
  const ev = luz(db, b[1], 'malaver');
  assert.equal(ev.color, 'VERDE');
  assert.ok(ev.etiquetas.includes('Misma cancha'));
  pon(db, b[1], 'malaver');
});

test('6:30 y luego 9:30 en la misma cancha es válido', () => {
  const db = nueva();
  pon(db, en(db, 'can-allianz', '18:30'), 'godoy');
  const ev = luz(db, en(db, 'can-allianz', '21:30'), 'godoy');
  assert.equal(ev.color, 'VERDE');
  assert.ok(ev.etiquetas.includes('Misma cancha'));
});

test('cruce en otra cancha: amarillo y no se puede forzar', () => {
  const db = nueva();
  pon(db, en(db, 'can-allianz', '17:00'), 'godoy');
  const otro = en(db, 'can-sifalu', '17:30');
  assert.equal(luz(db, otro, 'godoy').color, 'AMARILLO');
  assert.throws(() => pon(db, otro, 'godoy', { forzar: true }), codigo('CRUCE_HORARIO'));
});

test('margen de traslado: 29 min amarillo, 30 min verde, antes y después', () => {
  const db = nueva();
  pon(db, en(db, 'can-allianz', '17:00'), 'godoy'); // 17:00-18:00
  assert.equal(luz(db, en(db, 'can-sifalu', '18:29'), 'godoy').color, 'AMARILLO');
  db.partidos.pop();
  assert.equal(luz(db, en(db, 'can-sifalu', '18:30'), 'godoy').color, 'VERDE');
  db.partidos.pop();
  const antes = en(db, 'can-sifalu', '15:45'); // termina 17:00
  assert.throws(() => pon(db, antes, 'godoy'), codigo('REQUIERE_CONFIRMACION'));
  pon(db, antes, 'godoy', { forzar: true });
});

test('excepciones: bordes de cada tipo', () => {
  const casos = [
    [{ tipo: 'NO_DISPONIBLE_TODO_EL_DIA' }, '08:00', 'ROJO'],
    [{ tipo: 'DISPONIBLE_DESPUES_DE', hora: '17:00' }, '16:00', 'ROJO'],
    [{ tipo: 'DISPONIBLE_DESPUES_DE', hora: '17:00' }, '17:00', 'VERDE'],
    [{ tipo: 'DISPONIBLE_ANTES_DE', hora: '17:00' }, '16:00', 'VERDE'],
    [{ tipo: 'DISPONIBLE_ANTES_DE', hora: '17:00' }, '16:30', 'ROJO'],
    [{ tipo: 'NO_DISPONIBLE_ENTRE', desde: '14:00', hasta: '16:00' }, '16:00', 'VERDE'],
    [{ tipo: 'NO_DISPONIBLE_ENTRE', desde: '14:00', hasta: '16:00' }, '15:30', 'ROJO'],
  ];
  for (const [regla, hora, color] of casos) {
    const db = nueva();
    guardarDisponibilidad(db, 'arb-vega', DIA, [regla], AHORA);
    assert.equal(luz(db, en(db, 'can-allianz', hora), 'vega').color, color, `${regla.tipo} ${hora}`);
  }
});

test('rojo bloquea aunque se fuerce; no se bloquea un turno ya asignado', () => {
  const db = nueva();
  const m = en(db, 'can-allianz', '16:00');
  guardarDisponibilidad(db, 'arb-vega', DIA, [{ tipo: 'NO_DISPONIBLE_TODO_EL_DIA' }], AHORA);
  assert.throws(() => pon(db, m, 'vega', { forzar: true }), codigo('NO_DISPONIBLE'));
  pon(db, m, 'godoy');
  assert.throws(() => guardarDisponibilidad(db, 'arb-godoy', DIA, [{ tipo: 'NO_DISPONIBLE_TODO_EL_DIA' }], AHORA), codigo('BLOQUEO_CON_TURNOS'));
});

test('cupo, duplicados, cancha ocupada y reducción de cupo', () => {
  const db = nueva();
  const m = en(db, 'can-allianz', '16:00');
  pon(db, m, 'godoy');
  assert.throws(() => pon(db, m, 'godoy'), codigo('YA_ASIGNADO'));
  pon(db, m, 'vega');
  assert.throws(() => pon(db, m, 'garcia'), codigo('CUPO_LLENO'));
  assert.throws(() => en(db, 'can-allianz', '16:30'), codigo('CANCHA_OCUPADA'));
  assert.throws(() => p.editarPartido(db, m.id, { arbitrosRequeridos: 1 }), codigo('CUPO_MENOR'));
});

test('un bloque con un choque no deja partidos a medias', () => {
  const store = crearStore({ semilla: nueva });
  store.tx((db) => en(db, 'can-allianz', '18:00'));
  assert.throws(() => store.tx((db) => p.crearBloque(db, { canchaId: 'can-allianz', fecha: DIA, horaInicio: '16:00', cantidad: 4 })), codigo('CANCHA_OCUPADA'));
  assert.equal(store.db.partidos.length, 1);
});

test('reprogramar exige liberar conflictos', () => {
  const store = crearStore({ semilla: nueva });
  const a = store.tx((db) => en(db, 'can-allianz', '16:00'));
  const b = store.tx((db) => en(db, 'can-sifalu', '19:00'));
  store.tx((db) => { pon(db, a, 'godoy'); pon(db, b, 'godoy'); });
  assert.throws(() => store.tx((db) => p.editarPartido(db, b.id, { hora: '16:15' })), codigo('REPROGRAMACION_CON_CONFLICTOS'));
  const r = store.tx((db) => p.editarPartido(db, b.id, { hora: '16:15', liberarConflictos: true }));
  assert.equal(r.asignaciones.length, 0);
});

test('rechazar un turno libera el cupo y no se paga', () => {
  const db = nueva();
  const m = en(db, 'can-sifalu', '16:00');
  pon(db, m, 'godoy');
  assert.throws(() => responderTurno(db, 'arb-godoy', m.id, { respuesta: 'RECHAZADO' }, AHORA), codigo('VALIDACION'));
  responderTurno(db, 'arb-godoy', m.id, { respuesta: 'RECHAZADO', motivo: 'Viaje' }, AHORA);
  pon(db, m, 'vega');
  p.cambiarEstado(db, m.id, 'JUGADO', LUEGO);
  const l = liquidarMes({ mes: '2026-12', partidos: db.partidos, arbitros: db.arbitros });
  assert.equal(l.filas.find((f) => f.arbitroId === 'arb-godoy').causado, 0);
  assert.equal(l.totales.causado, 35000);
});

test('liquidación: solo jugados; cambiar la cancha no altera lo ya creado', () => {
  const db = nueva();
  const a = en(db, 'can-allianz', '16:00');
  const b = en(db, 'can-allianz', '17:00');
  pon(db, a, 'godoy'); pon(db, b, 'godoy');
  assert.throws(() => p.cambiarEstado(db, a.id, 'JUGADO', AHORA), codigo('PARTIDO_FUTURO'));
  db.canchas[0].tarifa = 99999;
  p.cambiarEstado(db, a.id, 'JUGADO', LUEGO);
  const r = resumenDe(db, 'arb-godoy', { fecha: DIA, hora: '16:30' });
  assert.equal(r.acumulado, 30000);
  assert.equal(r.proyectado, 30000);
  assert.throws(() => p.eliminarPartido(db, a.id), codigo('PARTIDO_CERRADO'));
});

test('WhatsApp y utilidades de fecha', () => {
  const db = nueva();
  const m = en(db, 'can-allianz', '16:00', { equipoLocal: '*Llaneros*' });
  pon(db, m, 'nunez');
  const t = formatearGrilla({ partidos: db.partidos, canchas: db.canchas, arbitros: db.arbitros });
  assert.match(t, /Cancha Sintética Allianz/);
  assert.match(t, /Nuñez \/ _por asignar_/);
  assert.doesNotMatch(t, /\*Llaneros\*/);
  assert.deepEqual(semanaDe('2026-12-06'), { desde: '2026-11-30', hasta: '2026-12-06' });
  assert.equal(ahoraLocal('America/Bogota', new Date('2026-12-01T02:00:00Z')).fecha, '2026-11-30');
  assert.equal(esFecha('2026-02-30'), false);
});
