export default function Card({ children, className = '', padded = true, ...props }) {
  return (
    <div
      className={`rounded-xl border border-slate-100 bg-white shadow-card ${padded ? 'p-5' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
