import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowDown,
  ArrowUp,
  Clock,
  GripVertical,
  Pencil,
  Trash2,
} from 'lucide-react';
import { CATEGORY_META } from '../data/destinations';
import { activityTotalUSD } from '../utils/finance';
import { formatMoney, formatTime12h } from '../utils/format';
import type { Activity, CurrencyCode, DayPlan } from '../types/trip';

interface ActivityCardProps {
  activity: Activity;
  index: number;
  totalInDay: number;
  currentDayId: string;
  days: DayPlan[];
  travelers: number;
  currency: CurrencyCode;
  onToggleBooked: () => void;
  onMoveStep: (direction: 'up' | 'down') => void;
  onMoveToDay: (toDayId: string) => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function ActivityCard({
  activity,
  index,
  totalInDay,
  currentDayId,
  days,
  travelers,
  currency,
  onToggleBooked,
  onMoveStep,
  onMoveToDay,
  onEdit,
  onDelete,
}: ActivityCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: activity.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const cat = CATEGORY_META[activity.category];
  const lineTotalUSD = activityTotalUSD(activity, travelers);
  const isFirst = index === 0;
  const isLast = index === totalInDay - 1;

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={`group relative rounded-2xl border bg-surface p-4 transition-shadow duration-200 ${
        isDragging
          ? 'z-30 border-evergreen/50 shadow-warm-lg ring-2 ring-evergreen/15 opacity-95'
          : 'border-sand shadow-warm hover:border-muted/40 hover:shadow-warm-md'
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Drag Handle */}
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Drag to reorder ${activity.title}`}
          title="Drag to reorder"
          className="no-print mt-0.5 flex h-8 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-muted/60 transition-colors hover:bg-parchment hover:text-ink active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4" />
        </button>

        {/* Main Content */}
        <div className="min-w-0 flex-1">
          {/* Top metadata row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink tabular-nums">
                <Clock className="h-3.5 w-3.5 text-muted" />
                {formatTime12h(activity.time)}
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${cat.bg} ${cat.text} ${cat.border}`}
              >
                {cat.label}
              </span>
              <span className="rounded-full bg-parchment px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted">
                {activity.basis === 'per_elf' ? 'Per Elf' : 'Group Flat'}
              </span>
            </div>

            {/* Cost readout */}
            <div className="text-right">
              <p className="text-sm font-bold text-ink tabular-nums">
                {activity.costUSD === 0
                  ? 'Included'
                  : formatMoney(lineTotalUSD, currency)}
              </p>
              {activity.costUSD > 0 && activity.basis === 'per_elf' && (
                <p className="text-[11px] text-muted tabular-nums">
                  {formatMoney(activity.costUSD, currency)} × {travelers}{' '}
                  {travelers === 1 ? 'elf' : 'elves'}
                </p>
              )}
            </div>
          </div>

          {/* Title */}
          <h3 className="mt-1.5 font-display text-[1.08rem] font-semibold leading-snug text-ink">
            {activity.title}
          </h3>

          {/* Notes */}
          {activity.notes && (
            <p className="mt-2 rounded-xl bg-parchment/70 px-3 py-2 text-xs leading-relaxed text-muted">
              {activity.notes}
            </p>
          )}

          {/* Action Footer */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 border-t border-sand/60 pt-3">
            {/* Booked checkbox */}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-sand bg-parchment/60 px-2.5 py-1 text-[11px] font-semibold text-ink transition-colors hover:border-evergreen/40">
              <input
                type="checkbox"
                checked={activity.booked}
                onChange={onToggleBooked}
                aria-label={`Mark ${activity.title} as booked`}
                className="h-3.5 w-3.5 rounded border-sand accent-evergreen focus:ring-evergreen"
              />
              <span className={activity.booked ? 'text-evergreen' : 'text-muted'}>
                {activity.booked ? 'Booked' : 'Planned'}
              </span>
            </label>

            {/* Right controls */}
            <div className="no-print flex flex-wrap items-center gap-1">
              {/* Move Up / Down */}
              <button
                type="button"
                onClick={() => onMoveStep('up')}
                disabled={isFirst}
                aria-label={`Move ${activity.title} up`}
                title="Move up"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-muted transition-colors hover:border-sand hover:bg-parchment hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onMoveStep('down')}
                disabled={isLast}
                aria-label={`Move ${activity.title} down`}
                title="Move down"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-muted transition-colors hover:border-sand hover:bg-parchment hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>

              {days.length > 1 && (
                <select
                  value={currentDayId}
                  onChange={(e) => onMoveToDay(e.target.value)}
                  aria-label={`Move ${activity.title} to another day`}
                  className="mx-1 cursor-pointer rounded-lg border border-sand bg-parchment px-2 py-1 text-[11px] font-medium text-ink transition-colors hover:border-muted/50 focus:border-evergreen focus:outline-none"
                >
                  {days.map((d, idx) => (
                    <option key={d.id} value={d.id}>
                      Day {idx + 1}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={onEdit}
                aria-label={`Edit ${activity.title}`}
                title="Edit activity"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-muted transition-colors hover:border-sand hover:bg-parchment hover:text-ink"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={onDelete}
                aria-label={`Delete ${activity.title}`}
                title="Delete activity"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-muted transition-colors hover:border-cranberry/25 hover:bg-cranberry-soft hover:text-cranberry"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
