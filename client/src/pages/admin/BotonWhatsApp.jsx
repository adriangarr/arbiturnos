import { useEffect, useState } from 'react';
import api from '../../api/client.js';

export default function BotonWhatsApp({ rango }) {
  const [vista, setVista] = useState(null); // { texto, mensaje }
  useEffect(() => setVista(null), [rango]);

  async function copiar() {
    try {
      const { data } = await api.get(`/admin/programacion/whatsapp?${rango}`);
      if (!data.texto) return setVista({ texto: '', mensaje: 'No hay partidos para copiar.' });
      try {
        await navigator.clipboard.writeText(data.texto);
        setVista({ texto: data.texto, mensaje: 'Copiado. Pégalo en el grupo.' });
      } catch {
        // Sin HTTPS el navegador no deja usar el portapapeles.
        setVista({ texto: data.texto, mensaje: 'Selecciona el texto y cópialo.' });
      }
    } catch (e) {
      setVista({ texto: '', mensaje: e.message });
    }
    return undefined;
  }

  return (
    <div className="whatsapp">
      <button className="btn wa" onClick={copiar}>Copiar Grilla para WhatsApp</button>
      {vista && (
        <div className="tarjeta flotante">
          <p role="status">{vista.mensaje}</p>
          {vista.texto && <textarea readOnly rows="12" value={vista.texto} onFocus={(e) => e.target.select()} />}
          <button className="btn suave" onClick={() => setVista(null)}>Cerrar</button>
        </div>
      )}
    </div>
  );
}
