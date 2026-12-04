// ─── Admin Events: Service (Model) ──────────────────────────────────────────
import type { ChurchEvent, Announcement, AdminContentStats } from './content.types';
import type { EventFormData } from './adminEvents.types';
import { axiosClient } from '../../../../shared/models/api/axiosClient.api';

/**
 * The request body, in the events_announcements schema's terms: an event has
 * a description, location and dates; an announcement has content (the
 * form's description field) and nothing else.
 */
const buildFormData = (data: EventFormData, type: string, mode: 'create' | 'update' = 'create'): FormData => {
    const formData = new FormData();
    // PATCH doesn't take post_type (the backend finds the post by id).
    if (mode === 'create') formData.append('post_type', type);
    formData.append('title', data.title);

    if (type === 'announcement') {
        if (data.description) formData.append('content', data.description);
    } else {
        if (data.description || mode === 'update') formData.append('description', data.description);
        if (data.location || mode === 'update') formData.append('location', data.location);

        if (data.start_date_date) {
            const time = data.start_date_time || '00:00';
            formData.append('start_date', `${data.start_date_date}T${time}:00`);
        }

        if (data.end_date_date) {
            const time = data.end_date_time || '00:00';
            formData.append('end_date', `${data.end_date_date}T${time}:00`);
        }

        // Free or paid. The backend rejects a fee or payment instructions on
        // a free event, and needs both on a paid one.
        if (data.is_paid) {
            formData.append('is_paid', 'true');
            formData.append('fee_amount', data.fee_amount ?? '');
            formData.append('currency', 'PHP');
            formData.append('payment_instructions', data.payment_instructions ?? '');
        } else {
            formData.append('is_paid', 'false');
            if (mode === 'update') {
                // Clears the fee if a paid event becomes free.
                formData.append('fee_amount', '0');
                formData.append('payment_instructions', '');
            }
        }

        // Blank = no limit; on update a blank clears the old limit.
        if (data.capacity_limit || mode === 'update') formData.append('capacity_limit', data.capacity_limit ?? '');
    }

    // Only creating takes an image: PATCH /api/contents/admin/:id accepts no
    // file (upload.none()), and would reject the request.
    if (data.image && mode === 'create') {
        formData.append('image', data.image);
    }

    return formData;
};

interface CollectionResponse<T> {
    data?: T[];
    total?: number;
    meta?: { total?: number; pagination?: { total?: number } };
    pagination?: { total?: number };
}

const parseTotalFromResponse = <T>(json: unknown): { items: T[]; total: number } => {
    const response = json as CollectionResponse<T>;
    const items = response.data ?? [];
    const total = response.total
        ?? response.meta?.total
        ?? response.pagination?.total
        ?? response.meta?.pagination?.total
        ?? items.length;
    return { items, total };
};

export const AdminEventsService = {
    fetchStats: async (): Promise<AdminContentStats> => {
        const response = await axiosClient.get<{ data: AdminContentStats }>('/api/contents/admin/stats');
        return response.data.data;
    },

    /**
     * Fetches all events from the admin endpoint (requires authentication).
     */
    fetchEvents: async (page: number = 1, limit: number = 10): Promise<{ items: ChurchEvent[]; total: number }> => {
        const response = await axiosClient.get<CollectionResponse<ChurchEvent>>('/api/contents/admin/events', {
            params: { page, limit },
        });
        return parseTotalFromResponse<ChurchEvent>(response.data);
    },

    /**
     * One event of the admin's church. There is no single-event admin
     * endpoint, so this pages through the admin list (50 at a time, the
     * backend's max) until it finds the id.
     */
    fetchEventById: async (id: string): Promise<ChurchEvent | null> => {
        const limit = 50;
        for (let page = 1; page <= 20; page += 1) {
            const { items, total } = await AdminEventsService.fetchEvents(page, limit);
            const match = items.find(item => item.id === id);
            if (match) return match;
            if (items.length < limit || page * limit >= total) break;
        }
        return null;
    },

    /**
     * Fetches all announcements from the admin endpoint (requires authentication).
     */
    fetchAnnouncements: async (page: number = 1, limit: number = 10): Promise<{ items: Announcement[]; total: number }> => {
        const response = await axiosClient.get<CollectionResponse<Announcement>>('/api/contents/admin/announcements', {
            params: { page, limit },
        });
        return parseTotalFromResponse<Announcement>(response.data);
    },

    /** One announcement of the admin's church, found the same way as fetchEventById. */
    fetchAnnouncementById: async (id: string): Promise<Announcement | null> => {
        const limit = 50;
        for (let page = 1; page <= 20; page += 1) {
            const { items, total } = await AdminEventsService.fetchAnnouncements(page, limit);
            const match = items.find(item => item.id === id);
            if (match) return match;
            if (items.length < limit || page * limit >= total) break;
        }
        return null;
    },

    /**
     * Creates a new event (requires authentication).
     */
    createEvent: async (data: EventFormData, type: string = 'event'): Promise<void> => {
        const formData = buildFormData(data, type);
        await axiosClient.post('/api/contents/admin', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
    },

    /**
     * Updates an existing event by ID (requires authentication).
     */
    updateEvent: async (id: string, data: EventFormData, type: string = 'event'): Promise<void> => {
        const formData = buildFormData(data, type, 'update');
        await axiosClient.patch(`/api/contents/admin/${id}`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
    },

    /**
     * Deletes an event by ID (requires authentication).
     */
    archiveContent: async (id: string): Promise<void> => {
        await axiosClient.delete(`/api/contents/admin/${id}`);
    },
};
