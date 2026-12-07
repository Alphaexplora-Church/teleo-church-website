// ─── Admin Events: event detail + registrants (View, TLF-05) ────────────────
// Wireframe: the event on the left; on the right two stat cards, search,
// Export, and the registrants table (Name, Upload, Status, Church).
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Check, Clock, Download, FileImage, Hourglass, Loader2, MapPin, Pencil, Search, Users, Wallet, X, XCircle } from 'lucide-react';
import type { FormattedDate } from '../model/content.types';
import { canCancel, canReview, rosterGroupOf } from '../model/eventRoster.types';
import type { EventRegistration, RosterGroup } from '../model/eventRoster.types';
import { useAdminEventDetailViewModel } from '../viewmodel/useAdminEventDetailViewModel';
import type { RosterAction } from '../viewmodel/useAdminEventDetailViewModel';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1438232992991-995b7058bbb3?q=80&w=800&auto=format&fit=crop';

const GROUPS: Array<{ id: RosterGroup; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'awaiting_review', label: 'Awaiting review' },
    { id: 'rejected', label: 'Rejected' },
    { id: 'confirmed', label: 'Confirmed' },
    { id: 'cancelled', label: 'Cancelled' },
];

const peso = (amount?: number | string | null) => `₱${Number(amount ?? 0).toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

const formatDateTime = (value?: string | null) => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Manila' }).format(date);
};

export default function AdminEventDetailView() {
    const { eventId = '' } = useParams<{ eventId: string }>();
    const vm = useAdminEventDetailViewModel(eventId);

    if (vm.eventError && !vm.event) {
        return (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
                <p className="text-sm font-semibold text-red-500">{vm.eventError}</p>
                <button onClick={vm.back} className="mt-3 text-xs font-bold text-midnight-teal underline">Back to events</button>
            </div>
        );
    }

    return (
        <div className="w-full space-y-6">
            <button onClick={vm.back} className="flex items-center gap-1.5 text-xs font-bold text-midnight-teal/60 transition-colors hover:text-midnight-teal">
                <ArrowLeft size={14} /> Back to events
            </button>

            <div className="grid items-start gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
                <EventSummary vm={vm} />

                <section className="min-w-0 space-y-4" aria-label="Registrants">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <StatCard icon={<Users size={22} />} label="Registered" value={vm.stats.registered} suffix={vm.stats.capacity ? `/ ${vm.stats.capacity}` : undefined} />
                        <StatCard icon={<Hourglass size={22} />} label="Awaiting review" value={vm.stats.awaitingReview} accent />
                    </div>

                    <div className="space-y-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
                        <div className="flex flex-col gap-3 sm:flex-row">
                            <div className="relative flex-1">
                                <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-midnight-teal/45" />
                                <input value={vm.search} onChange={e => vm.setSearch(e.target.value)} placeholder="Search by name, email or phone…" aria-label="Search registrants" className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-11 pr-4 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-midnight-teal/30" />
                            </div>
                            <button onClick={() => void vm.exportRoster()} disabled={vm.isExporting || vm.roster.length === 0} className="flex items-center justify-center gap-2 rounded-xl border border-midnight-teal/20 bg-white px-4 py-2.5 text-sm font-bold text-midnight-teal transition-colors hover:bg-midnight-teal/5 disabled:cursor-not-allowed disabled:opacity-50">
                                {vm.isExporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} Export
                            </button>
                        </div>

                        <div role="tablist" aria-label="Review status" className="flex flex-wrap gap-1.5">
                            {GROUPS.map(g => (
                                <button key={g.id} role="tab" aria-selected={vm.group === g.id} onClick={() => vm.setGroup(g.id)} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${vm.group === g.id ? 'bg-midnight-teal text-soft-linen' : 'bg-gray-50 text-gray-500 hover:text-midnight-teal'}`}>
                                    {g.label}<span className={`rounded-full px-1.5 text-[10px] ${vm.group === g.id ? 'bg-white/20' : 'bg-gray-200/70'}`}>{vm.groupCounts[g.id]}</span>
                                </button>
                            ))}
                        </div>

                        <RosterTable vm={vm} />
                    </div>
                </section>
            </div>

            {vm.action && <ActionModal action={vm.action} isActing={vm.isActing} error={vm.actionError} onCancel={vm.closeAction} onConfirm={reason => void vm.confirmAction(reason)} />}
            {vm.receiptPreview?.receiptUrl && <ReceiptModal registration={vm.receiptPreview} onClose={vm.closeReceipt} />}
            {vm.toast && <div role="status" className={`fixed bottom-6 right-6 z-50 rounded-xl px-5 py-3 text-sm font-semibold shadow-xl ${vm.toast.type === 'success' ? 'bg-midnight-teal text-soft-linen' : 'bg-red-500 text-white'}`}>{vm.toast.msg}</div>}
        </div>
    );
}

