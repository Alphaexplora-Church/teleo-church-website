// A row of GET /api/events/:eventId/registrations (TLB-09), as the backend's
// admin-roster.service.js formats it.

export type ReviewStatus =
    | 'confirmed'
    | 'cancelled'
    | 'awaiting_review'
    | 'rejected_awaiting_resubmission'
    | 'pending_payment'
    | 'pending'
    | string;

export interface EventRegistration {
    registrationId: string;
    eventId: string;
    eventTitle?: string | null;
    churchId?: number | string | null;
    /** Not returned yet: the roster view has no member church (wireframe "Church" column). */
    churchName?: string | null;
    userId: string;
    username?: string | null;
    email?: string | null;
    phone?: string | null;
    /** 'manual_receipt', 'pay_at_door' or null for a free event. */
    paymentMethod?: string | null;
    amountPaid: number;
    /** 'free', 'pending' or 'paid'. */
    paymentStatus?: string | null;
    /** Signed URL of the uploaded receipt, or null. */
    receiptUrl?: string | null;
    reviewedAt?: string | null;
    adminNotes?: string | null;
    /** 'confirmed', 'pending_payment' or 'cancelled'. */
    status: string;
    isAttended: boolean;
    registeredAt?: string | null;
    cancelledAt?: string | null;
    reviewStatus: ReviewStatus;
}

/** The roster's groups (TLF-05: "grouped by review status"). */
export type RosterGroup = 'all' | 'awaiting_review' | 'rejected' | 'confirmed' | 'cancelled';

export const rosterGroupOf = (registration: EventRegistration): Exclude<RosterGroup, 'all'> => {
    if (registration.reviewStatus === 'confirmed') return 'confirmed';
    if (registration.reviewStatus === 'cancelled') return 'cancelled';
    if (registration.reviewStatus === 'rejected_awaiting_resubmission') return 'rejected';
    return 'awaiting_review';
};

/** Only registrations still pending payment can be approved or rejected (backend rule). */
export const canReview = (registration: EventRegistration) => registration.status === 'pending_payment';
export const canCancel = (registration: EventRegistration) => registration.status !== 'cancelled';
