import { useState } from 'react';
import api from '../../api/client.js';
import { useCarga } from '../../hooks/useCarga.js';
import Aviso from '../../components/Aviso.jsx';
import { pesos } from '../../utils/formato.js';

const NUEVA = { nombre: '', superficie: 'SINTETICA', duracionMin: 60, intervaloMin: 60, arbitrosPorDefecto: 2, tarifa: 30000, activa: true };
const NUMEROS = ['duracionMin', 'intervaloMin', 'arbitrosPorDefecto', 'tarifa'];

export default function Canchas() {
  const { datos, error, recargar } = useCarga('/admin/canchas');
  const [form, setForm] = useState(NUEVA);
  const [aviso, setAviso] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function guardar(e) {
    e.preventDefault();
    const cuerpo = { ...form };
    NUMEROS.forEach((k) => { cuerpo[k] = Number(cuerpo[k]); });
    try {
      await (form.id ? api.put(`/admin/canchas/${form.id}`, cuerpo) : api.post('/admin/canchas', cuerpo));
      setAviso({ tipo: 'ok', texto: 'Cancha guardada.' });
      setForm(NUEVA);
      recargar();
    } catch (err) {
      setAviso({ texto: err.message });
    }
  }

  const campo = (k, etiqueta, props) => (
    <label>{etiqueta}<input value={form[k]} onChange={set(k)} required {...props} /></label>
  );

  return (
    <div className="pagina">
      <h2>Catálogo de canchas</h2>
      <p className="tenue">Los cambios aplican a los partidos que programes desde ahora. Los ya creados conservan su duración y tarifa.</p>
      <Aviso aviso={aviso || (error && { texto: error })} />
      <form className="tarjeta rejilla" onSubmit={guardar}>
        {campo('nombre', 'Nombre', { maxLength: 80 })}
        <label>Superficie
          <select value={form.superficie} onChange={set('superficie')}>
            <option value="SINTETICA">Sintética</option><option value="GRAMA">Grama</option><option value="OTRA">Otra</option>
          </select>
        </label>
        {campo('duracionMin', 'Duración (min)', { type: 'number', min: 20, max: 240 })}
        {campo('intervaloMin', 'Intervalo en bloque (min)', { type: 'number', min: 20, max: 360 })}
        {campo('arbitrosPorDefecto', 'Árbitros por defecto', { type: 'number', min: 1, max: 3 })}
        {campo('tarifa', 'Tarifa por árbitro (COP)', { type: 'number', min: 0, step: 1000 })}
        <label className="check"><input type="checkbox" checked={form.activa} onChange={set('activa')} />Activa</label>
        <button className="btn">{form.id ? 'Guardar cambios' : 'Crear cancha'}</button>
        {form.id && <button type="button" className="btn suave" onClick={() => setForm(NUEVA)}>Cancelar</button>}
      </form>
      <div className="desplazable">
        <table>
          <thead><tr><th>Cancha</th><th>Duración</th><th>Intervalo</th><th>Árbitros</th><th>Tarifa</th><th>Estado</th><th /></tr></thead>
          <tbody>
            {datos?.map((c) => (
              <tr key={c.id}>
                <td>{c.nombre}</td><td>{c.duracionMin} min</td><td>{c.intervaloMin} min</td><td>{c.arbitrosPorDefecto}</td>
                <td>{pesos(c.tarifa)}</td><td>{c.activa ? 'Activa' : 'Inactiva'}</td>
                <td><button className="enlace" onClick={() => setForm(c)}>Editar</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
