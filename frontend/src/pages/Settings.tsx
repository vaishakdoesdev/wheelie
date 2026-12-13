import {
  Check,
  Info,
  MessageSquare,
  Palette,
  Ruler,
  Shield,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useApp } from '../context/AppContext';
import { APP_VERSION } from '../data/mockData';
import { API_CONFIG } from '../services/apiClient';

export function Settings() {
  const { theme, setTheme, themes } = useTheme();
  const { preferences, updatePreferences } = useApp();

  return (
    <div className="space-y-8 pb-10 max-w-5xl">
      {/* Header */}
      <div className="pb-6" style={{ borderBottom: '1px solid var(--border)' }}>
        <p className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
          Personalisation &amp; preferences
        </p>
        <h1
          className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight"
          style={{ color: 'var(--text-primary)' }}
        >
          Settings
        </h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Switch between five cohesive visual themes, choose your preferred units, and tailor how explanations are shown.
        </p>
      </div>

      {/* Appearance & 5-Theme System */}
      <section
        aria-labelledby="themes-heading"
        className="surface-card p-6 space-y-5"
      >
        <div className="flex items-start gap-3">
          <Palette
            className="w-5 h-5 mt-0.5 shrink-0"
            style={{ color: 'var(--text-primary)' }}
          />
          <div>
            <h2
              id="themes-heading"
              className="font-display text-lg font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              Appearance &amp; themes
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Every theme shares the same readable typography, semantic health colours, and yellow diagnostic annotations. Saved automatically in your browser.
            </p>
          </div>
        </div>

        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          role="radiogroup"
          aria-label="Select interface theme"
        >
          {themes.map((t) => {
            const isSelected = theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                data-testid={`theme-card-${t.id}`}
                onClick={() => setTheme(t.id)}
                className="text-left rounded-xl p-4 transition-all cursor-pointer flex flex-col justify-between"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: isSelected
                    ? '2px solid var(--text-primary)'
                    : '1px solid var(--border-strong)',
                }}
              >
                {/* Visual Mini-Dashboard Preview */}
                <div
                  className="w-full h-24 rounded-lg p-2.5 flex gap-2 overflow-hidden mb-3.5"
                  style={{
                    backgroundColor: t.swatches.canvas,
                    border: '1px solid rgba(128, 128, 128, 0.22)',
                  }}
                  aria-hidden="true"
                >
                  {/* Mini Chart Area */}
                  <div
                    className="flex-1 rounded-md p-2 flex flex-col justify-between"
                    style={{ backgroundColor: t.swatches.surface }}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div
                        className="w-12 h-2 rounded-xs opacity-70"
                        style={{ backgroundColor: t.swatches.text }}
                      />
                      <div
                        className="w-7 h-2 rounded-xs"
                        style={{ backgroundColor: t.swatches.accent }}
                      />
                    </div>
                    <svg
                      viewBox="0 0 100 32"
                      className="w-full h-11"
                      fill="none"
                    >
                      {/* Highlighted yellow annotation band */}
                      <rect
                        x="46"
                        y="2"
                        width="26"
                        height="28"
                        rx="2"
                        fill="#f3e35c"
                        fillOpacity={t.isDark ? 0.24 : 0.45}
                      />
                      <path
                        d="M2 26 C 18 24, 28 18, 42 18 C 54 18, 56 6, 66 8 C 76 10, 86 16, 98 15"
                        stroke={t.isDark ? t.swatches.accent : t.swatches.text}
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>

                  {/* Mini Editorial Annotation Rail */}
                  <div
                    className="w-14 h-full rounded-md p-1.5 flex flex-col justify-between"
                    style={{ backgroundColor: t.swatches.surface }}
                  >
                    <div
                      className="w-full h-2.5 rounded-xs"
                      style={{ backgroundColor: '#f3e35c' }}
                    />
                    <div className="space-y-1">
                      <div
                        className="w-full h-1.5 rounded-xs opacity-65"
                        style={{ backgroundColor: t.swatches.text }}
                      />
                      <div
                        className="w-4/5 h-1.5 rounded-xs opacity-40"
                        style={{ backgroundColor: t.swatches.text }}
                      />
                    </div>
                    <div
                      className="w-full h-3 rounded-xs"
                      style={{ backgroundColor: t.swatches.accent }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-display text-sm font-semibold flex items-center gap-1.5"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {t.name}
                      {t.isDefault && (
                        <span
                          className="text-[10px] font-sans font-semibold px-1.5 py-0.5 rounded-sm"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            color: 'var(--text-muted)',
                            border: '1px solid var(--border)',
                          }}
                        >
                          Default
                        </span>
                      )}
                    </span>
                    {isSelected && (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        <Check className="w-3.5 h-3.5" />
                        Active
                      </span>
                    )}
                  </div>
                  <p
                    className="text-xs mt-1 leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {t.tagline}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Preferred Units & Chat Preferences */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Measurement Units */}
        <section
          aria-labelledby="units-heading"
          className="surface-card p-6 space-y-5"
        >
          <div className="flex items-center gap-2.5">
            <Ruler className="w-5 h-5" style={{ color: 'var(--text-primary)' }} />
            <h2
              id="units-heading"
              className="font-display text-lg font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              Preferred units
            </h2>
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Updates charts, sensor summaries, odometer readings, and diagnostic cards immediately.
          </p>

          <div className="space-y-2.5" role="radiogroup" aria-label="Preferred unit system">
            {(
              [
                {
                  id: 'metric',
                  title: 'Metric (SI)',
                  detail: '°C · km/h · km · g/s',
                },
                {
                  id: 'imperial',
                  title: 'Imperial (US / UK)',
                  detail: '°F · mph · mi · g/s',
                },
              ] as const
            ).map((u) => {
              const active = preferences.units === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() =>
                    updatePreferences((prev) => ({ ...prev, units: u.id }))
                  }
                  className="w-full text-left p-3.5 rounded-lg flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active
                      ? 'var(--accent-soft)'
                      : 'var(--bg-elevated)',
                    border: active
                      ? '1.5px solid var(--text-primary)'
                      : '1px solid var(--border)',
                  }}
                >
                  <div>
                    <p
                      className="text-sm font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {u.title}
                    </p>
                    <p
                      className="text-xs font-mono mt-0.5 tabular-nums"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {u.detail}
                    </p>
                  </div>
                  {active && (
                    <Check
                      className="w-4 h-4 shrink-0"
                      style={{ color: 'var(--text-primary)' }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Chat Preferences */}
        <section
          aria-labelledby="chat-prefs-heading"
          className="surface-card p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <MessageSquare
              className="w-5 h-5"
              style={{ color: 'var(--text-primary)' }}
            />
            <h2
              id="chat-prefs-heading"
              className="font-display text-lg font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              Chat preferences
            </h2>
          </div>

          <div className="divide-y divide-[var(--border)]">
            <label className="py-3.5 first:pt-1 flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <span
                  className="block text-sm font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Show sensor readings below replies
                </span>
                <span
                  className="block text-xs mt-0.5"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Include observed peaks and normal ranges beneath assistant answers.
                </span>
              </div>
              <input
                type="checkbox"
                checked={preferences.chat.includeSensorEvidence}
                onChange={(e) =>
                  updatePreferences((prev) => ({
                    ...prev,
                    chat: {
                      ...prev.chat,
                      includeSensorEvidence: e.target.checked,
                    },
                  }))
                }
                className="w-4 h-4 cursor-pointer shrink-0"
                style={{ accentColor: 'var(--text-primary)' }}
              />
            </label>

            <label className="py-3.5 flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <span
                  className="block text-sm font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Cite vehicle manual pages
                </span>
                <span
                  className="block text-xs mt-0.5"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Reference section and page numbers whenever a manual PDF is uploaded.
                </span>
              </div>
              <input
                type="checkbox"
                checked={preferences.chat.citeManualReferences}
                onChange={(e) =>
                  updatePreferences((prev) => ({
                    ...prev,
                    chat: {
                      ...prev.chat,
                      citeManualReferences: e.target.checked,
                    },
                  }))
                }
                className="w-4 h-4 cursor-pointer shrink-0"
                style={{ accentColor: 'var(--text-primary)' }}
              />
            </label>

            <div className="pt-4">
              <label
                htmlFor="chat-detail-select"
                className="block text-xs font-semibold mb-1.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                Explanation depth
              </label>
              <select
                id="chat-detail-select"
                value={preferences.chat.responseDetail}
                onChange={(e) =>
                  updatePreferences((prev) => ({
                    ...prev,
                    chat: {
                      ...prev.chat,
                      responseDetail: e.target.value as
                        | 'concise'
                        | 'balanced'
                        | 'detailed',
                    },
                  }))
                }
                className="w-full px-3 py-2 text-sm rounded-lg"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-strong)',
                }}
              >
                <option value="concise">Quick answer — Plain-English summary and immediate checks</option>
                <option value="balanced">Balanced guide — Clear explanation, causes, and next steps</option>
                <option value="detailed">In-depth notes — Full sensor context and manual citations</option>
              </select>
            </div>
          </div>
        </section>
      </div>

      {/* Data Privacy & About */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section
          aria-labelledby="privacy-heading"
          className="surface-card p-6 space-y-3"
        >
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5" style={{ color: 'var(--text-primary)' }} />
            <h2
              id="privacy-heading"
              className="font-display text-lg font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              Data &amp; privacy
            </h2>
          </div>
          <p
            className="text-sm leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            In local preview mode, uploaded OBD-II CSV files and manual metadata are processed strictly inside your browser session and are not sent to external servers. Your theme and unit preferences are stored locally in{' '}
            <code className="font-mono text-xs">localStorage</code>.
          </p>
          <p className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
            API target: {API_CONFIG.baseUrl} ({API_CONFIG.useMockApi ? 'Local preview service' : 'Live FastAPI'})
          </p>
        </section>

        <section
          aria-labelledby="about-heading"
          className="surface-card p-6 space-y-3"
        >
          <div className="flex items-center gap-2.5">
            <Info className="w-5 h-5" style={{ color: 'var(--text-primary)' }} />
            <h2
              id="about-heading"
              className="font-display text-lg font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              About Wheelie
            </h2>
          </div>
          <p
            className="text-sm leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            Wheelie translates raw OBD-II vehicle sensor telemetry and owner&apos;s manuals into annotated visual timelines, plain-English diagnostic guidance, and friendly conversational answers.
          </p>
          <div
            className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums"
            style={{ color: 'var(--text-muted)' }}
          >
            <span>Version {APP_VERSION}</span>
            <span aria-hidden="true">·</span>
            <span>React 19 · Recharts · FastAPI ready</span>
          </div>
        </section>
      </div>
    </div>
  );
}
