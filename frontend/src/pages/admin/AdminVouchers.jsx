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

const EMPTY_FORM = { code: '', discount: '', type: 'PERCENTAGE', expiresAt: '', usageLimit: '10' };

export default function AdminVouchers() {
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = () => api.get('/admin/vouchers').then(setVouchers);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.code.trim() || !form.discount || !form.expiresAt || !form.usageLimit) {
      setError('Semua field wajib diisi.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/admin/vouchers', form);
      setModalOpen(false);
      setForm(EMPTY_FORM);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const isExpired = (v) => new Date(v.expiresAt) < new Date();

  if (loading) return <DashboardLayout navItems={ADMIN_NAV} title="Voucher"><div className="flex justify-center py-20"><Spinner size="lg" /></div></DashboardLayout>;

  return (
    <DashboardLayout navItems={ADMIN_NAV} title="Kelola Voucher">
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setModalOpen(true)}>+ Buat Voucher</Button>
      </div>

      {vouchers.length === 0 ? (
        <EmptyState icon="🎟️" title="Belum ada voucher" action={<Button onClick={() => setModalOpen(true)}>Buat Voucher</Button>} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {vouchers.map((v) => (
            <Card key={v.id}>
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-role-adminLight px-2.5 py-1 font-mono text-sm font-bold text-role-admin">{v.code}</span>
                {isExpired(v) ? (
                  <span className="text-xs font-medium text-rose-500">Kedaluwarsa</span>
                ) : v.usedCount >= v.usageLimit ? (
                  <span className="text-xs font-medium text-amber-500">Habis</span>
                ) : (
                  <span className="text-xs font-medium text-emerald-500">Aktif</span>
                )}
              </div>
              <p className="mt-3 text-lg font-bold text-ink">
                {v.type === 'PERCENTAGE' ? `${v.discount}%` : formatCurrency(v.discount)}
              </p>
              <div className="mt-2 space-y-1 text-xs text-slate-500">
                <p>Penggunaan: {v.usedCount} / {v.usageLimit}</p>
                <p>Kedaluwarsa: {formatDate(v.expiresAt)}</p>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Buat Voucher Baru">
        <form onSubmit={handleSubmit} className="space-y-3">
          <Input label="Kode Voucher" placeholder="SAVE10" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Tipe Diskon" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="PERCENTAGE">Persentase (%)</option>
              <option value="FIXED">Nominal Tetap (Rp)</option>
            </Select>
            <Input label={form.type === 'PERCENTAGE' ? 'Diskon (%)' : 'Diskon (Rp)'} type="number" min="1" value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Tanggal Kedaluwarsa" type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
            <Input label="Batas Penggunaan" type="number" min="1" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} />
          </div>
          <Alert type="error">{error}</Alert>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" loading={submitting}>Buat Voucher</Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
