import { useState } from 'react';
import api from '../../api/client.js';
import { hora12 } from '../../utils/formato.js';

function horasDelBloque(inicio, cantidad, intervalo) {
  const [h, m] = inicio.split(':').map(Number);
  return Array.from({ length: Math.max(0, Math.min(cantidad, 12)) }, (_, i) => h * 60 + m + i * intervalo)
    .filter((t) => t < 1440)
    .map((t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`);
}

export default function GeneradorPartidos({ canchas, fechaInicial, accion }) {
  const [f, setF] = useState({ canchaId: '', fecha: fechaInicial, horaInicio: '16:00', cantidad: 1, intervaloMin: '', arbitros: '', encuentros: '' });
  const cancha = canchas.find((c) => c.id === f.canchaId) || canchas[0];
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  if (!cancha) return <p className="tenue">Crea una cancha activa para programar partidos.</p>;

  const intervalo = Number(f.intervaloMin) || cancha.intervaloMin;
  const horas = horasDelBloque(f.horaInicio || '00:00', Number(f.cantidad), intervalo);

  async function enviar(e) {
    e.preventDefault();
    const encuentros = f.encuentros.split('\n').map((linea) => {
      const [equipoLocal, ...resto] = linea.split(/\s+vs\.?\s+/i);
      return { equipoLocal: equipoLocal.trim(), equipoVisitante: resto.join(' vs ').trim() };
    });
    const ok = await accion(() => api.post('/admin/partidos/bloque', {
      canchaId: cancha.id, fecha: f.fecha, horaInicio: f.horaInicio, cantidad: Number(f.cantidad),
      intervaloMin: intervalo, arbitrosRequeridos: Number(f.arbitros) || cancha.arbitrosPorDefecto, encuentros,
    }), `${horas.length} partido(s) programado(s).`);
    if (ok) setF({ ...f, encuentros: '' });
  }

  return (
    <details className="tarjeta" open>
      <summary>Programar partidos</summary>
      <form className="rejilla" onSubmit={enviar}>
        <label>Cancha
          <select value={cancha.id} onChange={(e) => setF({ ...f, canchaId: e.target.value, intervaloMin: '', arbitros: '' })}>
            {canchas.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </label>
        <label>Fecha<input type="date" value={f.fecha} onChange={set('fecha')} required /></label>
        <label>Hora inicial<input type="time" value={f.horaInicio} onChange={set('horaInicio')} required /></label>
        <label>Partidos seguidos<input type="number" min="1" max="12" value={f.cantidad} onChange={set('cantidad')} required /></label>
        <label>Cada (min)<input type="number" min={cancha.duracionMin} max="360" value={f.intervaloMin} placeholder={cancha.intervaloMin} onChange={set('intervaloMin')} /></label>
        <label>Árbitros por partido
          <select value={f.arbitros || cancha.arbitrosPorDefecto} onChange={set('arbitros')}>
            {[1, 2, 3].map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <label className="ancho">Equipos (opcional, un partido por línea: Local vs Visitante)
          <textarea rows={Math.min(5, Math.max(2, horas.length))} value={f.encuentros} onChange={set('encuentros')} />
        </label>
        <p className="ancho tenue">Se crearán: {horas.map(hora12).join(' · ')}</p>
        <button className="btn">Programar</button>
      </form>
    </details>
  );
}
