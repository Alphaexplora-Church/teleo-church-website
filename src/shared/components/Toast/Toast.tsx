export type ToastType = 'success' | 'error';

export interface ToastMessage {
    msg: string;
    type: ToastType;
}

interface ToastProps {
    toast?: ToastMessage | null;
}

const TYPE_STYLE = {
    success: 'bg-midnight-teal text-soft-linen',
    error: 'bg-red-500 text-white',
} satisfies Record<ToastType, string>;

/**
 * Feedback toast, fixed to the bottom-right corner.
 *
 * z-70 keeps it above every modal (modals use z-50, AddPartsModal z-60), so an
 * error raised while a modal is open is never hidden behind it.
 */
export function Toast({ toast }: ToastProps) {
    return (
        // The live region stays mounted so screen readers announce each new message.
        <div aria-live="polite">
            {toast && (
                <div role="status" className={`fixed bottom-6 right-6 z-70 rounded-xl px-5 py-3 text-sm font-semibold shadow-xl ${TYPE_STYLE[toast.type]}`}>
                    {toast.msg}
                </div>
            )}
        </div>
    );
}
