import { useEffect, useReducer } from 'react';
import { useCarga } from '../../hooks/useCarga.js';
import { programacionReducer, estadoInicial } from '../../context/programacionReducer.js';
import { fechaCorta, fechaLarga, hoy, lunesDe, sumarDias } from '../../utils/formato.js';
import Aviso from '../../components/Aviso.jsx';
import GeneradorPartidos from './GeneradorPartidos.jsx';
import Grilla from './Grilla.jsx';
import PanelArbitros from './PanelArbitros.jsx';
import BotonWhatsApp from './BotonWhatsApp.jsx';

export default function Programacion() {
  const [estado, dispatch] = useReducer(programacionReducer, lunesDe(hoy()), estadoInicial);
  const { lunes, partidoId, version, aviso } = estado;
  const domingo = sumarDias(lunes, 6);
  const rango = `desde=${lunes}&hasta=${domingo}`;

  const canchas = useCarga('/admin/canchas');
  const arbitros = useCarga('/admin/arbitros');
  const partidos = useCarga(`/admin/partidos?${rango}`);
  const semaforo = useCarga(partidoId ? `/admin/partidos/${partidoId}/semaforo` : null);

  const { recargar: recargarPartidos } = partidos;
  const { recargar: recargarSemaforo } = semaforo;
  useEffect(() => {
    if (!version) return;
    recargarPartidos();
    recargarSemaforo();
  }, [version, recargarPartidos, recargarSemaforo]);

  // Ejecuta una acción en la API y refresca grilla y semáforo.
  async function accion(peticion, exito) {
    try {
      await peticion();
      dispatch({ type: 'CAMBIO', aviso: exito && { tipo: 'ok', texto: exito } });
      return true;
    } catch (e) {
      dispatch({ type: 'AVISO', aviso: { texto: e.message } });
      return false;
    }
  }

  const seleccionado = partidos.datos?.find((p) => p.id === partidoId) ?? null;
  const error = partidos.error || canchas.error || arbitros.error;

  return (
    <div className="tablero">
      <section className="principal">
        <div className="fila entre">
          <div>
            <h2>Semana del {fechaCorta(lunes)} al {fechaCorta(domingo)}</h2>
            <div className="fila">
              <button className="btn suave" onClick={() => dispatch({ type: 'SEMANA', lunes: sumarDias(lunes, -7) })}>← Anterior</button>
              <button className="btn suave" onClick={() => dispatch({ type: 'SEMANA', lunes: lunesDe(hoy()) })}>Esta semana</button>
              <button className="btn suave" onClick={() => dispatch({ type: 'SEMANA', lunes: sumarDias(lunes, 7) })}>Siguiente →</button>
            </div>
          </div>
          <BotonWhatsApp rango={rango} />
        </div>
        <Aviso aviso={aviso || (error && { texto: error })} onCerrar={() => dispatch({ type: 'AVISO', aviso: null })} />
        {canchas.datos && (
          <GeneradorPartidos key={lunes} canchas={canchas.datos.filter((c) => c.activa)}
            fechaInicial={lunes <= hoy() && hoy() <= domingo ? hoy() : lunes} accion={accion} />
        )}
        {!partidos.datos && !error && <p className="tenue">Cargando programación…</p>}
        {partidos.datos && (
          <Grilla partidos={partidos.datos} canchas={canchas.datos || []} arbitros={arbitros.datos || []}
            seleccionadoId={partidoId} onSeleccionar={(id) => dispatch({ type: 'SELECCIONAR', id })}
            accion={accion} fechaLarga={fechaLarga} />
        )}
      </section>
      <PanelArbitros partido={seleccionado} semaforo={semaforo.datos} error={semaforo.error}
        arbitros={arbitros.datos || []} partidos={partidos.datos || []} accion={accion} />
    </div>
  );
}
