import { activityTotalUSD } from './finance';
import type {
  CurrencyCode,
  Destination,
  TripFinanceSummary,
  TripState,
} from '../types/trip';

export const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; label: string; rate: number; decimals: number }
> = {
  USD: { symbol: '$', label: 'USD', rate: 1, decimals: 0 },
  EUR: { symbol: '€', label: 'EUR', rate: 0.92, decimals: 0 },
  GBP: { symbol: '£', label: 'GBP', rate: 0.79, decimals: 0 },
  INR: { symbol: '₹', label: 'INR', rate: 84, decimals: 0 },
};

export const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'INR'];

/** Convert exact base USD to display currency without mutating source state */
export function convertFromUSD(amountUSD: number, currency: CurrencyCode): number {
  return amountUSD * CURRENCY_META[currency].rate;
}

/** Convert user input in display currency back into base USD */
export function convertToUSD(amountInCurrency: number, currency: CurrencyCode): number {
  return amountInCurrency / CURRENCY_META[currency].rate;
}

export function formatMoney(
  amountUSD: number,
  currency: CurrencyCode,
  options?: { signed?: boolean; compact?: boolean; decimals?: number }
): string {
  const meta = CURRENCY_META[currency];
  const converted = convertFromUSD(amountUSD, currency);
  const absVal = Math.abs(converted);
  const decimals = options?.decimals ?? meta.decimals;
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';

  let formatted: string;
  if (options?.compact && absVal >= 1000) {
    if (currency === 'INR' && absVal >= 100000) {
      formatted = `${meta.symbol}${(absVal / 100000).toFixed(1)}L`;
    } else {
      const k = absVal / 1000;
      formatted = `${meta.symbol}${k >= 10 ? Math.round(k) : k.toFixed(1)}k`;
    }
  } else {
    formatted = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(absVal);
  }

  if (options?.signed) {
    if (converted > 0) return `+${formatted}`;
    if (converted < 0) return `-${formatted}`;
    return formatted;
  }

  return converted < 0 ? `-${formatted}` : formatted;
}

export function formatDateOffset(
  startDateIso: string,
  offsetDays: number,
  style: 'short' | 'full' = 'short'
): string {
  const parts = startDateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return `Day ${offsetDays + 1}`;
  }
  const [year, month, day] = parts;
  const date = new Date(year, month - 1, day + offsetDays);
  if (style === 'full') {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  }
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatTime12h(time24: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time24.trim());
  if (!match) return time24;
  let hours = Number(match[1]);
  const minutes = match[2];
  if (hours < 0 || hours > 23) return time24;
  const period = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${period}`;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportLedgerToCsv(
  trip: Pick<TripState, 'startDate' | 'travelers' | 'currency' | 'days' | 'assumptions'>,
  destination: Destination,
  finance: TripFinanceSummary
): void {
  const curr = trip.currency;
  const rate = CURRENCY_META[curr].rate;
  const conv = (usd: number) => Math.round(usd * rate * 100) / 100;

  const headers = [
    'Day',
    'Date',
    'Day Theme',
    'Time',
    'Activity',
    'Category',
    'Cost Basis',
    `Unit Cost (${curr})`,
    `Line Total (${curr})`,
    'Booked',
    'Notes',
  ];

  const rows: (string | number)[][] = [];

  trip.days.forEach((day, idx) => {
    const dateStr = formatDateOffset(trip.startDate, idx, 'short');
    day.activities.forEach((act) => {
      rows.push([
        `Day ${idx + 1}`,
        dateStr,
        day.theme,
        formatTime12h(act.time),
        act.title,
        act.category,
        act.basis === 'per_elf' ? 'Per Elf' : 'Group',
        conv(act.costUSD),
        conv(activityTotalUSD(act, trip.travelers)),
        act.booked ? 'Booked' : 'Planned',
        act.notes,
      ]);
    });
  });

  rows.push([]);
  rows.push([
    'SUMMARY',
    destination.name,
    `${trip.travelers} elves`,
    `${finance.numDays} days / ${finance.numNights} nights`,
    'Round-Trip Fare',
    'Transport',
    'Per Elf',
    conv(trip.assumptions.flightPerElfUSD),
    conv(finance.travelTotalUSD),
    '',
    'Illustrative estimate',
  ]);
  rows.push([
    'SUMMARY',
    '',
    '',
    '',
    `Lodging (${finance.numNights} nights)`,
    'Stay',
    'Group / Night',
    conv(trip.assumptions.lodgingPerNightUSD),
    conv(finance.lodgingTotalUSD),
    '',
    'Illustrative estimate',
  ]);
  rows.push([
    'SUMMARY',
    '',
    '',
    '',
    `Meal Allowance (${finance.numDays} days)`,
    'Dining',
    'Per Elf / Day',
    conv(trip.assumptions.foodPerDayUSD),
    conv(finance.foodAllowanceUSD),
    '',
    'Illustrative estimate',
  ]);
  rows.push([
    'SUMMARY',
    '',
    '',
    '',
    `Contingency Buffer (${trip.assumptions.bufferPct}%)`,
    '',
    '',
    '',
    conv(finance.bufferUSD),
    '',
    '',
  ]);
  rows.push([
    'TOTAL',
    '',
    '',
    '',
    'Grand Total',
    '',
    '',
    conv(finance.perElfUSD),
    conv(finance.grandTotalUSD),
    '',
    `Budget cap: ${conv(finance.budgetCapUSD)} ${curr}`,
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `elves-vacation-${destination.id}-${trip.startDate}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
