import { useCallback, useEffect, useState } from 'react';
import api from '../api/client.js';

// GET con estado de carga; ignora respuestas que llegan tarde.
export function useCarga(url) {
  const [estado, setEstado] = useState({ url: null, datos: null, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!url) return undefined;
    let vigente = true;
    api.get(url)
      .then((r) => vigente && setEstado({ url, datos: r.data, error: null }))
      .catch((e) => vigente && setEstado({ url, datos: null, error: e.message }));
    return () => { vigente = false; };
  }, [url, version]);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);
  const actual = estado.url === url;
  return { datos: actual ? estado.datos : null, error: actual ? estado.error : null, recargar };
}
