import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import Aviso from '../components/Aviso.jsx';

export default function Login() {
  const { entrar } = useAuth();
  const [form, setForm] = useState({ usuario: '', password: '' });
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function enviar(e) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      await entrar(form); // App redirige según el rol
    } catch (err) {
      setError({ texto: err.message });
      setEnviando(false);
    }
  }

  return (
    <div className="login">
      <form className="tarjeta" onSubmit={enviar}>
        <h1>ArbiTurnos</h1>
        <p className="tenue">Asociación de árbitros de Tame, Arauca</p>
        <Aviso aviso={error} />
        <label>Usuario
          <input name="usuario" autoComplete="username" autoCapitalize="none" value={form.usuario} onChange={cambiar} required />
        </label>
        <label>Contraseña
          <input name="password" type="password" autoComplete="current-password" value={form.password} onChange={cambiar} required />
        </label>
        <button className="btn" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </div>
  );
}
