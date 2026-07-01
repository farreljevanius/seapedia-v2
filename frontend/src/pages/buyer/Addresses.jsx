import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { BUYER_NAV } from './BuyerDashboard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { Input, Textarea } from '../../components/common/Input';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import { api } from '../../utils/api';

export default function Addresses() {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ label: '', detail: '', isDefault: false });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const load = () => api.get('/buyer/addresses').then(setAddresses);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.label.trim() || !form.detail.trim()) {
      setError('Label dan detail alamat wajib diisi.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/buyer/addresses', form);
      setForm({ label: '', detail: '', isDefault: false });
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Hapus alamat ini?')) return;
    await api.delete(`/buyer/addresses/${id}`);
    await load();
  };

  const handleSetDefault = async (addr) => {
    await api.put(`/buyer/addresses/${addr.id}`, { isDefault: true });
    await load();
  };

  if (loading) return <DashboardLayout navItems={BUYER_NAV} title="Alamat"><div className="flex justify-center py-20"><Spinner size="lg" /></div></DashboardLayout>;

  return (
    <DashboardLayout navItems={BUYER_NAV} title="Alamat Pengiriman">
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setShowForm((v) => !v)} variant={showForm ? 'secondary' : 'primary'}>
          {showForm ? 'Batal' : '+ Tambah Alamat'}
        </Button>
      </div>

      {showForm && (
        <Card className="mb-6">
          <form onSubmit={handleSubmit} className="space-y-3">
            <Input label="Label" placeholder="Rumah, Kantor, dll" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
            <Textarea label="Detail Alamat" rows={3} value={form.detail} onChange={(e) => setForm({ ...form, detail: e.target.value })} />
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} className="rounded border-slate-300 text-harbor focus:ring-harbor" />
              Jadikan alamat utama
            </label>
            <Alert type="error">{error}</Alert>
            <Button type="submit" loading={submitting}>Simpan Alamat</Button>
          </form>
        </Card>
      )}

      {addresses.length === 0 ? (
        <EmptyState icon="📍" title="Belum ada alamat" description="Tambahkan alamat pengiriman sebelum checkout." />
      ) : (
        <div className="space-y-3">
          {addresses.map((addr) => (
            <Card key={addr.id} className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-ink">{addr.label}</p>
                  {addr.isDefault && <span className="rounded-full bg-harbor-light px-2 py-0.5 text-[10px] font-bold text-harbor-dark">Utama</span>}
                </div>
                <p className="mt-1 text-sm text-slate-500">{addr.detail}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                {!addr.isDefault && (
                  <button onClick={() => handleSetDefault(addr)} className="text-xs font-medium text-harbor hover:underline">
                    Jadikan utama
                  </button>
                )}
                <button onClick={() => handleDelete(addr.id)} className="text-xs font-medium text-rose-500 hover:underline">
                  Hapus
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
