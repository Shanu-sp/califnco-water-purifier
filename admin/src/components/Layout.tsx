import { NavLink, Outlet } from 'react-router-dom';
import {
  Droplets,
  LayoutDashboard,
  LogOut,
  Package,
  ShoppingBag,
  Users,
  Wrench,
} from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';

const navItems = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/orders', label: 'Orders (Live)', icon: ShoppingBag },
  { to: '/dealers', label: 'Dealers', icon: Users },
  { to: '/service', label: 'Service Desk', icon: Wrench },
  { to: '/products', label: 'Products', icon: Package },
];

export function Layout() {
  const { profile, logout } = useAdminAuth();

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 text-slate-900">
      <aside className="w-full md:w-64 bg-slate-900 text-white flex flex-col shrink-0">
        <div className="p-5 flex items-center gap-3 border-b border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-sky-500 flex items-center justify-center">
            <Droplets className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="font-bold text-base leading-tight">Califnco Admin</div>
            <div className="text-xs text-slate-400">PureWater Control Desk</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="text-xs text-slate-400 truncate mb-2">
            {profile?.email || 'Admin'}
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-rose-600 text-sm font-semibold transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 p-5 md:p-8 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
