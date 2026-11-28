import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function AppHeader() {
  const { usuario, salir } = useAuth();
  return (
    <header className="barra">
      <strong className="marca">ArbiTurnos</strong>
      {usuario.rol === 'admin' && (
        <nav>
          <NavLink to="/admin" end>Programación</NavLink>
          <NavLink to="/admin/canchas">Canchas</NavLink>
          <NavLink to="/admin/liquidacion">Liquidación</NavLink>
        </nav>
      )}
      <div className="sesion">
        <span>{usuario.nombre}</span>
        <button className="btn suave" onClick={salir}>Salir</button>
      </div>
    </header>
  );
}
