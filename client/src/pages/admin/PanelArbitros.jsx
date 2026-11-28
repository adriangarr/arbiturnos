import api from '../../api/client.js';
import { fechaCorta, hora12 } from '../../utils/formato.js';

export default function PanelArbitros({ partido, semaforo, error, arbitros, partidos, accion }) {
  const conteo = (id) => partidos.filter((p) => ['PROGRAMADO', 'JUGADO'].includes(p.estado) &&
    p.asignaciones.some((a) => a.arbitroId === id && a.estado !== 'RECHAZADO')).length;

  const listo = partido && semaforo?.partidoId === partido.id;
  const lleno = listo && semaforo.asignados >= semaforo.cupo;
  const filas = listo
    ? semaforo.arbitros
    : arbitros.map((a) => ({ arbitroId: a.id, nombre: a.nombre, partidosSemana: conteo(a.id), etiquetas: [] }));

  function asignar(f) {
    if (f.color === 'AMARILLO' && !window.confirm(`${f.motivo}\n\n¿Asignar de todas formas?`)) return;
    accion(() => api.post(`/admin/partidos/${partido.id}/asignaciones`, { arbitroId: f.arbitroId, forzar: f.color === 'AMARILLO' }));
  }

  return (
    <aside className="panel" aria-label="Árbitros">
      <h3>Árbitros</h3>
      <p className="tenue">
        {partido
          ? `${fechaCorta(partido.fecha)}, ${hora12(partido.hora)} · ${listo ? `${semaforo.asignados}/${semaforo.cupo} asignados` : 'calculando…'}`
          : 'Toca un partido para ver quién puede pitarlo.'}
      </p>
      {error && <p className="aviso error">{error}</p>}
      <ul>
        {filas.map((f) => (
          <li key={f.arbitroId} className={f.color ? f.color.toLowerCase() : ''}>
            <div>
              <strong>{f.nombre}</strong>
              <span className="contador" title="Partidos en la semana">{f.partidosSemana}</span>
              {f.color && <small><b>{f.motivo}</b></small>}
              {f.etiquetas.map((e) => <em key={e}>{e}</em>)}
            </div>
            {listo && partido.estado === 'PROGRAMADO' && (f.asignado
              ? <button className="btn suave" onClick={() => accion(() => api.delete(`/admin/partidos/${partido.id}/asignaciones/${f.arbitroId}`))}>Quitar</button>
              : <button className="btn" onClick={() => asignar(f)}
                  disabled={lleno || f.color === 'ROJO' || (f.color === 'AMARILLO' && !f.forzable)}>Asignar</button>)}
          </li>
        ))}
      </ul>
    </aside>
  );
}
