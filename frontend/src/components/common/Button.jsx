const VARIANTS = {
  primary: 'bg-harbor text-white hover:bg-harbor-dark disabled:bg-harbor/40',
  secondary: 'bg-white text-ink border border-slate-200 hover:bg-slate-50 disabled:opacity-40',
  signal: 'bg-signal text-white hover:bg-signal-dark disabled:bg-signal/40',
  ghost: 'bg-transparent text-ink hover:bg-slate-100 disabled:opacity-40',
  danger: 'bg-rose-600 text-white hover:bg-rose-700 disabled:bg-rose-300',
  outline: 'bg-transparent border border-harbor text-harbor hover:bg-harbor-light disabled:opacity-40',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-6 py-3 text-base',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  loading = false,
  disabled = false,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors duration-150 disabled:cursor-not-allowed ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {loading && (
        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
        </svg>
      )}
      {children}
    </button>
  );
}
