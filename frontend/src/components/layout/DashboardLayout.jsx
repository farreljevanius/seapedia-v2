import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLE_META } from '../../utils/constants';

export default function DashboardLayout({ navItems, children, title }) {
  const { user } = useAuth();
  const role = ROLE_META[user?.activeRole] || ROLE_META.BUYER;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
      <aside className="lg:w-60 lg:shrink-0">
        <div className="mb-4">
          <div className={`rounded-xl ${role.bg} p-4`}>
            <p className={`text-xs font-semibold uppercase tracking-wide ${role.text}`}>Dashboard</p>
            <p className="mt-0.5 text-lg font-bold text-ink">{role.label}</p>
            <p className="mt-1 text-xs text-slate-500">{user?.username}</p>
          </div>
        </div>
        <nav className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors lg:shrink ${
                  isActive ? `${role.bg} ${role.text}` : 'text-slate-600 hover:bg-slate-50 hover:text-ink'
                }`
              }
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1">
        {title && <h1 className="mb-6 text-2xl font-bold text-ink">{title}</h1>}
        {children}
      </main>
    </div>
  );
}
