import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { arrayMove } from '@dnd-kit/sortable';
import { DESTINATIONS, getDestinationById } from '../data/destinations';
import { clamp } from '../utils/finance';
import type {
  ActiveTab,
  Activity,
  CurrencyCode,
  DayPlan,
  ToastItem,
  ToastType,
  TripAssumptions,
  TripState,
} from '../types/trip';

const STORAGE_KEY = 'elves_vacation_v1';
const DEFAULT_START_DATE = '2026-12-26';
const DEFAULT_TRAVELERS = 3;

function cloneDays(days: DayPlan[]): DayPlan[] {
  return days.map((day) => ({
    ...day,
    activities: day.activities.map((act) => ({ ...act })),
  }));
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function buildInitialTripState(destinationId?: string): TripState {
  const dest = getDestinationById(destinationId ?? DESTINATIONS[0].id);
  const days = cloneDays(dest.starterDays);
  return {
    destinationId: dest.id,
    startDate: DEFAULT_START_DATE,
    travelers: DEFAULT_TRAVELERS,
    budgetCapUSD: dest.defaultBudgetCapUSD,
    currency: 'USD',
    activeTab: 'itinerary',
    activeDayId: days[0]?.id ?? 'cs-day-1',
    assumptions: { ...dest.assumptions },
    days,
  };
}

function isValidCurrency(val: unknown): val is CurrencyCode {
  return val === 'USD' || val === 'EUR' || val === 'GBP' || val === 'INR';
}

/** Safe localStorage wrapper protecting against blocked/corrupt storage or SSR */
const safeStorage: StateStorage = {
  getItem: (name: string): string | null => {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: string): void => {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      window.localStorage.setItem(name, value);
    } catch {
      // Ignore quota / privacy errors safely
    }
  },
  removeItem: (name: string): void => {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      window.localStorage.removeItem(name);
    } catch {
      // Ignore storage errors safely
    }
  },
};

interface TripStoreActions {
  setActiveTab: (tab: ActiveTab) => void;
  setActiveDayId: (dayId: string) => void;
  setCurrency: (currency: CurrencyCode) => void;
  setStartDate: (date: string) => void;
  setTravelers: (count: number) => void;
  setBudgetCapUSD: (capUSD: number) => void;
  updateAssumptions: (patch: Partial<TripAssumptions>) => void;
  selectDestination: (destinationId: string) => void;

  // Day CRUD
  addDay: () => void;
  removeDay: (dayId: string) => void;
  updateDayTheme: (dayId: string, theme: string) => void;

  // Activity CRUD & Reorder
  addActivity: (dayId: string, activity: Omit<Activity, 'id'>) => void;
  updateActivity: (
    dayId: string,
    activityId: string,
    patch: Partial<Omit<Activity, 'id'>>
  ) => void;
  deleteActivity: (dayId: string, activityId: string) => void;
  toggleActivityBooked: (dayId: string, activityId: string) => void;
  moveActivityToDay: (fromDayId: string, toDayId: string, activityId: string) => void;
  moveActivityStep: (dayId: string, activityId: string, direction: 'up' | 'down') => void;
  reorderActivitiesInDay: (dayId: string, activeId: string, overId: string) => void;
  sortDayByTime: (dayId: string) => void;

  // Reset Demo
  resetTrip: () => void;
}

export type TripStore = TripState & TripStoreActions;

