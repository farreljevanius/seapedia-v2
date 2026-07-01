import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { DRIVER_NAV } from './DriverDashboard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import { api, formatCurrency, formatDate } from '../../utils/api';
import { DELIVERY_METHOD_LABELS } from '../../utils/constants';

export default function JobDetail() {
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  const load = () => api.get(`/driver/jobs/${id}`).then(setJob);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [id]);

  const handleComplete = async () => {
    setError('');
    setCompleting(true);
    try {
      const result = await api.post(`/driver/jobs/${id}/complete`);
      setSuccess(`Job selesai! Anda mendapatkan ${formatCurrency(result.earning)}.`);
      await load();
      setTimeout(() => navigate('/driver'), 1800);
    } catch (err) {
      setError(err.message);
    } finally {
      setCompleting(false);
    }
  };

  if (loading) return <DashboardLayout navItems={DRIVER_NAV} title="Detail Job"><div className="flex justify-center py-20"><Spinner size="lg" /></div></DashboardLayout>;
  if (!job) return <DashboardLayout navItems={DRIVER_NAV} title="Detail Job"><Card><p className="text-sm text-slate-500">Job tidak ditemukan.</p></Card></DashboardLayout>;

  return (
    <DashboardLayout navItems={DRIVER_NAV} title="Detail Job Pengantaran">
      <div className="max-w-xl space-y-4">
        <Card>
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-ink">{job.order.store?.name}</p>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
              {job.status === 'TAKEN' ? 'Sedang Diantar' : job.status === 'COMPLETED' ? 'Selesai' : 'Tersedia'}
            </span>
          </div>

          <div className="mt-4 space-y-2 border-t border-slate-50 pt-4 text-sm">
            <p className="text-slate-600"><span className="text-slate-400">Pembeli:</span> {job.order.buyer?.username}</p>
            <p className="text-slate-600"><span className="text-slate-400">Alamat:</span> {job.order.address?.detail}</p>
            <p className="text-slate-600"><span className="text-slate-400">Metode:</span> {DELIVERY_METHOD_LABELS[job.order.deliveryMethod]}</p>
          </div>

          <div className="mt-4 space-y-2 border-t border-slate-50 pt-4">
            {job.order.items.map((item) => (
              <div key={item.id} className="flex items-center gap-3">
                <img src={item.product.imageUrl} alt={item.product.name} className="h-10 w-10 rounded-lg object-cover" />
                <div className="flex-1 text-sm text-ink">{item.product.name} × {item.quantity}</div>
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-50 pt-4">
            <p className="text-sm text-slate-500">Estimasi upah Anda</p>
            <p className="text-base font-bold text-emerald-600">{formatCurrency(job.order.deliveryFee * 0.8)}</p>
          </div>
        </Card>

        <Alert type="error">{error}</Alert>
        <Alert type="success">{success}</Alert>

        {job.status === 'TAKEN' && (
          <Button onClick={handleComplete} loading={completing} className="w-full">
            Konfirmasi Pesanan Sampai Tujuan
          </Button>
        )}

        <Link to="/driver/jobs" className="block text-center text-sm font-medium text-harbor hover:underline">
          ← Kembali ke daftar job
        </Link>
      </div>
    </DashboardLayout>
  );
}
