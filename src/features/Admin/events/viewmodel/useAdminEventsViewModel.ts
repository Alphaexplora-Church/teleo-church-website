import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import type { EventRouteState } from './useAdminEventFormViewModel';
import { isChurchEvent } from '../model/content.types';
import type { Announcement, AdminContentStats, ChurchEvent, ContentItem } from '../model/content.types';
import type { ContentSort, ContentStatusFilter, ContentTab } from '../model/adminEvents.types';
import { AdminEventsService } from '../model/adminEvents.service';
import { buildContentCsv, downloadCsv } from '../model/contentExport';

export interface AdminEventsViewModel {
    activeTab: ContentTab;
    setActiveTab: (tab: ContentTab) => void;
    events: ChurchEvent[];
    announcements: Announcement[];
    filteredEvents: ChurchEvent[];
    filteredAnnouncements: Announcement[];
    isLoading: boolean;
    error: string | null;
    search: string;
    setSearch: (value: string) => void;
    statusFilter: ContentStatusFilter;
    setStatusFilter: (value: ContentStatusFilter) => void;
    sort: ContentSort;
    setSort: (value: ContentSort) => void;
    stats: Array<{ label: string; value: number; accent?: boolean }>;
    deleteTarget: ContentItem | null;
    previewTarget: ContentItem | null;
    toast: { msg: string; type: 'success' | 'error' } | null;
    openDeleteModal: (item: ContentItem) => void;
    closeDeleteModal: () => void;
    openPreviewModal: (item: ContentItem) => void;
    closePreviewModal: () => void;
    handleDelete: () => Promise<void>;
    retry: () => void;
    /** Downloads the list on screen (after search, filter and sort) as CSV. */
    exportList: () => void;
    /** Events and announcements have their own create / edit pages (wireframe). */
    goToNewEvent: () => void;
    goToEvent: (event: ChurchEvent) => void;
    goToEditEvent: (event: ChurchEvent) => void;
    goToNewAnnouncement: () => void;
    goToEditAnnouncement: (announcement: Announcement) => void;
    page: number;
    nextPage: () => void;
    prevPage: () => void;
    hasMore: boolean;
}

/** The open tab lives in the URL (?tab=announcements) so links and Back keep it. */
const TAB_PARAM = 'tab';
const ANNOUNCEMENTS_TAB = 'announcements';
export const announcementsListPath = `/admin/events?${TAB_PARAM}=${ANNOUNCEMENTS_TAB}`;

// Events sort by their start; announcements have no dates, so by creation.
const itemDateValue = (item: ContentItem, preferCreatedAt = false) => {
    if ((preferCreatedAt || !isChurchEvent(item)) && item.created_at) return new Date(item.created_at).getTime() || 0;
    if (!isChurchEvent(item) || !item.start_date) return 0;
    return new Date(`${item.start_date.date} ${item.start_date.time}`).getTime() || 0;
};

