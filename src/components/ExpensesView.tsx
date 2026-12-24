import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CalendarDays,
  Download,
  Printer,
  Search,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { ALL_CATEGORIES, CATEGORY_META } from '../data/destinations';
import { activityTotalUSD } from '../utils/finance';
import {
  CURRENCY_META,
  convertFromUSD,
  convertToUSD,
  exportLedgerToCsv,
  formatDateOffset,
  formatMoney,
  formatTime12h,
} from '../utils/format';
import type {
  ActivityCategory,
  CurrencyCode,
  DayPlan,
  Destination,
  TripAssumptions,
  TripFinanceSummary,
} from '../types/trip';

interface ExpensesViewProps {
  destination: Destination;
  startDate: string;
  days: DayPlan[];
  travelers: number;
  currency: CurrencyCode;
  assumptions: TripAssumptions;
  finance: TripFinanceSummary;
  onUpdateAssumptions: (patch: Partial<TripAssumptions>) => void;
  onToggleBooked: (dayId: string, activityId: string) => void;
  onExportSuccess: () => void;
  onPrint: () => void;
}

type CategoryFilter = 'All' | ActivityCategory;

interface AssumptionNumberInputProps {
  id: string;
  label: string;
  hint: string;
  valueUSD: number;
  currency: CurrencyCode;
  onChangeUSD: (nextUSD: number) => void;
}

/** Keeps draft input separate from base USD so currency switches never introduce rounding drift */
function AssumptionNumberInput({
  id,
  label,
  hint,
  valueUSD,
  currency,
  onChangeUSD,
}: AssumptionNumberInputProps) {
  const [draft, setDraft] = useState(String(Math.round(convertFromUSD(valueUSD, currency))));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(String(Math.round(convertFromUSD(valueUSD, currency))));
    }
  }, [valueUSD, currency, focused]);

  return (
    <div className="rounded-xl border border-sand bg-parchment/55 px-3.5 py-2.5">
      <label htmlFor={id} className="block text-[11px] font-semibold text-muted">
        {label}
      </label>
      <div className="mt-1 flex items-center gap-1">
        <span className="text-sm font-semibold text-muted">
          {CURRENCY_META[currency].symbol}
        </span>
        <input
          id={id}
          type="number"
          min={0}
          step="any"
          value={draft}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(e) => {
            const raw = e.target.value;
            setDraft(raw);
            const parsed = Number(raw);
            if (!Number.isFinite(parsed) || parsed < 0) return;
            onChangeUSD(convertToUSD(parsed, currency));
          }}
          className="w-full bg-transparent text-base font-bold text-ink tabular-nums focus:outline-none"
        />
      </div>
      <p className="mt-0.5 text-[10px] font-medium text-muted tabular-nums">{hint}</p>
    </div>
  );
}

