import React, { useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Home,
  MessageSquare,
  Settings,
} from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { useApp } from '../../context/AppContext';

interface DockNavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  end: boolean;
}

const DOCK_ITEMS: DockNavItem[] = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/dashboard', label: 'Dashboard', icon: Activity, end: false },
  { to: '/suggestions', label: 'Suggestions', icon: AlertTriangle, end: false },
  { to: '/chat', label: 'Chat', icon: MessageSquare, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
];

interface DockIconProps {
  item: DockNavItem;
  mouseX: MotionValue<number>;
  badgeCount?: number;
  badgeCritical?: boolean;
}

function DockIcon({
  item,
  mouseX,
  badgeCount = 0,
  badgeCritical = false,
}: DockIconProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const location = useLocation();

  const isActive = item.end
    ? location.pathname === item.to
    : location.pathname.startsWith(item.to);

  const distance = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - bounds.x - bounds.width / 2;
  });

  const sizeSync = useTransform(distance, [-135, 0, 135], [46, 64, 46]);
  const size = useSpring(sizeSync, {
    mass: 0.12,
    stiffness: 230,
    damping: 18,
  });

  const iconSizeSync = useTransform(distance, [-135, 0, 135], [20, 28, 20]);
  const iconSize = useSpring(iconSizeSync, {
    mass: 0.12,
    stiffness: 230,
    damping: 18,
  });

  const Icon = item.icon;

  return (
    <div className="relative flex flex-col items-center">
      {/* Hover / Focus Floating Label */}
      <AnimatePresence>
        {hovered && (
          <motion.span
            role="tooltip"
            initial={{ opacity: 0, y: 5, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ duration: 0.13, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
              boxShadow: 'var(--shadow-floating)',
            }}
          >
            {item.label}
          </motion.span>
        )}
      </AnimatePresence>

      <NavLink
        to={item.to}
        end={item.end}
        aria-label={item.label}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        className="focus-visible:outline-none rounded-lg"
      >
        <motion.div
          ref={ref}
          data-testid={`dock-item-${item.label.toLowerCase()}`}
          style={{
            width: size,
            height: size,
            backgroundColor: isActive
              ? 'var(--accent-solid)'
              : hovered
              ? 'var(--bg-subtle)'
              : 'var(--bg-elevated)',
            color: isActive
              ? 'var(--accent-contrast)'
              : hovered
              ? 'var(--text-primary)'
              : 'var(--text-secondary)',
            border: isActive
              ? '1px solid var(--border-strong)'
              : '1px solid var(--border)',
          }}
          className="relative rounded-lg flex items-center justify-center transition-colors"
        >
          <motion.div
            style={{ width: iconSize, height: iconSize }}
            className="flex items-center justify-center"
          >
            <Icon className="w-full h-full" />
          </motion.div>

          {badgeCount > 0 && (
            <span
              className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-md text-[10px] font-mono font-bold tabular-nums flex items-center justify-center"
              style={{
                backgroundColor: badgeCritical
                  ? 'var(--status-critical)'
                  : 'var(--annotation-bg-active)',
                color: badgeCritical
                  ? '#ffffff'
                  : 'var(--annotation-text-active)',
                border: '1.5px solid var(--dock-bg)',
              }}
            >
              {badgeCount}
            </span>
          )}
        </motion.div>
      </NavLink>

      {/* Active Route Indicator Bar */}
      <span
        aria-hidden="true"
        className="mt-1.5 w-3 h-1 rounded-full transition-opacity duration-150"
        style={{
          backgroundColor: 'var(--text-primary)',
          opacity: isActive ? 1 : 0,
        }}
      />
    </div>
  );
}

export function MacDock() {
  const mouseX = useMotionValue(Infinity);
  const { activeAnalysis } = useApp();

  return (
    <div className="fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-24px)]">
      <motion.nav
        aria-label="Primary navigation"
        onMouseMove={(e) => mouseX.set(e.clientX)}
        onMouseLeave={() => mouseX.set(Infinity)}
        className="flex items-end gap-2 sm:gap-2.5 px-3 pt-2.5 pb-1.5 rounded-xl"
        style={{
          backgroundColor: 'var(--dock-bg)',
          border: '1px solid var(--border-strong)',
          boxShadow: 'var(--shadow-floating)',
        }}
      >
        {DOCK_ITEMS.map((item) => (
          <DockIcon
            key={item.to}
            item={item}
            mouseX={mouseX}
            badgeCount={
              item.label === 'Suggestions'
                ? activeAnalysis.anomalies.length
                : 0
            }
            badgeCritical={activeAnalysis.overallStatus === 'critical'}
          />
        ))}
      </motion.nav>
    </div>
  );
}
