// ─── Admin Announcements: New / Edit page (View) ────────────────────────────
// Same layout as the New Event page (details left, image right, actions
// along the bottom) without the event-only parts: no dates, location,
// fee or slots, because an announcement is just a post.
import { useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Archive, ImagePlus, Loader2, RotateCcw, X } from 'lucide-react';
import { useAdminAnnouncementFormViewModel } from '../viewmodel/useAdminAnnouncementFormViewModel';
import { announcementsListPath } from '../viewmodel/useAdminEventsViewModel';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { FormField, formInputClass, formLabelClass } from './FormField';

const CONTENT_SOFT_LIMIT = 2000;

export default function AdminAnnouncementFormView() {
    const { announcementId } = useParams<{ announcementId: string }>();
    const vm = useAdminAnnouncementFormViewModel(announcementId);
    const fileInput = useRef<HTMLInputElement>(null);
    const { form, errors } = vm;

    if (vm.isLoading) {
        return <div className="flex h-64 items-center justify-center text-midnight-teal/50"><Loader2 className="animate-spin" aria-label="Loading announcement" /></div>;
    }
    if (vm.loadError) {
        return (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
                <p className="text-sm font-semibold text-red-500">{vm.loadError}</p>
                <Link to={announcementsListPath} className="mt-3 inline-block text-xs font-bold text-midnight-teal underline">Back to announcements</Link>
            </div>
        );
    }

    const inputClass = (hasError: boolean) => `${formInputClass} ${hasError ? 'border-red-300' : 'border-midnight-teal/10'}`;
    const shownImage = vm.imagePreview ?? (vm.isEdit ? vm.currentImageUrl : null);
    const clearImage = () => { vm.setImage(null); if (fileInput.current) fileInput.current.value = ''; };

    return (
        <div className="w-full space-y-6">
            <header>
                <button onClick={vm.cancel} className="mb-2 flex items-center gap-1.5 text-xs font-bold text-midnight-teal/60 transition-colors hover:text-midnight-teal">
                    <ArrowLeft size={14} aria-hidden="true" /> Back to announcements
                </button>
                <h1 className="font-serif text-2xl text-midnight-teal">{vm.isEdit ? 'Edit Announcement' : 'New Announcement'}</h1>
                <p className="mt-0.5 text-sm text-gray-400">{vm.isEdit ? 'Changes show on the member app right away.' : 'Members see it on their feed once it is posted.'}</p>
            </header>

            <form onSubmit={e => { e.preventDefault(); void vm.save(); }} className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm" noValidate>
                <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_360px]">
                    {/* Left: title and what to say */}
                    <div className="space-y-4">
                        <FormField label="Title" htmlFor="announcement-title" error={errors.title}>
                            <input id="announcement-title" value={form.title} onChange={e => vm.setField('title', e.target.value)} placeholder="e.g. Office closed on November 30" maxLength={255} className={inputClass(Boolean(errors.title))} />
                        </FormField>
                        <FormField label="Content" htmlFor="announcement-content" error={errors.content} hint={`${form.content.length.toLocaleString()} characters${form.content.length > CONTENT_SOFT_LIMIT ? ' · long posts get cut off on the feed; members tap to read more' : ''}`}>
                            <textarea id="announcement-content" value={form.content} onChange={e => vm.setField('content', e.target.value)} rows={12} placeholder="What members should know…" className={`${inputClass(Boolean(errors.content))} resize-y`} />
                        </FormField>
                    </div>

                    {/* Right: the image */}
                    <div>
                        <span className={formLabelClass}>Image <span className="font-normal normal-case tracking-normal text-gray-400">(optional)</span></span>
                        <div className="relative overflow-hidden rounded-2xl border-2 border-dashed border-midnight-teal/15 bg-soft-linen/40">
                            {shownImage ? (
                                <img src={shownImage} alt="Announcement image preview" className="aspect-[16/10] w-full object-cover" />
                            ) : (
                                <button type="button" onClick={() => fileInput.current?.click()} disabled={vm.isEdit} className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 text-midnight-teal/50 transition-colors enabled:hover:bg-soft-linen enabled:hover:text-midnight-teal disabled:cursor-not-allowed">
                                    <ImagePlus size={28} aria-hidden="true" />
                                    <span className="text-sm font-bold">{vm.isEdit ? 'No image' : 'Upload an image'}</span>
                                    {!vm.isEdit && <span className="text-xs">JPG, PNG, WEBP or GIF, up to 5 MB</span>}
                                </button>
                            )}
                            {vm.imagePreview && (
                                <button type="button" onClick={clearImage} aria-label="Remove image" className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full bg-white/90 text-midnight-teal shadow hover:bg-white"><X size={16} aria-hidden="true" /></button>
                            )}
                        </div>
                        <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" aria-label="Announcement image" onChange={e => vm.setImage(e.target.files?.[0] ?? null)} />
                        {!vm.isEdit && shownImage && <button type="button" onClick={() => fileInput.current?.click()} className="mt-2 text-xs font-bold text-midnight-teal underline">Change image</button>}
                        {vm.isEdit && <p className="mt-1.5 text-xs text-gray-400">The image can't be changed after posting yet (the backend's edit endpoint takes no file).</p>}
                    </div>
                </div>

                {vm.saveError && <p role="alert" className="mx-5 mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 sm:mx-6">{vm.saveError}</p>}

                {/* Bottom bar: no Free / Paid here, an announcement has no fee */}
                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-gray-100 bg-gray-50/60 px-5 py-4 sm:px-6">
                    <button type="button" onClick={vm.clear} className="flex min-h-11 items-center gap-1.5 rounded-xl px-4 text-sm font-bold text-midnight-teal/60 transition-colors hover:bg-midnight-teal/5 hover:text-midnight-teal">
                        <RotateCcw size={15} aria-hidden="true" /> {vm.isEdit ? 'Undo changes' : 'Clear'}
                    </button>
                    {vm.isEdit && !vm.isArchived && (
                        <button type="button" onClick={vm.openArchive} className="flex min-h-11 items-center gap-1.5 rounded-xl border border-red-200 px-4 text-sm font-bold text-red-500 transition-colors hover:bg-red-50">
                            <Archive size={15} aria-hidden="true" /> Archive
                        </button>
                    )}
                    <button type="submit" disabled={vm.isSaving} aria-busy={vm.isSaving} className="flex min-h-11 min-w-36 items-center justify-center gap-2 rounded-xl bg-midnight-teal px-5 text-sm font-bold text-soft-linen shadow transition-colors hover:bg-midnight-teal/90 disabled:opacity-60">
                        {vm.isSaving && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
                        {vm.isSaving ? 'Saving…' : vm.isEdit ? 'Save changes' : 'Post announcement'}
                    </button>
                </div>
            </form>

            <ConfirmDeleteModal open={vm.confirmArchive} contentTitle={form.title} onCancel={vm.closeArchive} onConfirm={vm.archive} />
        </div>
    );
}
