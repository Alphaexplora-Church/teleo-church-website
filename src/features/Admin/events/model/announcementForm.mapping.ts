// The New / Edit Announcement form: an announcement has only a title, its
// content and an image (events_announcements schema).
import type { Announcement } from './content.types';
import type { EventFormData } from './adminEvents.types';
import { EMPTY_FORM } from './adminEvents.types';

export interface AnnouncementFormData {
    title: string;
    content: string;
    image: File | null;
}

export const EMPTY_ANNOUNCEMENT_FORM: AnnouncementFormData = { title: '', content: '', image: null };

export const announcementToForm = (announcement: Announcement): AnnouncementFormData => ({
    title: announcement.title,
    content: announcement.content ?? '',
    image: null,
});

/** The service sends an announcement's content from the shared form's description field. */
export const toContentForm = (form: AnnouncementFormData): EventFormData => ({
    ...EMPTY_FORM,
    title: form.title.trim(),
    description: form.content.trim(),
    image: form.image,
});

export type AnnouncementFormErrors = Partial<Record<keyof AnnouncementFormData, string>>;

/** Same rules as the backend: both are required on create, and can't be blanked on edit. */
export function validateAnnouncementForm(form: AnnouncementFormData): AnnouncementFormErrors {
    const errors: AnnouncementFormErrors = {};
    if (!form.title.trim()) errors.title = 'Title is required.';
    else if (form.title.trim().length > 255) errors.title = 'Keep the title under 255 characters.';
    if (!form.content.trim()) errors.content = 'Write what members should know.';
    return errors;
}
