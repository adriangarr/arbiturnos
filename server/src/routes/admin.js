// Rutas exclusivas del designador.
import { Router } from 'express';
import { invalido } from '../domain/errors.js';
import { esFecha, semanaDe } from '../domain/time.js';
import { calcularSemaforo, asignacionActiva, partidoVigente } from '../domain/traffic.js';
import { liquidarMes } from '../domain/liquidation.js';
import { formatearGrilla } from '../domain/whatsapp.js';
import { crearCancha, editarCancha } from '../services/canchas.js';
import * as svc from '../services/partidos.js';

function rango(query, ahora) {
  const base = semanaDe(ahora.fecha);
  const desde = query.desde || base.desde;
  const hasta = query.hasta || base.hasta;
  if (!esFecha(desde) || !esFecha(hasta) || desde > hasta) throw invalido('Rango de fechas no válido.');
  return { desde, hasta };
}
const enRango = (db, { desde, hasta }) =>
  db.partidos.filter((p) => p.fecha >= desde && p.fecha <= hasta)
    .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));

export function adminRoutes({ store, ahora }) {
  const r = Router();
  const body = (req) => req.body || {};

  r.get('/canchas', (_q, res) => res.json(store.db.canchas));
  r.post('/canchas', (req, res) => res.status(201).json(store.tx((db) => crearCancha(db, body(req)))));
  r.put('/canchas/:id', (req, res) => res.json(store.tx((db) => editarCancha(db, req.params.id, body(req)))));

  r.get('/arbitros', (_q, res) => res.json(store.db.arbitros));

  r.get('/partidos', (req, res) => res.json(enRango(store.db, rango(req.query, ahora()))));
  r.post('/partidos', (req, res) => res.status(201).json(store.tx((db) => svc.crearPartido(db, body(req)))));
  r.post('/partidos/bloque', (req, res) => res.status(201).json(store.tx((db) => svc.crearBloque(db, body(req)))));
  r.patch('/partidos/:id', (req, res) => res.json(store.tx((db) => svc.editarPartido(db, req.params.id, body(req)))));
  r.patch('/partidos/:id/estado', (req, res) =>
    res.json(store.tx((db) => svc.cambiarEstado(db, req.params.id, body(req).estado, ahora()))));
  r.delete('/partidos/:id', (req, res) => {
    store.tx((db) => svc.eliminarPartido(db, req.params.id));
    res.status(204).end();
  });

  r.get('/partidos/:id/semaforo', (req, res) => {
    const db = store.db;
    const partido = svc.buscarPartido(db, req.params.id);
    res.json({
      partidoId: partido.id,
      cupo: partido.arbitrosRequeridos,
      asignados: partido.asignaciones.filter(asignacionActiva).length,
      vigente: partidoVigente(partido),
      arbitros: calcularSemaforo({
        arbitros: db.arbitros.filter((a) => a.activo), partido,
        partidos: db.partidos, disponibilidad: db.disponibilidad, canchas: db.canchas,
      }),
    });
  });

  r.post('/partidos/:id/asignaciones', (req, res) =>
    res.status(201).json(store.tx((db) => svc.asignar(db, req.params.id, body(req)))));
  r.delete('/partidos/:id/asignaciones/:arbitroId', (req, res) =>
    res.json(store.tx((db) => svc.desasignar(db, req.params.id, req.params.arbitroId))));

  r.get('/programacion/whatsapp', (req, res) => {
    const db = store.db;
    res.json({ texto: formatearGrilla({ partidos: enRango(db, rango(req.query, ahora())), canchas: db.canchas, arbitros: db.arbitros }) });
  });

  r.get('/liquidaciones/:mes', (req, res) => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(req.params.mes)) throw invalido('Mes no válido (YYYY-MM).');
    res.json(liquidarMes({ mes: req.params.mes, partidos: store.db.partidos, arbitros: store.db.arbitros }));
  });
  return r;
}
