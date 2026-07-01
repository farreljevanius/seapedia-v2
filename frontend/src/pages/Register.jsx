import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Input } from '../components/common/Input';
import Button from '../components/common/Button';
import Alert from '../components/common/Alert';

const ROLE_OPTIONS = [
  { value: 'BUYER', label: 'Buyer', desc: 'Belanja produk dari berbagai toko' },
  { value: 'SELLER', label: 'Seller', desc: 'Buka toko dan jual produk' },
  { value: 'DRIVER', label: 'Driver', desc: 'Antar pesanan dan dapatkan penghasilan' },
];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [roles, setRoles] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const toggleRole = (role) => {
    setRoles((prev) => (prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (form.password !== form.confirmPassword) {
      setError('Konfirmasi password tidak cocok.');
      return;
    }
    if (roles.length === 0) {
      setError('Pilih minimal satu role.');
      return;
    }

    setLoading(true);
    try {
      await register({ username: form.username, email: form.email, password: form.password, roles });
      setSuccess('Registrasi berhasil! Mengarahkan ke halaman login...');
      setTimeout(() => navigate('/login'), 1200);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-bold text-ink">Daftar Akun SEAPEDIA</h1>
      <p className="mt-1 text-sm text-slate-500">Satu akun dapat memiliki lebih dari satu role sekaligus.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <Input
          label="Username"
          required
          value={form.username}
          onChange={(e) => setForm({ ...form, username: e.target.value })}
        />
        <Input
          label="Email"
          type="email"
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <Input
          label="Password"
          type="password"
          required
          minLength={6}
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          hint="Minimal 6 karakter"
        />
        <Input
          label="Konfirmasi Password"
          type="password"
          required
          value={form.confirmPassword}
          onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
        />

        <div>
          <p className="mb-2 text-sm font-medium text-ink">Pilih role (boleh lebih dari satu)</p>
          <div className="space-y-2">
            {ROLE_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                  roles.includes(opt.value) ? 'border-harbor bg-harbor-light' : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-harbor focus:ring-harbor"
                  checked={roles.includes(opt.value)}
                  onChange={() => toggleRole(opt.value)}
                />
                <span>
                  <span className="block text-sm font-medium text-ink">{opt.label}</span>
                  <span className="block text-xs text-slate-500">{opt.desc}</span>
                </span>
              </label>
            ))}
          </div>
        </div>

        <Alert type="error">{error}</Alert>
        <Alert type="success">{success}</Alert>
        <Button type="submit" loading={loading} className="w-full">Daftar</Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Sudah punya akun?{' '}
        <Link to="/login" className="font-medium text-harbor hover:underline">Masuk di sini</Link>
      </p>
    </div>
  );
}
