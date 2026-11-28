import { useState } from 'react';
import api from '../../api/client.js';
import { hora12, pesos } from '../../utils/formato.js';
import EditorPartido from './EditorPartido.jsx';

export default function Grilla({ partidos, canchas, arbitros, seleccionadoId, onSeleccionar, accion, fechaLarga }) {
  const [editando, setEditando] = useState(null);
  const nombre = (id) => arbitros.find((a) => a.id === id)?.nombre ?? '…';
  if (!partidos.length) return <p className="vacio">No hay partidos esta semana. Programa el primero arriba.</p>;

  return [...new Set(partidos.map((p) => p.fecha))].map((fecha) => {
    const delDia = partidos.filter((p) => p.fecha === fecha);
    return (
      <div key={fecha}>
        <h3 className="dia">{fechaLarga(fecha)}</h3>
        <div className="columnas">
          {canchas.filter((c) => delDia.some((p) => p.canchaId === c.id)).map((c) => (
            <div key={c.id} className="bloque">
              <h4>{c.nombre}</h4>
              {delDia.filter((p) => p.canchaId === c.id).map((p) => {
                const activos = p.asignaciones.filter((a) => a.estado !== 'RECHAZADO');
                const rechazos = p.asignaciones.filter((a) => a.estado === 'RECHAZADO');
                return (
                  <article key={p.id} className={`partido ${p.id === seleccionadoId ? 'activo' : ''} ${p.estado.toLowerCase()}`}>
                    <button className="cabeza" onClick={() => onSeleccionar(p.id)} aria-pressed={p.id === seleccionadoId}>
                      <span className="hora">{hora12(p.hora)}</span>
                      <span>{p.equipoLocal} vs {p.equipoVisitante}</span>
                      <span className={`cupo ${activos.length === p.arbitrosRequeridos ? 'lleno' : ''}`}>{activos.length}/{p.arbitrosRequeridos}</span>
                    </button>
                    <div className="terna">
                      {activos.map((a) => (
                        <span key={a.arbitroId} className="ficha">
                          {nombre(a.arbitroId)}{a.estado === 'CONFIRMADO' ? ' ✓' : ''}
                          {p.estado === 'PROGRAMADO' && (
                            <button aria-label={`Quitar a ${nombre(a.arbitroId)}`}
                              onClick={() => accion(() => api.delete(`/admin/partidos/${p.id}/asignaciones/${a.arbitroId}`))}>×</button>
                          )}
                        </span>
                      ))}
                      {rechazos.map((a) => <span key={a.arbitroId} className="ficha rechazo">{nombre(a.arbitroId)} rechazó: {a.motivo}</span>)}
                    </div>
                    <div className="fila pie">
                      <select aria-label="Estado del partido" value={p.estado}
                        onChange={(e) => accion(() => api.patch(`/admin/partidos/${p.id}/estado`, { estado: e.target.value }))}>
                        {['PROGRAMADO', 'JUGADO', 'SUSPENDIDO', 'CANCELADO'].map((s) => <option key={s}>{s}</option>)}
                      </select>
                      <span className="tenue">{pesos(p.tarifa)} c/u</span>
                      {p.estado !== 'JUGADO' && (
                        <>
                          <button className="enlace" onClick={() => setEditando(editando === p.id ? null : p.id)}>Editar</button>
                          <button className="enlace peligro" onClick={() => window.confirm('¿Eliminar este partido?') && accion(() => api.delete(`/admin/partidos/${p.id}`))}>Eliminar</button>
                        </>
                      )}
                    </div>
                    {editando === p.id && <EditorPartido partido={p} accion={accion} onCerrar={() => setEditando(null)} />}
                  </article>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    );
  });
}
