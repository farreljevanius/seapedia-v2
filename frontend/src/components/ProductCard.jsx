import { Link } from 'react-router-dom';
import { formatCurrency } from '../utils/api';

export default function ProductCard({ product }) {
  return (
    <Link
      to={`/products/${product.id}`}
      className="group block overflow-hidden rounded-xl border border-slate-100 bg-white shadow-card transition-shadow hover:shadow-lift"
    >
      <div className="aspect-square w-full overflow-hidden bg-slate-50">
        <img
          src={product.imageUrl}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
      </div>
      <div className="p-3.5">
        <p className="line-clamp-2 min-h-[2.5rem] text-sm font-medium text-ink">{product.name}</p>
        <p className="mt-1.5 text-base font-bold text-harbor-dark">{formatCurrency(product.price)}</p>
        <div className="mt-2 flex items-center justify-between">
          <p className="truncate text-xs text-slate-400">{product.store?.name}</p>
          <p className="shrink-0 text-xs text-slate-400">Stok {product.stock}</p>
        </div>
      </div>
    </Link>
  );
}
