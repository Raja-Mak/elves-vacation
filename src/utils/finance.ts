import { CATEGORY_META } from '../data/destinations';
import { formatDateOffset } from './format';
import type {
  Activity,
  ActivityCategory,
  BudgetHealthTone,
  CategoryBreakdownItem,
  DailyBreakdownItem,
  DayPlan,
  TripAssumptions,
  TripFinanceSummary,
} from '../types/trip';

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function activityTotalUSD(activity: Activity, travelers: number): number {
  const safeTravelers = Math.max(0, travelers);
  const safeCost = Math.max(0, activity.costUSD);
  return activity.basis === 'per_elf' ? safeCost * safeTravelers : safeCost;
}

export function calculateDayActivitiesUSD(day: DayPlan, travelers: number): number {
  return day.activities.reduce((sum, act) => sum + activityTotalUSD(act, travelers), 0);
}

export function calculateTripFinance(
  days: DayPlan[],
  travelers: number,
  budgetCapUSD: number,
  assumptions: TripAssumptions,
  startDate: string
): TripFinanceSummary {
  const safeTravelers = Math.max(0, travelers);
  const numDays = Math.max(1, days.length);
  const numNights = Math.max(1, numDays - 1);

  const travelTotalUSD = Math.max(0, assumptions.flightPerElfUSD) * safeTravelers;
  const lodgingTotalUSD = Math.max(0, assumptions.lodgingPerNightUSD) * numNights;
  const foodAllowanceUSD = Math.max(0, assumptions.foodPerDayUSD) * safeTravelers * numDays;

  const categoryTotals: Record<ActivityCategory, number> = {
    Transport: travelTotalUSD,
    Stay: lodgingTotalUSD,
    Dining: foodAllowanceUSD,
    Activity: 0,
    Wellness: 0,
  };

  let activitiesTotalUSD = 0;
  let bookedActivitiesTotalUSD = 0;
  let totalActs = 0;
  let bookedActs = 0;
  let wellnessCount = 0;

  // Distribute lodging evenly across days so daily bar chart reflects full on-the-ground spend
  const lodgingPerDayShareUSD = lodgingTotalUSD / numDays;
  const foodPerDayGroupUSD = Math.max(0, assumptions.foodPerDayUSD) * safeTravelers;

  const dailyBreakdown: DailyBreakdownItem[] = days.map((day, idx) => {
    let dayActUSD = 0;
    day.activities.forEach((act) => {
      const lineTotal = activityTotalUSD(act, safeTravelers);
      dayActUSD += lineTotal;
      activitiesTotalUSD += lineTotal;
      categoryTotals[act.category] += lineTotal;
      totalActs += 1;
      if (act.booked) {
        bookedActivitiesTotalUSD += lineTotal;
        bookedActs += 1;
      }
      if (act.category === 'Wellness') {
        wellnessCount += 1;
      }
    });

    const baseShareUSD = foodPerDayGroupUSD + lodgingPerDayShareUSD;
    return {
      dayId: day.id,
      dayLabel: `Day ${idx + 1}`,
      dateLabel: formatDateOffset(startDate, idx, 'short'),
      theme: day.theme,
      baseShareUSD,
      activitiesUSD: dayActUSD,
      totalUSD: baseShareUSD + dayActUSD,
    };
  });

  const subtotalUSD = travelTotalUSD + lodgingTotalUSD + foodAllowanceUSD + activitiesTotalUSD;
  const bufferUSD = subtotalUSD * (Math.max(0, assumptions.bufferPct) / 100);
  const grandTotalUSD = subtotalUSD + bufferUSD;
  const perElfUSD = safeTravelers > 0 ? grandTotalUSD / safeTravelers : 0;
  const dailyAverageUSD = grandTotalUSD / numDays;
  const pctOfCap = (grandTotalUSD / Math.max(1, budgetCapUSD)) * 100;
  const remainingUSD = budgetCapUSD - grandTotalUSD;

  // Exact Budget Health Bar thresholds
  let budgetTone: BudgetHealthTone = 'under';
  let budgetLabel: TripFinanceSummary['budgetLabel'] = 'Comfortably within budget';
  if (pctOfCap > 100) {
    budgetTone = 'over';
    budgetLabel = 'Over budget';
  } else if (pctOfCap >= 85) {
    budgetTone = 'warning';
    budgetLabel = 'Getting close';
  }

  // Exact Elf Recovery Score formula (35%–99%)
  const avgStopsPerDay = totalActs / numDays;
  const recoveryScore = clamp(
    88 +
      Math.round((wellnessCount / Math.max(1, totalActs)) * 18) -
      Math.max(0, Math.round((avgStopsPerDay - 3) * 12)),
    35,
    99
  );

  let recoveryLabel: TripFinanceSummary['recoveryLabel'] = 'Busy Schedule';
  if (recoveryScore >= 85) recoveryLabel = 'Deeply Restorative';
  else if (recoveryScore >= 65) recoveryLabel = 'Balanced Pace';

  const orderedCategories: ActivityCategory[] = [
    'Transport',
    'Stay',
    'Dining',
    'Activity',
    'Wellness',
  ];

  const categoryBreakdown: CategoryBreakdownItem[] = orderedCategories
    .map((category) => {
      const amountUSD = categoryTotals[category];
      return {
        category,
        label: CATEGORY_META[category].label,
        amountUSD,
        percentage: subtotalUSD > 0 ? Math.round((amountUSD / subtotalUSD) * 100) : 0,
        color: CATEGORY_META[category].color,
      };
    })
    .filter((item) => item.amountUSD > 0);

  return {
    numDays,
    numNights,
    travelTotalUSD,
    lodgingTotalUSD,
    foodAllowanceUSD,
    activitiesTotalUSD,
    bookedActivitiesTotalUSD,
    subtotalUSD,
    bufferUSD,
    grandTotalUSD,
    perElfUSD,
    dailyAverageUSD,
    budgetCapUSD,
    pctOfCap,
    remainingUSD,
    budgetTone,
    budgetLabel,
    totalActs,
    bookedActs,
    wellnessCount,
    avgStopsPerDay,
    recoveryScore,
    recoveryLabel,
    categoryBreakdown,
    dailyBreakdown,
  };
}