export const useTripStore = create<TripStore>()(
  persist(
    (set, get) => ({
      ...buildInitialTripState('cinnamon-springs'),

      setActiveTab: (activeTab) => set({ activeTab }),

      setActiveDayId: (activeDayId) => set({ activeDayId }),

      setCurrency: (currency) => set({ currency }),

      setStartDate: (startDate) => set({ startDate }),

      setTravelers: (count) =>
        set({
          travelers: clamp(Math.round(count) || 1, 1, 24),
        }),

      setBudgetCapUSD: (capUSD) =>
        set({
          budgetCapUSD: Math.max(100, capUSD),
        }),

      updateAssumptions: (patch) =>
        set((state) => ({
          assumptions: {
            ...state.assumptions,
            ...patch,
            bufferPct:
              patch.bufferPct !== undefined
                ? clamp(patch.bufferPct, 0, 25)
                : state.assumptions.bufferPct,
          },
        })),

      selectDestination: (destinationId) => {
        const dest = getDestinationById(destinationId);
        const days = cloneDays(dest.starterDays);
        const current = get();
        set({
          destinationId: dest.id,
          budgetCapUSD: dest.defaultBudgetCapUSD,
          assumptions: { ...dest.assumptions },
          days,
          activeDayId: days[0]?.id ?? 'day-1',
          activeTab: 'itinerary',
          // Preserve user's currency, elf count, and departure date
          travelers: current.travelers,
          currency: current.currency,
          startDate: current.startDate,
        });
      },

      addDay: () =>
        set((state) => {
          if (state.days.length >= 14) return state;
          const newId = makeId('day');
          const themes = [
            'Slow Bonus Day',
            'Reading & Linen Nap',
            'Quiet Local Wandering',
            'Extra Sauna & Cocoa',
            'Unplanned Recovery',
            'Farewell Keepsakes',
          ];
          const newDay: DayPlan = {
            id: newId,
            theme: themes[state.days.length % themes.length],
            activities: [],
          };
          return {
            days: [...state.days, newDay],
            activeDayId: newId,
          };
        }),

      removeDay: (dayId) =>
        set((state) => {
          if (state.days.length <= 1) return state;
          const filtered = state.days.filter((d) => d.id !== dayId);
          const activeDayId =
            state.activeDayId === dayId
              ? filtered[Math.max(0, filtered.length - 1)].id
              : state.activeDayId;
          return { days: filtered, activeDayId };
        }),

      updateDayTheme: (dayId, theme) =>
        set((state) => ({
          days: state.days.map((d) => (d.id === dayId ? { ...d, theme } : d)),
        })),

      addActivity: (dayId, activity) =>
        set((state) => ({
          days: state.days.map((d) =>
            d.id === dayId
              ? {
                  ...d,
                  activities: [...d.activities, { ...activity, id: makeId('act') }],
                }
              : d
          ),
        })),

      updateActivity: (dayId, activityId, patch) =>
        set((state) => ({
          days: state.days.map((d) =>
            d.id === dayId
              ? {
                  ...d,
                  activities: d.activities.map((a) =>
                    a.id === activityId ? { ...a, ...patch } : a
                  ),
                }
              : d
          ),
        })),

      deleteActivity: (dayId, activityId) =>
        set((state) => ({
          days: state.days.map((d) =>
            d.id === dayId
              ? {
                  ...d,
                  activities: d.activities.filter((a) => a.id !== activityId),
                }
              : d
          ),
        })),

      toggleActivityBooked: (dayId, activityId) =>
        set((state) => ({
          days: state.days.map((d) =>
            d.id === dayId
              ? {
                  ...d,
                  activities: d.activities.map((a) =>
                    a.id === activityId ? { ...a, booked: !a.booked } : a
                  ),
                }
              : d
          ),
        })),

      moveActivityToDay: (fromDayId, toDayId, activityId) => {
        if (fromDayId === toDayId) return;
        set((state) => {
          const fromDay = state.days.find((d) => d.id === fromDayId);
          const item = fromDay?.activities.find((a) => a.id === activityId);
          if (!item) return state;

          return {
            days: state.days.map((d) => {
              if (d.id === fromDayId) {
                return { ...d, activities: d.activities.filter((a) => a.id !== activityId) };
              }
              if (d.id === toDayId) {
                return { ...d, activities: [...d.activities, item] };
              }
              return d;
            }),
          };
        });
      },

      moveActivityStep: (dayId, activityId, direction) =>
        set((state) => ({
          days: state.days.map((d) => {
            if (d.id !== dayId) return d;
            const index = d.activities.findIndex((a) => a.id === activityId);
            if (index === -1) return d;
            const targetIndex = direction === 'up' ? index - 1 : index + 1;
            if (targetIndex < 0 || targetIndex >= d.activities.length) return d;
            return {
              ...d,
              activities: arrayMove(d.activities, index, targetIndex),
            };
          }),
        })),

      reorderActivitiesInDay: (dayId, activeId, overId) => {
        if (activeId === overId) return;
        set((state) => ({
          days: state.days.map((d) => {
            if (d.id !== dayId) return d;
            const oldIndex = d.activities.findIndex((a) => a.id === activeId);
            const newIndex = d.activities.findIndex((a) => a.id === overId);
            if (oldIndex === -1 || newIndex === -1) return d;
            return {
              ...d,
              activities: arrayMove(d.activities, oldIndex, newIndex),
            };
          }),
        }));
      },

      sortDayByTime: (dayId) =>
        set((state) => ({
          days: state.days.map((d) => {
            if (d.id !== dayId) return d;
            return {
              ...d,
              activities: [...d.activities].sort((a, b) => a.time.localeCompare(b.time)),
            };
          }),
        })),

      resetTrip: () => set(buildInitialTripState('cinnamon-springs')),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => safeStorage),
      version: 2,
      migrate: (persistedState: unknown, version: number): TripState => {
        if (version < 2 || !persistedState || typeof persistedState !== 'object') {
          return buildInitialTripState('cinnamon-springs');
        }
        const s = persistedState as Partial<TripState>;
        if (!Array.isArray(s.days) || s.days.length === 0) {
          return buildInitialTripState('cinnamon-springs');
        }
        const fallback = buildInitialTripState(s.destinationId);
        const validActiveDay = s.days.some((d) => d.id === s.activeDayId)
          ? s.activeDayId!
          : s.days[0].id;
        return {
          ...fallback,
          ...s,
          currency: isValidCurrency(s.currency) ? s.currency : 'USD',
          travelers: clamp(Math.round(Number(s.travelers) || DEFAULT_TRAVELERS), 1, 24),
          budgetCapUSD:
            typeof s.budgetCapUSD === 'number' && s.budgetCapUSD > 0
              ? s.budgetCapUSD
              : fallback.budgetCapUSD,
          activeDayId: validActiveDay,
          assumptions: {
            ...fallback.assumptions,
            ...(s.assumptions ?? {}),
            bufferPct: clamp(
              Number(s.assumptions?.bufferPct ?? fallback.assumptions.bufferPct),
              0,
              25
            ),
          },
        };
      },
      onRehydrateStorage: () => (_state, error) => {
        if (error) {
          safeStorage.removeItem(STORAGE_KEY);
        }
      },
    }
  )
);

interface ToastStore {
  toasts: ToastItem[];
  pushToast: (type: ToastType, title: string, message?: string) => void;
  dismissToast: (id: string) => void;
}

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  pushToast: (type, title, message) => {
    const id = makeId('toast');
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { id, type, title, message }],
    }));
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        }));
      }, 3600);
    }
  },
  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));
