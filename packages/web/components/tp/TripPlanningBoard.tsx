'use client';

import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  Alert,
  Box,
  Button,
  Field,
  Heading,
  HStack,
  Input,
  Stack,
  Switch,
  Text,
  Textarea,
} from '@chakra-ui/react';
import {
  canWriteTpPod,
  TpActionKind,
  tpActionDayCardSummary,
  tpActionKindBackgroundColor,
  tpActiveDestinationsForDay,
  tpBudgetRollup,
  tpDayTimelineEntries,
  tpDefaultSelectedDayId,
  tpMoneyDefaultCurrency,
  tpSnapDayWhenHidingPast,
  tpTagsFromLocationNotes,
  tpTravelCardImportantHint,
  tpVisibleTripDayChips,
  tpDayCalendarBlocks,
  type PodRole,
  type TpDayCalendarActionInput,
  type TpTimelinePin,
} from '@so/model';
import TripDayCalendarView from '@/components/tp/TripDayCalendarView';
import TripActivityActionDetails from '@/components/tp/TripActivityActionDetails';
import TripDayActionCardHeader from '@/components/tp/TripDayActionCardHeader';
import TripTravelActionDetails from '@/components/tp/TripTravelActionDetails';
import loadDbTpWorkspace, {type DbTpAction, type DbTpWorkspace} from '@/lib/api/db/tp/loadDbTpWorkspace';
import {deleteDbTpActionForBrowser} from '@/lib/api/db/tp/deleteDbTpAction';
import createDbTpTripBundle from '@/lib/api/db/tp/createDbTpTripBundle';
import createDbTpAction from '@/lib/api/db/tp/createDbTpAction';
import updateDbTpAction from '@/lib/api/db/tp/updateDbTpAction';
import updateDbTpActionSortOrders from '@/lib/api/db/tp/updateDbTpActionSortOrders';
import createDbTpRoute from '@/lib/api/db/tp/createDbTpRoute';
import selectDbTpRoute from '@/lib/api/db/tp/selectDbTpRoute';
import useSupabaseAuthState from '@/lib/supabase/useSupabaseAuthState';
import TripDayPlanPanel from '@/components/tp/TripDayPlanPanel';
import TripDestinationImportantPanel from '@/components/tp/TripDestinationImportantPanel';
import TripTpTripSettingsPanel from '@/components/tp/TripTpTripSettingsPanel';
import {updateDbTpActionLockedForBrowser} from '@/lib/api/db/tp/updateDbTpTripForBrowser';
import TripStayActionEditor from '@/components/tp/TripStayActionEditor';
import TripTravelActionEditor from '@/components/tp/TripTravelActionEditor';
import TripSimpleActionEditor from '@/components/tp/TripSimpleActionEditor';
import TripActivityActionEditor from '@/components/tp/TripActivityActionEditor';
import TripTripCatalogPanel from '@/components/tp/TripTripCatalogPanel';
import TripTpCollapsible from '@/components/tp/TripTpCollapsible';
import TripTpTravelLegOptionsHint from '@/components/tp/TripTpTravelLegOptionsHint';
import TripTpTruncateText from '@/components/tp/TripTpTruncateText';
import useTpTripShowPastDays from '@/lib/tp/useTpTripShowPastDays';

export interface TripPlanningBoardProps {
  readonly podId: string;
  readonly podRole: PodRole | undefined;
  readonly isSpaceOwner: boolean;
}