export function useAdminEventsViewModel(): AdminEventsViewModel {
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams, setSearchParams] = useSearchParams();
    const activeTab: ContentTab = searchParams.get(TAB_PARAM) === ANNOUNCEMENTS_TAB ? 'announcement' : 'event';

    const [events, setEvents] = useState<ChurchEvent[]>([]);
    const [eventsTotal, setEventsTotal] = useState(0);
    const [announcements, setAnnouncements] = useState<Announcement[]>([]);
    const [announcementsTotal, setAnnouncementsTotal] = useState(0);
    const [apiStats, setApiStats] = useState<AdminContentStats | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<ContentStatusFilter>('all');
    const [sort, setSort] = useState<ContentSort>(activeTab === 'event' ? 'date-asc' : 'newest');
    const [page, setPage] = useState(1);
    const [deleteTarget, setDeleteTarget] = useState<ContentItem | null>(null);
    const [previewTarget, setPreviewTarget] = useState<ContentItem | null>(null);
    const routeToast = (location.state as EventRouteState | null)?.toast ?? null;
    // A message from the create / edit pages ("created", "archived"), shown once.
    const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(routeToast);
    const limit = 10;

    // Drop it from history so a refresh doesn't show it again (keeping ?tab).
    useEffect(() => {
        if (routeToast) navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: null });
    }, [routeToast, navigate, location.pathname, location.search]);

    useEffect(() => {
        if (!toast) return;
        const timer = window.setTimeout(() => setToast(null), 3000);
        return () => window.clearTimeout(timer);
    }, [toast]);

    const loadAll = async (currentPage: number) => {
        setIsLoading(true);
        setError(null);
        try {
            const [eventsResult, announcementsResult, statsResult] = await Promise.all([
                AdminEventsService.fetchEvents(currentPage, limit),
                AdminEventsService.fetchAnnouncements(currentPage, limit),
                AdminEventsService.fetchStats().catch(() => null),
            ]);
            setEvents(eventsResult.items);
            setEventsTotal(eventsResult.total);
            setAnnouncements(announcementsResult.items);
            setAnnouncementsTotal(announcementsResult.total);
            setApiStats(statsResult);
        } catch {
            setError('Could not load content. Make sure the backend is running.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        void loadAll(page);
    }, [page]);

    const setActiveTab = (tab: ContentTab) => {
        if (tab === activeTab) return;
        setSearchParams(tab === 'announcement' ? { [TAB_PARAM]: ANNOUNCEMENTS_TAB } : {});
        setSearch('');
        setStatusFilter('all');
        setSort(tab === 'event' ? 'date-asc' : 'newest');
        setPage(1);
    };

    // Hidden after 3 s by the effect above.
    const showToast = (msg: string, type: 'success' | 'error' = 'success') => setToast({ msg, type });

    const query = search.trim().toLowerCase();
    const filterAndSort = <T extends ContentItem>(items: T[], matchesSearch: (item: T) => boolean) =>
        items
            .filter(matchesSearch)
            .filter(item => statusFilter === 'all' || (item.status || 'active') === statusFilter)
            .sort((a, b) => {
                if (sort === 'title') return a.title.localeCompare(b.title);
                if (sort === 'newest') return itemDateValue(b, true) - itemDateValue(a, true);
                if (sort === 'date-desc') return itemDateValue(b) - itemDateValue(a);
                return itemDateValue(a) - itemDateValue(b);
            });

    const filteredEvents = filterAndSort(events, event =>
        event.title.toLowerCase().includes(query) ||
        (event.location ?? '').toLowerCase().includes(query) ||
        (event.description ?? '').toLowerCase().includes(query),
    );
    const filteredAnnouncements = filterAndSort(announcements, announcement =>
        announcement.title.toLowerCase().includes(query) ||
        (announcement.content ?? '').toLowerCase().includes(query),
    );

    const stats = activeTab === 'event'
        ? [
            { label: 'Upcoming this month', value: apiStats?.events.upcomingMonth ?? events.filter(item => item.status === 'active').length },
            { label: 'Happening this week', value: apiStats?.events.thisWeek ?? 0, accent: true },
            { label: 'Completed this month', value: apiStats?.events.completedMonth ?? events.filter(item => item.status === 'completed').length },
        ]
        : [
            { label: 'Currently active', value: apiStats?.announcements.activeLive ?? announcementsTotal },
            { label: 'Posted this month', value: apiStats?.announcements.postedThisMonth ?? 0, accent: true },
            { label: 'Total announcements', value: announcementsTotal },
        ];

    const handleDelete = async () => {
        if (!deleteTarget) return;
        try {
            await AdminEventsService.archiveContent(deleteTarget.id);
            if (activeTab === 'announcement') setAnnouncements(current => current.filter(item => item.id !== deleteTarget.id));
            else setEvents(current => current.filter(item => item.id !== deleteTarget.id));
            showToast(`“${deleteTarget.title}” archived.`);
            setDeleteTarget(null);
        } catch {
            showToast('Failed to archive content.', 'error');
        }
    };

    const exportList = () => {
        const items: ContentItem[] = activeTab === 'event' ? filteredEvents : filteredAnnouncements;
        if (items.length === 0) {
            showToast('Nothing to export.', 'error');
            return;
        }
        const stamp = new Date().toISOString().slice(0, 10);
        downloadCsv(`${activeTab === 'event' ? 'events' : 'announcements'}-${stamp}.csv`, buildContentCsv(items, activeTab));
    };

    return {
        activeTab, setActiveTab, events, announcements, filteredEvents, filteredAnnouncements,
        isLoading, error, search, setSearch, statusFilter, setStatusFilter,
        sort, setSort, stats, deleteTarget, previewTarget, toast,
        openDeleteModal: setDeleteTarget,
        closeDeleteModal: () => setDeleteTarget(null),
        openPreviewModal: setPreviewTarget,
        closePreviewModal: () => setPreviewTarget(null),
        handleDelete,
        retry: () => { void loadAll(page); },
        exportList,
        goToNewEvent: () => navigate('/admin/events/new'),
        goToEvent: event => navigate(`/admin/events/${event.id}`, { state: { event } satisfies EventRouteState }),
        goToEditEvent: event => navigate(`/admin/events/${event.id}/edit`, { state: { event } satisfies EventRouteState }),
        goToNewAnnouncement: () => navigate('/admin/events/announcements/new'),
        goToEditAnnouncement: announcement => navigate(`/admin/events/announcements/${announcement.id}/edit`, { state: { announcement } }),
        page,
        nextPage: () => setPage(current => current + 1),
        prevPage: () => setPage(current => Math.max(1, current - 1)),
        hasMore: activeTab === 'event' ? page * limit < eventsTotal : page * limit < announcementsTotal,
    };
}
