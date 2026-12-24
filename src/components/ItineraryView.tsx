import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
  ArrowRight,
  ArrowUpDown,
  CalendarPlus,
  Coffee,
  Leaf,
  Plus,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react';
import { CATEGORY_META } from '../data/destinations';
import { activityTotalUSD, calculateDayActivitiesUSD } from '../utils/finance';
import { formatDateOffset, formatMoney, formatTime12h } from '../utils/format';
import { ActivityCard } from './ActivityCard';
import type {
  Activity,
  CurrencyCode,
  DayPlan,
  Destination,
  SuggestedActivity,
  TripFinanceSummary,
} from '../types/trip';

interface ItineraryViewProps {
  destination: Destination;
  days: DayPlan[];
  activeDayId: string;
  startDate: string;
  travelers: number;
  currency: CurrencyCode;
  finance: TripFinanceSummary;
  onSelectDay: (dayId: string) => void;
  onAddDay: () => void;
  onRequestRemoveDay: (day: DayPlan, dayNumber: number) => void;
  onUpdateDayTheme: (dayId: string, theme: string) => void;
  onOpenAddModal: () => void;
  onOpenEditModal: (dayId: string, activity: Activity) => void;
  onRequestDeleteActivity: (dayId: string, activity: Activity) => void;
  onToggleBooked: (dayId: string, activityId: string) => void;
  onMoveActivityStep: (dayId: string, activityId: string, direction: 'up' | 'down') => void;
  onMoveActivityToDay: (fromDayId: string, toDayId: string, activityId: string) => void;
  onReorderActivities: (dayId: string, activeId: string, overId: string) => void;
  onSortDayByTime: (dayId: string) => void;
  onQuickAddSuggestion: (dayId: string, suggestion: SuggestedActivity) => void;
  onOpenExpenses: () => void;
}