export default function TripPlanningBoard({podId, podRole, isSpaceOwner}: TripPlanningBoardProps) {
  const canWrite = canWriteTpPod(podRole, isSpaceOwner);
  const {user} = useSupabaseAuthState();
  const userId = user?.id ?? '';
  const [data, setData] = useState<DbTpWorkspace | undefined>(undefined);
  const [selectedDayId, setSelectedDayId] = useState<string | undefined>(undefined);
  const [expandedActionId, setExpandedActionId] = useState<string | undefined>(undefined);
  const [expandedStayPin, setExpandedStayPin] = useState<TpTimelinePin | undefined>(undefined);
  const [busyActionDoneId, setBusyActionDoneId] = useState<string | undefined>(undefined);
  const [error, setError] = useState('');
  const [wizardTitle, setWizardTitle] = useState('');
  const [wizardStart, setWizardStart] = useState('');
  const [wizardEnd, setWizardEnd] = useState('');
  const [wizardTz, setWizardTz] = useState('UTC');
  const [wizardDestinations, setWizardDestinations] = useState('Tokyo\nHong Kong');

  const reload = useCallback(async (): Promise<void> => {
    const next = await loadDbTpWorkspace(podId);
    setData(next);
    setSelectedDayId((current) => {
      if (current !== undefined && next.days.some((d) => d.id === current)) {
        return current;
      }
      const tripTz = next.trip?.timezone ?? 'UTC';
      return tpDefaultSelectedDayId(
        next.days.map((d) => ({id: d.id, calendarDate: d.calendarDate})),
        tripTz,
      ) ?? next.days[0]?.id;
    });
  }, [podId]);

  useEffect(() => {
    void Promise.resolve().then(() =>
      reload().catch((e: unknown) => setError(e instanceof Error ? e.message : String(e))),
    );
  }, [reload]);

  const selectedDay = data?.days.find((d) => d.id === selectedDayId);
  const trip = data?.trip;
  const tripId = trip?.id ?? '';
  const {showPastDays, setShowPastDays} = useTpTripShowPastDays(tripId);

  const dayChipRefs = useMemo(
    () => data?.days.map((day) => ({id: day.id, calendarDate: day.calendarDate})) ?? [],
    [data?.days],
  );

  const visibleDayChips = useMemo(() => {
    if (trip === undefined) {
      return [];
    }
    return tpVisibleTripDayChips(dayChipRefs, showPastDays, trip.timezone, selectedDayId);
  }, [dayChipRefs, showPastDays, trip, selectedDayId]);

  const moneyDefaultCurrency = useMemo(
    () => tpMoneyDefaultCurrency(trip?.budgetCurrency, data?.settings?.defaultCurrency),
    [trip?.budgetCurrency, data?.settings?.defaultCurrency],
  );

  const tripLocked = trip?.locked ?? false;

  const activeDestinationIds = useMemo(() => {
    if (trip === undefined || selectedDay === undefined || data === undefined) {
      return [];
    }
    const stays = data.actions
      .filter((a) => a.kind === TpActionKind.STAY)
      .map((a) => ({
        destinationId: a.destinationId,
        checkInAt: a.checkInAt,
        checkOutAt: a.checkOutAt,
        checkInTimezone: a.checkInTimezone,
        checkOutTimezone: a.checkOutTimezone,
        placeText: a.placeText,
      }));
    const transports = data.transports
      .filter((t) => {
        const route = data.routes.find((r) => r.id === t.routeId);
        if (route === undefined) {
          return false;
        }
        const action = data.actions.find((a) => a.id === route.actionId);
        return action?.selectedRouteId === route.id || route.isSelected;
      })
      .map((t) => ({
        departAt: t.departAt,
        arriveAt: t.arriveAt,
        departTimezone: t.departTimezone,
        arriveTimezone: t.arriveTimezone,
        fromDestinationId: data.actions.find((a) => data.routes.some((r) => r.id === t.routeId && r.actionId === a.id))
          ?.fromDestinationId,
        toDestinationId: data.actions.find((a) => data.routes.some((r) => r.id === t.routeId && r.actionId === a.id))
          ?.toDestinationId,
        fromPlace: t.fromPlace,
        toPlace: t.toPlace,
      }));
    return tpActiveDestinationsForDay({
      dayId: selectedDay.id,
      calendarDate: selectedDay.calendarDate,
      tripTimezone: trip.timezone,
      primaryDestinationId: selectedDay.primaryDestinationId,
      destinations: data.destinations.map((d) => ({
        id: d.id,
        name: d.name,
        activeStartDate: d.activeStartDate,
        activeEndDate: d.activeEndDate,
      })),
      dayDestinationLinks: data.dayDestinationLinks,
      stays,
      transports,
    });
  }, [data, selectedDay, trip]);

  const showDayImportantInfo = useMemo(() => {
    if (activeDestinationIds.length === 0 || data === undefined) {
      return false;
    }
    return activeDestinationIds.some((destId) => {
      const info = data.destinations.find((d) => d.id === destId)?.importantInfo ?? '';
      return info.trim() !== '';
    });
  }, [activeDestinationIds, data]);

  const timeline = useMemo(() => {
    if (data === undefined || trip === undefined || selectedDay === undefined) {
      return [];
    }
    const travels = data.actions
      .filter((a) => a.kind === TpActionKind.TRAVEL)
      .map((a) => {
        const routeId = a.selectedRouteId ?? data.routes.find((r) => r.actionId === a.id && r.isSelected)?.id;
        const routeTransports = data.transports.filter((t) => t.routeId === routeId);
        const dep = routeTransports.map((t) => t.departAt).filter((x): x is string => x !== undefined).sort()[0];
        const arr = routeTransports.map((t) => t.arriveAt).filter((x): x is string => x !== undefined).sort().reverse()[0];
        return {
          actionId: a.id,
          anchorDayId: a.anchorDayId,
          sortOrder: a.sortOrder,
          title: a.title,
          spanStartIso: dep,
          spanEndIso: arr,
        };
      });
    return tpDayTimelineEntries({
      dayId: selectedDay.id,
      calendarDate: selectedDay.calendarDate,
      tripTimezone: trip.timezone,
      actions: data.actions.map((a) => ({
        id: a.id,
        kind: a.kind as TpActionKind,
        anchorDayId: a.anchorDayId,
        sortOrder: a.sortOrder,
        title: a.title,
      })),
      stays: data.actions
        .filter((a) => a.kind === TpActionKind.STAY)
        .map((a) => ({
          actionId: a.id,
          checkInAt: a.checkInAt ?? '',
          checkOutAt: a.checkOutAt ?? '',
          checkInTimezone: a.checkInTimezone,
          checkOutTimezone: a.checkOutTimezone,
        })),
      travels,
    });
  }, [data, selectedDay, trip]);

  const dayCalendarBlocks = useMemo(() => {
    if (data === undefined || trip === undefined || selectedDay === undefined) {
      return [];
    }
    const seen = new Set<string>();
    const calendarActions: TpDayCalendarActionInput[] = [];
    timeline.forEach((entry) => {
      if (seen.has(entry.actionId)) {
        return;
      }
      seen.add(entry.actionId);
      const action = data.actions.find((a) => a.id === entry.actionId);
      if (action === undefined) {
        return;
      }
      const routeId = action.selectedRouteId ?? data.routes.find((r) => r.actionId === action.id && r.isSelected)?.id;
      const routeTransports = data.transports.filter((t) => t.routeId === routeId);
      const travelDepartAt = routeTransports.map((t) => t.departAt).filter((x): x is string => x !== undefined).sort()[0];
      const travelArriveAt = routeTransports
        .map((t) => t.arriveAt)
        .filter((x): x is string => x !== undefined)
        .sort()
        .reverse()[0];
      calendarActions.push({
        actionId: action.id,
        kind: action.kind,
        title: action.title,
        sortOrder: entry.sortOrder,
        startTime: action.startTime,
        endTime: action.endTime,
        durationMinutes: action.durationMinutes,
        checkInAt: action.checkInAt,
        checkOutAt: action.checkOutAt,
        checkInTimezone: action.checkInTimezone,
        checkOutTimezone: action.checkOutTimezone,
        travelDepartAt,
        travelArriveAt,
      });
    });
    return tpDayCalendarBlocks({
      calendarDate: selectedDay.calendarDate,
      tripTimezone: trip.timezone,
      actions: calendarActions,
    });
  }, [data, selectedDay, timeline, trip]);

  const budgetTotal = useMemo(() => {
    if (data === undefined) {
      return 0;
    }
    return tpBudgetRollup(
      data.actions.map((a) => ({
        kind: a.kind as TpActionKind,
        costAmount: a.costAmount,
        selectedRouteId: a.selectedRouteId,
      })),
      data.routes.map((r) => ({id: r.id, costAmount: r.costAmount})),
      data.transports.map((t) => ({routeId: t.routeId, costAmount: t.costAmount})),
    );
  }, [data]);

  const createTrip = async (): Promise<void> => {
    try {
      await createDbTpTripBundle({
        podId,
        title: wizardTitle.trim(),
        timezone: wizardTz.trim() || 'UTC',
        startDate: wizardStart,
        endDate: wizardEnd,
        destinationNames: wizardDestinations.split('\n'),
      });
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const canonicalTimelineIds = useMemo(
    () => timeline.filter((e) => e.displayMode === 'canonical' && e.pin === 'flow').map((e) => e.actionId),
    [timeline],
  );

  const toggleCardEditor = (actionId: string, pin: TpTimelinePin): void => {
    const isOpen = expandedActionId === actionId && expandedStayPin === pin;
    if (isOpen) {
      setExpandedActionId(undefined);
      setExpandedStayPin(undefined);
      return;
    }
    setExpandedActionId(actionId);
    setExpandedStayPin(pin);
  };

  const moveCanonicalAction = async (actionId: string, direction: 'up' | 'down'): Promise<void> => {
    if (!canWrite) {
      return;
    }
    const ids = [...canonicalTimelineIds];
    const idx = ids.indexOf(actionId);
    if (idx < 0) {
      return;
    }
    const swap = direction === 'up' ? idx - 1 : idx + 1;
    if (swap < 0 || swap >= ids.length) {
      return;
    }
    [ids[idx], ids[swap]] = [ids[swap], ids[idx]];
    try {
      await updateDbTpActionSortOrders(ids);
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const onEditorSaved = (): Promise<void> =>
    reload().catch((e: unknown) => {
      setError(e instanceof Error ? e.message : String(e));
    });

  const onEditorError = (message: string): void => setError(message);

  const toggleActionDone = async (actionId: string, done: boolean): Promise<void> => {
    setBusyActionDoneId(actionId);
    try {
      await updateDbTpAction(actionId, {done});
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyActionDoneId(undefined);
    }
  };

  const addAction = async (kind: TpActionKind): Promise<void> => {
    if (trip === undefined || selectedDay === undefined || !canWrite || tripLocked) {
      return;
    }
    const title =
      kind === TpActionKind.NOTE ? 'Note' : kind === TpActionKind.ACTIVITY ? 'Activity' : kind === TpActionKind.STAY ? 'Stay' : 'Travel';
    try {
      const actionId = await createDbTpAction({
        tripId: trip.id,
        anchorDayId: selectedDay.id,
        kind,
        title,
        sortOrder: data?.actions.filter((a) => a.anchorDayId === selectedDay.id).length ?? 0,
      });
      if (kind === TpActionKind.TRAVEL) {
        const routeId = await createDbTpRoute(actionId, 'Option A', 0);
        await selectDbTpRoute(actionId, routeId);
      }
      setExpandedActionId(actionId);
      setExpandedStayPin('flow');
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const deleteAction = async (actionId: string): Promise<void> => {
    if (!canWrite) {
      return;
    }
    const action = data?.actions.find((a) => a.id === actionId);
    if (action === undefined) {
      return;
    }
    const ok = window.confirm(
      `Delete this ${action.kind} (“${action.title}”)? It will be removed from every day on the trip.`,
    );
    if (!ok) {
      return;
    }
    try {
      await deleteDbTpActionForBrowser(actionId);
      setExpandedActionId((current) => {
        if (current === actionId) {
          setExpandedStayPin(undefined);
          return undefined;
        }
        return current;
      });
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const toggleActivityLock = async (actionId: string, locked: boolean): Promise<void> => {
    if (!canWrite || tripLocked) {
      return;
    }
    try {
      await updateDbTpActionLockedForBrowser(actionId, locked);
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const actionCardSummary = (action: DbTpAction): string => {
    if (data === undefined) {
      return action.title;
    }
    const routeId = action.selectedRouteId ?? data.routes.find((r) => r.actionId === action.id && r.isSelected)?.id;
    const selectedRoute = routeId !== undefined ? data.routes.find((r) => r.id === routeId) : undefined;
    const routeTransports = data.transports.filter((t) => t.routeId === routeId);
    const dep = routeTransports.map((t) => t.departAt).filter((x): x is string => x !== undefined).sort()[0];
    const arr = routeTransports.map((t) => t.arriveAt).filter((x): x is string => x !== undefined).sort().reverse()[0];
    const depTz = routeTransports.find((t) => t.departAt === dep)?.departTimezone;
    const arrTz = routeTransports.find((t) => t.arriveAt === arr)?.arriveTimezone;
    const locName = (id?: string): string | undefined =>
      id === undefined ? undefined : data.locations.find((l) => l.id === id)?.name;
    const linkedLocationNames = data.actionLocations
      .filter((l) => l.actionId === action.id)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((l) => ({name: locName(l.locationId) ?? 'Location'}));
    const travelTransportLabels = data.actionTransports
      .filter((l) => l.actionId === action.id)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((l) => data.transportLib.find((t) => t.id === l.transportLibId)?.label ?? 'Transport');
    const summary = tpActionDayCardSummary({
      kind: action.kind,
      title: action.title,
      placeText: action.placeText,
      fromPlace: action.fromPlace ?? locName(action.fromLocationId),
      toPlace: action.toPlace ?? locName(action.toLocationId),
      checkInAt: action.checkInAt,
      checkOutAt: action.checkOutAt,
      checkInTimezone: action.checkInTimezone,
      checkOutTimezone: action.checkOutTimezone,
      startTime: action.startTime,
      endTime: action.endTime,
      durationMinutes: action.durationMinutes,
      notes: action.notes,
      locationNames: linkedLocationNames,
      travelTransportLabels,
      selectedRouteName: selectedRoute?.name,
      travelDepartAt: dep,
      travelArriveAt: arr,
      travelDepartTimezone: depTz,
      travelArriveTimezone: arrTz,
    });
    if (summary === action.title) {
      return '';
    }
    const prefix = `${action.title} · `;
    return summary.startsWith(prefix) ? summary.slice(prefix.length) : summary;
  };

  if (data === undefined) {
    return <Text>Loading trip…</Text>;
  }

  if (trip === undefined) {
    return (
      <Stack gap={4} maxW="md">
        <Heading size="md">Create your trip</Heading>
        {error !== '' ? <Alert.Root status="error"><Alert.Description>{error}</Alert.Description></Alert.Root> : null}
        <Field.Root>
          <Field.Label>Title</Field.Label>
          <Input value={wizardTitle} onChange={(e) => setWizardTitle(e.target.value)} disabled={!canWrite} />
        </Field.Root>
        <HStack>
          <Field.Root>
            <Field.Label>Start</Field.Label>
            <Input type="date" value={wizardStart} onChange={(e) => setWizardStart(e.target.value)} disabled={!canWrite} />
          </Field.Root>
          <Field.Root>
            <Field.Label>End</Field.Label>
            <Input type="date" value={wizardEnd} onChange={(e) => setWizardEnd(e.target.value)} disabled={!canWrite} />
          </Field.Root>
        </HStack>
        <Field.Root>
          <Field.Label>Timezone (day strip)</Field.Label>
          <Input value={wizardTz} onChange={(e) => setWizardTz(e.target.value)} disabled={!canWrite} />
        </Field.Root>
        <Field.Root>
          <Field.Label>Destinations (one per line)</Field.Label>
          <Textarea value={wizardDestinations} onChange={(e) => setWizardDestinations(e.target.value)} disabled={!canWrite} rows={4} />
        </Field.Root>
        {canWrite ? (
          <Button colorPalette="brand" onClick={() => void createTrip()}>
            Create trip
          </Button>
        ) : null}
      </Stack>
    );
  }

  return (
    <Stack gap={6}>
      {error !== '' ? (
        <Alert.Root status="error">
          <Alert.Description>{error}</Alert.Description>
        </Alert.Root>
      ) : null}
      {tripLocked ? (
        <Alert.Root status="warning">
          <Alert.Description>Trip plan is locked. Unlock in Trip settings to edit.</Alert.Description>
        </Alert.Root>
      ) : null}
      <HStack justify="space-between" wrap="wrap">
        <Stack gap={0}>
          <Heading size="md">{trip.title}</Heading>
          <Text color="fg.muted">
            {trip.startDate} → {trip.endDate} · {trip.timezone} · {trip.status}
            {tripLocked ? ' · locked' : ''}
          </Text>
          {trip.budgetAmount !== undefined ? (
            <Text>
              Budget: {trip.budgetCurrency ?? ''} {trip.budgetAmount} · Planned: {budgetTotal.toFixed(2)}
            </Text>
          ) : (
            <Text>Planned spend: {budgetTotal.toFixed(2)}</Text>
          )}
        </Stack>
      </HStack>
      <TripTpTripSettingsPanel
        podId={podId}
        trip={trip}
        settings={data.settings}
        canWrite={canWrite}
        onSaved={onEditorSaved}
        onError={onEditorError}
      />
      <HStack gap={4} wrap="wrap" align="center" pb={2}>
        <HStack gap={2} overflowX="auto" flex="1" minW={0}>
          {visibleDayChips.map((chip) => {
            const day = data.days.find((d) => d.id === chip.id);
            if (day === undefined) {
              return null;
            }
            return (
              <Button
                key={day.id}
                size="sm"
                variant={day.id === selectedDayId ? 'solid' : 'outline'}
                colorPalette="brand"
                onClick={() => setSelectedDayId(day.id)}
              >
                {day.dayTitle ?? day.calendarDate}
              </Button>
            );
          })}
        </HStack>
        {trip !== undefined ? (
          <Switch.Root
            checked={showPastDays}
            onCheckedChange={(e) => {
              const next = e.checked;
              setShowPastDays(next);
              if (!next) {
                const snapped = tpSnapDayWhenHidingPast(dayChipRefs, trip.timezone, selectedDayId);
                if (snapped !== undefined) {
                  setSelectedDayId(snapped);
                }
              }
            }}
          >
            <Switch.HiddenInput />
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
            <Switch.Label>Show past days</Switch.Label>
          </Switch.Root>
        ) : null}
      </HStack>
      {selectedDay !== undefined && data !== undefined ? (
        <Stack gap={4}>
          <TripDayPlanPanel
            key={selectedDay.id}
            day={selectedDay}
            destinations={data.destinations}
            canWrite={canWrite}
            tripLocked={tripLocked}
            onSaved={onEditorSaved}
            onError={onEditorError}
          />
          <TripDayCalendarView
            key={`${selectedDay.id}-calendar`}
            calendarDate={selectedDay.calendarDate}
            blocks={dayCalendarBlocks}
            actionKindColors={data.settings?.actionKindColors}
            onSelectAction={(actionId) => {
              setExpandedActionId(actionId);
              setExpandedStayPin('flow');
            }}
          />
          {showDayImportantInfo ? (
            <TripTpCollapsible
              title={
                activeDestinationIds.length === 1
                  ? `Important info · ${data.destinations.find((d) => d.id === activeDestinationIds[0])?.name ?? ''}`
                  : `Important info · ${activeDestinationIds.map((id) => data.destinations.find((d) => d.id === id)?.name).filter(Boolean).join(', ')}`
              }
            >
              {activeDestinationIds.map((destId) => {
                const dest = data.destinations.find((d) => d.id === destId);
                if (dest === undefined) {
                  return null;
                }
                return (
                  <Box key={dest.id}>
                    <Text fontWeight="semibold">{dest.name}</Text>
                    <TripTpTruncateText lineClamp={4}>{dest.importantInfo ?? 'No details yet.'}</TripTpTruncateText>
                  </Box>
                );
              })}
            </TripTpCollapsible>
          ) : null}
          <Stack gap={2}>
            <Stack gap={1}>
              <HStack justify="space-between">
                <Heading size="sm">Actions</Heading>
                {canWrite && !tripLocked ? (
                  <HStack>
                    <Button size="xs" onClick={() => void addAction(TpActionKind.ACTIVITY)}>+ Activity</Button>
                    <Button size="xs" onClick={() => void addAction(TpActionKind.NOTE)}>+ Note</Button>
                    <Button size="xs" onClick={() => void addAction(TpActionKind.STAY)}>+ Stay</Button>
                    <Button size="xs" onClick={() => void addAction(TpActionKind.TRAVEL)}>+ Travel</Button>
                  </HStack>
                ) : null}
              </HStack>
              {canWrite ? <TripTpTravelLegOptionsHint /> : null}
            </Stack>
            {timeline.length === 0 ? <Text color="fg.muted">No actions yet.</Text> : null}
            {timeline.map((entry) => {
              const action = data.actions.find((a) => a.id === entry.actionId);
              const expanded = expandedActionId === entry.actionId && expandedStayPin === entry.pin;
              const canonicalIdx = canonicalTimelineIds.indexOf(entry.actionId);
              const title = action?.title ?? entry.title;
              const activityTags =
                action !== undefined && entry.kind === TpActionKind.ACTIVITY
                  ? tpTagsFromLocationNotes(
                      data.actionLocations
                        .filter((l) => l.actionId === action.id)
                        .sort((a, b) => a.sortOrder - b.sortOrder)
                        .map((l) => data.locations.find((loc) => loc.id === l.locationId)?.notes),
                    )
                  : [];
              const showCardEdit =
                action === undefined || tripLocked || (entry.kind === TpActionKind.ACTIVITY && action.locked)
                  ? false
                  : entry.kind === TpActionKind.ACTIVITY || entry.kind === TpActionKind.TRAVEL
                    ? canWrite && entry.displayMode === 'canonical'
                    : canWrite;
              const cardBg = tpActionKindBackgroundColor(data.settings?.actionKindColors, entry.kind);
              const showActionDone =
                action !== undefined &&
                (entry.kind === TpActionKind.ACTIVITY ||
                  entry.kind === TpActionKind.STAY ||
                  entry.kind === TpActionKind.TRAVEL);
              const importantHint =
                action === undefined
                  ? {show: false}
                  : tpTravelCardImportantHint({
                      kind: entry.kind,
                      selectedRouteId: action.selectedRouteId,
                      routes: data.routes.filter((route) => route.actionId === action.id),
                      steps: data.transports
                        .filter((step) => data.routes.some((route) => route.id === step.routeId && route.actionId === action.id))
                        .map((step) => ({
                          routeId: step.routeId,
                          sortOrder: step.sortOrder,
                          transportLibId: step.transportLibId,
                        })),
                      actionTransportLibIds: data.actionTransports
                        .filter((link) => link.actionId === action.id)
                        .sort((a, b) => a.sortOrder - b.sortOrder)
                        .map((link) => link.transportLibId),
                      transportLib: data.transportLib,
                    });
              return (
                <Box
                  key={`${entry.actionId}-${entry.pin}`}
                  borderWidth="1px"
                  borderRadius="md"
                  p={3}
                  minW={0}
                  maxW="100%"
                  overflowX="clip"
                  bg={cardBg}
                >
                  <TripDayActionCardHeader
                    kind={entry.kind}
                    title={title}
                    summary={action === undefined ? '' : actionCardSummary(action)}
                    tags={activityTags}
                    showActionDone={showActionDone}
                    done={action?.done ?? false}
                    doneBusy={action !== undefined && busyActionDoneId === action.id}
                    canToggleDone={canWrite && !tripLocked}
                    displayMode={entry.displayMode}
                    pin={entry.pin}
                    canWrite={canWrite && !tripLocked}
                    showCardEdit={showCardEdit}
                    expanded={expanded}
                    anchorDayId={action?.anchorDayId}
                    moveUpDisabled={canonicalIdx <= 0 || tripLocked}
                    moveDownDisabled={canonicalIdx < 0 || canonicalIdx >= canonicalTimelineIds.length - 1 || tripLocked}
                    showImportant={importantHint.show}
                    importantReason={importantHint.reason}
                    activityLocked={action?.kind === TpActionKind.ACTIVITY ? action.locked : false}
                    showActivityLock={
                      action !== undefined &&
                      entry.kind === TpActionKind.ACTIVITY &&
                      canWrite &&
                      entry.displayMode === 'canonical' &&
                      !tripLocked
                    }
                    onToggleActivityLock={
                      action !== undefined
                        ? () => void toggleActivityLock(action.id, !action.locked)
                        : undefined
                    }
                    onToggleDone={(checked) => {
                      if (action !== undefined) {
                        void toggleActionDone(action.id, checked);
                      }
                    }}
                    onAnchorDay={() => {
                      if (action?.anchorDayId !== undefined) {
                        setSelectedDayId(action.anchorDayId);
                      }
                    }}
                    onMoveUp={() => void moveCanonicalAction(entry.actionId, 'up')}
                    onMoveDown={() => void moveCanonicalAction(entry.actionId, 'down')}
                    onDelete={() => void deleteAction(entry.actionId)}
                    onToggleEdit={() => toggleCardEditor(entry.actionId, entry.pin)}
                  />
                  {action !== undefined && entry.kind === TpActionKind.ACTIVITY && !expanded ? (
                    <TripActivityActionDetails
                      action={action}
                      locations={data.locations}
                      actionLocations={data.actionLocations}
                      canWrite={canWrite}
                      onReload={reload}
                      onError={onEditorError}
                    />
                  ) : null}
                  {action !== undefined && entry.kind === TpActionKind.TRAVEL && !expanded && trip !== undefined ? (
                    <TripTravelActionDetails
                      action={action}
                      routes={data.routes}
                      transports={data.transports}
                      locations={data.locations}
                      transportLib={data.transportLib}
                      actionTransports={data.actionTransports}
                      canWrite={canWrite}
                      onReload={reload}
                      onError={onEditorError}
                    />
                  ) : null}
                  {expanded && action !== undefined && trip !== undefined ? (
                    <Box mt={3} pt={3} borderTopWidth="1px">
                      {action.kind === TpActionKind.STAY ? (
                        <TripStayActionEditor
                          action={action}
                          destinations={data.destinations}
                          tripTimezone={trip.timezone}
                          defaultCurrency={moneyDefaultCurrency}
                          canWrite={canWrite && entry.displayMode === 'canonical'}
                          onSaved={onEditorSaved}
                          onError={onEditorError}
                        />
                      ) : null}
                      {action.kind === TpActionKind.TRAVEL ? (
                        <TripTravelActionEditor
                          podId={podId}
                          tripId={trip.id}
                          userId={userId}
                          action={action}
                          routes={data.routes}
                          transports={data.transports}
                          attachments={data.attachments}
                          destinations={data.destinations}
                          locations={data.locations}
                          transportLib={data.transportLib}
                          actionTransports={data.actionTransports}
                          tripTimezone={trip.timezone}
                          defaultCurrency={moneyDefaultCurrency}
                          canWrite={canWrite && entry.displayMode === 'canonical'}
                          onSaved={onEditorSaved}
                          onError={onEditorError}
                        />
                      ) : null}
                      {action.kind === TpActionKind.ACTIVITY ? (
                        <TripActivityActionEditor
                          action={action}
                          tripId={trip.id}
                          locations={data.locations}
                          actionLocations={data.actionLocations}
                          defaultCurrency={moneyDefaultCurrency}
                          canWrite={canWrite && entry.displayMode === 'canonical'}
                          onSaved={onEditorSaved}
                          onError={onEditorError}
                        />
                      ) : null}
                      {action.kind === TpActionKind.NOTE ? (
                        <TripSimpleActionEditor
                          action={action}
                          defaultCurrency={moneyDefaultCurrency}
                          canWrite={canWrite && entry.displayMode === 'canonical'}
                          onSaved={onEditorSaved}
                          onError={onEditorError}
                        />
                      ) : null}
                    </Box>
                  ) : null}
                </Box>
              );
            })}
          </Stack>
        </Stack>
      ) : null}
      {trip !== undefined ? (
        <TripTripCatalogPanel
          tripId={trip.id}
          locations={data.locations}
          transportLib={data.transportLib}
          defaultCurrency={moneyDefaultCurrency}
          canWrite={canWrite}
          tripLocked={tripLocked}
          onSaved={() => void reload()}
          onError={(message) => setError(message)}
        />
      ) : null}
      <TripTpCollapsible title="Destinations (trip)">
        <Stack gap={4}>
          {data.destinations.map((d) => (
            <TripDestinationImportantPanel
              key={d.id}
              podId={podId}
              tripId={trip.id}
              userId={userId}
              destination={d}
              attachments={data.attachments}
              canWrite={canWrite}
              tripLocked={tripLocked}
              onSaved={onEditorSaved}
              onError={onEditorError}
            />
          ))}
        </Stack>
      </TripTpCollapsible>
    </Stack>
  );
}
