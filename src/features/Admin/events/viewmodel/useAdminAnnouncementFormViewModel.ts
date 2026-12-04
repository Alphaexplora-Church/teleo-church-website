// ─── Admin Announcements: New / Edit page (ViewModel) ───────────────────────
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { Announcement } from '../model/content.types';
import { AdminEventsService } from '../model/adminEvents.service';
import { announcementToForm, EMPTY_ANNOUNCEMENT_FORM, toContentForm, validateAnnouncementForm } from '../model/announcementForm.mapping';
import type { AnnouncementFormData, AnnouncementFormErrors } from '../model/announcementForm.mapping';
import { getApiErrorMessage } from '../../../../shared/models/api/axiosClient.api';
import { announcementsListPath } from './useAdminEventsViewModel';
import type { EventRouteState } from './useAdminEventFormViewModel';

export function useAdminAnnouncementFormViewModel(announcementId?: string) {
    const navigate = useNavigate();
    const location = useLocation();
    const passed = (location.state as { announcement?: Announcement } | null)?.announcement;
    const isEdit = Boolean(announcementId);

    const [announcement, setAnnouncement] = useState<Announcement | null>(passed && passed.id === announcementId ? passed : null);
    const [form, setForm] = useState<AnnouncementFormData>(announcement ? announcementToForm(announcement) : EMPTY_ANNOUNCEMENT_FORM);
    const [errors, setErrors] = useState<AnnouncementFormErrors>({});
    const [isLoading, setIsLoading] = useState(isEdit && !announcement);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [confirmArchive, setConfirmArchive] = useState(false);

    useEffect(() => {
        if (!announcementId || announcement) return;
        let cancelled = false;
        setIsLoading(true);
        AdminEventsService.fetchAnnouncementById(announcementId)
            .then(found => {
                if (cancelled) return;
                if (!found) { setLoadError('This announcement was not found in your church.'); return; }
                setAnnouncement(found);
                setForm(announcementToForm(found));
            })
            .catch(() => { if (!cancelled) setLoadError('Could not load the announcement. Make sure the backend is running.'); })
            .finally(() => { if (!cancelled) setIsLoading(false); });
        return () => { cancelled = true; };
    }, [announcementId, announcement]);

    // Release the preview's object URL when it changes or the page closes.
    useEffect(() => () => { if (imagePreview) URL.revokeObjectURL(imagePreview); }, [imagePreview]);

    const setField = <K extends keyof AnnouncementFormData>(key: K, value: AnnouncementFormData[K]) => {
        setForm(current => ({ ...current, [key]: value }));
        setErrors(current => (current[key] ? { ...current, [key]: undefined } : current));
    };

    const setImage = (file: File | null) => {
        setField('image', file);
        setImagePreview(file ? URL.createObjectURL(file) : null);
    };

    const backToList = (toast?: EventRouteState['toast']) => navigate(announcementsListPath, { state: toast ? { toast } : null });

    const save = async () => {
        if (isSaving) return;
        const problems = validateAnnouncementForm(form);
        setErrors(problems);
        if (Object.values(problems).some(Boolean)) return;
        setIsSaving(true);
        setSaveError(null);
        try {
            if (announcementId) await AdminEventsService.updateEvent(announcementId, toContentForm(form), 'announcement');
            else await AdminEventsService.createEvent(toContentForm(form), 'announcement');
            backToList({ msg: `“${form.title.trim()}” ${announcementId ? 'updated' : 'posted'}.`, type: 'success' });
        } catch (error) {
            setSaveError(getApiErrorMessage(error));
        } finally {
            setIsSaving(false);
        }
    };

    const archive = async () => {
        if (!announcementId) return;
        try {
            await AdminEventsService.archiveContent(announcementId);
            backToList({ msg: `“${form.title}” archived.`, type: 'success' });
        } catch (error) {
            setConfirmArchive(false);
            setSaveError(getApiErrorMessage(error));
        }
    };

    return {
        isEdit, form, errors, isLoading, loadError, isSaving, saveError,
        imagePreview, currentImageUrl: announcement?.media?.[0]?.url ?? null,
        isArchived: announcement?.status === 'archived' || announcement?.status === 'cancelled',
        setField, setImage, save,
        clear: () => {
            setForm(announcement ? announcementToForm(announcement) : EMPTY_ANNOUNCEMENT_FORM);
            setErrors({});
            setSaveError(null);
            setImage(null);
        },
        cancel: () => backToList(),
        confirmArchive, openArchive: () => setConfirmArchive(true), closeArchive: () => setConfirmArchive(false), archive,
    };
}
