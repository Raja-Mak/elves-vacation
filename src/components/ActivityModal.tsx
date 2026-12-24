import { type FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ALL_CATEGORIES, CATEGORY_META } from '../data/destinations';
import { CURRENCY_META, convertFromUSD, convertToUSD, formatMoney } from '../utils/format';
import type {
  Activity,
  ActivityCategory,
  CostBasis,
  CurrencyCode,
  DayPlan,
} from '../types/trip';

interface ActivityModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  currency: CurrencyCode;
  travelers: number;
  days: DayPlan[];
  defaultDayId: string;
  initialActivity?: Activity | null;
  onClose: () => void;
  onSave: (targetDayId: string, data: Omit<Activity, 'id'>) => void;
}

interface FormErrors {
  title?: string;
  time?: string;
  cost?: string;
}

export function ActivityModal({
  open,
  mode,
  currency,
  travelers,
  days,
  defaultDayId,
  initialActivity,
  onClose,
  onSave,
}: ActivityModalProps) {
  const [targetDayId, setTargetDayId] = useState(defaultDayId);
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('10:00');
  const [category, setCategory] = useState<ActivityCategory>('Wellness');
  const [basis, setBasis] = useState<CostBasis>('per_elf');
  const [costInput, setCostInput] = useState('0');
  const [costDirty, setCostDirty] = useState(false);
  const [booked, setBooked] = useState(false);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!open) return;
    setTargetDayId(defaultDayId);
    setErrors({});
    setCostDirty(false);
    if (mode === 'edit' && initialActivity) {
      setTitle(initialActivity.title);
      setTime(initialActivity.time);
      setCategory(initialActivity.category);
      setBasis(initialActivity.basis);
      setCostInput(String(Math.round(convertFromUSD(initialActivity.costUSD, currency))));
      setBooked(initialActivity.booked);
      setNotes(initialActivity.notes);
    } else {
      setTitle('');
      setTime('10:30');
      setCategory('Wellness');
      setBasis('per_elf');
      setCostInput('0');
      setBooked(false);
      setNotes('');
    }
  }, [open, mode, initialActivity, defaultDayId, currency]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const previewCostUSD =
    mode === 'edit' && initialActivity && !costDirty
      ? initialActivity.costUSD
      : Math.max(0, convertToUSD(Number(costInput) || 0, currency));

  const previewLineTotalUSD = basis === 'per_elf' ? previewCostUSD * travelers : previewCostUSD;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};

    if (!title.trim()) {
      nextErrors.title = 'Please enter a title for this stop.';
    }
    if (!/^([01]?\d|2[0-3]):[0-5]\d$/.test(time)) {
      nextErrors.time = 'Choose a valid time.';
    }
    const costVal = Number(costInput);
    if (!Number.isFinite(costVal) || costVal < 0) {
      nextErrors.cost = 'Cost cannot be negative.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    // Preserve exact base USD if user didn't modify the cost field (zero rounding drift!)
    const finalCostUSD =
      mode === 'edit' && initialActivity && !costDirty
        ? initialActivity.costUSD
        : convertToUSD(costVal, currency);

    onSave(targetDayId, {
      title: title.trim(),
      time,
      category,
      costUSD: finalCostUSD,
      basis,
      booked,
      notes: notes.trim(),
    });
  };

  return (
    <div
      className="no-print fixed inset-0 z-[55] flex items-center justify-center bg-ink/45 p-4 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-modal-in max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-sand bg-surface p-5 shadow-warm-lg sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-sand/80 pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-dark">
              {mode === 'create' ? 'New Itinerary Stop' : 'Update Stop'}
            </p>
            <h2
              id="activity-modal-title"
              className="mt-0.5 font-display text-2xl font-bold text-ink"
            >
              {mode === 'create' ? 'Add Activity' : 'Edit Activity'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close activity modal"
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-parchment hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          {/* Title */}
          <div>
            <label htmlFor="act-title" className="block text-xs font-semibold text-ink">
              Activity Title *
            </label>
            <input
              id="act-title"
              type="text"
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              placeholder="e.g., Fireside Foot Soak & Herbal Tea"
              className={`mt-1.5 w-full rounded-xl border bg-parchment/60 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:bg-surface focus:outline-none focus:ring-2 ${
                errors.title
                  ? 'border-cranberry focus:ring-cranberry/20'
                  : 'border-sand focus:border-evergreen focus:ring-evergreen/15'
              }`}
            />
            {errors.title && (
              <p className="mt-1 text-xs font-medium text-cranberry">{errors.title}</p>
            )}
          </div>

          {/* Day & Time */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="act-day" className="block text-xs font-semibold text-ink">
                Day
              </label>
              <select
                id="act-day"
                value={targetDayId}
                onChange={(e) => setTargetDayId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-sand bg-parchment/60 px-3 py-2.5 text-sm font-medium text-ink focus:border-evergreen focus:bg-surface focus:outline-none focus:ring-2 focus:ring-evergreen/15"
              >
                {days.map((d, idx) => (
                  <option key={d.id} value={d.id}>
                    Day {idx + 1}: {d.theme}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="act-time" className="block text-xs font-semibold text-ink">
                Time *
              </label>
              <input
                id="act-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-sand bg-parchment/60 px-3 py-2.5 text-sm font-medium text-ink tabular-nums focus:border-evergreen focus:bg-surface focus:outline-none focus:ring-2 focus:ring-evergreen/15"
              />
              {errors.time && (
                <p className="mt-1 text-xs font-medium text-cranberry">{errors.time}</p>
              )}
            </div>
          </div>

          {/* Category Picker */}
          <div>
            <span className="block text-xs font-semibold text-ink">Category</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {ALL_CATEGORIES.map((cat) => {
                const meta = CATEGORY_META[cat];
                const selected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                      selected
                        ? 'border-evergreen bg-evergreen text-cream shadow-sm'
                        : `${meta.bg} ${meta.text} ${meta.border} hover:brightness-95`
                    }`}
                  >
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cost & Basis */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="act-cost" className="block text-xs font-semibold text-ink">
                Cost ({currency})
              </label>
              <div className="relative mt-1.5">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">
                  {CURRENCY_META[currency].symbol}
                </span>
                <input
                  id="act-cost"
                  type="number"
                  min={0}
                  step="any"
                  value={costInput}
                  onChange={(e) => {
                    setCostInput(e.target.value);
                    setCostDirty(true);
                    if (errors.cost) setErrors((prev) => ({ ...prev, cost: undefined }));
                  }}
                  className={`w-full rounded-xl border bg-parchment/60 py-2.5 pl-8 pr-3.5 text-sm font-semibold text-ink tabular-nums focus:bg-surface focus:outline-none focus:ring-2 ${
                    errors.cost
                      ? 'border-cranberry focus:ring-cranberry/20'
                      : 'border-sand focus:border-evergreen focus:ring-evergreen/15'
                  }`}
                />
              </div>
              {errors.cost && (
                <p className="mt-1 text-xs font-medium text-cranberry">{errors.cost}</p>
              )}
            </div>

            <div>
              <span className="block text-xs font-semibold text-ink">Cost Basis</span>
              <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-xl border border-sand bg-parchment/70 p-1">
                {(
                  [
                    { id: 'per_elf', label: 'Per Elf' },
                    { id: 'group', label: 'Group Flat' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBasis(opt.id)}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                      basis === opt.id
                        ? 'bg-evergreen text-cream shadow-sm'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[11px] text-muted tabular-nums">
                Line total: <strong className="text-ink">{formatMoney(previewLineTotalUSD, currency)}</strong>
                {basis === 'per_elf' ? ` (${travelers} elves)` : ' (shared)'}
              </p>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="act-notes" className="block text-xs font-semibold text-ink">
              Notes <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea
              id="act-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Location tips, packing reminders, or zero-work rules..."
              className="mt-1.5 w-full resize-none rounded-xl border border-sand bg-parchment/60 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-evergreen focus:bg-surface focus:outline-none focus:ring-2 focus:ring-evergreen/15"
            />
          </div>

          {/* Booked Checkbox */}
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-sand bg-parchment/50 px-3.5 py-2.5">
            <input
              type="checkbox"
              checked={booked}
              onChange={(e) => setBooked(e.target.checked)}
              className="h-4 w-4 rounded border-sand accent-evergreen focus:ring-evergreen"
            />
            <span className="text-xs font-semibold text-ink">Already booked / confirmed</span>
          </label>

          {/* Footer Buttons */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-sand/80 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-sand bg-parchment px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-sand/60"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-cranberry px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-cranberry-hover"
            >
              {mode === 'create' ? 'Add to Itinerary' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
