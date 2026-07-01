import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import { api, formatCurrency, formatDate } from '../../utils/api';
import { IconHome, IconTruck, IconWallet } from '../../components/icons';

export const DRIVER_NAV = [
  { to: '/driver', label: 'Ringkasan', icon: <IconHome />, end: true },
  { to: '/driver/jobs', label: 'Cari Job', icon: <IconTruck /> },
];

export default function DriverDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/driver/dashboard').then(setData).finally(() => setLoading(false));
  }, []);

  if (loading) return <DashboardLayout navItems={DRIVER_NAV} title="Ringkasan"><div className="flex justify-center py-20"><Spinner size="lg" /></div></DashboardLayout>;

  return (
    <DashboardLayout navItems={DRIVER_NAV} title="Ringkasan Driver">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="bg-gradient-to-br from-role-driver to-blue-700 text-white">
          <p className="text-xs font-medium text-white/80">Total Penghasilan</p>
          <p className="mt-1 text-2xl font-extrabold">{formatCurrency(data.totalEarnings)}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-slate-500">Job Selesai</p>
          <p className="mt-1 text-2xl font-bold text-ink">{data.completedJobsCount}</p>
        </Card>
      </div>

      <div className="mt-6">
        <h2 className="mb-3 text-base font-semibold text-ink">Job Aktif</h2>
        {data.activeJob ? (
          <Card className="border-role-driver/30 bg-role-driverLight/40">
            <p className="text-sm font-medium text-ink">{data.activeJob.order.store?.name}</p>
            <p className="mt-1 text-xs text-slate-500">Pembeli: {data.activeJob.order.buyer?.username}</p>
            <p className="mt-1 text-xs text-slate-500">{data.activeJob.order.address?.detail}</p>
            <Link to={`/driver/jobs/${data.activeJob.id}`} className="mt-3 inline-block">
              <Button size="sm">Lihat &amp; Selesaikan Job</Button>
            </Link>
          </Card>
        ) : (
          <Card>
            <p className="text-sm text-slate-500">Tidak ada job aktif saat ini.</p>
            <Link to="/driver/jobs" className="mt-3 inline-block"><Button size="sm">Cari Job Tersedia</Button></Link>
          </Card>
        )}
      </div>

      <div className="mt-6">
        <h2 className="mb-3 text-base font-semibold text-ink">Riwayat Job</h2>
        {data.history.length === 0 ? (
          <Card><p className="text-sm text-slate-500">Belum ada job yang diselesaikan.</p></Card>
        ) : (
          <div className="space-y-2">
            {data.history.map((job) => (
              <Card key={job.id} padded={false} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-ink">{job.order.store?.name}</p>
                  <p className="text-xs text-slate-400">{formatDate(job.completedAt)}</p>
                </div>
                <p className="text-sm font-semibold text-emerald-600">+{formatCurrency(job.earning)}</p>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
