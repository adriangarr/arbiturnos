import { useState } from 'react';
import { useCarga } from '../../hooks/useCarga.js';
import { fechaCorta, hora12, pesos } from '../../utils/formato.js';
import Aviso from '../../components/Aviso.jsx';
import MisPartidos from './MisPartidos.jsx';
import Disponibilidad from './Disponibilidad.jsx';

export default function PanelArbitro() {
  const [pestana, setPestana] = useState('partidos');
  const resumen = useCarga('/me/resumen');
  const partidos = useCarga('/me/partidos');
  const refrescar = () => { resumen.recargar(); partidos.recargar(); };
  const r = resumen.datos;

  return (
    <div className="movil">
      <Aviso aviso={(resumen.error || partidos.error) && { texto: resumen.error || partidos.error }} />
      {r && (
        <section className="resumen">
          <div className="hito">
            <span>Tu próximo partido</span>
            {r.proximo
              ? <><strong>{fechaCorta(r.proximo.fecha)}, {hora12(r.proximo.hora)}</strong><span>{r.proximo.cancha}</span></>
              : <strong>Sin turnos pendientes</strong>}
          </div>
          <div><span>Próximos turnos</span><strong>{r.proximosAsignados}</strong><small>{r.porConfirmar} por confirmar</small></div>
          <div><span>Acumulado del mes</span><strong>{pesos(r.acumulado)}</strong><small>{pesos(r.proyectado)} por jugar</small></div>
        </section>
      )}
      <div className="contenido-movil">
        {pestana === 'partidos'
          ? <MisPartidos partidos={partidos.datos} onCambio={refrescar} />
          : <Disponibilidad partidos={partidos.datos || []} />}
      </div>
      <nav className="pestanas">
        <button className={pestana === 'partidos' ? 'activa' : ''} onClick={() => setPestana('partidos')}>Mis partidos</button>
        <button className={pestana === 'disponibilidad' ? 'activa' : ''} onClick={() => setPestana('disponibilidad')}>Disponibilidad</button>
      </nav>
    </div>
  );
}
