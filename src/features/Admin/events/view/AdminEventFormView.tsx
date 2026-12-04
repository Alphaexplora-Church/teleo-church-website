// ─── Admin Events: New / Edit Event page (View) ─────────────────────────────
// Wireframe "New Event": details on the left, the image on the right, and
// Free / Paid with the actions along the bottom.
import { useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Archive, ImagePlus, Loader2, RotateCcw, Users, Wallet, X } from 'lucide-react';
import type { EventFormData } from '../model/adminEvents.types';
import { useAdminEventFormViewModel } from '../viewmodel/useAdminEventFormViewModel';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { FormField, formInputClass as fieldClass, formLabelClass as labelClass } from './FormField';

export default function AdminEventFormView() {
    const { eventId } = useParams<{ eventId: string }>();
    const vm = useAdminEventFormViewModel(eventId);
    const fileInput = useRef<HTMLInputElement>(null);
    const { form, errors } = vm;

    if (vm.isLoading) {
        return <div className="flex h-64 items-center justify-center text-midnight-teal/50"><Loader2 className="animate-spin" /></div>;
    }
    if (vm.loadError) {
        return (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
                <p className="text-sm font-semibold text-red-500">{vm.loadError}</p>
                <Link to="/admin/events" className="mt-3 inline-block text-xs font-bold text-midnight-teal underline">Back to events</Link>
            </div>
        );
    }

    const field = (name: keyof EventFormData) => ({
        id: `event-${name}`,
        value: (form[name] as string | undefined) ?? '',
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => vm.setField(name, e.target.value),
        className: `${fieldClass} ${errors[name] ? 'border-red-300' : 'border-midnight-teal/10'}`,
    });
    const shownImage = vm.imagePreview ?? (vm.isEdit ? vm.currentImageUrl : null);

    return (
        <div className="w-full space-y-6">
            <header>
                <button onClick={vm.cancel} className="mb-2 flex items-center gap-1.5 text-xs font-bold text-midnight-teal/60 transition-colors hover:text-midnight-teal">
                    <ArrowLeft size={14} /> {vm.isEdit ? 'Back to event' : 'Back to events'}
                </button>
                <h1 className="font-serif text-2xl text-midnight-teal">{vm.isEdit ? 'Edit Event' : 'New Event'}</h1>
                <p className="mt-0.5 text-sm text-gray-400">{vm.isEdit ? 'Changes show on the member app right away.' : 'Members see the event on their feed once it is created.'}</p>
            </header>

            <form
                onSubmit={e => { e.preventDefault(); void vm.save(); }}
                className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
                noValidate
            >
                <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_360px]">
                    {/* Left: the event details */}
                    <div className="space-y-4">
                        <FormField label="Title" error={errors.title} htmlFor="event-title">
                            <input {...field('title')} placeholder="e.g. Youth Night: Ignite" maxLength={255} />
                        </FormField>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <FormField label="Start Date" error={errors.start_date_date} htmlFor="event-start_date_date">
                                <input type="date" {...field('start_date_date')} />
                            </FormField>
                            <FormField label="Start Time" htmlFor="event-start_date_time">
                                <input type="time" {...field('start_date_time')} />
                            </FormField>
                            <FormField label="End Date" error={errors.end_date_date} htmlFor="event-end_date_date" hint="For a multi-day event, the last day.">
                                <input type="date" {...field('end_date_date')} min={form.start_date_date || undefined} />
                            </FormField>
                            <FormField label="End Time" htmlFor="event-end_date_time" hint="The event is completed after this.">
                                <input type="time" {...field('end_date_time')} />
                            </FormField>
                        </div>
                        <FormField label="Location" htmlFor="event-location">
                            <input {...field('location')} placeholder="e.g. Main Sanctuary" maxLength={255} />
                        </FormField>
                        <FormField label="Description" htmlFor="event-description">
                            <textarea {...field('description')} rows={7} placeholder="What the event is about, who it is for, what to bring…" className={`${field('description').className} resize-y`} />
                        </FormField>
                    </div>

                    {/* Right: image, then registration settings */}
                    <div className="space-y-4">
                        <div>
                            <span className={labelClass}>Event Image</span>
                            <div className="relative overflow-hidden rounded-2xl border-2 border-dashed border-midnight-teal/15 bg-soft-linen/40">
                                {shownImage ? (
                                    <img src={shownImage} alt="Event image preview" className="aspect-[16/10] w-full object-cover" />
                                ) : (
                                    <button type="button" onClick={() => fileInput.current?.click()} disabled={vm.isEdit} className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 text-midnight-teal/50 transition-colors enabled:hover:bg-soft-linen enabled:hover:text-midnight-teal disabled:cursor-not-allowed">
                                        <ImagePlus size={28} />
                                        <span className="text-sm font-bold">{vm.isEdit ? 'No image' : 'Upload an image'}</span>
                                        {!vm.isEdit && <span className="text-xs">JPG, PNG, WEBP or GIF, up to 5 MB</span>}
                                    </button>
                                )}
                                {vm.imagePreview && (
                                    <button type="button" onClick={() => { vm.setImage(null); if (fileInput.current) fileInput.current.value = ''; }} aria-label="Remove image" className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-midnight-teal shadow hover:bg-white"><X size={16} /></button>
                                )}
                            </div>
                            <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={e => vm.setImage(e.target.files?.[0] ?? null)} />
                            {!vm.isEdit && shownImage && <button type="button" onClick={() => fileInput.current?.click()} className="mt-2 text-xs font-bold text-midnight-teal underline">Change image</button>}
                            {vm.isEdit && <p className="mt-1.5 text-xs text-gray-400">The image can't be changed after the event is created yet (the backend's edit endpoint takes no file).</p>}
                        </div>

                        <div className="space-y-4 rounded-2xl border border-gray-100 bg-soft-linen/30 p-4">
                            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-midnight-teal/70"><Users size={14} /> Registration</p>
                            <FormField label="Slots" error={errors.capacity_limit} htmlFor="event-capacity_limit" hint="Leave blank for no limit.">
                                <input type="number" min={1} step={1} inputMode="numeric" {...field('capacity_limit')} placeholder="No limit" />
                            </FormField>
                            {form.is_paid ? (
                                <>
                                    <FormField label="Fee (PHP)" error={errors.fee_amount} htmlFor="event-fee_amount">
                                        <input type="number" min={0} step="0.01" inputMode="decimal" {...field('fee_amount')} placeholder="e.g. 500" />
                                    </FormField>
                                    <FormField label="Payment Instructions" error={errors.payment_instructions} htmlFor="event-payment_instructions" hint="Members upload their receipt when they register.">
                                        <textarea {...field('payment_instructions')} rows={3} placeholder="e.g. GCash 0917 123 4567 (Juan Dela Cruz)" className={`${field('payment_instructions').className} resize-y`} />
                                    </FormField>
                                </>
                            ) : (
                                <p className="flex items-start gap-2 text-xs text-gray-500"><Wallet size={14} className="mt-0.5 shrink-0" /> Free event: members join with one tap, no receipt needed. Switch to Paid below to set a fee.</p>
                            )}
                        </div>
                    </div>
                </div>

                {vm.saveError && <p role="alert" className="mx-5 mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 sm:mx-6">{vm.saveError}</p>}

                {/* Bottom bar: Free / Paid, then the actions */}
                <div className="flex flex-col gap-3 border-t border-gray-100 bg-gray-50/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <div role="radiogroup" aria-label="Event fee" className="flex w-fit gap-1 rounded-xl border border-gray-200 bg-white p-1">
                        {([false, true] as const).map(paid => (
                            <button key={String(paid)} type="button" role="radio" aria-checked={Boolean(form.is_paid) === paid} onClick={() => vm.setField('is_paid', paid)} className={`rounded-lg px-5 py-1.5 text-sm font-bold transition-all ${Boolean(form.is_paid) === paid ? 'bg-midnight-teal text-soft-linen shadow' : 'text-gray-400 hover:text-midnight-teal'}`}>
                                {paid ? 'Paid' : 'Free'}
                            </button>
                        ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <button type="button" onClick={vm.clear} className="flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold text-midnight-teal/60 transition-colors hover:bg-midnight-teal/5 hover:text-midnight-teal">
                            <RotateCcw size={15} /> {vm.isEdit ? 'Undo changes' : 'Clear'}
                        </button>
                        {vm.isEdit && (
                            <button type="button" onClick={vm.openArchive} className="flex items-center gap-1.5 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-bold text-red-500 transition-colors hover:bg-red-50">
                                <Archive size={15} /> Archive
                            </button>
                        )}
                        <button type="submit" disabled={vm.isSaving} className="flex items-center gap-2 rounded-xl bg-midnight-teal px-5 py-2.5 text-sm font-bold text-soft-linen shadow transition-colors hover:bg-midnight-teal/90 disabled:opacity-60">
                            {vm.isSaving && <Loader2 size={15} className="animate-spin" />}
                            {vm.isEdit ? 'Save changes' : 'Create event'}
                        </button>
                    </div>
                </div>
            </form>

            <ConfirmDeleteModal open={vm.confirmArchive} contentTitle={form.title} onCancel={vm.closeArchive} onConfirm={vm.archive} />
        </div>
    );
}
