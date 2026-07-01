import { ORDER_STATUS_FLOW, ORDER_STATUS_LABELS } from '../utils/constants';
import { formatDate } from '../utils/api';

export default function OrderStatusTimeline({ status, statusHistory = [] }) {
  const isReturned = status === 'DIKEMBALIKAN';
  const currentIndex = ORDER_STATUS_FLOW.indexOf(status);

  const historyMap = statusHistory.reduce((acc, h) => {
    acc[h.status] = h.createdAt;
    return acc;
  }, {});

  if (isReturned) {
    const returnedAt = historyMap.DIKEMBALIKAN;
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-4">
        <p className="text-sm font-semibold text-rose-700">Pesanan Dikembalikan</p>
        <p className="mt-1 text-xs text-rose-600">
          Pesanan melewati batas waktu pengiriman dan otomatis dikembalikan/direfund.
          {returnedAt && ` (${formatDate(returnedAt)})`}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-0">
      {ORDER_STATUS_FLOW.map((step, idx) => {
        const done = idx <= currentIndex;
        const isLast = idx === ORDER_STATUS_FLOW.length - 1;
        return (
          <div key={step} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                  done ? 'bg-harbor text-white' : 'bg-slate-100 text-slate-400'
                }`}
              >
                {done ? '✓' : idx + 1}
              </div>
              {!isLast && <div className={`w-0.5 flex-1 ${idx < currentIndex ? 'bg-harbor' : 'bg-slate-100'}`} style={{ minHeight: 24 }} />}
            </div>
            <div className={`pb-6 ${isLast ? 'pb-0' : ''}`}>
              <p className={`text-sm font-medium ${done ? 'text-ink' : 'text-slate-400'}`}>
                {ORDER_STATUS_LABELS[step]}
              </p>
              {historyMap[step] && <p className="text-xs text-slate-400">{formatDate(historyMap[step])}</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
