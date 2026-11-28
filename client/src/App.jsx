import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth, inicioDe } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AppHeader from './components/AppHeader.jsx';
import Login from './pages/Login.jsx';
import Programacion from './pages/admin/Programacion.jsx';
import Canchas from './pages/admin/Canchas.jsx';
import Liquidacion from './pages/admin/Liquidacion.jsx';
import PanelArbitro from './pages/arbitro/PanelArbitro.jsx';

const Layout = ({ rol, children }) => (
  <ProtectedRoute rol={rol}>
    <AppHeader />
    <main className="contenido">{children}</main>
  </ProtectedRoute>
);

export default function App() {
  const { usuario } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={usuario ? <Navigate to={inicioDe(usuario)} replace /> : <Login />} />
      <Route path="/admin" element={<Layout rol="admin"><Programacion /></Layout>} />
      <Route path="/admin/canchas" element={<Layout rol="admin"><Canchas /></Layout>} />
      <Route path="/admin/liquidacion" element={<Layout rol="admin"><Liquidacion /></Layout>} />
      <Route path="/arbitro" element={<Layout rol="arbitro"><PanelArbitro /></Layout>} />
      <Route path="*" element={<Navigate to={usuario ? inicioDe(usuario) : '/login'} replace />} />
    </Routes>
  );
}
