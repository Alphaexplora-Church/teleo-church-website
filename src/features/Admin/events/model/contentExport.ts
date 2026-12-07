import { isChurchEvent } from './content.types';
import type { ContentItem, FormattedDate } from './content.types';

// "Export" on the Events / Announcements page: the list the admin is looking
// at (after search, filter and sort) as a CSV file. The per-event roster
// export is a separate backend endpoint (TLB-14).

const cell = (value: unknown) => {
    const text = value === null || value === undefined ? '' : String(value);
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const when = (value?: FormattedDate | null) => (value ? `${value.date} ${value.time}`.trim() : '');

export function buildContentCsv(items: ContentItem[], type: 'event' | 'announcement'): string {
    const header = type === 'event'
        ? ['Title', 'Status', 'Start', 'End', 'Location', 'Capacity', 'Paid', 'Fee', 'Description']
        : ['Title', 'Status', 'Created', 'Content'];
    const rows = items.map(item => {
        if (isChurchEvent(item)) {
            return [
                item.title,
                item.status ?? 'active',
                when(item.start_date),
                when(item.end_date),
                item.location,
                item.capacity_limit ?? 'Unlimited',
                item.is_paid ? 'Yes' : 'No',
                item.is_paid ? `${item.currency ?? ''} ${item.fee_amount ?? ''}`.trim() : '',
                item.description,
            ];
        }
        return [item.title, item.status ?? 'active', item.created_at, item.content];
    });
    return [header, ...rows].map(row => row.map(cell).join(',')).join('\r\n');
}

export function downloadCsv(filename: string, csv: string) {
    // BOM so Excel opens accented names correctly.
    downloadBlob(filename, new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' }));
}

export function downloadBlob(filename: string, blob: Blob) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    // Let the browser start the download before the URL is released.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
