import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { ADMIN_NAV } from './AdminDashboard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { Input, Select } from '../../components/common/Input';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { api, formatCurrency, formatDate } from '../../utils/api';

const EMPTY_FORM = { code: '', discount: '', type: 'PERCENTAGE', expiresAt: '' };

export default function AdminPromos() {
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = () => api.get('/admin/promos').then(setPromos);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.code.trim() || !form.discount || !form.expiresAt) {
      setError('Semua field wajib diisi.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/admin/promos', form);
      setModalOpen(false);
      setForm(EMPTY_FORM);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const isExpired = (p) => new Date(p.expiresAt) < new Date();

  if (loading) return <DashboardLayout navItems={ADMIN_NAV} title="Promo"><div className="flex justify-center py-20"><Spinner size="lg" /></div></DashboardLayout>;

  return (
    <DashboardLayout navItems={ADMIN_NAV} title="Kelola Promo">
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setModalOpen(true)}>+ Buat Promo</Button>
      </div>

      {promos.length === 0 ? (
        <EmptyState icon="🏷️" title="Belum ada promo" action={<Button onClick={() => setModalOpen(true)}>Buat Promo</Button>} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {promos.map((p) => (
            <Card key={p.id}>
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-signal-light px-2.5 py-1 font-mono text-sm font-bold text-signal-dark">{p.code}</span>
                {isExpired(p) ? (
                  <span className="text-xs font-medium text-rose-500">Kedaluwarsa</span>
                ) : (
                  <span className="text-xs font-medium text-emerald-500">Aktif</span>
                )}
              </div>
              <p className="mt-3 text-lg font-bold text-ink">
                {p.type === 'PERCENTAGE' ? `${p.discount}%` : formatCurrency(p.discount)}
              </p>
              <p className="mt-2 text-xs text-slate-500">Kedaluwarsa: {formatDate(p.expiresAt)}</p>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Buat Promo Baru">
        <form onSubmit={handleSubmit} className="space-y-3">
          <Input label="Kode Promo" placeholder="PROMO20" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Tipe Diskon" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="PERCENTAGE">Persentase (%)</option>
              <option value="FIXED">Nominal Tetap (Rp)</option>
            </Select>
            <Input label={form.type === 'PERCENTAGE' ? 'Diskon (%)' : 'Diskon (Rp)'} type="number" min="1" value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} />
          </div>
          <Input label="Tanggal Kedaluwarsa" type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
          <Alert type="error">{error}</Alert>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" loading={submitting}>Buat Promo</Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
