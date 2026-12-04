// Turning an event from the API into the form's values, and checking the form
// before it is sent (the same rules the backend enforces, so the admin sees
// the problem next to the field instead of as a failed request).
import type { ChurchEvent, FormattedDate } from './content.types';
import type { EventFormData } from './adminEvents.types';
import { EMPTY_FORM } from './adminEvents.types';

/** "Nov 28, 2026" → "2026-11-28" for <input type="date">. */
export const inputDate = (value?: Pick<FormattedDate, 'date'> | null) => {
    if (!value?.date) return '';
    const date = new Date(value.date);
    if (Number.isNaN(date.getTime())) return '';
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return local.toISOString().slice(0, 10);
};

/** "6:00 PM" → "18:00" for <input type="time">. */
export const inputTime = (value?: Pick<FormattedDate, 'time'> | null) => {
    if (!value?.time) return '';
    const match = value.time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (!match) return value.time.slice(0, 5);
    let hour = Number(match[1]);
    const period = match[3]?.toUpperCase();
    if (period === 'PM' && hour < 12) hour += 12;
    if (period === 'AM' && hour === 12) hour = 0;
    return `${String(hour).padStart(2, '0')}:${match[2]}`;
};

export const eventToForm = (event: ChurchEvent): EventFormData => ({
    ...EMPTY_FORM,
    title: event.title,
    description: event.description ?? '',
    location: event.location ?? '',
    start_date_date: inputDate(event.start_date),
    start_date_time: inputTime(event.start_date),
    end_date_date: inputDate(event.end_date),
    end_date_time: inputTime(event.end_date),
    is_paid: Boolean(event.is_paid),
    fee_amount: event.is_paid && event.fee_amount != null ? String(event.fee_amount) : '',
    payment_instructions: event.payment_instructions ?? '',
    capacity_limit: event.capacity_limit ? String(event.capacity_limit) : '',
});

export type EventFormErrors = Partial<Record<keyof EventFormData, string>>;

export function validateEventForm(form: EventFormData): EventFormErrors {
    const errors: EventFormErrors = {};
    if (!form.title.trim()) errors.title = 'Title is required.';
    if (!form.start_date_date) errors.start_date_date = 'Start date is required.';
    if (!form.end_date_date) errors.end_date_date = 'End date is required.';
    if (form.start_date_date && form.end_date_date) {
        const start = `${form.start_date_date}T${form.start_date_time || '00:00'}`;
        const end = `${form.end_date_date}T${form.end_date_time || '00:00'}`;
        if (start > end) errors.end_date_date = 'The event must end after it starts.';
    }
    if (form.capacity_limit) {
        const capacity = Number(form.capacity_limit);
        if (!Number.isInteger(capacity) || capacity < 1) errors.capacity_limit = 'Use a whole number of 1 or more, or leave it blank.';
    }
    if (form.is_paid) {
        if (!(Number(form.fee_amount) > 0)) errors.fee_amount = 'A paid event needs a fee above 0.';
        if (!form.payment_instructions?.trim()) errors.payment_instructions = 'Tell members how to pay (e.g. GCash name and number).';
    }
    return errors;
}