export function ItineraryView({
  destination,
  days,
  activeDayId,
  startDate,
  travelers,
  currency,
  finance,
  onSelectDay,
  onAddDay,
  onRequestRemoveDay,
  onUpdateDayTheme,
  onOpenAddModal,
  onOpenEditModal,
  onRequestDeleteActivity,
  onToggleBooked,
  onMoveActivityStep,
  onMoveActivityToDay,
  onReorderActivities,
  onSortDayByTime,
  onQuickAddSuggestion,
  onOpenExpenses,
}: ItineraryViewProps) {
  const activeDayIndex = Math.max(
    0,
    days.findIndex((d) => d.id === activeDayId)
  );
  const activeDay = days[activeDayIndex] ?? days[0];
  const activeDayNumber = activeDayIndex + 1;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    onReorderActivities(activeDay.id, String(active.id), String(over.id));
  };

  const daySpendUSD = calculateDayActivitiesUSD(activeDay, travelers);

  // Elf Recovery circular ring math
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - finance.recoveryScore / 100);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Day Selector Pills Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar flex max-w-full items-center gap-2 overflow-x-auto pb-1">
          {days.map((day, idx) => {
            const isSelected = day.id === activeDay.id;
            const spendUSD = calculateDayActivitiesUSD(day, travelers);
            return (
              <button
                key={day.id}
                type="button"
                onClick={() => onSelectDay(day.id)}
                className={`group flex shrink-0 flex-col items-start rounded-2xl border px-3.5 py-2 text-left transition-all duration-200 ${
                  isSelected
                    ? 'border-evergreen bg-evergreen text-cream shadow-warm'
                    : 'border-sand bg-surface text-ink hover:border-evergreen/40 hover:bg-parchment/70'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2.5">
                  <span className="text-xs font-bold tracking-wide">Day {idx + 1}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                      isSelected ? 'bg-cream/20 text-cream' : 'bg-parchment text-muted'
                    }`}
                  >
                    {day.activities.length}
                  </span>
                </div>
                <span
                  className={`mt-0.5 text-[11px] tabular-nums ${
                    isSelected ? 'text-cream/85' : 'text-muted'
                  }`}
                >
                  {formatDateOffset(startDate, idx)}
                </span>
                <span
                  className={`mt-0.5 text-[10px] font-semibold tabular-nums ${
                    isSelected ? 'text-gold' : 'text-evergreen'
                  }`}
                >
                  {spendUSD === 0 ? 'No add-ons' : formatMoney(spendUSD, currency)}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            id="add-day-btn"
            onClick={onAddDay}
            disabled={days.length >= 14}
            className="flex shrink-0 items-center gap-1.5 rounded-2xl border border-dashed border-muted/40 bg-parchment/60 px-3.5 py-4 text-xs font-semibold text-ink transition-colors hover:border-evergreen hover:bg-evergreen-soft hover:text-evergreen disabled:cursor-not-allowed disabled:opacity-40"
          >
            <CalendarPlus className="h-4 w-4" />
            <span>Add Day</span>
          </button>
        </div>

        <button
          id="add-activity-btn"
          type="button"
          onClick={onOpenAddModal}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-cranberry px-4 py-2.5 text-sm font-semibold text-white shadow-warm transition-colors hover:bg-cranberry-hover"
        >
          <Plus className="h-4 w-4" />
          <span>Add Activity</span>
        </button>
      </div>

      {/* Main 2-Column Editorial Layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Active Day Timeline */}
        <div className="no-print lg:col-span-8">
          <div className="editorial-card p-4 sm:p-5">
            {/* Day Header + Editable Theme */}
            <div className="flex flex-col gap-3 border-b border-sand/80 pb-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-dark">
                  Day {activeDayNumber} · {formatDateOffset(startDate, activeDayIndex, 'full')}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <label htmlFor="day-theme-input" className="sr-only">
                    Day Theme
                  </label>
                  <input
                    id="day-theme-input"
                    type="text"
                    value={activeDay.theme}
                    onChange={(e) => onUpdateDayTheme(activeDay.id, e.target.value)}
                    placeholder="Name today's mood..."
                    className="w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 font-display text-xl font-bold text-ink transition-colors hover:border-sand hover:bg-parchment/50 focus:border-evergreen focus:bg-parchment/60 focus:outline-none sm:text-2xl"
                  />
                </div>
                <p className="mt-1 text-xs text-muted tabular-nums">
                  {activeDay.activities.length}{' '}
                  {activeDay.activities.length === 1 ? 'stop' : 'stops'} ·{' '}
                  <strong className="text-ink">{formatMoney(daySpendUSD, currency)}</strong>{' '}
                  scheduled activity spend
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {activeDay.activities.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onSortDayByTime(activeDay.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sand bg-parchment px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-evergreen/40 hover:text-evergreen"
                  >
                    <ArrowUpDown className="h-3.5 w-3.5" />
                    Sort by Time
                  </button>
                )}

                <button
                  type="button"
                  id="remove-day-btn"
                  disabled={days.length <= 1}
                  onClick={() => onRequestRemoveDay(activeDay, activeDayNumber)}
                  title={
                    days.length <= 1
                      ? 'At least 1 day is required'
                      : `Remove Day ${activeDayNumber}`
                  }
                  aria-label={`Remove Day ${activeDayNumber}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-sand bg-surface text-muted transition-colors hover:border-cranberry/35 hover:bg-cranberry-soft hover:text-cranberry disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {activeDay.activities.length > 1 && (
              <p className="mt-3 text-[11px] font-medium text-muted">
                Drag any card&apos;s handle or use the arrow buttons to reorder the day.
              </p>
            )}

            {/* Sortable Activity List */}
            {activeDay.activities.length === 0 ? (
              <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-sand bg-parchment/45 px-6 py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-evergreen-soft text-evergreen">
                  <Coffee className="h-6 w-6" />
                </div>
                <h3 className="mt-3 font-display text-lg font-semibold text-ink">
                  A wonderfully unscheduled day
                </h3>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">
                  Add a custom stop or tap one of the quick-add ideas in the sidebar.
                </p>
                <button
                  type="button"
                  onClick={onOpenAddModal}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-evergreen px-4 py-2 text-xs font-semibold text-cream transition-colors hover:bg-evergreen-hover"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add First Stop
                </button>
              </div>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={activeDay.activities.map((a) => a.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="mt-4 space-y-3">
                    {activeDay.activities.map((activity, idx) => (
                      <ActivityCard
                        key={activity.id}
                        activity={activity}
                        index={idx}
                        totalInDay={activeDay.activities.length}
                        currentDayId={activeDay.id}
                        days={days}
                        travelers={travelers}
                        currency={currency}
                        onToggleBooked={() => onToggleBooked(activeDay.id, activity.id)}
                        onMoveStep={(dir) => onMoveActivityStep(activeDay.id, activity.id, dir)}
                        onMoveToDay={(toDayId) =>
                          onMoveActivityToDay(activeDay.id, toDayId, activity.id)
                        }
                        onEdit={() => onOpenEditModal(activeDay.id, activity)}
                        onDelete={() => onRequestDeleteActivity(activeDay.id, activity)}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}
          </div>
        </div>

        {/* Right Editorial Sidebar */}
        <aside className="no-print space-y-5 lg:col-span-4">
          {/* Elf Recovery Meter */}
          <div className="editorial-card overflow-hidden">
            <div className="bg-evergreen px-5 py-4 text-cream">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-gold">
                <Sparkles className="h-3.5 w-3.5" />
                Elf Recovery Meter
              </div>
              <div className="mt-3 flex items-center gap-4">
                <div className="relative h-24 w-24 shrink-0">
                  <svg className="h-full w-full -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
                    <circle
                      cx="48"
                      cy="48"
                      r={ringRadius}
                      fill="none"
                      stroke="rgba(253,251,245,0.18)"
                      strokeWidth="8"
                    />
                    <circle
                      cx="48"
                      cy="48"
                      r={ringRadius}
                      fill="none"
                      stroke="#C59B27"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringDashOffset}
                      className="transition-all duration-700 ease-out"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display text-2xl font-bold leading-none tabular-nums">
                      {finance.recoveryScore}%
                    </span>
                    <span className="text-[10px] text-cream/75">rest</span>
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="font-display text-lg font-bold leading-tight">
                    {finance.recoveryLabel}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-cream/85 tabular-nums">
                    {finance.wellnessCount} wellness{' '}
                    {finance.wellnessCount === 1 ? 'stop' : 'stops'} ·{' '}
                    {finance.avgStopsPerDay.toFixed(1)} avg stops/day
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 divide-x divide-sand bg-surface text-center">
              <div className="px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Climate
                </p>
                <p className="mt-0.5 text-xs font-semibold text-ink">{destination.avgTemp}</p>
              </div>
              <div className="px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Transit
                </p>
                <p className="mt-0.5 text-xs font-semibold text-ink">{destination.transitNote}</p>
              </div>
            </div>
          </div>

          {/* Quick-Add Ideas */}
          <div className="editorial-card p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-ink">Quick Add Ideas</h2>
                <p className="mt-0.5 text-xs text-muted">
                  1-click add to Day {activeDayNumber} · {destination.region}
                </p>
              </div>
              <Leaf className="h-4 w-4 shrink-0 text-evergreen" />
            </div>

            <div className="mt-4 space-y-2.5">
              {destination.suggestions.map((item) => {
                const cat = CATEGORY_META[item.category];
                return (
                  <div
                    key={item.title}
                    className="rounded-xl border border-sand/90 bg-parchment/55 p-3 transition-colors hover:border-evergreen/35 hover:bg-parchment"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${cat.bg} ${cat.text} ${cat.border}`}
                        >
                          {cat.label}
                        </span>
                        <h3 className="mt-1.5 text-sm font-semibold leading-snug text-ink">
                          {item.title}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-muted tabular-nums">
                          {formatTime12h(item.time)} ·{' '}
                          {item.costUSD === 0
                            ? 'Included'
                            : `${formatMoney(item.costUSD, currency)} ${
                                item.basis === 'per_elf' ? '/ elf' : 'group'
                              }`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onQuickAddSuggestion(activeDay.id, item)}
                        aria-label={`Quick add ${item.title} to Day ${activeDayNumber}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-evergreen/25 bg-surface text-evergreen transition-colors hover:bg-evergreen hover:text-cream"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Cost Snapshot */}
          <div className="editorial-card p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                <Wallet className="h-4 w-4 text-cranberry" />
                Live Cost Snapshot
              </h2>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                {currency}
              </span>
            </div>

            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Round-Trip Fare ({travelers})</dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {formatMoney(finance.travelTotalUSD, currency)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Lodging ({finance.numNights} nights)</dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {formatMoney(finance.lodgingTotalUSD, currency)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Meal Allowance ({finance.numDays} days)</dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {formatMoney(finance.foodAllowanceUSD, currency)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Scheduled Activities</dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {formatMoney(finance.activitiesTotalUSD, currency)}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-t border-sand/70 pt-2">
                <dt className="font-semibold text-ink">Grand Total (incl. buffer)</dt>
                <dd className="font-bold text-evergreen tabular-nums">
                  {formatMoney(finance.grandTotalUSD, currency)}
                </dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={onOpenExpenses}
              className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-evergreen/30 bg-evergreen-soft px-3.5 py-2 text-xs font-semibold text-evergreen transition-colors hover:bg-evergreen hover:text-cream"
            >
              <span>Open Expense Breakdown</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <p className="mt-2.5 text-center text-[10px] text-muted">
              Preset destination rates are illustrative estimates.
            </p>
          </div>
        </aside>
      </div>

      {/* Print-Only Full Multi-Day Itinerary Summary */}
      <div className="print-only hidden space-y-5">
        {days.map((day, idx) => (
          <div key={day.id} className="print-card rounded-xl border border-sand p-4">
            <h2 className="font-display text-lg font-bold text-ink">
              Day {idx + 1}: {day.theme}{' '}
              <span className="font-sans text-xs font-normal text-muted">
                ({formatDateOffset(startDate, idx, 'full')})
              </span>
            </h2>
            {day.activities.length === 0 ? (
              <p className="mt-2 text-xs text-muted">Open rest day — no scheduled activities.</p>
            ) : (
              <table className="mt-3 w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-sand text-muted">
                    <th className="py-1.5 pr-3">Time</th>
                    <th className="py-1.5 pr-3">Activity &amp; Notes</th>
                    <th className="py-1.5 pr-3">Category</th>
                    <th className="py-1.5 pr-3 text-right">Line Total</th>
                    <th className="py-1.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/60">
                  {day.activities.map((act) => (
                    <tr key={act.id}>
                      <td className="py-2 pr-3 whitespace-nowrap tabular-nums">
                        {formatTime12h(act.time)}
                      </td>
                      <td className="py-2 pr-3">
                        <strong className="text-ink">{act.title}</strong>
                        {act.notes && (
                          <>
                            <br />
                            <span className="text-muted">{act.notes}</span>
                          </>
                        )}
                      </td>
                      <td className="py-2 pr-3">{act.category}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">
                        {act.costUSD === 0
                          ? 'Included'
                          : formatMoney(activityTotalUSD(act, travelers), currency)}
                      </td>
                      <td className="py-2 text-right">{act.booked ? 'Booked' : 'Planned'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
