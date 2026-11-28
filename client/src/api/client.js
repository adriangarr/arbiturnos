import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env?.VITE_API_URL || '/api', timeout: 15000 });

const CLAVE = 'arbiturnos.sesion';
export const sesion = {
  leer() { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch { return null; } },
  guardar(s) { try { localStorage.setItem(CLAVE, JSON.stringify(s)); } catch { /* sin almacenamiento */ } },
  borrar() { try { localStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ } },
};

let token = sesion.leer()?.token ?? null;
export const usarToken = (t) => { token = t; };

let alExpirar = () => {};
export const alExpirarSesion = (fn) => { alExpirar = fn; };

api.interceptors.request.use((cfg) => {
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});
api.interceptors.response.use((r) => r, (error) => {
  if (error.response?.status === 401 && token) alExpirar();
  const e = error.response?.data?.error;
  return Promise.reject(Object.assign(
    new Error(e?.mensaje || 'No hay conexión con el servidor.'),
    { codigo: e?.codigo, detalles: e?.detalles },
  ));
});

export default api;
