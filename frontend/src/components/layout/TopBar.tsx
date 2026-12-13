import { Link } from 'react-router-dom';
import { Car } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BrandLogo } from '../common/BrandLogo';

export function TopBar() {
  const { vehicle } = useApp();

  return (
    <header
      className="h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0 sticky top-0 z-30 theme-transition"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border)',
      }}
    >
      {/* Left: Brand Logo */}
      <Link
        to="/"
        aria-label="Wheelie Home"
        className="shrink-0 focus-visible:outline-none"
      >
        <BrandLogo />
      </Link>

      {/* Center: Active Vehicle */}
      <div className="flex items-center gap-2 min-w-0">
        <Car
          className="w-4 h-4 shrink-0 hidden sm:block"
          style={{ color: 'var(--text-muted)' }}
          aria-hidden="true"
        />
        <span
          className="font-display text-sm sm:text-base font-semibold truncate"
          style={{ color: 'var(--text-primary)' }}
        >
          {vehicle.name}
        </span>
      </div>

      {/* Right: Connection Status */}
      <span
        className="hidden sm:inline text-xs font-medium whitespace-nowrap shrink-0 tabular-nums"
        style={{ color: 'var(--text-muted)' }}
      >
        {vehicle.connectionStatus}
      </span>
    </header>
  );
}
