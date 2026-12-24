import { ArrowRight, CheckCircle2, CloudSun, Plane, Sparkles } from 'lucide-react';
import { DESTINATIONS } from '../data/destinations';
import { calculateTripFinance } from '../utils/finance';
import { formatMoney } from '../utils/format';
import type { CurrencyCode, Destination } from '../types/trip';

interface DestinationsViewProps {
  activeDestinationId: string;
  startDate: string;
  travelers: number;
  currency: CurrencyCode;
  onSelectDestination: (destination: Destination) => void;
}

export function DestinationsView({
  activeDestinationId,
  startDate,
  travelers,
  currency,
  onSelectDestination,
}: DestinationsViewProps) {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Editorial Intro */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-dark">
            Curated Post-December Escapes
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Where should the workshop rest?
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
            Each retreat includes a starter 3-day itinerary and 4 quick-add recovery ideas,
            priced live for{' '}
            <span className="font-semibold text-ink tabular-nums">
              {travelers} {travelers === 1 ? 'elf' : 'elves'}
            </span>
            . Preset rates are illustrative estimates.
          </p>
        </div>
      </div>

      {/* 2x2 Destination Gallery */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {DESTINATIONS.map((dest) => {
          const isActive = dest.id === activeDestinationId;
          const previewFinance = calculateTripFinance(
            dest.starterDays,
            travelers,
            dest.defaultBudgetCapUSD,
            dest.assumptions,
            startDate
          );

          return (
            <article
              key={dest.id}
              className={`group flex flex-col overflow-hidden rounded-2xl border bg-surface transition-all duration-300 ${
                isActive
                  ? 'border-evergreen/60 shadow-warm-md ring-1 ring-evergreen/15'
                  : 'border-sand shadow-warm hover:-translate-y-0.5 hover:border-muted/40 hover:shadow-warm-lg'
              }`}
            >
              {/* Photo Header */}
              <div className="relative aspect-[16/9] overflow-hidden bg-parchment">
                <img
                  src={dest.imageUrl}
                  alt={dest.name}
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/15 to-transparent" />

                {/* Top Badges */}
                <div className="absolute left-4 right-4 top-4 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-cream/95 px-3 py-1 text-[11px] font-semibold text-ink shadow-sm backdrop-blur-sm">
                    {dest.styleTag}
                  </span>
                  {isActive && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-evergreen px-3 py-1 text-[11px] font-semibold text-cream shadow-sm">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Active Retreat
                    </span>
                  )}
                </div>

                {/* Bottom Title Overlay */}
                <div className="absolute bottom-3.5 left-4 right-4 text-cream">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-cream/90">
                    {dest.region} · {dest.country}
                  </p>
                  <h3 className="font-display text-2xl font-bold leading-tight drop-shadow-sm">
                    {dest.name}
                  </h3>
                </div>
              </div>

              {/* Card Body */}
              <div className="flex flex-1 flex-col p-5">
                <p className="font-display text-base font-semibold italic text-ink">
                  &ldquo;{dest.tagline}&rdquo;
                </p>
                <p className="mt-2 text-xs leading-relaxed text-muted">{dest.description}</p>

                {/* Preset Rates Preview */}
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-sand bg-parchment/55 p-3 text-center">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                      Fare / Elf
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-ink tabular-nums">
                      {formatMoney(dest.assumptions.flightPerElfUSD, currency)}
                    </p>
                  </div>
                  <div className="border-x border-sand">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                      Stay / Night
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-ink tabular-nums">
                      {formatMoney(dest.assumptions.lodgingPerNightUSD, currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                      Food / Day
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-ink tabular-nums">
                      {formatMoney(dest.assumptions.foodPerDayUSD, currency)}
                    </p>
                  </div>
                </div>

                {/* Specs strip */}
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
                  <span className="inline-flex items-center gap-1">
                    <CloudSun className="h-3.5 w-3.5 text-gold-dark" />
                    {dest.avgTemp}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Plane className="h-3.5 w-3.5 text-cranberry" />
                    {dest.transitNote}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-evergreen tabular-nums">
                    <Sparkles className="h-3.5 w-3.5" />
                    {previewFinance.recoveryScore}% Recovery
                  </span>
                </div>

                {/* Highlights */}
                <ul className="mt-3.5 space-y-1.5">
                  {dest.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-xs text-ink">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                {/* Pricing & CTA Footer */}
                <div className="mt-auto pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand/80 pt-4">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted tabular-nums">
                        Est. 3-day total · Cap {formatMoney(dest.defaultBudgetCapUSD, currency)}
                      </p>
                      <p className="font-display text-xl font-bold text-ink tabular-nums">
                        {formatMoney(previewFinance.grandTotalUSD, currency)}
                        <span className="ml-1.5 font-sans text-xs font-normal text-muted">
                          ({formatMoney(previewFinance.perElfUSD, currency)}/elf)
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectDestination(dest)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors ${
                        isActive
                          ? 'border border-evergreen/30 bg-evergreen-soft text-evergreen hover:bg-evergreen hover:text-cream'
                          : 'bg-cranberry text-white shadow-sm hover:bg-cranberry-hover'
                      }`}
                    >
                      {isActive ? (
                        <>View Itinerary</>
                      ) : (
                        <>
                          <span>Plan This Escape</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