export function ExpensesView({
  destination,
  startDate,
  days,
  travelers,
  currency,
  assumptions,
  finance,
  onUpdateAssumptions,
  onToggleBooked,
  onExportSuccess,
  onPrint,
}: ExpensesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');

  const symbol = CURRENCY_META[currency].symbol;
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';

  const pieData = useMemo(
    () =>
      finance.categoryBreakdown.map((item) => ({
        name: item.label,
        value: Math.round(convertFromUSD(item.amountUSD, currency)),
        percentage: item.percentage,
        color: item.color,
      })),
    [finance.categoryBreakdown, currency]
  );

  const barData = useMemo(
    () =>
      finance.dailyBreakdown.map((item) => ({
        dayLabel: item.dayLabel,
        dateLabel: item.dateLabel,
        theme: item.theme,
        'Base Food & Lodging': Math.round(convertFromUSD(item.baseShareUSD, currency)),
        'Scheduled Activities': Math.round(convertFromUSD(item.activitiesUSD, currency)),
      })),
    [finance.dailyBreakdown, currency]
  );

  // Build itemized ledger including both base assumptions and scheduled activities
  const ledgerRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const baseRows = [
      {
        id: 'base-travel',
        dayId: '',
        dayLabel: 'Trip-wide',
        dateLabel: formatDateOffset(startDate, 0, 'short'),
        title: `Round-Trip Fare (${travelers} ${travelers === 1 ? 'elf' : 'elves'})`,
        notes: 'Illustrative charter estimate',
        category: 'Transport' as ActivityCategory,
        basisLabel: `${formatMoney(assumptions.flightPerElfUSD, currency)} / elf`,
        lineTotalUSD: finance.travelTotalUSD,
        booked: true,
        isBase: true,
      },
      {
        id: 'base-lodging',
        dayId: '',
        dayLabel: 'Trip-wide',
        dateLabel: `${finance.numNights} ${finance.numNights === 1 ? 'night' : 'nights'}`,
        title: `Retreat Lodging (${finance.numNights} ${finance.numNights === 1 ? 'night' : 'nights'})`,
        notes: 'Illustrative nightly group rate',
        category: 'Stay' as ActivityCategory,
        basisLabel: `${formatMoney(assumptions.lodgingPerNightUSD, currency)} / night`,
        lineTotalUSD: finance.lodgingTotalUSD,
        booked: true,
        isBase: true,
      },
      {
        id: 'base-food',
        dayId: '',
        dayLabel: 'Trip-wide',
        dateLabel: `${finance.numDays} ${finance.numDays === 1 ? 'day' : 'days'}`,
        title: `Daily Meal Allowance (${travelers} elves × ${finance.numDays} days)`,
        notes: 'Illustrative daily stipend',
        category: 'Dining' as ActivityCategory,
        basisLabel: `${formatMoney(assumptions.foodPerDayUSD, currency)} / elf / day`,
        lineTotalUSD: finance.foodAllowanceUSD,
        booked: false,
        isBase: true,
      },
    ];

    const activityRows = days.flatMap((day, idx) =>
      day.activities.map((act) => ({
        id: act.id,
        dayId: day.id,
        dayLabel: `Day ${idx + 1}`,
        dateLabel: `${formatDateOffset(startDate, idx, 'short')} · ${formatTime12h(act.time)}`,
        title: act.title,
        notes: act.notes,
        category: act.category,
        basisLabel:
          act.costUSD === 0
            ? 'Included'
            : act.basis === 'per_elf'
              ? `${formatMoney(act.costUSD, currency)} / elf`
              : 'Group flat',
        lineTotalUSD: activityTotalUSD(act, travelers),
        booked: act.booked,
        isBase: false,
      }))
    );

    return [...baseRows, ...activityRows].filter((row) => {
      if (categoryFilter !== 'All' && row.category !== categoryFilter) return false;
      if (q) {
        const hay = `${row.title} ${row.notes} ${row.category} ${row.dayLabel}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [
    days,
    startDate,
    travelers,
    currency,
    assumptions,
    finance.travelTotalUSD,
    finance.lodgingTotalUSD,
    finance.foodAllowanceUSD,
    finance.numNights,
    finance.numDays,
    searchQuery,
    categoryFilter,
  ]);

  const filteredSumUSD = ledgerRows.reduce((sum, row) => sum + row.lineTotalUSD, 0);

  const handleExportCsv = () => {
    exportLedgerToCsv(
      { startDate, travelers, currency, days, assumptions },
      destination,
      finance
    );
    onExportSuccess();
  };

  const isOver = finance.budgetTone === 'over';

  return (
    <div className="space-y-5 animate-fade-in">
      {/* 4 Required KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="editorial-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Grand Total
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-evergreen-soft text-evergreen">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-ink tabular-nums">
            {formatMoney(finance.grandTotalUSD, currency)}
          </p>
          <p className="mt-1 text-xs text-muted tabular-nums">
            {formatMoney(finance.subtotalUSD, currency)} subtotal +{' '}
            {assumptions.bufferPct}% buffer ({formatMoney(finance.bufferUSD, currency)})
          </p>
        </div>

        <div className="editorial-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Cost per Elf
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-parchment text-ink">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-ink tabular-nums">
            {formatMoney(finance.perElfUSD, currency)}
          </p>
          <p className="mt-1 text-xs text-muted tabular-nums">
            Split across {travelers} {travelers === 1 ? 'elf' : 'elves'}
          </p>
        </div>

        <div className="editorial-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              vs. Budget Cap
            </span>
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                isOver
                  ? 'bg-cranberry-soft text-cranberry'
                  : finance.budgetTone === 'warning'
                    ? 'bg-gold-soft text-gold-dark'
                    : 'bg-evergreen-soft text-evergreen'
              }`}
            >
              {isOver ? (
                <TrendingUp className="h-4 w-4" />
              ) : (
                <TrendingDown className="h-4 w-4" />
              )}
            </div>
          </div>
          <p
            className={`mt-2 font-display text-3xl font-bold tabular-nums ${
              isOver
                ? 'text-cranberry'
                : finance.budgetTone === 'warning'
                  ? 'text-gold-dark'
                  : 'text-evergreen'
            }`}
          >
            {isOver ? '+' : ''}
            {formatMoney(Math.abs(finance.remainingUSD), currency)}
          </p>
          <p className="mt-1 text-xs text-muted tabular-nums">
            {isOver ? 'Over' : 'Under'} {formatMoney(finance.budgetCapUSD, currency)} cap (
            {Math.round(finance.pctOfCap)}%)
          </p>
        </div>

        <div className="editorial-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Daily Average
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gold-soft text-gold-dark">
              <CalendarDays className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-ink tabular-nums">
            {formatMoney(finance.dailyAverageUSD, currency)}
          </p>
          <p className="mt-1 text-xs text-muted tabular-nums">
            Across {finance.numDays} {finance.numDays === 1 ? 'day' : 'days'} /{' '}
            {finance.numNights} {finance.numNights === 1 ? 'night' : 'nights'}
          </p>
        </div>
      </div>

      {/* Adjustable Trip Assumptions */}
      <section className="no-print editorial-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand/80 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-parchment text-ink">
              <SlidersHorizontal className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-ink">
                Trip Cost Assumptions
              </h2>
              <p className="text-xs text-muted">
                Preset rates are illustrative estimates — adjust any assumption in {currency} below.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-parchment px-3 py-1 text-[11px] font-semibold text-muted tabular-nums">
            {travelers} {travelers === 1 ? 'elf' : 'elves'} · {finance.numDays} days /{' '}
            {finance.numNights} nights
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AssumptionNumberInput
            id="assump-flight"
            label="Round-Trip Fare (per elf)"
            hint={`Total: ${formatMoney(finance.travelTotalUSD, currency)}`}
            valueUSD={assumptions.flightPerElfUSD}
            currency={currency}
            onChangeUSD={(val) => onUpdateAssumptions({ flightPerElfUSD: val })}
          />
          <AssumptionNumberInput
            id="assump-lodging"
            label="Lodging / Night (group)"
            hint={`${finance.numNights} nights: ${formatMoney(finance.lodgingTotalUSD, currency)}`}
            valueUSD={assumptions.lodgingPerNightUSD}
            currency={currency}
            onChangeUSD={(val) => onUpdateAssumptions({ lodgingPerNightUSD: val })}
          />
          <AssumptionNumberInput
            id="assump-food"
            label="Meal Allowance / Day (per elf)"
            hint={`${finance.numDays} days: ${formatMoney(finance.foodAllowanceUSD, currency)}`}
            valueUSD={assumptions.foodPerDayUSD}
            currency={currency}
            onChangeUSD={(val) => onUpdateAssumptions({ foodPerDayUSD: val })}
          />

          {/* Contingency Buffer Slider (0–25%) */}
          <div className="flex flex-col justify-between rounded-xl border border-sand bg-parchment/55 px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="assump-buffer" className="text-[11px] font-semibold text-muted">
                Contingency Buffer
              </label>
              <span className="rounded-full bg-evergreen-soft px-2 py-0.5 text-[11px] font-bold text-evergreen tabular-nums">
                {assumptions.bufferPct}%
              </span>
            </div>
            <input
              id="assump-buffer"
              type="range"
              min={0}
              max={25}
              step={1}
              value={assumptions.bufferPct}
              onChange={(e) => onUpdateAssumptions({ bufferPct: Number(e.target.value) })}
              className="editorial-slider my-2 w-full"
            />
            <p className="text-[10px] font-medium text-muted tabular-nums">
              +{formatMoney(finance.bufferUSD, currency)} reserve cushion (0–25%)
            </p>
          </div>
        </div>
      </section>

      {/* Recharts Visualizations (Fixed h-72 containers) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Category Breakdown Donut */}
        <div className="editorial-card p-5 lg:col-span-5">
          <div className="mb-2">
            <h2 className="font-display text-lg font-bold text-ink">Category Breakdown</h2>
            <p className="text-xs text-muted">
              Share of subtotal across Transport, Stay, Dining, Activity &amp; Wellness
            </p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={64}
                  outerRadius={98}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="#FFFFFF"
                  strokeWidth={2}
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number | string) => [
                    `${symbol}${Number(value).toLocaleString(locale)}`,
                    'Estimated',
                  ]}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E6DCC8',
                    borderRadius: '12px',
                    boxShadow: '0 8px 24px -6px rgba(38,33,28,0.12)',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-sand/70 pt-3">
            {pieData.map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-2 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate text-muted">{item.name}</span>
                </div>
                <span className="shrink-0 font-semibold text-ink tabular-nums">
                  {item.percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Stacked Daily Spend Bar Chart */}
        <div className="editorial-card p-5 lg:col-span-7">
          <div className="mb-2">
            <h2 className="font-display text-lg font-bold text-ink">
              Stacked Daily Spend
            </h2>
            <p className="text-xs text-muted">
              Base food &amp; lodging share compared to scheduled activities per day
            </p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={barData}
                margin={{ top: 14, right: 12, left: 4, bottom: 6 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E6DCC8" vertical={false} />
                <XAxis
                  dataKey="dayLabel"
                  tick={{ fill: '#6B6054', fontSize: 12, fontWeight: 500 }}
                  axisLine={{ stroke: '#E6DCC8' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#6B6054', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) =>
                    currency === 'INR' && v >= 100000
                      ? `${symbol}${(v / 100000).toFixed(1)}L`
                      : v >= 1000
                        ? `${symbol}${(v / 1000).toFixed(1)}k`
                        : `${symbol}${v}`
                  }
                />
                <Tooltip
                  formatter={(value: number | string) => [
                    `${symbol}${Number(value).toLocaleString(locale)}`,
                    undefined,
                  ]}
                  labelFormatter={(label: string) => {
                    const match = barData.find((d) => d.dayLabel === label);
                    return match ? `${label} (${match.dateLabel}) — ${match.theme}` : label;
                  }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E6DCC8',
                    borderRadius: '12px',
                    boxShadow: '0 8px 24px -6px rgba(38,33,28,0.12)',
                    fontSize: '12px',
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
                  iconType="circle"
                />
                <Bar
                  dataKey="Base Food & Lodging"
                  stackId="daily"
                  fill="#14452F"
                  maxBarSize={64}
                />
                <Bar
                  dataKey="Scheduled Activities"
                  stackId="daily"
                  fill="#8B1E24"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={64}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Filterable Itemized Expense Ledger */}
      <section className="editorial-card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-sand/80 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              Itemized Expense Ledger
            </h2>
            <p className="text-xs text-muted tabular-nums">
              Showing {ledgerRows.length} items · {formatMoney(filteredSumUSD, currency)} total
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              id="export-csv-btn"
              onClick={handleExportCsv}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-evergreen/30 bg-evergreen-soft px-3.5 py-2 text-xs font-semibold text-evergreen transition-colors hover:bg-evergreen hover:text-cream"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-sand bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-evergreen/40 hover:text-evergreen"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Summary
            </button>
          </div>
        </div>

        {/* Category Filter Pills & Search */}
        <div className="no-print flex flex-col gap-3 border-b border-sand/60 bg-parchment/45 px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', ...ALL_CATEGORIES] as const).map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-evergreen bg-evergreen text-cream'
                      : 'border-sand bg-surface text-muted hover:border-evergreen/40 hover:text-ink'
                  }`}
                >
                  {cat === 'All' ? 'All Categories' : cat}
                </button>
              );
            })}
          </div>

          <div className="relative min-w-[200px] lg:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search line items..."
              aria-label="Search ledger items"
              className="w-full rounded-xl border border-sand bg-surface py-1.5 pl-8 pr-3 text-xs text-ink placeholder:text-muted/65 focus:border-evergreen focus:outline-none"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[660px] text-left text-sm">
            <thead>
              <tr className="border-b border-sand bg-parchment/30 text-[11px] font-semibold uppercase tracking-wider text-muted">
                <th className="px-5 py-3">When</th>
                <th className="px-3 py-3">Item</th>
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Basis</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-5 py-3 text-right">Line Total ({currency})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/60">
              {ledgerRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-muted">
                    No ledger items match those filters.
                  </td>
                </tr>
              ) : (
                ledgerRows.map((row) => {
                  const cat = CATEGORY_META[row.category];
                  return (
                    <tr
                      key={row.id}
                      className="transition-colors hover:bg-parchment/35"
                    >
                      <td className="px-5 py-3 align-top whitespace-nowrap">
                        <p className="text-xs font-semibold text-ink">{row.dayLabel}</p>
                        <p className="text-[11px] text-muted tabular-nums">{row.dateLabel}</p>
                      </td>
                      <td className="px-3 py-3 align-top">
                        <p className="text-xs font-semibold text-ink">{row.title}</p>
                        {row.notes && (
                          <p className="mt-0.5 text-[11px] text-muted">{row.notes}</p>
                        )}
                      </td>
                      <td className="px-3 py-3 align-top">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold ${cat.bg} ${cat.text} ${cat.border}`}
                        >
                          {cat.label}
                        </span>
                      </td>
                      <td className="px-3 py-3 align-top text-xs text-muted whitespace-nowrap tabular-nums">
                        {row.basisLabel}
                      </td>
                      <td className="px-3 py-3 align-top">
                        {row.isBase ? (
                          <span className="inline-flex rounded-full bg-parchment px-2 py-0.5 text-[10px] font-semibold text-muted">
                            Preset
                          </span>
                        ) : (
                          <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold">
                            <input
                              type="checkbox"
                              checked={row.booked}
                              onChange={() => onToggleBooked(row.dayId, row.id)}
                              className="h-3.5 w-3.5 rounded border-sand accent-evergreen focus:ring-evergreen"
                            />
                            <span className={row.booked ? 'text-evergreen' : 'text-muted'}>
                              {row.booked ? 'Booked' : 'Planned'}
                            </span>
                          </label>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right align-top text-xs font-bold text-ink tabular-nums">
                        {row.lineTotalUSD === 0
                          ? 'Included'
                          : formatMoney(row.lineTotalUSD, currency)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
