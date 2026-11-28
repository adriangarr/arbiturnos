import { useState } from 'react';
import { useCarga } from '../../hooks/useCarga.js';
import { fechaLarga, hoy, nombreMes, sumarDias, sumarMes } from '../../utils/formato.js';
import EditorDia from './EditorDia.jsx';

export default function Disponibilidad({ partidos }) {
  const [mes, setMes] = useState(hoy().slice(0, 7));
  const [dia, setDia] = useState(null);
  const { datos, error, recargar } = useCarga(`/me/disponibilidad?mes=${mes}`);

  const primero = `${mes}-01`;
  const huecos = (new Date(`${primero}T12:00:00Z`).getUTCDay() + 6) % 7;
  const dias = [];
  for (let f = primero; f.startsWith(mes); f = sumarDias(f, 1)) dias.push(f);
  const reglasDe = (f) => datos?.find((d) => d.fecha === f)?.reglas ?? [];
  const tipoDe = (f) => {
    const r = reglasDe(f);
    if (!r.length) return '';
    return r[0].tipo === 'NO_DISPONIBLE_TODO_EL_DIA' ? 'bloqueado' : 'parcial';
  };

  return (
    <>
      <h2>Disponibilidad Avanzada</h2>
      <p className="tenue">Estás disponible todos los días. Toca solo los días en que no puedas pitar.</p>
      <div className="fila entre">
        <button className="btn suave" onClick={() => { setMes(sumarMes(mes, -1)); setDia(null); }} aria-label="Mes anterior">←</button>
        <strong className="mes">{nombreMes(mes)}</strong>
        <button className="btn suave" onClick={() => { setMes(sumarMes(mes, 1)); setDia(null); }} aria-label="Mes siguiente">→</button>
      </div>
      {error && <p className="aviso error">{error}</p>}
      <div className="calendario">
        {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <span key={i} className="nombre-dia">{d}</span>)}
        {Array.from({ length: huecos }, (_, i) => <span key={`h${i}`} />)}
        {dias.map((f) => (
          <button key={f} disabled={f < hoy() || !datos} onClick={() => setDia(f)}
            aria-label={fechaLarga(f)}
            className={[tipoDe(f), f === dia ? 'elegido' : '', f === hoy() ? 'hoy' : ''].join(' ')}>
            {Number(f.slice(8))}
            {partidos.some((p) => p.fecha === f && p.estado === 'PROGRAMADO') && <i title="Tienes turno" />}
          </button>
        ))}
      </div>
      <p className="leyenda"><span className="muestra bloqueado" />Todo el día<span className="muestra parcial" />Parcial<span className="punto" />Con turno</p>
      {dia && datos && <EditorDia key={dia} fecha={dia} reglas={reglasDe(dia)} onGuardado={recargar} />}
    </>
  );
}
