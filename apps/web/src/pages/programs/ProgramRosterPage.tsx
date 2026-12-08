// AI-assisted: see AI-ATTRIBUTION.md
import type {
  EnrollmentListItem,
  NutritionalStatus,
  ProgramRead,
  TranslationKey,
} from '@naru/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Clock3,
  FilePlus2,
  LogOut,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  UsersRound,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { adminApi } from '../../api/admin';
import { enrollmentsApi } from '../../api/enrollments';
import { programsApi } from '../../api/programs';
import type { RosterRow } from '../../components';
import { LoadingState, ProgramRosterTable, Tabs } from '../../components';
import { useTranslation } from '../../hooks';

type TabKey = 'active' | 'exited' | 'all';

const TAB_KEYS: TabKey[] = ['active', 'exited', 'all'];
const ROWS_PER_PAGE = 25;
const SEARCH_DEBOUNCE_MS = 300;
const FOCUS =
  'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-hv-green focus-visible:ring-offset-2';
const FIELD =
  'min-h-11 w-full min-w-0 rounded-lg border border-hv-border bg-white px-3 py-2 text-sm text-hv-charcoal focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-hv-green';
const LABEL = 'mb-1 block text-sm font-medium text-hv-gray';

const STATUS_ORDER: NutritionalStatus[] = ['SEVERE', 'MODERATE', 'MILD', 'NORMAL'];

const STATUS_LABEL: Record<NutritionalStatus, TranslationKey> = {
  SEVERE: 'nutritional_status.severe',
  MODERATE: 'nutritional_status.moderate',
  MILD: 'nutritional_status.mild',
  NORMAL: 'nutritional_status.normal',
};

const subjectHrefOf = (enrollment: EnrollmentListItem): string | undefined => {
  if (enrollment.motherId) return `/mothers/${enrollment.motherId}`;
  if (enrollment.childId) return `/children/${enrollment.childId}`;
  if (enrollment.personId) return `/people/${enrollment.personId}`;
  if (enrollment.familyId) return `/families/${enrollment.familyId}`;
  return undefined;
};

// The field worker's local date, so the server's "this month" and "overdue"
// counts follow their calendar rather than UTC.
const localToday = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const toRosterRow = (enrollment: EnrollmentListItem): RosterRow => ({
  enrollmentId: enrollment.id,
  subjectName: enrollment.subjectName,
  subjectHref: subjectHrefOf(enrollment),
  birthDate: enrollment.subjectBirthDate,
  communityName: enrollment.communityName,
  entryWeight: enrollment.entryWeight,
  latestWeight: enrollment.latestWeight ?? enrollment.exitWeight ?? null,
  gestationMonths: enrollment.latestGestationMonths,
  dueDate: enrollment.pregnancyDetail?.dueDate ?? null,
  nutritionalStatus: enrollment.currentNutritionalStatus,
  school: enrollment.studentDetail?.school ?? null,
  classYear: enrollment.studentDetail?.classYear ?? null,
  lastVisitDate: enrollment.lastVisitDate,
  exitedAt: enrollment.exitedAt,
  exitReason: enrollment.exitReason,
});

// Holds back the search box so the roster doesn't send a request per keystroke.
function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

