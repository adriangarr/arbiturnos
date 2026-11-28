// El árbitro solo accede a SUS datos: el id sale del token, nunca de la URL.
import { Router } from 'express';
import * as svc from '../services/arbitro.js';

export function meRoutes({ store, ahora }) {
  const r = Router();
  const id = (req) => req.usuario.arbitroId;

  r.get('/resumen', (req, res) => res.json(svc.resumenDe(store.db, id(req), ahora())));
  r.get('/partidos', (req, res) => res.json(svc.agendaDe(store.db, id(req), req.query.mes)));
  r.get('/disponibilidad', (req, res) => res.json(svc.disponibilidadDe(store.db, id(req), req.query.mes)));
  r.put('/disponibilidad/:fecha', (req, res) =>
    res.json(store.tx((db) => svc.guardarDisponibilidad(db, id(req), req.params.fecha, req.body?.reglas, ahora()))));
  r.patch('/partidos/:partidoId/confirmacion', (req, res) =>
    res.json(store.tx((db) => svc.responderTurno(db, id(req), req.params.partidoId, req.body || {}, ahora()))));
  return r;
}
