import { NavLink } from 'react-router-dom';
import { BarChart3, Flame, Hourglass, LayoutDashboard, Lock, PiggyBank, Settings, Wallet } from 'lucide-react';
import type { ReactNode } from 'react';
import { useApp } from '../store/app';
import Logo from './Logo';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/worth-it', label: 'Worth it?', icon: Hourglass },
  { to: '/vault', label: 'Vault', icon: Lock },
  { to: '/budget', label: 'Budget', icon: Wallet },
  { to: '/insights', label: 'Insights', icon: BarChart3 },
  { to: '/savings', label: 'Savings', icon: PiggyBank },
];

export default function Layout({ children }: { children: ReactNode }) {
  const name = useApp((s) => s.name);
  const streak = useApp((s) => s.streak.current);

  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-56 shrink-0 flex-col border-r border-line bg-surface p-5 md:flex">
        <Logo size={38} />
        <nav className="mt-8 flex flex-1 flex-col gap-1" aria-label="Main">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                  isActive ? 'bg-peach-200 text-ink' : 'text-ink/70 hover:bg-peach-100'
                }`
              }
            >
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-line pt-4 text-sm">
          <div className="truncate font-semibold">{name}</div>
          <NavLink to="/settings" className="btn-ghost mt-3 w-full"><Settings size={16} /> Settings</NavLink>
        </div>
      </aside>

      <div className="flex-1 pb-20 md:pb-0">
        <header className="flex items-center justify-between px-5 py-4 md:px-10">
          <div className="md:hidden"><Logo size={32} /></div>
          <div className="ml-auto flex items-center gap-2">
            <span className="chip" title="Items you walked away from in a row">
              <Flame size={14} className="text-alarm" /> {streak} no-buy streak
            </span>
            <NavLink to="/settings" className="btn-ghost !p-2 md:hidden" aria-label="Settings"><Settings size={16} /></NavLink>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-5 pb-10 md:px-10">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-6 border-t border-line bg-surface md:hidden" aria-label="Main">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold ${isActive ? 'text-brand' : 'text-ink/50'}`
            }
          >
            <Icon size={20} /> {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
