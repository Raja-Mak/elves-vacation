import { CalendarDays, Compass, Printer, RotateCcw, Wallet } from 'lucide-react';
import { CURRENCIES, CURRENCY_META } from '../utils/format';
import type { ActiveTab, CurrencyCode } from '../types/trip';

interface HeaderProps {
  activeTab: ActiveTab;
  currency: CurrencyCode;
  onTabChange: (tab: ActiveTab) => void;
  onCurrencyChange: (currency: CurrencyCode) => void;
  onRequestReset: () => void;
  onPrint: () => void;
}

const TABS: { id: ActiveTab; label: string; icon: typeof CalendarDays }[] = [
  { id: 'itinerary', label: 'Itinerary', icon: CalendarDays },
  { id: 'expenses', label: 'Expenses', icon: Wallet },
  { id: 'destinations', label: 'Destinations', icon: Compass },
];

export function Header({
  activeTab,
  currency,
  onTabChange,
  onCurrencyChange,
  onRequestReset,
  onPrint,
}: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-sand/90 bg-cream/95 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex min-h-[64px] flex-wrap items-center justify-between gap-2 py-2.5 lg:flex-nowrap lg:gap-3 lg:py-0">
          {/* Brand Mark */}
          <button
            type="button"
            onClick={() => onTabChange('itinerary')}
            className="group flex min-w-0 shrink items-center gap-2.5 text-left focus:outline-none sm:gap-3 lg:shrink-0"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-evergreen text-cream shadow-warm transition-transform duration-200 group-hover:scale-[1.03] sm:h-10 sm:w-10">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M12 3L6.5 11.5H10L5.5 18H18.5L14 11.5H17.5L12 3Z"
                  fill="#FDFBF5"
                />
                <rect x="10.75" y="18" width="2.5" height="3.2" rx="1" fill="#C59B27" />
                <circle cx="17.5" cy="5.5" r="1.4" fill="#C59B27" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate font-display text-base font-bold leading-none tracking-tight text-ink sm:text-[1.22rem]">
                  Elves&apos; Vacation
                </span>
                <span className="hidden rounded-full bg-gold-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold-dark sm:inline-block">
                  Post-Dec
                </span>
              </div>
              <p className="mt-0.5 hidden text-[11px] font-medium tracking-wide text-muted sm:block">
                Post-December Retreat Planner
              </p>
            </div>
          </button>

          {/* Primary 3-Tab Nav */}
          <nav
            aria-label="Primary sections"
            className="order-3 flex w-full items-center justify-center rounded-2xl border border-sand bg-parchment p-1 lg:order-2 lg:w-auto"
          >
            {TABS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  id={`nav-tab-${id}`}
                  type="button"
                  onClick={() => onTabChange(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-200 sm:px-4 sm:text-sm lg:flex-initial ${
                    isActive
                      ? 'bg-evergreen text-cream shadow-sm'
                      : 'text-muted hover:bg-surface/70 hover:text-ink'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Utility Controls */}
          <div className="order-2 flex shrink-0 items-center gap-2 lg:order-3">
            <label className="sr-only" htmlFor="currency-select">
              Display Currency
            </label>
            <select
              id="currency-select"
              value={currency}
              onChange={(e) => onCurrencyChange(e.target.value as CurrencyCode)}
              className="cursor-pointer rounded-xl border border-sand bg-parchment px-2.5 py-2 text-xs font-semibold text-ink tabular-nums transition-colors hover:border-muted/50 focus:border-evergreen focus:outline-none focus:ring-2 focus:ring-evergreen/15 sm:px-3"
              aria-label="Select display currency"
            >
              {CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {CURRENCY_META[code].symbol} {code}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onPrint}
              title="Print trip summary"
              aria-label="Print trip summary"
              className="hidden h-9 w-9 items-center justify-center rounded-xl border border-sand bg-surface text-muted transition-colors hover:border-evergreen/40 hover:text-evergreen sm:flex"
            >
              <Printer className="h-4 w-4" />
            </button>

            <button
              id="reset-trip-btn"
              type="button"
              onClick={onRequestReset}
              title="Reset Demo"
              className="flex h-9 items-center gap-1.5 rounded-xl border border-sand bg-surface px-2.5 text-xs font-semibold text-muted transition-colors hover:border-cranberry/40 hover:bg-cranberry-soft/60 hover:text-cranberry sm:px-3"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset Demo</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
