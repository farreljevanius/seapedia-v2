import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { DRIVER_NAV } from './DriverDashboard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import { api, formatCurrency, formatDate } from '../../utils/api';
import { DELIVERY_METHOD_LABELS } from '../../utils/constants';

export default function FindJobs() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [takingId, setTakingId] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const load = () => api.get('/driver/jobs').then(setJobs);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const handleTake = async (jobId) => {
    setError('');
    setTakingId(jobId);
    try {
      await api.post(`/driver/jobs/${jobId}/take`);
      navigate(`/driver/jobs/${jobId}`);
    } catch (err) {
      setError(err.message);
      await load();
    } finally {
      setTakingId('');
    }
  };

  return (
    <DashboardLayout navItems={DRIVER_NAV} title="Cari Job Pengantaran">
      <Alert type="error" className="mb-4">{error}</Alert>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : jobs.length === 0 ? (
        <EmptyState icon="🚚" title="Belum ada job tersedia" description="Job baru akan muncul setelah Seller memproses pesanan." />
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <Card key={job.id}>
              <div className="flex items-start justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">{job.order.store?.name}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {job.order.items.map((i) => i.product.name).join(', ')}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{job.order.address?.detail}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {DELIVERY_METHOD_LABELS[job.order.deliveryMethod]}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
                      {formatDate(job.createdAt)}
                    </span>
                  </div>
                </div>
                <div className="ml-4 shrink-0 text-right">
                  <p className="text-sm font-bold text-emerald-600">{formatCurrency(job.order.deliveryFee * 0.8)}</p>
                  <p className="text-[10px] text-slate-400">estimasi upah</p>
                  <Button size="sm" className="mt-2" loading={takingId === job.id} onClick={() => handleTake(job.id)}>
                    Ambil Job
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
