import { Navigate, useLocation } from 'react-router-dom';
import { getRole, getToken } from '../utils/authStorage';

export default function ProtectedRoute({ children, allowedRoles = [] }) {
  const location = useLocation();

  const token = getToken();
  const role = getRole();

  // Kalau belum login, balik ke halaman login
  if (!token) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  // Kalau route butuh role, tapi role tidak ada di localStorage
  // biasanya karena user masih pakai session lama sebelum update kode login
  if (allowedRoles.length > 0 && !role) {
    return <Navigate to="/" replace />;
  }

  // Kalau role user tidak termasuk yang diizinkan,
  // arahkan balik ke dashboard
  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}