type DetailVm = ReturnType<typeof useAdminEventDetailViewModel>;

function EventSummary({ vm }: { vm: DetailVm }) {
    const event = vm.event;
    if (!event) {
        return <div className="h-[520px] animate-pulse rounded-2xl border border-gray-100 bg-white" />;
    }
    const sameDay = event.start_date?.date === event.end_date?.date;
    const line = (a?: FormattedDate | null, b?: FormattedDate | null, key: 'date' | 'time' = 'date') =>
        a ? (b && (key === 'time' || !sameDay) ? `${a[key]} – ${b[key]}` : a[key]) : null;

    return (
        <article className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            <img src={event.media?.[0]?.url ?? FALLBACK_IMAGE} alt="" className="aspect-[16/10] w-full object-cover" onError={e => { e.currentTarget.src = FALLBACK_IMAGE; }} />
            <div className="space-y-4 p-5">
                <div className="flex flex-wrap gap-1.5">
                    <Badge tone={event.status === 'active' ? 'green' : event.status === 'completed' ? 'blue' : 'gray'}>{event.status || 'active'}</Badge>
                    <Badge tone={event.is_paid ? 'orange' : 'teal'}>{event.is_paid ? `Paid · ${peso(event.fee_amount)}` : 'Free'}</Badge>
                    {event.is_full && <Badge tone="red">Full</Badge>}
                </div>
                <h1 className="font-serif text-2xl leading-tight text-midnight-teal">{event.title}</h1>
                <ul className="space-y-2 text-sm text-gray-600">
                    {line(event.start_date, event.end_date) && <li className="flex items-center gap-2.5"><CalendarDays size={15} className="shrink-0 text-midnight-teal/50" />{line(event.start_date, event.end_date)}</li>}
                    {line(event.start_date, event.end_date, 'time') && <li className="flex items-center gap-2.5"><Clock size={15} className="shrink-0 text-midnight-teal/50" />{line(event.start_date, event.end_date, 'time')}</li>}
                    {event.location && <li className="flex items-center gap-2.5"><MapPin size={15} className="shrink-0 text-midnight-teal/50" />{event.location}</li>}
                    <li className="flex items-center gap-2.5"><Users size={15} className="shrink-0 text-midnight-teal/50" />{event.capacity_limit ? `${event.capacity_limit} slots` : 'No slot limit'}</li>
                </ul>
                {event.description && <p className="whitespace-pre-line text-sm leading-relaxed text-gray-500">{event.description}</p>}
                {event.is_paid && event.payment_instructions && (
                    <div className="rounded-xl bg-soft-linen/60 p-3 text-xs text-midnight-teal/80">
                        <p className="mb-1 flex items-center gap-1.5 font-bold uppercase tracking-widest"><Wallet size={12} /> Payment instructions</p>
                        <p className="whitespace-pre-line">{event.payment_instructions}</p>
                    </div>
                )}
                {event.status !== 'cancelled' && event.status !== 'archived' && (
                    <button onClick={vm.edit} className="flex w-full items-center justify-center gap-2 rounded-xl border border-midnight-teal/20 px-4 py-2.5 text-sm font-bold text-midnight-teal transition-colors hover:bg-midnight-teal/5">
                        <Pencil size={15} /> Edit event
                    </button>
                )}
            </div>
        </article>
    );
}

function RosterTable({ vm }: { vm: DetailVm }) {
    if (vm.rosterLoading) {
        return <div className="space-y-2">{Array.from({ length: 4 }, (_, i) => <div key={i} className="h-12 animate-pulse rounded-xl bg-gray-50" />)}</div>;
    }
    if (vm.rosterError) {
        return <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm font-semibold text-red-500">{vm.rosterError}<button onClick={vm.retryRoster} className="ml-2 text-xs font-bold text-midnight-teal underline">Retry</button></div>;
    }
    if (vm.visibleRoster.length === 0) {
        return <p className="rounded-xl bg-gray-50 p-8 text-center text-sm text-gray-400">{vm.roster.length === 0 ? 'No one has registered yet.' : 'No registrants match.'}</p>;
    }
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                    <tr className="border-b border-gray-100 text-[11px] font-bold uppercase tracking-widest text-gray-400">
                        <th className="px-3 py-2.5">Name</th>
                        <th className="px-3 py-2.5">Upload</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5">Church</th>
                        <th className="px-3 py-2.5 text-right"><span className="sr-only">Actions</span></th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                    {vm.visibleRoster.map(r => <RosterRow key={r.registrationId} registration={r} onAction={vm.openAction} onReceipt={() => vm.openReceipt(r)} />)}
                </tbody>
            </table>
        </div>
    );
}

