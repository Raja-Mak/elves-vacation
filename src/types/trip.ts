export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'INR';

export type ActivityCategory = 'Activity' | 'Wellness' | 'Dining' | 'Transport' | 'Stay';

export type CostBasis = 'per_elf' | 'group';

export type ActiveTab = 'itinerary' | 'expenses' | 'destinations';

export type ToastType = 'success' | 'danger' | 'info';

export interface Activity {
  id: string;
  title: string;
  time: string; // HH:mm 24-hour format
  category: ActivityCategory;
  /** Base cost stored strictly in USD */
  costUSD: number;
  /** Whether costUSD applies per elf or once for the whole group */
  basis: CostBasis;
  notes: string;
  booked: boolean;
}

export interface DayPlan {
  id: string;
  theme: string;
  activities: Activity[];
}

export interface SuggestedActivity {
  title: string;
  time: string;
  category: ActivityCategory;
  costUSD: number;
  basis: CostBasis;
  notes: string;
}

export interface TripAssumptions {
  flightPerElfUSD: number;
  lodgingPerNightUSD: number;
  foodPerDayUSD: number;
  /** Contingency buffer percentage (0–25%) */
  bufferPct: number;
}

export interface Destination {
  id: string;
  name: string;
  region: string;
  country: string;
  styleTag: string;
  tagline: string;
  description: string;
  imageUrl: string;
  avgTemp: string;
  transitNote: string;
  highlights: string[];
  defaultBudgetCapUSD: number;
  assumptions: TripAssumptions;
  starterDays: DayPlan[];
  suggestions: SuggestedActivity[];
}

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}

export interface TripState {
  destinationId: string;
  startDate: string; // YYYY-MM-DD
  travelers: number; // 1–24 elves
  budgetCapUSD: number;
  currency: CurrencyCode;
  activeTab: ActiveTab;
  activeDayId: string;
  assumptions: TripAssumptions;
  days: DayPlan[];
}

export type BudgetHealthTone = 'under' | 'warning' | 'over';

export interface CategoryBreakdownItem {
  category: ActivityCategory;
  label: string;
  amountUSD: number;
  percentage: number;
  color: string;
}

export interface DailyBreakdownItem {
  dayId: string;
  dayLabel: string;
  dateLabel: string;
  theme: string;
  baseShareUSD: number; // food allowance + allocated lodging share
  activitiesUSD: number;
  totalUSD: number;
}

export interface TripFinanceSummary {
  numDays: number;
  numNights: number;
  travelTotalUSD: number;
  lodgingTotalUSD: number;
  foodAllowanceUSD: number;
  activitiesTotalUSD: number;
  bookedActivitiesTotalUSD: number;
  subtotalUSD: number;
  bufferUSD: number;
  grandTotalUSD: number;
  perElfUSD: number;
  dailyAverageUSD: number;
  budgetCapUSD: number;
  pctOfCap: number;
  remainingUSD: number;
  budgetTone: BudgetHealthTone;
  budgetLabel: 'Comfortably within budget' | 'Getting close' | 'Over budget';
  totalActs: number;
  bookedActs: number;
  wellnessCount: number;
  avgStopsPerDay: number;
  recoveryScore: number; // 35–99
  recoveryLabel: 'Deeply Restorative' | 'Balanced Pace' | 'Busy Schedule';
  categoryBreakdown: CategoryBreakdownItem[];
  dailyBreakdown: DailyBreakdownItem[];
}
