import { useState } from 'react';
import api from '../../api/client.js';
import { fechaLarga, hora12, hoy, pesos } from '../../utils/formato.js';
import Aviso from '../../components/Aviso.jsx';

const ESTADO = { PENDIENTE: 'Por confirmar', CONFIRMADO: 'Confirmado' };

export default function MisPartidos({ partidos, onCambio }) {
  const [verHistorial, setVerHistorial] = useState(false);
  const [rechazando, setRechazando] = useState(null);
  const [motivo, setMotivo] = useState('');
  const [aviso, setAviso] = useState(null);

  async function responder(id, respuesta) {
    try {
      await api.patch(`/me/partidos/${id}/confirmacion`, { respuesta, motivo });
      setAviso({ tipo: 'ok', texto: respuesta === 'CONFIRMADO' ? 'Turno confirmado.' : 'Turno rechazado. El designador lo verá en la grilla.' });
      setRechazando(null);
      setMotivo('');
      onCambio();
    } catch (e) {
      setAviso({ texto: e.message });
    }
  }

  if (!partidos) return <p className="tenue">Cargando tu agenda…</p>;
  const esProximo = (p) => p.estado === 'PROGRAMADO' && p.fecha >= hoy();
  const lista = verHistorial ? partidos.filter((p) => !esProximo(p)).reverse() : partidos.filter(esProximo);

  return (
    <>
      <div className="segmento">
        <button className={!verHistorial ? 'activa' : ''} onClick={() => setVerHistorial(false)}>Próximos</button>
        <button className={verHistorial ? 'activa' : ''} onClick={() => setVerHistorial(true)}>Historial</button>
      </div>
      <Aviso aviso={aviso} onCerrar={() => setAviso(null)} />
      {!lista.length && <p className="vacio">{verHistorial ? 'Todavía no hay partidos en tu historial.' : 'No tienes partidos próximos.'}</p>}
      {lista.map((p, i) => (
        <div key={p.id}>
          {p.fecha !== lista[i - 1]?.fecha && <h3 className="dia">{fechaLarga(p.fecha)}</h3>}
          <article className="tarjeta turno">
            <div className="fila entre">
              <span className="hora">{hora12(p.hora)}</span>
              <span className={`sello ${p.confirmacion.toLowerCase()}`}>{p.estado === 'PROGRAMADO' ? ESTADO[p.confirmacion] : p.estado}</span>
            </div>
            <strong>{p.cancha}</strong>
            <p>{p.equipoLocal} vs {p.equipoVisitante}</p>
            <p className="tenue">
              {p.companeros.length ? `Con ${p.companeros.map((c) => c.nombre).join(', ')}` : 'Sin compañeros asignados'} · {pesos(p.tarifa)}
            </p>
            {p.aviso && <p className="aviso alerta">{p.aviso}</p>}
            {esProximo(p) && rechazando !== p.id && (
              <div className="fila">
                {p.confirmacion === 'PENDIENTE' && <button className="btn grande" onClick={() => responder(p.id, 'CONFIRMADO')}>Confirmar turno</button>}
                <button className="btn suave grande" onClick={() => { setRechazando(p.id); setMotivo(''); }}>No puedo ir</button>
              </div>
            )}
            {rechazando === p.id && (
              <form onSubmit={(e) => { e.preventDefault(); responder(p.id, 'RECHAZADO'); }}>
                <label>¿Por qué no puedes?<input value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength="200" required /></label>
                <div className="fila">
                  <button className="btn grande">Rechazar turno</button>
                  <button type="button" className="btn suave grande" onClick={() => setRechazando(null)}>Volver</button>
                </div>
              </form>
            )}
          </article>
        </div>
      ))}
    </>
  );
}
