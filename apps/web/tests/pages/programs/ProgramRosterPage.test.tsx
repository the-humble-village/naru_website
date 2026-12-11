// AI-assisted: see AI-ATTRIBUTION.md

import type { EnrollmentListItem, EnrollmentSummary, ProgramRead } from '@naru/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminApi } from '@/api/admin';
import type { ListEnrollmentsParams } from '@/api/enrollments';
import { enrollmentsApi } from '@/api/enrollments';
import { programsApi } from '@/api/programs';
import { ProgramRosterPage } from '@/pages/programs/ProgramRosterPage';

vi.mock('@/api/programs', () => ({
  programsApi: {
    listPrograms: vi.fn(),
    fetchProgram: vi.fn(),
    createProgram: vi.fn(),
    updateProgram: vi.fn(),
    deleteProgram: vi.fn(),
  },
}));

vi.mock('@/api/enrollments', () => ({
  enrollmentsApi: {
    listEnrollments: vi.fn(),
    fetchEnrollmentSummary: vi.fn(),
    fetchEnrollment: vi.fn(),
    createEnrollment: vi.fn(),
    updateEnrollment: vi.fn(),
    exitEnrollment: vi.fn(),
    reopenEnrollment: vi.fn(),
    deleteEnrollment: vi.fn(),
  },
}));

vi.mock('@/api/admin', () => ({
  adminApi: {
    fetchCommunities: vi.fn(),
    fetchSites: vi.fn(),
    fetchLookupTable: vi.fn(),
  },
}));

vi.mock('@/hooks/useTranslation', async () => {
  const { t } = await import('@naru/shared');
  return {
    useTranslation: () => ({
      t: (key: Parameters<typeof t>[0]) => t(key, 'en'),
      lang: 'en',
    }),
  };
});

const MS_PER_DAY = 86_400_000;

const isoDaysAgo = (days: number): string =>
  new Date(Date.now() - days * MS_PER_DAY).toISOString().slice(0, 10);