function RosterRow({ registration: r, onAction, onReceipt }: { registration: EventRegistration; onAction: (action: RosterAction) => void; onReceipt: () => void }) {
    const name = r.username || r.email || 'Member';
    const registered = formatDateTime(r.registeredAt);
    return (
        <tr className="align-middle">
            <td className="px-3 py-3">
                <div className="flex items-center gap-3">
                    <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-midnight-teal/10 text-sm font-bold uppercase text-midnight-teal">{name.charAt(0)}</span>
                    <div className="min-w-0">
                        <p className="truncate font-semibold text-midnight-teal">{name}</p>
                        <p className="truncate text-xs text-gray-400">{[r.email !== name ? r.email : null, r.phone].filter(Boolean).join(' · ') || (registered ? `Registered ${registered}` : '')}</p>
                    </div>
                </div>
            </td>
            <td className="px-3 py-3">
                {r.receiptUrl ? (
                    <button onClick={onReceipt} className="group block h-11 w-11 overflow-hidden rounded-lg border border-gray-200" aria-label={`View ${name}'s receipt`}>
                        <img src={r.receiptUrl} alt="" className="h-full w-full object-cover transition-transform group-hover:scale-110" />
                    </button>
                ) : (
                    <span className="flex items-center gap-1.5 text-xs text-gray-400"><FileImage size={14} />{r.paymentMethod === 'pay_at_door' ? 'Pay at door' : r.paymentStatus === 'free' ? 'Not needed' : 'None'}</span>
                )}
            </td>
            <td className="px-3 py-3"><StatusPill registration={r} /></td>
            <td className="px-3 py-3 text-xs text-gray-500">{r.churchName ?? '—'}</td>
            <td className="px-3 py-3">
                <div className="flex justify-end gap-1">
                    {canReview(r) && <RowButton label="Approve" tone="green" onClick={() => onAction({ kind: 'approve', registration: r })}><Check size={15} /></RowButton>}
                    {canReview(r) && <RowButton label="Reject" tone="orange" onClick={() => onAction({ kind: 'reject', registration: r })}><X size={15} /></RowButton>}
                    {canCancel(r) && <RowButton label="Cancel registration" tone="red" onClick={() => onAction({ kind: 'cancel', registration: r })}><XCircle size={15} /></RowButton>}
                </div>
            </td>
        </tr>
    );
}

function StatusPill({ registration: r }: { registration: EventRegistration }) {
    const group = rosterGroupOf(r);
    const label = group === 'confirmed' ? 'Confirmed' : group === 'cancelled' ? 'Cancelled' : group === 'rejected' ? 'Rejected · resubmit' : r.paymentMethod === 'pay_at_door' ? 'Pay at door' : 'Awaiting review';
    const tone = group === 'confirmed' ? 'green' : group === 'cancelled' ? 'gray' : group === 'rejected' ? 'red' : 'orange';
    const payment = r.paymentStatus === 'paid' ? `Paid ${peso(r.amountPaid)}` : r.paymentStatus === 'free' ? 'Free' : 'Unpaid';
    return (
        <div className="space-y-1">
            <Badge tone={tone}>{label}</Badge>
            <p className="text-[11px] text-gray-400" title={r.adminNotes ?? undefined}>{payment}{group === 'rejected' && r.adminNotes ? ` · “${r.adminNotes}”` : ''}</p>
        </div>
    );
}

