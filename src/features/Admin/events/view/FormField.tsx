// A labelled form field with its hint or error underneath. The error is
// linked to the input (aria-describedby) so screen readers announce it.
import { Children, cloneElement, isValidElement } from 'react';
import type { ReactElement } from 'react';

export const formLabelClass = 'mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-midnight-teal/75';
export const formInputClass = 'w-full rounded-xl border bg-white px-4 py-3 text-base text-midnight-teal shadow-sm outline-none transition-all placeholder:text-midnight-teal/30 focus:border-harvest-orange/50 focus:ring-4 focus:ring-harvest-orange/10 sm:text-sm';

interface FormFieldProps {
    label: string;
    htmlFor: string;
    error?: string;
    hint?: string;
    children: ReactElement<{ 'aria-describedby'?: string; 'aria-invalid'?: boolean }>;
}

export function FormField({ label, htmlFor, error, hint, children }: FormFieldProps) {
    const noteId = error || hint ? `${htmlFor}-note` : undefined;
    const control = Children.only(children);
    return (
        <div>
            <label htmlFor={htmlFor} className={formLabelClass}>{label}</label>
            {isValidElement(control) ? cloneElement(control, { 'aria-describedby': noteId, 'aria-invalid': Boolean(error) }) : control}
            {error
                ? <p id={noteId} className="mt-1 text-xs font-semibold text-red-500">{error}</p>
                : hint ? <p id={noteId} className="mt-1 text-xs text-gray-400">{hint}</p> : null}
        </div>
    );
}
