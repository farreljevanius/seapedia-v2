const STYLES = {
  error: 'bg-rose-50 text-rose-700 border-rose-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  info: 'bg-harbor-light text-harbor-dark border-harbor/20',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
};

export default function Alert({ type = 'info', children, className = '' }) {
  if (!children) return null;
  return (
    <div className={`rounded-lg border px-4 py-3 text-sm ${STYLES[type]} ${className}`}>{children}</div>
  );
}
