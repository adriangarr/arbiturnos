import { useState } from 'react';
import { useCarga } from '../../hooks/useCarga.js';
import { fechaCorta, hora12, hoy, nombreMes, pesos } from '../../utils/formato.js';
import Aviso from '../../components/Aviso.jsx';

export default function Liquidacion() {
  const [mes, setMes] = useState(hoy().slice(0, 7));
  const [abierto, setAbierto] = useState(null);
  const { datos, error } = useCarga(mes ? `/admin/liquidaciones/${mes}` : null);

  function descargarCSV() {
    const filas = [['Arbitro', 'Partidos jugados', 'Total COP'], ...datos.filas.map((f) => [f.nombre, f.jugados, f.causado])];
    // Evita que Excel interprete como fórmula un texto que empiece por = + - @
    const celda = (v) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const blob = new Blob(['﻿' + filas.map((f) => f.map(celda).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `liquidacion-${mes}.csv` });
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="pagina">
      <div className="fila entre">
        <h2>Liquidación mensual</h2>
        <div className="fila">
          <input type="month" value={mes} onChange={(e) => setMes(e.target.value)} aria-label="Mes" />
          <button className="btn suave" onClick={descargarCSV} disabled={!datos}>Descargar CSV</button>
        </div>
      </div>
      <Aviso aviso={error && { texto: error }} />
      {datos && (
        <>
          <p>Total por pagar de {nombreMes(mes)}: <strong className="cifra">{pesos(datos.totales.causado)}</strong></p>
          {datos.pendientesPorCerrar > 0 && (
            <Aviso aviso={{ tipo: 'alerta', texto: `Hay ${datos.pendientesPorCerrar} partido(s) en estado PROGRAMADO. No suman hasta que los marques como JUGADO.` }} />
          )}
          <div className="desplazable">
            <table>
              <thead><tr><th>Árbitro</th><th>Jugados</th><th>A pagar</th><th>Por jugar</th><th>Proyectado</th><th /></tr></thead>
              {datos.filas.map((f) => (
                <tbody key={f.arbitroId}>
                  <tr>
                    <td>{f.nombre}</td><td>{f.jugados}</td><td><strong>{pesos(f.causado)}</strong></td>
                    <td>{f.programados}</td><td>{pesos(f.proyectado)}</td>
                    <td>{f.jugados > 0 && <button className="enlace" onClick={() => setAbierto(abierto === f.arbitroId ? null : f.arbitroId)}>Detalle</button>}</td>
                  </tr>
                  {abierto === f.arbitroId && f.detalle.map((d) => (
                    <tr key={d.partidoId} className="detalle"><td colSpan="2">{fechaCorta(d.fecha)}, {hora12(d.hora)}</td><td colSpan="4">{pesos(d.tarifa)}</td></tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        </>
      )}
    </div>
  );
}
