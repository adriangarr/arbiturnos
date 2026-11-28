import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { sesion, usarToken, alExpirarSesion } from '../api/client.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);
export const inicioDe = (u) => (u.rol === 'admin' ? '/admin' : '/arbitro');

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => sesion.leer()?.usuario ?? null);

  const salir = useCallback(() => {
    sesion.borrar();
    usarToken(null);
    setUsuario(null);
  }, []);

  useEffect(() => { alExpirarSesion(salir); }, [salir]);

  const entrar = useCallback(async (credenciales) => {
    const { data } = await api.post('/auth/login', credenciales);
    usarToken(data.token);
    sesion.guardar(data);
    setUsuario(data.usuario);
  }, []);

  const valor = useMemo(() => ({ usuario, entrar, salir }), [usuario, entrar, salir]);
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
