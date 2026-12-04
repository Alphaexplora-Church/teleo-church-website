// ─── Admin Events: New / Edit Event page (ViewModel) ────────────────────────
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { ChurchEvent } from '../model/content.types';
import type { EventFormData } from '../model/adminEvents.types';
import { EMPTY_FORM } from '../model/adminEvents.types';
import { AdminEventsService } from '../model/adminEvents.service';
import { eventToForm, validateEventForm } from '../model/eventForm.mapping';
import type { EventFormErrors } from '../model/eventForm.mapping';
import { getApiErrorMessage } from '../../../../shared/models/api/axiosClient.api';

/** Pages pass the event in router state so the form doesn't refetch it. */
export interface EventRouteState {
    event?: ChurchEvent;
    toast?: { msg: string; type: 'success' | 'error' };
}

export function useAdminEventFormViewModel(eventId?: string) {
    const navigate = useNavigate();
    const location = useLocation();
    const passedEvent = (location.state as EventRouteState | null)?.event;
    const isEdit = Boolean(eventId);

    const [event, setEvent] = useState<ChurchEvent | null>(passedEvent && passedEvent.id === eventId ? passedEvent : null);
    const [form, setForm] = useState<EventFormData>(event ? eventToForm(event) : EMPTY_FORM);
    const [errors, setErrors] = useState<EventFormErrors>({});
    const [isLoading, setIsLoading] = useState(isEdit && !event);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [confirmArchive, setConfirmArchive] = useState(false);

    useEffect(() => {
        if (!eventId || event) return;
        let cancelled = false;
        setIsLoading(true);
        AdminEventsService.fetchEventById(eventId)
            .then(found => {
                if (cancelled) return;
                if (!found) { setLoadError('This event was not found in your church.'); return; }
                setEvent(found);
                setForm(eventToForm(found));
            })
            .catch(() => { if (!cancelled) setLoadError('Could not load the event. Make sure the backend is running.'); })
            .finally(() => { if (!cancelled) setIsLoading(false); });
        return () => { cancelled = true; };
    }, [eventId, event]);

    // Release the preview's object URL when it changes or the page closes.
    useEffect(() => () => { if (imagePreview) URL.revokeObjectURL(imagePreview); }, [imagePreview]);

    const setField = <K extends keyof EventFormData>(key: K, value: EventFormData[K]) => {
        setForm(current => ({ ...current, [key]: value }));
        setErrors(current => (current[key] ? { ...current, [key]: undefined } : current));
    };

    const setImage = (file: File | null) => {
        setField('image', file);
        setImagePreview(file ? URL.createObjectURL(file) : null);
    };

    const clear = () => {
        setForm(event ? eventToForm(event) : EMPTY_FORM);
        setErrors({});
        setSaveError(null);
        setImage(null);
    };

    const backToList = (toast?: EventRouteState['toast']) => navigate('/admin/events', { state: toast ? { toast } : null });

    const save = async () => {
        if (isSaving) return;
        const problems = validateEventForm(form);
        setErrors(problems);
        if (Object.values(problems).some(Boolean)) return;
        setIsSaving(true);
        setSaveError(null);
        try {
            if (eventId) {
                await AdminEventsService.updateEvent(eventId, form, 'event');
                navigate(`/admin/events/${eventId}`, { state: { toast: { msg: `“${form.title}” updated.`, type: 'success' } } satisfies EventRouteState });
            } else {
                await AdminEventsService.createEvent(form, 'event');
                backToList({ msg: `“${form.title}” created.`, type: 'success' });
            }
        } catch (error) {
            setSaveError(getApiErrorMessage(error));
        } finally {
            setIsSaving(false);
        }
    };

    const archive = async () => {
        if (!eventId) return;
        try {
            await AdminEventsService.archiveContent(eventId);
            backToList({ msg: `“${form.title}” archived.`, type: 'success' });
        } catch (error) {
            setConfirmArchive(false);
            setSaveError(getApiErrorMessage(error));
        }
    };

    return {
        isEdit, event, form, errors, isLoading, loadError, isSaving, saveError,
        imagePreview, currentImageUrl: event?.media?.[0]?.url ?? null,
        setField, setImage, clear, save,
        cancel: () => (eventId ? navigate(`/admin/events/${eventId}`) : backToList()),
        confirmArchive, openArchive: () => setConfirmArchive(true), closeArchive: () => setConfirmArchive(false), archive,
    };
}
