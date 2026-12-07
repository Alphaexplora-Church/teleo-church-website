// ─── Admin Events: event detail + registrants (ViewModel, TLF-05) ──────────
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { ChurchEvent } from '../model/content.types';
import { AdminEventsService } from '../model/adminEvents.service';
import { EventRosterService } from '../model/eventRoster.service';
import { rosterGroupOf } from '../model/eventRoster.types';
import type { EventRegistration, RosterGroup } from '../model/eventRoster.types';
import { downloadBlob } from '../model/contentExport';
import { getApiErrorMessage } from '../../../../shared/models/api/axiosClient.api';
import type { EventRouteState } from './useAdminEventFormViewModel';

export type RosterAction = { kind: 'approve' | 'reject' | 'cancel'; registration: EventRegistration };

export function useAdminEventDetailViewModel(eventId: string) {
    const navigate = useNavigate();
    const location = useLocation();
    const routeState = location.state as EventRouteState | null;

    const [event, setEvent] = useState<ChurchEvent | null>(routeState?.event?.id === eventId ? routeState.event : null);
    const [eventError, setEventError] = useState<string | null>(null);
    const [roster, setRoster] = useState<EventRegistration[]>([]);
    const [rosterLoading, setRosterLoading] = useState(true);
    const [rosterError, setRosterError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [group, setGroup] = useState<RosterGroup>('all');
    const [action, setAction] = useState<RosterAction | null>(null);
    const [isActing, setIsActing] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);
    const [receiptPreview, setReceiptPreview] = useState<EventRegistration | null>(null);
    const [isExporting, setIsExporting] = useState(false);
    const [toast, setToast] = useState<EventRouteState['toast'] | null>(routeState?.toast ?? null);

    const showToast = useCallback((msg: string, type: 'success' | 'error' = 'success') => setToast({ msg, type }), []);

    useEffect(() => {
        if (!toast) return;
        const timer = window.setTimeout(() => setToast(null), 3000);
        return () => window.clearTimeout(timer);
    }, [toast]);

    // A toast passed in router state is shown once, not again on refresh.
    useEffect(() => {
        if (routeState?.toast) navigate(location.pathname, { replace: true, state: routeState.event ? { event: routeState.event } : null });
    }, [routeState, navigate, location.pathname]);

    useEffect(() => {
        let cancelled = false;
        // Always refetch: the event passed in state may be out of date after an edit.
        AdminEventsService.fetchEventById(eventId)
            .then(found => {
                if (cancelled) return;
                if (found) setEvent(found);
                else setEventError('This event was not found in your church.');
            })
            .catch(() => { if (!cancelled) setEventError('Could not load the event. Make sure the backend is running.'); });
        return () => { cancelled = true; };
    }, [eventId]);

    const loadRoster = useCallback(async () => {
        setRosterLoading(true);
        setRosterError(null);
        try {
            setRoster(await EventRosterService.fetchRoster(eventId));
        } catch (error) {
            setRosterError(getApiErrorMessage(error));
        } finally {
            setRosterLoading(false);
        }
    }, [eventId]);

    useEffect(() => { void loadRoster(); }, [loadRoster]);

    const query = search.trim().toLowerCase();
    const searched = roster.filter(r =>
        !query ||
        (r.username ?? '').toLowerCase().includes(query) ||
        (r.email ?? '').toLowerCase().includes(query) ||
        (r.phone ?? '').toLowerCase().includes(query),
    );
    const groupCounts = searched.reduce<Record<RosterGroup, number>>((counts, r) => {
        counts[rosterGroupOf(r)] += 1;
        counts.all += 1;
        return counts;
    }, { all: 0, awaiting_review: 0, rejected: 0, confirmed: 0, cancelled: 0 });
    const visibleRoster = group === 'all' ? searched : searched.filter(r => rosterGroupOf(r) === group);

    const active = roster.filter(r => r.status !== 'cancelled').length;
    const stats = {
        registered: active,
        capacity: event?.capacity_limit ?? null,
        awaitingReview: roster.filter(r => rosterGroupOf(r) === 'awaiting_review').length,
    };

    const confirmAction = async (reason?: string) => {
        if (!action) return;
        setIsActing(true);
        setActionError(null);
        const { kind, registration } = action;
        const name = registration.username || registration.email || 'the member';
        try {
            if (kind === 'approve') await EventRosterService.approve(registration.registrationId);
            if (kind === 'reject') await EventRosterService.reject(registration.registrationId, reason ?? '');
            if (kind === 'cancel') await EventRosterService.cancel(registration.registrationId);
            setAction(null);
            showToast(kind === 'approve' ? `Approved ${name}.` : kind === 'reject' ? `Rejected ${name}'s receipt. They can upload a new one.` : `Cancelled ${name}'s registration.`);
            await loadRoster();
        } catch (error) {
            setActionError(getApiErrorMessage(error));
        } finally {
            setIsActing(false);
        }
    };

    const exportRoster = async () => {
        setIsExporting(true);
        try {
            const blob = await EventRosterService.exportCsv(eventId);
            const slug = (event?.title ?? 'event').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'event';
            downloadBlob(`${slug}-registrants.csv`, blob);
        } catch (error) {
            showToast(`Export failed: ${getApiErrorMessage(error)}`, 'error');
        } finally {
            setIsExporting(false);
        }
    };

    return {
        event, eventError,
        roster, visibleRoster, rosterLoading, rosterError, retryRoster: () => { void loadRoster(); },
        search, setSearch, group, setGroup, groupCounts, stats,
        action, openAction: (next: RosterAction) => { setActionError(null); setAction(next); }, closeAction: () => setAction(null),
        confirmAction, isActing, actionError,
        receiptPreview, openReceipt: setReceiptPreview, closeReceipt: () => setReceiptPreview(null),
        exportRoster, isExporting, toast,
        edit: () => navigate(`/admin/events/${eventId}/edit`, { state: event ? { event } : null }),
        back: () => navigate('/admin/events'),
    };
}
