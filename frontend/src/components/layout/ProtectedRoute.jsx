import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import PageLoader from '../common/PageLoader';

export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader />;

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.roles?.length > 1 && !user.activeRole) {
    return <Navigate to="/role-select" replace />;
  }

  if (role && user.activeRole !== role) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h2 className="text-xl font-bold text-ink">Akses ditolak</h2>
        <p className="mt-2 text-sm text-slate-500">
          Halaman ini hanya dapat diakses dengan role aktif <strong>{role}</strong>. Role aktif Anda saat ini
          adalah <strong>{user.activeRole}</strong>.
        </p>
      </div>
    );
  }

  return children;
}
