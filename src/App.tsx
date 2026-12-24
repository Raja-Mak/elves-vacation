import { useMemo, useState } from 'react';
import { getDestinationById } from './data/destinations';
import { useToastStore, useTripStore } from './store/useTripStore';
import { calculateTripFinance } from './utils/finance';
import { Header } from './components/Header';
import { TripSummaryBar } from './components/TripSummaryBar';
import { ItineraryView } from './components/ItineraryView';
import { ExpensesView } from './components/ExpensesView';
import { DestinationsView } from './components/DestinationsView';
import { ActivityModal } from './components/ActivityModal';
import { ConfirmModal } from './components/ConfirmModal';
import { ToastContainer } from './components/ToastContainer';
import type { Activity, DayPlan, Destination, SuggestedActivity } from './types/trip';

type ConfirmState =
  | { kind: 'reset' }
  | { kind: 'remove-day'; day: DayPlan; dayNumber: number }
  | { kind: 'delete-activity'; dayId: string; activity: Activity }
  | { kind: 'switch-destination'; destination: Destination }
  | null;

export default function App() {
  const destinationId = useTripStore((s) => s.destinationId);
  const startDate = useTripStore((s) => s.startDate);
  const travelers = useTripStore((s) => s.travelers);
  const budgetCapUSD = useTripStore((s) => s.budgetCapUSD);
  const currency = useTripStore((s) => s.currency);
  const activeTab = useTripStore((s) => s.activeTab);
  const activeDayId = useTripStore((s) => s.activeDayId);
  const assumptions = useTripStore((s) => s.assumptions);
  const days = useTripStore((s) => s.days);

  const setActiveTab = useTripStore((s) => s.setActiveTab);
  const setActiveDayId = useTripStore((s) => s.setActiveDayId);
  const setCurrency = useTripStore((s) => s.setCurrency);
  const setStartDate = useTripStore((s) => s.setStartDate);
  const setTravelers = useTripStore((s) => s.setTravelers);
  const setBudgetCapUSD = useTripStore((s) => s.setBudgetCapUSD);
  const updateAssumptions = useTripStore((s) => s.updateAssumptions);
  const selectDestination = useTripStore((s) => s.selectDestination);
  const addDay = useTripStore((s) => s.addDay);
  const removeDay = useTripStore((s) => s.removeDay);
  const updateDayTheme = useTripStore((s) => s.updateDayTheme);
  const addActivity = useTripStore((s) => s.addActivity);
  const updateActivity = useTripStore((s) => s.updateActivity);
  const deleteActivity = useTripStore((s) => s.deleteActivity);
  const toggleActivityBooked = useTripStore((s) => s.toggleActivityBooked);
  const moveActivityToDay = useTripStore((s) => s.moveActivityToDay);
  const moveActivityStep = useTripStore((s) => s.moveActivityStep);
  const reorderActivitiesInDay = useTripStore((s) => s.reorderActivitiesInDay);
  const sortDayByTime = useTripStore((s) => s.sortDayByTime);
  const resetTrip = useTripStore((s) => s.resetTrip);

  const pushToast = useToastStore((s) => s.pushToast);

  const [activityModal, setActivityModal] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    dayId: string;
    activity: Activity | null;
  }>({ open: false, mode: 'create', dayId: activeDayId, activity: null });

  const [confirmState, setConfirmState] = useState<ConfirmState>(null);

  const destination = useMemo(() => getDestinationById(destinationId), [destinationId]);
  const finance = useMemo(
    () => calculateTripFinance(days, travelers, budgetCapUSD, assumptions, startDate),
    [days, travelers, budgetCapUSD, assumptions, startDate]
  );

  const handleSaveActivity = (targetDayId: string, data: Omit<Activity, 'id'>) => {
    if (activityModal.mode === 'edit' && activityModal.activity) {
      if (targetDayId !== activityModal.dayId) {
        deleteActivity(activityModal.dayId, activityModal.activity.id);
        addActivity(targetDayId, data);
      } else {
        updateActivity(activityModal.dayId, activityModal.activity.id, data);
      }
      pushToast('success', 'Activity updated', data.title);
    } else {
      addActivity(targetDayId, data);
      setActiveDayId(targetDayId);
      pushToast('success', 'Added to itinerary', data.title);
    }
    setActivityModal((prev) => ({ ...prev, open: false }));
  };

  const handleQuickAdd = (dayId: string, suggestion: SuggestedActivity) => {
    addActivity(dayId, {
      title: suggestion.title,
      time: suggestion.time,
      category: suggestion.category,
      costUSD: suggestion.costUSD,
      basis: suggestion.basis,
      notes: suggestion.notes,
      booked: false,
    });
    const idx = days.findIndex((d) => d.id === dayId);
    pushToast(
      'success',
      `Added to Day ${idx >= 0 ? idx + 1 : ''}`,
      suggestion.title
    );
  };

  const handleMoveActivity = (fromDayId: string, toDayId: string, activityId: string) => {
    if (fromDayId === toDayId) return;
    moveActivityToDay(fromDayId, toDayId, activityId);
    const idx = days.findIndex((d) => d.id === toDayId);
    pushToast('info', `Moved to Day ${idx >= 0 ? idx + 1 : ''}`, 'Timeline updated');
  };

  const handleToggleBooked = (dayId: string, activityId: string) => {
    const day = days.find((d) => d.id === dayId);
    const act = day?.activities.find((a) => a.id === activityId);
    toggleActivityBooked(dayId, activityId);
    if (act) {
      pushToast(
        act.booked ? 'info' : 'success',
        act.booked ? 'Marked as planned' : 'Reservation booked',
        act.title
      );
    }
  };

  const handleAddDay = () => {
    if (days.length >= 14) return;
    addDay();
    pushToast('success', `Day ${days.length + 1} added`, 'Extra breathing room unlocked');
  };

  const handleDestinationClick = (dest: Destination) => {
    if (dest.id === destinationId) {
      setActiveTab('itinerary');
      return;
    }
    setConfirmState({ kind: 'switch-destination', destination: dest });
  };

  const handleConfirmAction = () => {
    if (!confirmState) return;
    if (confirmState.kind === 'reset') {
      resetTrip();
      pushToast('info', 'Demo reset', 'Restored Cinnamon Springs starter retreat');
    } else if (confirmState.kind === 'remove-day') {
      removeDay(confirmState.day.id);
      pushToast('danger', `Day ${confirmState.dayNumber} removed`, 'Dates updated automatically');
    } else if (confirmState.kind === 'delete-activity') {
      deleteActivity(confirmState.dayId, confirmState.activity.id);
      pushToast('danger', 'Activity removed', confirmState.activity.title);
    } else if (confirmState.kind === 'switch-destination') {
      selectDestination(confirmState.destination.id);
      pushToast(
        'success',
        `Loaded ${confirmState.destination.name}`,
        `Preserved ${travelers} ${travelers === 1 ? 'elf' : 'elves'} & ${currency}`
      );
    }
    setConfirmState(null);
  };

  const getConfirmModalProps = () => {
    if (!confirmState) return null;
    if (confirmState.kind === 'reset') {
      return {
        title: 'Reset demo retreat?',
        description:
          'This restores the default Cinnamon Springs, Lapland 3-day itinerary, illustrative expense presets, and 3-elf crew settings.',
        confirmLabel: 'Reset Demo',
        tone: 'cranberry' as const,
      };
    }
    if (confirmState.kind === 'remove-day') {
      return {
        title: `Remove Day ${confirmState.dayNumber}?`,
        description:
          confirmState.day.activities.length > 0
            ? `This removes "${confirmState.day.theme}" and its ${confirmState.day.activities.length} scheduled activities. Remaining days will renumber automatically.`
            : `This removes the empty day "${confirmState.day.theme}" from your retreat.`,
        confirmLabel: 'Remove Day',
        tone: 'cranberry' as const,
      };
    }
    if (confirmState.kind === 'delete-activity') {
      return {
        title: 'Remove this activity?',
        description: `"${confirmState.activity.title}" will be deleted from your itinerary and expense totals.`,
        confirmLabel: 'Delete Stop',
        tone: 'cranberry' as const,
      };
    }
    return {
      title: `Switch to ${confirmState.destination.name}?`,
      description: `Loads the starter 3-day itinerary and illustrative rates for ${confirmState.destination.name}. Your crew size (${travelers} ${travelers === 1 ? 'elf' : 'elves'}) and currency (${currency}) will be preserved.`,
      confirmLabel: 'Plan This Escape',
      tone: 'evergreen' as const,
    };
  };

  const modalProps = getConfirmModalProps();

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        activeTab={activeTab}
        currency={currency}
        onTabChange={setActiveTab}
        onCurrencyChange={(c) => {
          setCurrency(c);
          pushToast('info', `Currency set to ${c}`, 'Converted from exact USD base');
        }}
        onRequestReset={() => setConfirmState({ kind: 'reset' })}
        onPrint={() => window.print()}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        <TripSummaryBar
          destination={destination}
          startDate={startDate}
          travelers={travelers}
          budgetCapUSD={budgetCapUSD}
          currency={currency}
          finance={finance}
          onStartDateChange={setStartDate}
          onTravelersChange={setTravelers}
          onBudgetCapChangeUSD={setBudgetCapUSD}
          onOpenDestinations={() => setActiveTab('destinations')}
        />

        {activeTab === 'itinerary' && (
          <ItineraryView
            destination={destination}
            days={days}
            activeDayId={activeDayId}
            startDate={startDate}
            travelers={travelers}
            currency={currency}
            finance={finance}
            onSelectDay={setActiveDayId}
            onAddDay={handleAddDay}
            onRequestRemoveDay={(day, dayNumber) =>
              setConfirmState({ kind: 'remove-day', day, dayNumber })
            }
            onUpdateDayTheme={updateDayTheme}
            onOpenAddModal={() =>
              setActivityModal({
                open: true,
                mode: 'create',
                dayId: activeDayId,
                activity: null,
              })
            }
            onOpenEditModal={(dayId, activity) =>
              setActivityModal({
                open: true,
                mode: 'edit',
                dayId,
                activity,
              })
            }
            onRequestDeleteActivity={(dayId, activity) =>
              setConfirmState({ kind: 'delete-activity', dayId, activity })
            }
            onToggleBooked={handleToggleBooked}
            onMoveActivityStep={moveActivityStep}
            onMoveActivityToDay={handleMoveActivity}
            onReorderActivities={reorderActivitiesInDay}
            onSortDayByTime={(dayId) => {
              sortDayByTime(dayId);
              pushToast('info', 'Sorted chronologically', 'Earliest moments first');
            }}
            onQuickAddSuggestion={handleQuickAdd}
            onOpenExpenses={() => setActiveTab('expenses')}
          />
        )}

        {activeTab === 'expenses' && (
          <ExpensesView
            destination={destination}
            startDate={startDate}
            days={days}
            travelers={travelers}
            currency={currency}
            assumptions={assumptions}
            finance={finance}
            onUpdateAssumptions={updateAssumptions}
            onToggleBooked={handleToggleBooked}
            onExportSuccess={() =>
              pushToast('success', 'CSV exported', 'Expense ledger downloaded cleanly')
            }
            onPrint={() => window.print()}
          />
        )}

        {activeTab === 'destinations' && (
          <DestinationsView
            activeDestinationId={destinationId}
            startDate={startDate}
            travelers={travelers}
            currency={currency}
            onSelectDestination={handleDestinationClick}
          />
        )}
      </main>

      <footer className="no-print border-t border-sand/80 bg-parchment/45 py-5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted sm:flex-row sm:px-6 lg:px-8">
          <p>
            <span className="font-display font-semibold text-ink">Elves&apos; Vacation</span>{' '}
            — Post-December Retreat Planner (PS 02) · Illustrative estimates only
          </p>
          <p>
            Saved locally in{' '}
            <code className="rounded bg-parchment px-1.5 py-0.5 text-[11px] text-ink">
              elves_vacation_v1
            </code>
          </p>
        </div>
      </footer>

      <ActivityModal
        open={activityModal.open}
        mode={activityModal.mode}
        currency={currency}
        travelers={travelers}
        days={days}
        defaultDayId={activityModal.dayId}
        initialActivity={activityModal.activity}
        onClose={() => setActivityModal((prev) => ({ ...prev, open: false }))}
        onSave={handleSaveActivity}
      />

      <ConfirmModal
        open={Boolean(confirmState && modalProps)}
        title={modalProps?.title ?? ''}
        description={modalProps?.description ?? ''}
        confirmLabel={modalProps?.confirmLabel ?? 'Confirm'}
        tone={modalProps?.tone ?? 'cranberry'}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState(null)}
      />

      <ToastContainer />
    </div>
  );
}
