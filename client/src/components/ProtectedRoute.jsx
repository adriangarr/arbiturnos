import { Navigate } from 'react-router-dom';
import { useAuth, inicioDe } from '../context/AuthContext.jsx';

// Solo es comodidad de navegación: la seguridad real está en el servidor.
export default function ProtectedRoute({ rol, children }) {
  const { usuario } = useAuth();
  if (!usuario) return <Navigate to="/login" replace />;
  if (usuario.rol !== rol) return <Navigate to={inicioDe(usuario)} replace />;
  return children;
}
