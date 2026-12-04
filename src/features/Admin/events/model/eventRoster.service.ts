// ─── Admin Events: registrants of one event (TLF-05, backend TLB-09 to TLB-14) ──
import { axiosClient } from '../../../../shared/models/api/axiosClient.api';
import type { EventRegistration } from './eventRoster.types';

export const EventRosterService = {
    /** GET /api/events/:eventId/registrations — everyone who registered, oldest first. */
    fetchRoster: async (eventId: string): Promise<EventRegistration[]> => {
        const response = await axiosClient.get<{ data?: EventRegistration[] }>(`/api/events/${eventId}/registrations`);
        return response.data.data ?? [];
    },

    /** PATCH /api/registrations/:id/approve — receipt accepted; the seat is confirmed. */
    approve: async (registrationId: string): Promise<void> => {
        await axiosClient.patch(`/api/registrations/${registrationId}/approve`);
    },

    /** PATCH /api/registrations/:id/reject — the member sees the reason and can upload a new receipt. */
    reject: async (registrationId: string, reason: string): Promise<void> => {
        await axiosClient.patch(`/api/registrations/${registrationId}/reject`, { reason });
    },

    /** PATCH /api/admin/registrations/:id/cancel — frees the seat. */
    cancel: async (registrationId: string): Promise<void> => {
        await axiosClient.patch(`/api/admin/registrations/${registrationId}/cancel`);
    },

    /** GET /api/events/:eventId/registrations/export — the roster as a CSV file (TLB-14). */
    exportCsv: async (eventId: string): Promise<Blob> => {
        const response = await axiosClient.get<Blob>(`/api/events/${eventId}/registrations/export`, { responseType: 'blob' });
        return response.data;
    },
};
