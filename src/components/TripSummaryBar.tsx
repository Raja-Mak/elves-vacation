import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, MapPin, Minus, Plus, Sparkles, Users } from 'lucide-react';
import {
  CURRENCY_META,
  convertFromUSD,
  convertToUSD,
  formatDateOffset,
  formatMoney,
} from '../utils/format';
import type { CurrencyCode, Destination, TripFinanceSummary } from '../types/trip';

interface TripSummaryBarProps {
  destination: Destination;
  startDate: string;
  travelers: number;
  budgetCapUSD: number;
  currency: CurrencyCode;
  finance: TripFinanceSummary;
  onStartDateChange: (date: string) => void;
  onTravelersChange: (count: number) => void;
  onBudgetCapChangeUSD: (capUSD: number) => void;
  onOpenDestinations: () => void;
}

export function TripSummaryBar({
  destination,
  startDate,
  travelers,
  budgetCapUSD,
  currency,
  finance,
  onStartDateChange,
  onTravelersChange,
  onBudgetCapChangeUSD,
  onOpenDestinations,
}: TripSummaryBarProps) {
  const [capDraft, setCapDraft] = useState(String(Math.round(convertFromUSD(budgetCapUSD, currency))));
  const [isEditingCap, setIsEditingCap] = useState(false);

  // Sync display string only when not actively typing (prevents rounding drift on currency switch)
  useEffect(() => {
    if (!isEditingCap) {
      setCapDraft(String(Math.round(convertFromUSD(budgetCapUSD, currency))));
    }
  }, [budgetCapUSD, currency, isEditingCap]);

  const clampedBarPercent = Math.min(100, Math.max(0, finance.pctOfCap));

  const statusConfig = {
    under: {
      bar: 'bg-evergreen',
      badge: 'bg-evergreen-soft text-evergreen border-evergreen/20',
      detail: `${formatMoney(finance.remainingUSD, currency)} left`,
    },
    warning: {
      bar: 'bg-gold',
      badge: 'bg-gold-soft text-gold-dark border-gold/30',
      detail: `${formatMoney(finance.remainingUSD, currency)} left`,
    },
    over: {
      bar: 'bg-cranberry',
      badge: 'bg-cranberry-soft text-cranberry border-cranberry/25',
      detail: `${formatMoney(Math.abs(finance.remainingUSD), currency)} over`,
    },
  }[finance.budgetTone];

  const handleBudgetInput = (raw: string) => {
    setCapDraft(raw);
    const cleaned = Number(raw);
    if (!Number.isFinite(cleaned) || cleaned <= 0) return;
    onBudgetCapChangeUSD(Math.max(100, convertToUSD(cleaned, currency)));
  };

  return (
    <section aria-label="Trip summary" className="editorial-card overflow-hidden">
      {/* Print-only title banner */}
      <div className="print-only hidden border-b border-sand bg-parchment/50 px-5 py-3">
        <p className="font-display text-lg font-bold text-ink">
          Elves&apos; Vacation — {destination.name}
        </p>
        <p className="text-xs text-muted">
          {formatDateOffset(startDate, 0, 'full')} –{' '}
          {formatDateOffset(startDate, finance.numDays - 1, 'full')} · {travelers}{' '}
          {travelers === 1 ? 'Elf' : 'Elves'} · Illustrative cost estimates
        </p>
      </div>

      <div className="p-4 sm:p-5">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          {/* Active Destination Info */}
          <div className="flex items-start gap-3.5 sm:items-center">
            <button
              type="button"
              onClick={onOpenDestinations}
              className="group relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-sand sm:h-[72px] sm:w-28"
              title="Switch destination"
            >
              <img
                src={destination.imageUrl}
                alt={destination.name}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-parchment px-2.5 py-0.5 text-[11px] font-medium text-muted">
                  <MapPin className="h-3 w-3 text-cranberry" />
                  {destination.styleTag}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-evergreen-soft px-2.5 py-0.5 text-[11px] font-semibold text-evergreen tabular-nums">
                  <Sparkles className="h-3 w-3" />
                  {finance.recoveryScore}% Recovery
                </span>
              </div>
              <h1 className="mt-1 font-display text-xl font-bold leading-snug tracking-tight text-ink sm:text-2xl">
                {destination.name}
              </h1>
              <p className="mt-0.5 text-xs text-muted">
                {finance.numDays} {finance.numDays === 1 ? 'day' : 'days'} ·{' '}
                {finance.numNights} {finance.numNights === 1 ? 'night' : 'nights'} ·{' '}
                {formatDateOffset(startDate, 0)} →{' '}
                {formatDateOffset(startDate, finance.numDays - 1)}
              </p>
            </div>
          </div>

          {/* Interactive Controls */}
          <div className="no-print grid grid-cols-1 gap-3 sm:grid-cols-3 xl:flex xl:items-center">
            {/* Start Date */}
            <div className="flex flex-col rounded-xl border border-sand bg-parchment/70 px-3 py-2">
              <label
                htmlFor="trip-start-date"
                className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted"
              >
                <Calendar className="h-3 w-3" />
                Departure
              </label>
              <input
                id="trip-start-date"
                type="date"
                value={startDate}
                onChange={(e) => e.target.value && onStartDateChange(e.target.value)}
                className="mt-0.5 bg-transparent text-sm font-semibold text-ink tabular-nums focus:outline-none"
              />
            </div>

            {/* Elves Stepper (1–24) */}
            <div className="flex flex-col justify-between rounded-xl border border-sand bg-parchment/70 px-3 py-2">
              <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
                <Users className="h-3 w-3" />
                Elves (1–24)
              </span>
              <div className="mt-0.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  id="elves-decrement"
                  onClick={() => onTravelersChange(travelers - 1)}
                  disabled={travelers <= 1}
                  aria-label="Decrease elves count"
                  className="flex h-6 w-6 items-center justify-center rounded-lg border border-sand bg-surface text-ink transition-colors hover:border-evergreen hover:text-evergreen disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <span className="min-w-[60px] text-center text-sm font-semibold text-ink tabular-nums">
                  {travelers} {travelers === 1 ? 'elf' : 'elves'}
                </span>
                <button
                  type="button"
                  id="elves-increment"
                  onClick={() => onTravelersChange(travelers + 1)}
                  disabled={travelers >= 24}
                  aria-label="Increase elves count"
                  className="flex h-6 w-6 items-center justify-center rounded-lg border border-sand bg-surface text-ink transition-colors hover:border-evergreen hover:text-evergreen disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>
            </div>

            {/* Budget Cap */}
            <div className="flex flex-col rounded-xl border border-sand bg-parchment/70 px-3 py-2">
              <label
                htmlFor="trip-budget-cap"
                className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted"
              >
                <CheckCircle2 className="h-3 w-3" />
                Budget Cap ({currency})
              </label>
              <div className="mt-0.5 flex items-center gap-1">
                <span className="text-sm font-semibold text-muted">
                  {CURRENCY_META[currency].symbol}
                </span>
                <input
                  id="trip-budget-cap"
                  type="number"
                  min={100}
                  step={100}
                  value={capDraft}
                  onFocus={() => setIsEditingCap(true)}
                  onBlur={() => setIsEditingCap(false)}
                  onChange={(e) => handleBudgetInput(e.target.value)}
                  className="w-full min-w-[82px] bg-transparent text-sm font-semibold text-ink tabular-nums focus:outline-none sm:w-28"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Live Totals & Budget Health Strip */}
        <div className="mt-4 flex flex-col gap-3 border-t border-sand/80 pt-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                Grand Total
              </p>
              <p className="font-display text-2xl font-bold leading-tight text-ink tabular-nums">
                {formatMoney(finance.grandTotalUSD, currency)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                Per Elf
              </p>
              <p className="text-base font-bold text-ink tabular-nums">
                {formatMoney(finance.perElfUSD, currency)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                Booked
              </p>
              <p className="text-base font-semibold text-evergreen tabular-nums">
                {finance.bookedActs} / {finance.totalActs}
              </p>
            </div>
          </div>

          <div className="w-full sm:max-w-md">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-muted tabular-nums">
                {Math.round(finance.pctOfCap)}% of {formatMoney(budgetCapUSD, currency)} ·{' '}
                {statusConfig.detail}
              </span>
              <span
                id="budget-health-badge"
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusConfig.badge}`}
              >
                {finance.budgetLabel}
              </span>
            </div>
            <div
              className="h-2.5 w-full overflow-hidden rounded-full bg-parchment"
              role="progressbar"
              aria-valuenow={Math.round(clampedBarPercent)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Budget health: ${finance.budgetLabel}`}
            >
              <div
                className={`h-full rounded-full transition-all duration-500 ease-out ${statusConfig.bar}`}
                style={{ width: `${clampedBarPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