const toId = (value: string | null): number | null => {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

export const ProgramRosterPage: React.FC = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const programId = Number(id);
  const searchRef = useRef<HTMLInputElement>(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const rawTab = searchParams.get('tab');
  const tab: TabKey = TAB_KEYS.includes(rawTab as TabKey) ? (rawTab as TabKey) : 'active';
  const search = searchParams.get('q') ?? '';
  const siteId = toId(searchParams.get('siteId'));
  const communityId = toId(searchParams.get('communityId'));
  const rawStatus = searchParams.get('status');
  const requestedStatus = STATUS_ORDER.includes(rawStatus as NutritionalStatus)
    ? (rawStatus as NutritionalStatus)
    : null;
  const page = Math.max(0, Number(searchParams.get('page') ?? '0') || 0);

  // The whole filter set lives in the query string: a filtered roster is what a
  // supervisor bookmarks and shares.
  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === '') {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    });
    if (!Object.prototype.hasOwnProperty.call(updates, 'page')) {
      next.delete('page');
    }
    setSearchParams(next, { replace: true });
  };

  const programQuery = useQuery({
    queryKey: ['program', programId],
    queryFn: () => programsApi.fetchProgram(programId),
    enabled: Number.isFinite(programId) && programId > 0,
  });

  const program: ProgramRead | undefined = programQuery.data;
  const status = program?.kind === 'NUTRITION' ? requestedStatus : null;

  // Typing is debounced; clearing the box applies at once, so "Clear filters"
  // never shows a half-cleared roster.
  const typedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const debouncedSearch = search.trim() === '' ? '' : typedSearch;

  // Filtering, search and paging all happen in one server query, so only the
  // visible page crosses the network however large the program grows.
  const rosterQuery = useQuery({
    queryKey: [
      'program-roster',
      programId,
      { tab, search: debouncedSearch, siteId, communityId, status, page },
    ],
    queryFn: () =>
      enrollmentsApi.listEnrollments({
        programId,
        status: tab,
        search: debouncedSearch || undefined,
        siteId: siteId ?? undefined,
        communityId: communityId ?? undefined,
        nutritionalStatus: status ?? undefined,
        skip: page * ROWS_PER_PAGE,
        limit: ROWS_PER_PAGE,
      }),
    // Waits for the program: whether the status filter applies depends on its kind.
    enabled: !!program,
    // Keep the last page on screen while the next filter or page loads.
    placeholderData: keepPreviousData,
  });

  const summaryQuery = useQuery({
    queryKey: ['program-roster-summary', programId],
    queryFn: () => enrollmentsApi.fetchEnrollmentSummary(programId, localToday()),
    enabled: Number.isFinite(programId) && programId > 0,
  });

  const { data: communities = [] } = useQuery({
    queryKey: ['communities'],
    queryFn: adminApi.fetchCommunities,
  });

  const { data: sites = [] } = useQuery({ queryKey: ['sites'], queryFn: adminApi.fetchSites });

  const summary = summaryQuery.data;
  const visibleRows = (rosterQuery.data?.items ?? []).map(toRosterRow);
  const total = rosterQuery.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / ROWS_PER_PAGE));
  const currentPage = page;

  const isLoading = programQuery.isLoading || rosterQuery.isLoading;

  // A bookmarked page can outlive the rows on it; land on the last real page.
  const isPastEnd =
    !rosterQuery.isPlaceholderData && total > 0 && visibleRows.length === 0 && page > 0;
  useEffect(() => {
    if (!isPastEnd) return;
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.set('page', String(pageCount - 1));
        return next;
      },
      { replace: true },
    );
  }, [isPastEnd, pageCount, setSearchParams]);

  if (programQuery.isLoading) {
    return <LoadingState message={t('common.loading')} />;
  }

  if (programQuery.isError || !program) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-md p-4">
        <p className="text-red-600">{t('admin.program_load_failed')}</p>
      </div>
    );
  }

  const hasRosterError = rosterQuery.isError;
  const isFamily = program.kind === 'FAMILY_PAF';
  const statItems = [
    { label: t('roster.stat_active'), value: summary?.active, icon: UsersRound, alert: false },
    {
      label: t('roster.stat_new_this_month'),
      value: summary?.newThisMonth,
      icon: FilePlus2,
      alert: false,
    },
    {
      label: t('roster.stat_exited_this_month'),
      value: summary?.exitedThisMonth,
      icon: LogOut,
      alert: false,
    },
  ];
  // Programs without a visit schedule have no overdue metric.
  if (program.visitIntervalDays !== null) {
    const overdue = summary?.overdue ?? undefined;
    statItems.push({
      label: t('roster.stat_overdue'),
      value: overdue,
      icon: Clock3,
      alert: (overdue ?? 0) > 0,
    });
  }
  const filtersActive =
    search.trim() !== '' || siteId !== null || communityId !== null || status !== null;
  const communityOptions = communities.filter(
    (community) => siteId === null || community.siteId === siteId,
  );
  const clearFilters = () =>
    updateParams({ q: null, siteId: null, communityId: null, status: null });
  const countLabel =
    total > ROWS_PER_PAGE
      ? t('roster.showing')
          .replace('{from}', String(currentPage * ROWS_PER_PAGE + 1))
          .replace('{to}', String(currentPage * ROWS_PER_PAGE + visibleRows.length))
          .replace('{total}', String(total))
      : t('roster.result_count').replace('{count}', String(total));

  return (
    <div className="mx-auto max-w-(--breakpoint-2xl) py-1">
      <header className="mb-4 grid grid-cols-[1fr_auto] items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)]">
        <Link
          to="/programs"
          className={`inline-flex min-h-11 items-center gap-1.5 justify-self-start rounded-sm text-sm font-medium text-hv-terracotta hover:text-hv-green ${FOCUS}`}
        >
          <ArrowLeft aria-hidden="true" size={16} />
          {t('nav.all_programs')}
        </Link>
        <div className="order-3 col-span-2 text-center lg:order-2 lg:col-span-1">
          <h1 className="wrap-break-word font-serif text-3xl font-bold tracking-tight text-hv-green">
            {program.name}
          </h1>
          {program.description && (
            <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-hv-gray">
              {program.description}
            </p>
          )}
        </div>
        <Link
          to={`/programs/${program.id}/enroll`}
          className={`order-2 inline-flex min-h-11 items-center justify-center gap-2 justify-self-end rounded-lg bg-hv-terracotta px-4 py-2 text-sm font-medium text-white hover:bg-hv-terracotta-hover lg:order-3 ${FOCUS}`}
        >
          <Plus aria-hidden="true" size={17} />
          {t(isFamily ? 'roster.enroll_family' : 'roster.enroll')}
        </Link>
      </header>

      <section
        aria-label={t('roster.summary')}
        className="mb-4 rounded-xl border border-hv-green/15 bg-[#eaf0e9] p-2.5"
      >
        <dl
          className={`grid grid-cols-2 gap-2.5 ${statItems.length === 4 ? 'md:grid-cols-4' : 'sm:grid-cols-3'}`}
        >
          {statItems.map((stat) => (
            <div
              key={stat.label}
              className="relative flex min-w-0 flex-col rounded-lg bg-white p-3"
            >
              <dt className="order-2 mt-1 text-xs text-hv-gray">{stat.label}</dt>
              <dd
                className={`order-1 pr-10 text-3xl font-semibold leading-none tabular-nums ${stat.alert ? 'text-hv-crisis' : 'text-hv-green'}`}
              >
                {stat.value ?? '—'}
              </dd>
              <span
                aria-hidden="true"
                className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full ${stat.alert ? 'bg-red-50 text-hv-crisis' : 'bg-[#eaf0e9] text-hv-green'}`}
              >
                <stat.icon size={17} />
              </span>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[208px_minmax(0,1fr)]">
        <aside
          aria-labelledby="roster-filter-heading"
          className="min-w-0 rounded-xl border border-hv-green/15 bg-[#eaf0e9] p-4"
        >
          <h2
            id="roster-filter-heading"
            className="mb-4 flex items-center gap-2 font-serif text-xl font-bold text-hv-green"
          >
            <SlidersHorizontal
              aria-hidden="true"
              size={22}
              className="shrink-0 text-hv-terracotta"
            />
            {t(isFamily ? 'roster.filter_families' : 'roster.filter_members')}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <div className="min-w-0">
              <label htmlFor="filter-site" className={LABEL}>
                {t('filter.site')}
              </label>
              <select
                id="filter-site"
                value={siteId ?? ''}
                className={FIELD}
                onChange={(event) => {
                  const nextSite = toId(event.target.value);
                  const keepCommunity =
                    nextSite === null ||
                    communities.find((community) => community.id === communityId)?.siteId ===
                      nextSite;
                  updateParams({
                    siteId: event.target.value,
                    communityId: keepCommunity && communityId !== null ? String(communityId) : null,
                  });
                }}
              >
                <option value="">{t('visit.all_sites')}</option>
                {sites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-0">
              <label htmlFor="filter-community" className={LABEL}>
                {t('filter.community')}
              </label>
              <select
                id="filter-community"
                value={communityId ?? ''}
                className={FIELD}
                onChange={(event) => updateParams({ communityId: event.target.value })}
              >
                <option value="">{t('visit.all_communities')}</option>
                {communityOptions.map((community) => (
                  <option key={community.id} value={community.id}>
                    {community.title}
                  </option>
                ))}
              </select>
            </div>
            {program.kind === 'NUTRITION' && (
              <div className="min-w-0">
                <label htmlFor="roster-status" className={LABEL}>
                  {t('roster.nutrition_status')}
                </label>
                <select
                  id="roster-status"
                  value={status ?? ''}
                  className={FIELD}
                  onChange={(event) => updateParams({ status: event.target.value })}
                >
                  <option value="">{t('roster.all_statuses')}</option>
                  {STATUS_ORDER.map((value) => (
                    <option key={value} value={value}>
                      {t(STATUS_LABEL[value])}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div className="mt-5 border-t border-hv-green/15 pt-3">
            <button
              type="button"
              onClick={clearFilters}
              disabled={!filtersActive}
              className={`inline-flex min-h-11 items-center gap-2 rounded-sm text-sm text-hv-terracotta hover:text-hv-green disabled:cursor-default disabled:text-hv-gray ${FOCUS}`}
            >
              <RotateCcw aria-hidden="true" size={16} />
              {t('roster.clear_filters')}
            </button>
          </div>
        </aside>

        <section
          aria-label={t('roster.records')}
          className="min-w-0 rounded-xl border border-hv-border bg-white p-3"
        >
          <Tabs
            label={t('roster.tabs_label')}
            value={tab}
            onChange={(key) => updateParams({ tab: key === 'active' ? null : key })}
            tabs={[
              { key: 'active', label: t('enrollment.active'), count: summary?.active },
              { key: 'exited', label: t('enrollment.exited'), count: summary?.exited },
              {
                key: 'all',
                label: t('common.all'),
                count: summary ? summary.active + summary.exited : undefined,
              },
            ]}
            className="mb-3"
          />
          <div role="tabpanel" aria-labelledby={`tab-${tab}`}>
            <div className="relative mb-3">
              <label htmlFor="roster-search" className="sr-only">
                {t('roster.search')}
              </label>
              <Search
                aria-hidden="true"
                size={18}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-hv-gray"
              />
              <input
                ref={searchRef}
                id="roster-search"
                type="search"
                value={search}
                placeholder={t(
                  isFamily ? 'roster.search_families_placeholder' : 'roster.search_placeholder',
                )}
                onChange={(event) => updateParams({ q: event.target.value })}
                className={`${FIELD} pl-10 pr-12 [&::-webkit-search-cancel-button]:appearance-none`}
              />
              {search && (
                <button
                  type="button"
                  aria-label={t('roster.clear_search')}
                  onClick={() => {
                    updateParams({ q: null });
                    searchRef.current?.focus();
                  }}
                  className={`absolute right-0 top-0 flex h-full w-11 items-center justify-center rounded-r-lg text-hv-gray hover:text-hv-green ${FOCUS}`}
                >
                  <X aria-hidden="true" size={18} />
                </button>
              )}
            </div>
            {hasRosterError ? (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-hv-crisis"
              >
                <p>{t('roster.load_failed')}</p>
                <button
                  type="button"
                  className={`mt-2 min-h-11 rounded-sm px-2 underline ${FOCUS}`}
                  onClick={() => {
                    void rosterQuery.refetch();
                    void summaryQuery.refetch();
                  }}
                >
                  {t('roster.retry')}
                </button>
              </div>
            ) : (
              <ProgramRosterTable
                kind={program.kind}
                rows={visibleRows}
                visitIntervalDays={program.visitIntervalDays}
                variant={tab}
                isLoading={isLoading}
                emptyMessage={filtersActive ? t('roster.no_matches') : t('roster.empty')}
              />
            )}
            {!isLoading && !hasRosterError && (
              <footer className="mt-3 flex flex-wrap items-center justify-between gap-3 px-1">
                <p role="status" className="text-xs text-hv-gray">
                  {countLabel}
                </p>
                {total > ROWS_PER_PAGE && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={currentPage === 0}
                      onClick={() => updateParams({ page: String(currentPage - 1) })}
                      className={`min-h-11 rounded-lg border border-hv-border px-3 text-sm text-hv-green hover:bg-[#eaf0e9] disabled:opacity-50 ${FOCUS}`}
                    >
                      {t('common.previous')}
                    </button>
                    <button
                      type="button"
                      disabled={currentPage >= pageCount - 1}
                      onClick={() => updateParams({ page: String(currentPage + 1) })}
                      className={`min-h-11 rounded-lg border border-hv-border px-3 text-sm text-hv-green hover:bg-[#eaf0e9] disabled:opacity-50 ${FOCUS}`}
                    >
                      {t('common.next')}
                    </button>
                  </div>
                )}
              </footer>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default ProgramRosterPage;
