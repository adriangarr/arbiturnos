import { useState } from 'react';
import api from '../../api/client.js';

export default function EditorPartido({ partido, accion, onCerrar }) {
  const [f, setF] = useState(partido);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function guardar(e) {
    e.preventDefault();
    const cambios = {
      fecha: f.fecha, hora: f.hora, equipoLocal: f.equipoLocal, equipoVisitante: f.equipoVisitante,
      arbitrosRequeridos: Number(f.arbitrosRequeridos), tarifa: Number(f.tarifa),
    };
    const url = `/admin/partidos/${partido.id}`;
    const ok = await accion(async () => {
      try {
        await api.patch(url, cambios);
      } catch (err) {
        if (err.codigo !== 'REPROGRAMACION_CON_CONFLICTOS') throw err;
        const lista = err.detalles.map((d) => `• ${d.motivo}`).join('\n');
        if (!window.confirm(`${err.message}\n${lista}\n\n¿Guardar y quitar esos árbitros?`)) throw err;
        await api.patch(url, { ...cambios, liberarConflictos: true });
      }
    }, 'Partido actualizado.');
    if (ok) onCerrar();
  }

  return (
    <form className="rejilla editor" onSubmit={guardar}>
      <label>Fecha<input type="date" value={f.fecha} onChange={set('fecha')} required /></label>
      <label>Hora<input type="time" value={f.hora} onChange={set('hora')} required /></label>
      <label>Local<input value={f.equipoLocal} onChange={set('equipoLocal')} required /></label>
      <label>Visitante<input value={f.equipoVisitante} onChange={set('equipoVisitante')} required /></label>
      <label>Árbitros<input type="number" min="1" max="3" value={f.arbitrosRequeridos} onChange={set('arbitrosRequeridos')} /></label>
      <label>Tarifa (COP)<input type="number" min="0" step="1000" value={f.tarifa} onChange={set('tarifa')} /></label>
      <button className="btn">Guardar</button>
      <button type="button" className="btn suave" onClick={onCerrar}>Cerrar</button>
    </form>
  );
}
