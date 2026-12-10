import { NavLink } from 'react-router-dom';

const tabs = [
  { to: '/', label: 'Home', icon: '⌂' },
  { to: '/invoices', label: 'Bills', icon: '₹' },
  { to: '/community', label: 'Feed', icon: '◉' },
  { to: '/settings', label: 'More', icon: '⚙' },
];

export function TabBar() {
  return (
    <nav className="tab-bar" aria-label="Main">
      {tabs.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          end={t.to === '/'}
          className={({ isActive }) => (isActive ? 'active' : undefined)}
        >
          <span aria-hidden>{t.icon}</span>
          {t.label}
        </NavLink>
      ))}
    </nav>
  );
}