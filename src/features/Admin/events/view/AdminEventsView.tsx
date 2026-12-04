import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Archive, CalendarCheck, CalendarClock, CalendarDays, Clock, Download, Eye, Layers, MapPin, Megaphone, MoreVertical, Pencil, Plus, Search, SearchX, Send, Users } from 'lucide-react';
import type { Announcement, ChurchEvent, FormattedDate } from '../model/content.types';
import { useAdminEventsViewModel } from '../viewmodel/useAdminEventsViewModel';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { ContentPreviewModal } from './ContentPreviewModal';

// Same order as the view model's stats.
const EVENT_STAT_ICONS = [CalendarClock, CalendarDays, CalendarCheck];
const ANNOUNCEMENT_STAT_ICONS = [Megaphone, Send, Layers];

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1438232992991-995b7058bbb3?q=80&w=400&auto=format&fit=crop';
const GRID_CLASS = 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

const formatTimestamp = (value?: string | null) => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' }).format(date);
};

const isClosed = (status?: string | null) => status === 'archived' || status === 'cancelled';

export default function AdminEventsView() {
    const vm = useAdminEventsViewModel();
    const isEvent = vm.activeTab === 'event';
    const label = isEvent ? 'event' : 'announcement';
    const visibleCount = isEvent ? vm.filteredEvents.length : vm.filteredAnnouncements.length;
    const totalCount = isEvent ? vm.events.length : vm.announcements.length;
    const isFiltered = vm.search.trim() !== '' || vm.statusFilter !== 'all';
    const addNew = isEvent ? vm.goToNewEvent : vm.goToNewAnnouncement;

    return (
        <div className="w-full space-y-6">
            <header>
                <h1 className="font-serif text-2xl text-midnight-teal">{isEvent ? 'Events' : 'Announcements'}</h1>
                <p className="mt-0.5 text-sm text-gray-400">{isEvent ? 'Manage all church events and programs.' : 'Manage church-wide announcements and news.'}</p>
            </header>

            <div className="flex w-fit gap-1 rounded-xl border border-gray-200 bg-white p-1 shadow-sm" role="tablist" aria-label="Content type">
                <TabButton active={isEvent} count={vm.events.length} icon={<CalendarDays size={16} aria-hidden="true" />} onClick={() => vm.setActiveTab('event')}>Events</TabButton>
                <TabButton active={!isEvent} count={vm.announcements.length} icon={<Megaphone size={16} aria-hidden="true" />} onClick={() => vm.setActiveTab('announcement')}>Announcements</TabButton>
            </div>

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3" aria-label="Content overview">
                {vm.stats.map((stat, index) => {
                    // Wireframe stat card: icon, title, count.
                    const Icon = (isEvent ? EVENT_STAT_ICONS : ANNOUNCEMENT_STAT_ICONS)[index] ?? CalendarDays;
                    return (
                        <div key={stat.label} className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                            <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${stat.accent ? 'bg-harvest-orange/10 text-harvest-orange' : 'bg-midnight-teal/10 text-midnight-teal'}`}><Icon size={22} aria-hidden="true" /></div>
                            <div className="min-w-0">
                                <p className="mb-0.5 text-xs font-bold uppercase tracking-widest text-gray-400">{stat.label}</p>
                                <p className={`font-serif text-3xl leading-none ${stat.accent ? 'text-harvest-orange' : 'text-midnight-teal'}`}>{stat.value}</p>
                            </div>
                        </div>
                    );
                })}
            </section>

            <section className="grid gap-3 rounded-2xl border border-white/70 bg-white/75 p-3 shadow-sm backdrop-blur-md lg:grid-cols-[minmax(260px,1fr)_auto_auto_auto_auto]" aria-label="Content filters">
                <div className="relative">
                    <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-midnight-teal/45" />
                    <input type="search" aria-label={`Search ${label}s`} value={vm.search} onChange={event => vm.setSearch(event.target.value)} placeholder={isEvent ? 'Search by title, location or description…' : 'Search by title or content…'} className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-4 text-base shadow-sm focus:outline-none focus:ring-2 focus:ring-midnight-teal/30 sm:text-sm" />
                </div>
                <FilterSelect label="Status" value={vm.statusFilter} onChange={value => vm.setStatusFilter(value as typeof vm.statusFilter)}>
                    <option value="all">All statuses</option>
                    <option value="active">Active</option>
                    {isEvent ? <option value="completed">Completed</option> : <option value="archived">Archived</option>}
                </FilterSelect>
                <FilterSelect label="Sort" value={vm.sort} onChange={value => vm.setSort(value as typeof vm.sort)}>
                    {isEvent && <option value="date-asc">Event date: soonest</option>}
                    {isEvent && <option value="date-desc">Event date: latest</option>}
                    <option value="newest">Recently created</option>
                    <option value="title">Title A–Z</option>
                </FilterSelect>
                <button onClick={vm.exportList} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-midnight-teal/20 bg-white px-4 text-sm font-bold text-midnight-teal transition-colors hover:bg-midnight-teal/5">
                    <Download size={16} aria-hidden="true" /> Export
                </button>
                <button onClick={addNew} className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-midnight-teal px-5 text-sm font-bold text-soft-linen shadow transition-colors hover:bg-midnight-teal/90">
                    <Plus size={16} aria-hidden="true" /> Add new {label}
                </button>
            </section>

            {vm.isLoading ? (
                <div className={GRID_CLASS} aria-busy="true" aria-label={`Loading ${label}s`}>
                    {Array.from({ length: 4 }, (_, index) => <div key={index} className="h-80 animate-pulse rounded-2xl border border-gray-100 bg-white" />)}
                </div>
            ) : vm.error ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center"><p className="text-sm font-semibold text-red-500">{vm.error}</p><button onClick={vm.retry} className="mt-3 min-h-11 px-4 text-xs font-bold text-midnight-teal underline">Retry</button></div>
            ) : visibleCount === 0 ? (
                totalCount > 0 && isFiltered
                    ? <NoResults label={label} onClear={() => { vm.setSearch(''); vm.setStatusFilter('all'); }} />
                    : <EmptyState label={label} onAdd={addNew} />
            ) : isEvent ? (
                // Wireframe: events as a card grid (4 across on wide screens).
                <div className={GRID_CLASS}>
                    {vm.filteredEvents.map(event => <EventGridCard key={event.id} event={event} onOpen={() => vm.goToEvent(event)} onPreview={() => vm.openPreviewModal(event)} onEdit={() => vm.goToEditEvent(event)} onArchive={() => vm.openDeleteModal(event)} />)}
                </div>
            ) : (
                // Same grid; an announcement is just a post, so no dates, fee, slots or registrants.
                <div className={GRID_CLASS}>
                    {vm.filteredAnnouncements.map(announcement => <AnnouncementGridCard key={announcement.id} announcement={announcement} onPreview={() => vm.openPreviewModal(announcement)} onEdit={() => vm.goToEditAnnouncement(announcement)} onArchive={() => vm.openDeleteModal(announcement)} />)}
                </div>
            )}

            {!vm.isLoading && !vm.error && (visibleCount > 0 || vm.page > 1) && (
                <nav aria-label="Pages" className="mt-6 flex items-center justify-between rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
                    <PageButton disabled={vm.page === 1} onClick={vm.prevPage}>Previous</PageButton>
                    <span className="text-sm font-bold text-gray-500">Page {vm.page}</span>
                    <PageButton disabled={!vm.hasMore} onClick={vm.nextPage}>Next</PageButton>
                </nav>
            )}

            <div aria-live="polite">
                {vm.toast && <div role="status" className={`fixed bottom-6 right-6 z-50 rounded-xl px-5 py-3 text-sm font-semibold shadow-xl ${vm.toast.type === 'success' ? 'bg-midnight-teal text-soft-linen' : 'bg-red-500 text-white'}`}>{vm.toast.msg}</div>}
            </div>
            <ContentPreviewModal item={vm.previewTarget} type={vm.activeTab} onClose={vm.closePreviewModal} />
            <ConfirmDeleteModal open={Boolean(vm.deleteTarget)} contentTitle={vm.deleteTarget?.title ?? ''} onCancel={vm.closeDeleteModal} onConfirm={vm.handleDelete} />
        </div>
    );
}

function TabButton({ active, count, icon, children, onClick }: { active: boolean; count: number; icon: ReactNode; children: ReactNode; onClick: () => void }) {
    return <button role="tab" aria-selected={active} onClick={onClick} className={`flex min-h-11 items-center gap-2 rounded-lg px-5 text-sm font-bold transition-all ${active ? 'bg-midnight-teal text-soft-linen shadow' : 'text-gray-400 hover:text-midnight-teal'}`}>{icon}{children}<span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? 'bg-white/20' : 'bg-gray-100 text-gray-500'}`}>{count}</span></button>;
}

function FilterSelect({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: ReactNode }) {
    return <label className="sr-only-label"><span className="sr-only">{label}</span><select aria-label={label} value={value} onChange={event => onChange(event.target.value)} className="h-full min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold text-midnight-teal outline-none focus:ring-2 focus:ring-midnight-teal/30">{children}</select></label>;
}

const formatSchedule = (start?: FormattedDate | null, end?: FormattedDate | null) => {
    if (!start) return { dates: null, times: null };
    const endDate = end && end.date !== start.date ? end.date : null;
    return {
        dates: endDate ? `${start.date} – ${endDate}` : start.date,
        times: end ? `${start.time} – ${end.time}` : start.time,
    };
};

function EventGridCard({ event, onOpen, onPreview, onEdit, onArchive }: { event: ChurchEvent; onOpen: () => void; onPreview: () => void; onEdit: () => void; onArchive: () => void }) {
    const closed = isClosed(event.status);
    const { dates, times } = formatSchedule(event.start_date, event.end_date);
    const capacity = event.capacity_limit ? `${event.capacity_limit} slots${event.is_full ? ' · Full' : ''}` : 'Open to all';
    const published = formatTimestamp(event.created_at);

    return (
        <article className="group flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-shadow hover:shadow-md">
            <div className="relative h-36 bg-gray-100">
                <button onClick={onOpen} className="block h-full w-full" aria-label={`Open ${event.title}`}>
                    <img src={event.media?.[0]?.url ?? FALLBACK_IMAGE} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" onError={e => { e.currentTarget.src = FALLBACK_IMAGE; }} />
                </button>
                <div className="pointer-events-none absolute left-3 top-3 flex gap-1.5">
                    <StatusBadge status={event.status} />
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest shadow-sm ${event.is_paid ? 'bg-harvest-orange text-white' : 'bg-white/90 text-midnight-teal'}`}>{event.is_paid ? 'Paid' : 'Free'}</span>
                </div>
                <CardMenu label={`Actions for ${event.title}`}>
                    {close => (<>
                        <MenuItem icon={<Users size={14} />} onClick={close(onOpen)}>Registrants</MenuItem>
                        <MenuItem icon={<Eye size={14} />} onClick={close(onPreview)}>Preview</MenuItem>
                        {!closed && <MenuItem icon={<Pencil size={14} />} onClick={close(onEdit)}>Edit</MenuItem>}
                        {!closed && <MenuItem icon={<Archive size={14} />} onClick={close(onArchive)} danger>Archive</MenuItem>}
                    </>)}
                </CardMenu>
            </div>
            <div className="flex flex-1 flex-col gap-2 p-4">
                <h3 className="line-clamp-1 font-serif text-base font-semibold text-midnight-teal" title={event.title}><button onClick={onOpen} className="text-left hover:underline">{event.title}</button></h3>
                <ul className="space-y-1 text-xs text-gray-500">
                    {dates && <li className="flex items-center gap-2"><CalendarDays size={13} aria-hidden="true" className="shrink-0 text-midnight-teal/50" />{dates}</li>}
                    {times && <li className="flex items-center gap-2"><Clock size={13} aria-hidden="true" className="shrink-0 text-midnight-teal/50" />{times}</li>}
                    {event.location && <li className="flex min-w-0 items-center gap-2"><MapPin size={13} aria-hidden="true" className="shrink-0 text-midnight-teal/50" /><span className="truncate">{event.location}</span></li>}
                    <li className="flex items-center gap-2"><Users size={13} aria-hidden="true" className="shrink-0 text-midnight-teal/50" />{capacity}</li>
                </ul>
                {event.description && <p className="line-clamp-2 text-xs text-gray-400 [overflow-wrap:anywhere]">{event.description}</p>}
                {published && <p className="mt-auto border-t border-gray-50 pt-2 text-[11px] text-gray-400">Published {published}</p>}
            </div>
        </article>
    );
}

function AnnouncementGridCard({ announcement, onPreview, onEdit, onArchive }: { announcement: Announcement; onPreview: () => void; onEdit: () => void; onArchive: () => void }) {
    const closed = isClosed(announcement.status);
    const published = formatTimestamp(announcement.created_at);
    const image = announcement.media?.[0]?.url;

    return (
        <article className="group flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-shadow hover:shadow-md">
            <div className="relative h-36 bg-soft-linen/70">
                <button onClick={onPreview} className="block h-full w-full" aria-label={`Preview ${announcement.title}`}>
                    {image
                        ? <img src={image} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" onError={e => { e.currentTarget.src = FALLBACK_IMAGE; }} />
                        // Many announcements have no image: a quiet placeholder instead of a stock photo.
                        : <span className="grid h-full w-full place-items-center text-midnight-teal/25"><Megaphone size={40} aria-hidden="true" /></span>}
                </button>
                <div className="pointer-events-none absolute left-3 top-3">
                    <StatusBadge status={announcement.status} />
                </div>
                <CardMenu label={`Actions for ${announcement.title}`}>
                    {close => (<>
                        <MenuItem icon={<Eye size={14} />} onClick={close(onPreview)}>Preview</MenuItem>
                        {!closed && <MenuItem icon={<Pencil size={14} />} onClick={close(onEdit)}>Edit</MenuItem>}
                        {!closed && <MenuItem icon={<Archive size={14} />} onClick={close(onArchive)} danger>Archive</MenuItem>}
                    </>)}
                </CardMenu>
            </div>
            <div className="flex flex-1 flex-col gap-2 p-4">
                <h3 className="line-clamp-2 font-serif text-base font-semibold text-midnight-teal" title={announcement.title}><button onClick={onPreview} className="text-left hover:underline">{announcement.title}</button></h3>
                {announcement.content && <p className="line-clamp-4 whitespace-pre-line text-xs leading-relaxed text-gray-500 [overflow-wrap:anywhere]">{announcement.content}</p>}
                {(published || announcement.author?.username) && (
                    <p className="mt-auto border-t border-gray-50 pt-2 text-[11px] text-gray-400">
                        {[published && `Published ${published}`, announcement.author?.username && `by ${announcement.author.username}`].filter(Boolean).join(' ')}
                    </p>
                )}
            </div>
        </article>
    );
}

/** The ⋮ menu in a card's top-right corner. Closes on outside click, Esc, or picking an item. */
function CardMenu({ label, children }: { label: string; children: (close: (action: () => void) => () => void) => ReactNode }) {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open]);

    const close = (action: () => void) => () => { setOpen(false); action(); };

    return (
        <div className="absolute right-2 top-2">
            <button onClick={() => setOpen(current => !current)} aria-label={label} aria-haspopup="menu" aria-expanded={open} className="grid h-11 w-11 place-items-center rounded-lg bg-white/90 text-midnight-teal shadow-sm transition-colors hover:bg-white">
                <MoreVertical size={16} aria-hidden="true" />
            </button>
            {open && (
                <>
                    <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden="true" />
                    <div role="menu" className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-xl border border-gray-100 bg-white py-1 shadow-lg">
                        {children(close)}
                    </div>
                </>
            )}
        </div>
    );
}

function MenuItem({ icon, onClick, danger = false, children }: { icon: ReactNode; onClick: () => void; danger?: boolean; children: ReactNode }) {
    return <button role="menuitem" onClick={onClick} className={`flex min-h-11 w-full items-center gap-2 px-3 text-left text-sm font-semibold transition-colors ${danger ? 'text-red-500 hover:bg-red-50' : 'text-midnight-teal hover:bg-midnight-teal/5'}`}><span aria-hidden="true">{icon}</span>{children}</button>;
}

function StatusBadge({ status }: { status?: string | null }) {
    const value = status || 'active';
    const style = value === 'active' ? 'bg-emerald-600 text-white' : value === 'completed' ? 'bg-blue-600 text-white' : 'bg-gray-600 text-white';
    return <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest shadow-sm ${style}`}>{value}</span>;
}

function EmptyState({ label, onAdd }: { label: string; onAdd: () => void }) {
    const Icon = label === 'event' ? CalendarDays : Megaphone;
    return (
        <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center shadow-sm">
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-soft-linen"><Icon className="text-midnight-teal/40" size={28} aria-hidden="true" /></div>
            <p className="font-serif text-lg text-midnight-teal">No {label}s yet</p>
            <p className="mt-1 text-sm text-gray-400">{label === 'event' ? 'Create your first event so members can see it and register.' : 'Post your first announcement to your members’ feed.'}</p>
            <button onClick={onAdd} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-midnight-teal px-5 text-sm font-bold text-soft-linen shadow hover:bg-midnight-teal/90"><Plus size={16} aria-hidden="true" /> Add new {label}</button>
        </div>
    );
}

function NoResults({ label, onClear }: { label: string; onClear: () => void }) {
    return (
        <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center shadow-sm">
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-soft-linen"><SearchX className="text-midnight-teal/40" size={28} aria-hidden="true" /></div>
            <p className="font-serif text-lg text-midnight-teal">No {label}s match</p>
            <p className="mt-1 text-sm text-gray-400">Try a different search or status.</p>
            <button onClick={onClear} className="mt-5 inline-flex min-h-11 items-center rounded-xl border border-midnight-teal/20 px-5 text-sm font-bold text-midnight-teal hover:bg-midnight-teal/5">Clear filters</button>
        </div>
    );
}

function PageButton({ disabled, onClick, children }: { disabled: boolean; onClick: () => void; children: ReactNode }) {
    return <button disabled={disabled} onClick={onClick} className={`min-h-11 rounded-lg px-4 text-sm font-bold transition-colors ${disabled ? 'cursor-not-allowed bg-gray-50 text-gray-300' : 'bg-soft-linen text-midnight-teal hover:bg-midnight-teal hover:text-soft-linen'}`}>{children}</button>;
}