function ActionModal({ action, isActing, error, onCancel, onConfirm }: { action: RosterAction; isActing: boolean; error: string | null; onCancel: () => void; onConfirm: (reason?: string) => void }) {
    const [reason, setReason] = useState('');
    const name = action.registration.username || action.registration.email || 'this member';
    const copy = {
        approve: { title: 'Approve registration?', body: `${name}'s receipt will be accepted and their seat confirmed.`, cta: 'Approve', tone: 'bg-emerald-600 hover:bg-emerald-700' },
        reject: { title: 'Reject receipt?', body: `${name} will see your reason and can upload a new receipt. Their seat stays held.`, cta: 'Reject receipt', tone: 'bg-harvest-orange hover:bg-harvest-orange/90' },
        cancel: { title: 'Cancel registration?', body: `${name}'s registration will be cancelled and the seat freed for someone else.`, cta: 'Cancel registration', tone: 'bg-red-500 hover:bg-red-600' },
    }[action.kind];
    const needsReason = action.kind === 'reject';
    const reasonOk = reason.trim().length > 0;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-midnight-teal/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="roster-action-title">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
                <h2 id="roster-action-title" className="font-serif text-xl text-midnight-teal">{copy.title}</h2>
                <p className="mt-2 text-sm text-gray-500">{copy.body}</p>
                {needsReason && (
                    <div className="mt-4">
                        <label htmlFor="reject-reason" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-midnight-teal/75">Reason</label>
                        <textarea id="reject-reason" value={reason} onChange={e => setReason(e.target.value)} maxLength={500} rows={3} autoFocus placeholder="e.g. The amount on the receipt doesn't match the fee." className="w-full resize-none rounded-xl border border-midnight-teal/10 px-4 py-3 text-sm text-midnight-teal outline-none focus:border-harvest-orange/50 focus:ring-4 focus:ring-harvest-orange/10" />
                        <p className="mt-1 text-right text-[11px] text-gray-400">{reason.length}/500</p>
                    </div>
                )}
                {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">{error}</p>}
                <div className="mt-6 flex justify-end gap-2">
                    <button onClick={onCancel} disabled={isActing} className="rounded-xl px-4 py-2.5 text-sm font-bold text-midnight-teal/60 hover:bg-midnight-teal/5">Back</button>
                    <button onClick={() => onConfirm(needsReason ? reason.trim() : undefined)} disabled={isActing || (needsReason && !reasonOk)} className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition-colors disabled:opacity-50 ${copy.tone}`}>
                        {isActing && <Loader2 size={15} className="animate-spin" />}{copy.cta}
                    </button>
                </div>
            </div>
        </div>
    );
}

function ReceiptModal({ registration, onClose }: { registration: EventRegistration; onClose: () => void }) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Receipt" onClick={onClose}>
            <div className="relative max-h-[90vh] max-w-2xl" onClick={e => e.stopPropagation()}>
                <img src={registration.receiptUrl ?? ''} alt={`Receipt from ${registration.username || registration.email || 'member'}`} className="max-h-[85vh] rounded-xl object-contain shadow-2xl" />
                <p className="mt-2 text-center text-sm text-white/80">{registration.username || registration.email} · {peso(registration.amountPaid)} {registration.paymentStatus === 'paid' ? 'paid' : ''}</p>
                <button onClick={onClose} aria-label="Close" className="absolute -right-3 -top-3 grid h-9 w-9 place-items-center rounded-full bg-white text-midnight-teal shadow-lg"><X size={18} /></button>
            </div>
        </div>
    );
}

function StatCard({ icon, label, value, suffix, accent = false }: { icon: React.ReactNode; label: string; value: number; suffix?: string; accent?: boolean }) {
    return (
        <div className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${accent ? 'bg-harvest-orange/10 text-harvest-orange' : 'bg-midnight-teal/10 text-midnight-teal'}`}>{icon}</div>
            <div>
                <p className="mb-0.5 text-xs font-bold uppercase tracking-widest text-gray-400">{label}</p>
                <p className={`font-serif text-3xl leading-none ${accent ? 'text-harvest-orange' : 'text-midnight-teal'}`}>{value}{suffix && <span className="ml-1 text-base text-gray-400">{suffix}</span>}</p>
            </div>
        </div>
    );
}

const TONES = {
    green: 'bg-emerald-50 text-emerald-700',
    blue: 'bg-blue-50 text-blue-700',
    orange: 'bg-orange-50 text-orange-700',
    red: 'bg-red-50 text-red-600',
    teal: 'bg-midnight-teal/10 text-midnight-teal',
    gray: 'bg-gray-100 text-gray-600',
} as const;

function Badge({ tone, children }: { tone: keyof typeof TONES; children: React.ReactNode }) {
    return <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${TONES[tone]}`}>{children}</span>;
}

function RowButton({ label, tone, onClick, children }: { label: string; tone: 'green' | 'orange' | 'red'; onClick: () => void; children: React.ReactNode }) {
    const style = { green: 'text-emerald-600 hover:bg-emerald-50', orange: 'text-orange-600 hover:bg-orange-50', red: 'text-red-500 hover:bg-red-50' }[tone];
    return <button onClick={onClick} title={label} aria-label={label} className={`grid h-8 w-8 place-items-center rounded-lg transition-colors ${style}`}>{children}</button>;
}
