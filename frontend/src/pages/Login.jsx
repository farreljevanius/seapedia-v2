import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Input } from '../components/common/Input';
import Button from '../components/common/Button';
import Alert from '../components/common/Alert';
import { ROLE_META } from '../utils/constants';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await login(email, password);
      if (result.requireRoleSelection) {
        navigate('/role-select', { state: { tempToken: result.tempToken, roles: result.roles } });
        return;
      }
      const dest = location.state?.from?.pathname || ROLE_META[result.activeRole]?.path || '/';
      navigate(dest, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-bold text-ink">Masuk ke SEAPEDIA</h1>
      <p className="mt-1 text-sm text-slate-500">Selamat datang kembali di marketplace SEAPEDIA.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" />
        <Input label="Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        <Alert type="error">{error}</Alert>
        <Button type="submit" loading={loading} className="w-full">Masuk</Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Belum punya akun?{' '}
        <Link to="/register" className="font-medium text-harbor hover:underline">Daftar di sini</Link>
      </p>

      <div className="mt-8 rounded-lg border border-slate-100 bg-slate-50 p-4">
        <p className="text-xs font-semibold text-slate-500">Akun demo</p>
        <ul className="mt-2 space-y-1 text-xs text-slate-500">
          <li>Admin: admin@seapedia.com / admin123</li>
          <li>Seller: seller@seapedia.com / seller123</li>
          <li>Buyer: buyer@seapedia.com / buyer123</li>
          <li>Driver: driver@seapedia.com / driver123</li>
          <li>Multi-role: multi@seapedia.com / multi123</li>
        </ul>
      </div>
    </div>
  );
}
