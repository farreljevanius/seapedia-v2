import { useState } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_META } from '../utils/constants';
import Alert from '../components/common/Alert';
import Spinner from '../components/common/Spinner';

export default function RoleSelect() {
  const { user, selectRole, switchActiveRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');
  const [loadingRole, setLoadingRole] = useState(null);

  const tempToken = location.state?.tempToken;
  const roles = location.state?.roles || user?.roles || [];

  // Neither a post-login handoff nor an authenticated session with multiple roles
  if (!tempToken && !user) {
    return <Navigate to="/login" replace />;
  }

  const handleSelect = async (role) => {
    setError('');
    setLoadingRole(role);
    try {
      let activeRole;
      if (tempToken) {
        activeRole = await selectRole(tempToken, role);
      } else {
        activeRole = await switchActiveRole(role);
      }
      navigate(ROLE_META[activeRole]?.path || '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingRole(null);
    }
  };

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-lg flex-col justify-center px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-bold text-ink">Pilih Role Aktif</h1>
      <p className="mt-1 text-sm text-slate-500">
        Akun Anda memiliki lebih dari satu role. Pilih role yang ingin digunakan untuk sesi ini.
      </p>

      <Alert type="error" className="mt-4">{error}</Alert>

      <div className="mt-6 space-y-3">
        {roles.map((role) => {
          const meta = ROLE_META[role];
          return (
            <button
              key={role}
              onClick={() => handleSelect(role)}
              disabled={loadingRole !== null}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-harbor hover:bg-harbor-light disabled:opacity-50"
            >
              <div className="flex items-center gap-3">
                <span className={`flex h-10 w-10 items-center justify-center rounded-lg text-sm font-bold ${meta.bg} ${meta.text}`}>
                  {meta.label[0]}
                </span>
                <span className="font-medium text-ink">{meta.label}</span>
              </div>
              {loadingRole === role ? <Spinner size="sm" /> : <span className="text-slate-300">→</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
