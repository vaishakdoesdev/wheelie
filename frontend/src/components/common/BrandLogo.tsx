export function BrandLogo({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
        style={{
          backgroundColor: 'var(--accent-solid)',
          border: '1px solid var(--border-strong)',
        }}
        aria-hidden="true"
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle
            cx="12"
            cy="12"
            r="9"
            stroke="var(--accent-contrast)"
            strokeWidth="2.2"
          />
          <circle
            cx="12"
            cy="12"
            r="3"
            fill="var(--accent-contrast)"
          />
          <path
            d="M12 3V7M19.8 16.5L16.3 14.5M4.2 16.5L7.7 14.5"
            stroke="var(--accent-contrast)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </div>
      {!collapsed && (
        <span
          className="font-display text-lg font-bold tracking-tight whitespace-nowrap"
          style={{ color: 'var(--text-primary)' }}
        >
          Wheelie
        </span>
      )}
    </div>
  );
}
