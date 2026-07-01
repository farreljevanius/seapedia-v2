import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { BUYER_NAV } from './BuyerDashboard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import { api, formatCurrency, formatDate } from '../../utils/api';

const QUICK_AMOUNTS = [50000, 100000, 500000, 1000000];

const TX_LABEL = { TOPUP: 'Top Up', PAYMENT: 'Pembayaran', REFUND: 'Refund' };
const TX_COLOR = { TOPUP: 'text-emerald-600', PAYMENT: 'text-rose-600', REFUND: 'text-harbor-dark' };

export default function Wallet() {
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    const data = await api.get('/buyer/wallet');
    setWallet(data);
  };

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const handleTopUp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      setError('Masukkan jumlah top up yang valid.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/buyer/wallet/topup', { amount: amt });
      setSuccess(`Top up ${formatCurrency(amt)} berhasil.`);
      setAmount('');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <DashboardLayout navItems={BUYER_NAV} title="Wallet"><div className="flex justify-center py-20"><Spinner size="lg" /></div></DashboardLayout>;

  return (
    <DashboardLayout navItems={BUYER_NAV} title="Wallet">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <Card className="bg-gradient-to-br from-harbor to-harbor-dark text-white">
            <p className="text-xs font-medium text-white/80">Saldo Saat Ini</p>
            <p className="mt-1 text-3xl font-extrabold">{formatCurrency(wallet.balance)}</p>
          </Card>

          <Card className="mt-4">
            <h3 className="text-sm font-semibold text-ink">Top Up Saldo (Simulasi)</h3>
            <form onSubmit={handleTopUp} className="mt-3 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {QUICK_AMOUNTS.map((a) => (
                  <button
                    type="button"
                    key={a}
                    onClick={() => setAmount(String(a))}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      amount === String(a) ? 'border-harbor bg-harbor-light text-harbor-dark' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {formatCurrency(a)}
                  </button>
                ))}
              </div>
              <Input type="number" min="1" placeholder="Atau masukkan jumlah lain" value={amount} onChange={(e) => setAmount(e.target.value)} />
              <Alert type="error">{error}</Alert>
              <Alert type="success">{success}</Alert>
              <Button type="submit" loading={submitting} className="w-full">Top Up</Button>
            </form>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <h3 className="mb-3 text-sm font-semibold text-ink">Riwayat Transaksi</h3>
          {wallet.transactions?.length === 0 ? (
            <EmptyState icon="💳" title="Belum ada transaksi" />
          ) : (
            <div className="space-y-2">
              {wallet.transactions?.map((tx) => (
                <Card key={tx.id} padded={false} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-ink">{TX_LABEL[tx.type] || tx.type}</p>
                    <p className="text-xs text-slate-400">{tx.description}</p>
                    <p className="text-xs text-slate-400">{formatDate(tx.createdAt)}</p>
                  </div>
                  <p className={`text-sm font-semibold ${TX_COLOR[tx.type]}`}>
                    {tx.amount >= 0 ? '+' : ''}{formatCurrency(tx.amount)}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