const nutritionProgram: ProgramRead = {
  id: 7,
  name: 'Nutrition Infant',
  kind: 'NUTRITION',
  subjectType: 'CHILD',
  description: null,
  minAgeMonths: null,
  maxAgeMonths: 24,
  visitIntervalDays: 30,
  active: true,
  sortOrder: 1,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const enrollmentBase = {
  localId: null,
  programId: 7,
  motherId: null,
  personId: null,
  familyId: null,
  entryWeight: 8,
  entryPhotoId: null,
  admissionNotes: null,
  exitedAt: null,
  exitReason: null,
  exitWeight: null,
  exitPhotoId: null,
  exitNotes: null,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  program: {
    id: 7,
    name: 'Nutrition Infant',
    kind: 'NUTRITION' as const,
    subjectType: 'CHILD' as const,
  },
  enrolledAt: '2024-02-01',
  visitCount: 1,
  pregnancyDetail: null,
  nutritionDetail: null,
  studentDetail: null,
  subjectBirthDate: '2025-01-01',
  communityName: 'Xela',
  latestWeight: null,
  latestGestationMonths: null,
  currentNutritionalStatus: null,
};

const enrollments: EnrollmentListItem[] = [
  {
    ...enrollmentBase,
    id: 1,
    childId: 1,
    subjectName: 'Pedro Vasquez',
    lastVisitDate: isoDaysAgo(60),
    latestWeight: 6.2,
    currentNutritionalStatus: 'SEVERE',
  },
  {
    ...enrollmentBase,
    id: 2,
    childId: 2,
    subjectName: 'Ana Morales',
    lastVisitDate: isoDaysAgo(45),
  },
  { ...enrollmentBase, id: 3, childId: 3, subjectName: 'Juana Coc', lastVisitDate: isoDaysAgo(2) },
  {
    ...enrollmentBase,
    id: 6,
    childId: 6,
    subjectName: 'Exited One',
    exitedAt: isoDaysAgo(3),
    exitReason: 'GRADUATED',
    exitWeight: 11,
    lastVisitDate: isoDaysAgo(40),
  },
  {
    ...enrollmentBase,
    id: 7,
    childId: 7,
    subjectName: 'Exited Two',
    exitedAt: isoDaysAgo(3),
    exitReason: 'MOVED_AWAY',
    lastVisitDate: isoDaysAgo(40),
  },
];

const summary: EnrollmentSummary = {
  active: 5,
  exited: 3,
  newThisMonth: 1,
  exitedThisMonth: 3,
  overdue: 2,
};

// Stands in for the server: applies the same filters GET /enrollments does, so
// the page is tested against what it sends rather than what it computes.
const serveEnrollments = async (params: ListEnrollmentsParams = {}) => {
  let items = enrollments;
  if (params.status === 'active') items = items.filter((e) => e.exitedAt === null);
  if (params.status === 'exited') items = items.filter((e) => e.exitedAt !== null);
  if (params.search) {
    const needle = params.search.toLowerCase();
    items = items.filter((e) => (e.subjectName ?? '').toLowerCase().includes(needle));
  }
  if (params.nutritionalStatus) {
    items = items.filter((e) => e.currentNutritionalStatus === params.nutritionalStatus);
  }
  // Every fixture lives in community 1, site 1.
  if ((params.siteId ?? 1) !== 1 || (params.communityId ?? 1) !== 1) items = [];
  return { items, total: items.length, skip: params.skip ?? 0, limit: params.limit ?? 25 };
};

const lastListCall = (): ListEnrollmentsParams =>
  vi.mocked(enrollmentsApi.listEnrollments).mock.lastCall?.[0] ?? {};

const LocationProbe = () => <output data-testid="route-query">{useLocation().search}</output>;

const renderPage = (initialPath = '/programs/7') => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route
            path="/programs/:id"
            element={
              <>
                <ProgramRosterPage />
                <LocationProbe />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

const statValue = (label: string): string => {
  const node = within(screen.getByRole('region', { name: 'Program summary' })).getByText(label);
  return node.parentElement?.textContent ?? '';
};

describe('ProgramRosterPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(programsApi.fetchProgram).mockResolvedValue(nutritionProgram);
    vi.mocked(enrollmentsApi.listEnrollments).mockImplementation(serveEnrollments);
    vi.mocked(enrollmentsApi.fetchEnrollmentSummary).mockResolvedValue(summary);
    vi.mocked(adminApi.fetchCommunities).mockResolvedValue([
      {
        id: 1,
        title: 'Xela',
        siteId: 1,
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      },
    ]);
    vi.mocked(adminApi.fetchSites).mockResolvedValue([
      {
        id: 1,
        title: 'Highlands',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      },
    ]);
  });

  it('renders the program name, the enroll action and the active roster', async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Nutrition Infant' })).toBeInTheDocument();
    });

    expect(screen.getByText('Enroll someone').closest('a')).toHaveAttribute(
      'href',
      '/programs/7/enroll',
    );

    await waitFor(() => {
      expect(screen.getAllByText('Pedro Vasquez').length).toBeGreaterThan(0);
    });

    expect(screen.getAllByText('Juana Coc').length).toBeGreaterThan(0);
    expect(screen.queryByText('Exited One')).not.toBeInTheDocument();
  });

  it('asks the server for one page of the active roster', async () => {
    renderPage();
    await screen.findAllByText('Pedro Vasquez');

    expect(lastListCall()).toEqual({
      programId: 7,
      status: 'active',
      search: undefined,
      siteId: undefined,
      communityId: undefined,
      nutritionalStatus: undefined,
      skip: 0,
      limit: 25,
    });
  });

  it('shows the four stats from the summary endpoint, for the local date', async () => {
    renderPage();

    await waitFor(() => {
      expect(statValue('Active')).toContain('5');
    });

    expect(statValue('New this month')).toContain('1');
    expect(statValue('Exited this month')).toContain('3');
    expect(statValue('Overdue')).toContain('2');

    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    expect(enrollmentsApi.fetchEnrollmentSummary).toHaveBeenCalledWith(7, today);
  });

  it('hides the overdue stat for a program with no visit interval', async () => {
    vi.mocked(programsApi.fetchProgram).mockResolvedValue({
      ...nutritionProgram,
      visitIntervalDays: null,
    });
    vi.mocked(enrollmentsApi.fetchEnrollmentSummary).mockResolvedValue({
      ...summary,
      overdue: null,
    });

    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('region', { name: 'Program summary' })).toBeInTheDocument();
    });

    expect(screen.queryByText('Overdue')).not.toBeInTheDocument();
  });

  it('sends the search to the server and keeps it in the query string', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText('Pedro Vasquez');

    await user.type(screen.getByLabelText('Search'), 'Ana');

    await waitFor(() => {
      expect(screen.queryByText('Pedro Vasquez')).not.toBeInTheDocument();
    });

    expect(screen.getAllByText('Ana Morales').length).toBeGreaterThan(0);
    expect(lastListCall().search).toBe('Ana');
    expect(screen.getByTestId('route-query')).toHaveTextContent('?q=Ana');
  });

  it('sends the site, community and status filters to the server', async () => {
    renderPage('/programs/7?siteId=1&communityId=1&status=SEVERE');

    await screen.findAllByText('Pedro Vasquez');

    expect(lastListCall()).toMatchObject({
      siteId: 1,
      communityId: 1,
      nutritionalStatus: 'SEVERE',
    });
    expect(screen.queryByText('Ana Morales')).not.toBeInTheDocument();
  });

  it('reads the tab from the query string and swaps to the exited variant', async () => {
    renderPage('/programs/7?tab=exited');

    await waitFor(() => {
      expect(screen.getAllByText('Exited One').length).toBeGreaterThan(0);
    });

    expect(lastListCall().status).toBe('exited');
    expect(screen.queryByText('Pedro Vasquez')).not.toBeInTheDocument();
    expect(screen.getAllByText('Graduated').length).toBeGreaterThan(0);
  });

  it('shows the current nutritional status the server resolved', async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getAllByText('Severe').length).toBeGreaterThan(0);
    });
  });

  it('pages on the server', async () => {
    const user = userEvent.setup();
    vi.mocked(enrollmentsApi.listEnrollments).mockImplementation(async (params = {}) => ({
      ...(await serveEnrollments(params)),
      total: 60,
    }));

    renderPage();
    await screen.findAllByText('Pedro Vasquez');

    await user.click(screen.getByRole('button', { name: 'Next' }));

    await waitFor(() => {
      expect(lastListCall().skip).toBe(25);
    });
    expect(screen.getByTestId('route-query')).toHaveTextContent('?page=1');
  });

  it('clears every filter and the page while keeping the selected enrollment tab', async () => {
    const user = userEvent.setup();
    renderPage('/programs/7?tab=exited&q=One&siteId=1&communityId=1&status=SEVERE&page=2');
    await screen.findByText('No enrollments match these filters.');
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByTestId('route-query')).toHaveTextContent(/^\?tab=exited$/);
    expect(screen.getByRole('tab', { name: 'Exited 3' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByLabelText('Search')).toHaveValue('');
    expect(screen.getByLabelText('Site')).toHaveValue('');
    expect(screen.getByLabelText('Community')).toHaveValue('');
    expect(screen.getByLabelText('Nutrition status')).toHaveValue('');
    await waitFor(() => {
      expect(screen.getAllByText('Exited One')).toHaveLength(2);
    });
    expect(screen.getAllByText('Exited Two')).toHaveLength(2);
  });

  it('uses family wording and ignores nutrition status on family rosters', async () => {
    vi.mocked(programsApi.fetchProgram).mockResolvedValue({
      ...nutritionProgram,
      name: 'PAF',
      kind: 'FAMILY_PAF',
      subjectType: 'FAMILY',
      visitIntervalDays: null,
    });
    vi.mocked(enrollmentsApi.listEnrollments).mockResolvedValue({
      items: [{ ...enrollments[0]!, childId: null, familyId: 1, subjectName: 'Familia Morales' }],
      total: 1,
      skip: 0,
      limit: 25,
    });
    renderPage('/programs/7?status=SEVERE');
    await screen.findAllByText('Familia Morales');
    expect(screen.getByRole('link', { name: 'Enroll a family' })).toHaveAttribute(
      'href',
      '/programs/7/enroll',
    );
    expect(screen.getByRole('heading', { name: 'Filter families' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Search by family name...')).toBeInTheDocument();
    expect(screen.queryByLabelText('Nutrition status')).not.toBeInTheDocument();
    expect(screen.queryByText('Overdue')).not.toBeInTheDocument();
    expect(lastListCall().nutritionalStatus).toBeUndefined();
  });

  it('resets an incompatible community when the site changes', async () => {
    const user = userEvent.setup();
    vi.mocked(adminApi.fetchSites).mockResolvedValue([
      { id: 1, title: 'Highlands', createdAt: '', updatedAt: '' },
      { id: 2, title: 'Valley', createdAt: '', updatedAt: '' },
    ]);
    vi.mocked(adminApi.fetchCommunities).mockResolvedValue([
      { id: 1, title: 'Xela', siteId: 1, createdAt: '', updatedAt: '' },
      { id: 2, title: 'Nebaj', siteId: 2, createdAt: '', updatedAt: '' },
    ]);
    renderPage('/programs/7?communityId=1');
    await screen.findAllByText('Pedro Vasquez');
    await user.selectOptions(screen.getByLabelText('Site'), '2');
    expect(screen.getByLabelText('Community')).toHaveValue('');
    expect(
      within(screen.getByLabelText('Community')).queryByRole('option', { name: 'Xela' }),
    ).not.toBeInTheDocument();
    expect(
      within(screen.getByLabelText('Community')).getByRole('option', { name: 'Nebaj' }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('route-query')).toHaveTextContent(/^\?siteId=2$/);
  });
});
