import { useState } from 'react';
import api from '../../api/client.js';
import { fechaLarga } from '../../utils/formato.js';
import Aviso from '../../components/Aviso.jsx';

const OPCIONES = [
  ['DISPONIBLE_TODO_EL_DIA', 'Disponible todo el día'],
  ['NO_DISPONIBLE_TODO_EL_DIA', 'No disponible todo el día'],
  ['DISPONIBLE_DESPUES_DE', 'Disponible después de…'],
  ['DISPONIBLE_ANTES_DE', 'Disponible antes de…'],
  ['NO_DISPONIBLE_ENTRE', 'No disponible entre…'],
];

export default function EditorDia({ fecha, reglas, onGuardado }) {
  const [tipo, setTipo] = useState(reglas[0]?.tipo || 'DISPONIBLE_TODO_EL_DIA');
  const [hora, setHora] = useState(reglas[0]?.hora || '17:00');
  const [franjas, setFranjas] = useState(() => {
    const f = reglas.filter((r) => r.tipo === 'NO_DISPONIBLE_ENTRE').map(({ desde, hasta }) => ({ desde, hasta }));
    return f.length ? f : [{ desde: '12:00', hasta: '14:00' }];
  });
  const [aviso, setAviso] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const cambiar = (i, k, v) => setFranjas(franjas.map((f, j) => (j === i ? { ...f, [k]: v } : f)));

  async function guardar(e) {
    e.preventDefault();
    let nuevas = [{ tipo }];
    if (tipo === 'DISPONIBLE_DESPUES_DE' || tipo === 'DISPONIBLE_ANTES_DE') nuevas = [{ tipo, hora }];
    if (tipo === 'NO_DISPONIBLE_ENTRE') nuevas = franjas.map((f) => ({ tipo, ...f }));
    setGuardando(true);
    try {
      await api.put(`/me/disponibilidad/${fecha}`, { reglas: nuevas });
      setAviso({ tipo: 'ok', texto: 'Disponibilidad guardada.' });
      onGuardado();
    } catch (err) {
      setAviso({ texto: err.message });
    }
    setGuardando(false);
  }

  return (
    <form className="tarjeta" onSubmit={guardar}>
      <h3 className="dia">{fechaLarga(fecha)}</h3>
      <fieldset>
        {OPCIONES.map(([valor, etiqueta]) => (
          <label key={valor} className="check">
            <input type="radio" name="tipo" checked={tipo === valor} onChange={() => setTipo(valor)} />{etiqueta}
          </label>
        ))}
      </fieldset>
      {(tipo === 'DISPONIBLE_DESPUES_DE' || tipo === 'DISPONIBLE_ANTES_DE') && (
        <label>Hora<input type="time" value={hora} onChange={(e) => setHora(e.target.value)} required /></label>
      )}
      {tipo === 'NO_DISPONIBLE_ENTRE' && (
        <>
          {franjas.map((f, i) => (
            <div key={i} className="fila">
              <label>Desde<input type="time" value={f.desde} onChange={(e) => cambiar(i, 'desde', e.target.value)} required /></label>
              <label>Hasta<input type="time" value={f.hasta} onChange={(e) => cambiar(i, 'hasta', e.target.value)} required /></label>
              {franjas.length > 1 && <button type="button" className="enlace peligro" onClick={() => setFranjas(franjas.filter((_, j) => j !== i))}>Quitar</button>}
            </div>
          ))}
          {franjas.length < 6 && <button type="button" className="enlace" onClick={() => setFranjas([...franjas, { desde: '18:00', hasta: '20:00' }])}>Agregar otra franja</button>}
        </>
      )}
      <Aviso aviso={aviso} />
      <button className="btn grande" disabled={guardando}>Guardar este día</button>
    </form>
  );
}
