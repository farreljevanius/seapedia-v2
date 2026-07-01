import Badge from './common/Badge';
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '../utils/constants';

export default function StatusBadge({ status }) {
  return <Badge className={ORDER_STATUS_COLORS[status] || 'bg-slate-100 text-slate-600'}>{ORDER_STATUS_LABELS[status] || status}</Badge>;
}
