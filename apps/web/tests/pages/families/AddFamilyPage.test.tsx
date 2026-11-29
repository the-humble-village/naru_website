// AI-assisted: see AI-ATTRIBUTION.md

import type { FamilyRead } from '@naru/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as adminApi from '@/api/admin';
import * as birthingAssistantsApi from '@/api/birthing-assistants';
import * as familiesApi from '@/api/families';
import AddFamilyPage from '@/pages/families/AddFamilyPage';

// Mock the APIs
vi.mock('@/api/families', () => ({
  familiesApi: {
    createFamily: vi.fn(),
    fetchFamily: vi.fn(),
    updateFamily: vi.fn(),
  },
}));

vi.mock('@/api/admin', () => ({
  adminApi: {
    fetchCommunities: vi.fn(),
    fetchSites: vi.fn(),
  },
}));

vi.mock('@/api/birthing-assistants', () => ({
  birthingAssistantsApi: {
    fetchBirthingAssistants: vi.fn(),
  },
}));

// Mock react-router-dom navigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

const mockCommunities = [
  {
    id: 1,
    title: 'Community A',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 2,
    title: 'Community B',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
];

const mockSites = [
  { id: 1, title: 'Site A', createdAt: '2024-01-01T00:00:00Z', updatedAt: '2024-01-01T00:00:00Z' },
  { id: 2, title: 'Site B', createdAt: '2024-01-01T00:00:00Z', updatedAt: '2024-01-01T00:00:00Z' },
];

const mockBirthingAssistants = [
  {
    id: 1,
    name: 'Assistant A',
    localId: null,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 2,
    name: 'Assistant B',
    localId: null,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
];

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false },
  },
});

const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{children}</BrowserRouter>
    </QueryClientProvider>
  );
};

describe('AddFamilyPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryClient.clear();
    vi.mocked(adminApi.adminApi.fetchCommunities).mockResolvedValue(mockCommunities);
    vi.mocked(adminApi.adminApi.fetchSites).mockResolvedValue(mockSites);
    vi.mocked(
      birthingAssistantsApi.birthingAssistantsApi.fetchBirthingAssistants,
    ).mockResolvedValue(mockBirthingAssistants);
  });

  it('renders add family form', async () => {
    const { container } = render(
      <TestWrapper>
        <AddFamilyPage />
      </TestWrapper>,
    );

    await waitFor(() => {
      expect(screen.getByText('Add Family')).toBeInTheDocument();
      expect(screen.getByLabelText('Family Name')).toBeInTheDocument();
      expect(screen.getByLabelText('Community')).toBeInTheDocument();
      expect(container.querySelector('#phone')).toBeInTheDocument();
      expect(container.querySelector('#caretaker2Name')).toBeInTheDocument();
      expect(container.querySelector('#incomeSources')).toBeInTheDocument();
      expect(screen.getByLabelText('In Crisis')).toBeInTheDocument();
      expect(screen.getByLabelText('Notes')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Create Family' })).toBeInTheDocument();
    });
  });

  it('shows placeholders on the text fields', async () => {
    render(
      <TestWrapper>
        <AddFamilyPage />
      </TestWrapper>,
    );

    expect(await screen.findByLabelText('Family Name')).toHaveAttribute(
      'placeholder',
      'e.g. López García',
    );
    expect(screen.getByLabelText('Phone')).toHaveAttribute('placeholder', 'e.g. 5512-3344');
    expect(screen.getByLabelText('Second caretaker')).toHaveAttribute(
      'placeholder',
      'e.g. José López',
    );
    expect(screen.getByLabelText('Income sources')).toHaveAttribute(
      'placeholder',
      'e.g. farming, weaving, day labour',
    );
    expect(screen.getByLabelText('Notes')).toHaveAttribute(
      'placeholder',
      'Anything the team should know about this family',
    );
  });

  it('loads and displays lookup data in selectors', async () => {
    render(
      <TestWrapper>
        <AddFamilyPage />
      </TestWrapper>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText('Community')).toBeInTheDocument();
    });

    // A family has no site of its own — Site is a rollup of Community — and the
    // birthing assistant moved to the pregnancy enrollment.
    expect(screen.queryByLabelText('Site')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Birthing Assistant')).not.toBeInTheDocument();

    expect(adminApi.adminApi.fetchCommunities).toHaveBeenCalled();
  });

  it('updates form data when inputs change', async () => {
    render(
      <TestWrapper>
        <AddFamilyPage />
      </TestWrapper>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText('Family Name')).toBeInTheDocument();
    });

    const familyNameInput = screen.getByLabelText('Family Name');
    const notesInput = screen.getByLabelText('Notes');
    const crisisCheckbox = screen.getByLabelText('In Crisis');

    fireEvent.change(familyNameInput, { target: { value: 'Test Family' } });
    fireEvent.change(notesInput, { target: { value: 'Test notes' } });
    fireEvent.click(crisisCheckbox);

    expect(familyNameInput).toHaveValue('Test Family');
    expect(notesInput).toHaveValue('Test notes');
    expect(crisisCheckbox).toBeChecked();
  });

  it('creates family when valid form is submitted', async () => {
    const mockCreatedFamily = {
      id: 1,
      localId: null,
      familyName: 'Test Family',
      inCrisis: false,
      notes: 'Test notes',
      communityId: 1,
      phone: null,
      caretaker2Name: null,
      incomeSources: null,
      deathsNotes: null,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    };

    vi.mocked(familiesApi.familiesApi.createFamily).mockResolvedValue(mockCreatedFamily);

    render(
      <TestWrapper>
        <AddFamilyPage />
      </TestWrapper>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText('Family Name')).toBeInTheDocument();
    });

    // Fill form with valid data
    const familyNameInput = screen.getByLabelText('Family Name');
    const communitySelect = screen.getByLabelText('Community');
    const notesInput = screen.getByLabelText('Notes');

    fireEvent.change(familyNameInput, { target: { value: 'Test Family' } });
    fireEvent.change(communitySelect, { target: { value: '1' } });
    fireEvent.change(notesInput, { target: { value: 'Test notes' } });

    // Submit form
    const submitButton = screen.getByRole('button', { name: 'Create Family' });
    fireEvent.click(submitButton);

    await waitFor(
      () => {
        expect(familiesApi.familiesApi.createFamily).toHaveBeenCalled();
        // Check that first argument matches our expected data structure
        const firstCall = vi.mocked(familiesApi.familiesApi.createFamily).mock.calls[0];
        const familyData = firstCall![0];
        expect(familyData).toEqual({
          familyName: 'Test Family',
          inCrisis: false,
          notes: 'Test notes',
          communityId: 1,
          phone: null,
          caretaker2Name: null,
          incomeSources: null,
          deathsNotes: null,
        });
      },
      { timeout: 3000 },
    );

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/families/1');
    });
  });

  it('shows validation errors for invalid form data', async () => {
    const { container } = render(
      <TestWrapper>
        <AddFamilyPage />
      </TestWrapper>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText('Family Name')).toBeInTheDocument();
    });

    // A second caretaker name longer than the column rejects the whole form.
    const caretaker2 = container.querySelector('#caretaker2Name') as HTMLInputElement;
    fireEvent.change(caretaker2, { target: { value: 'x'.repeat(257) } });

    fireEvent.click(screen.getByRole('button', { name: 'Create Family' }));

    // Wait a bit for any validation to occur
    await new Promise((resolve) => setTimeout(resolve, 100));

    // Should not call API when validation fails
    expect(familiesApi.familiesApi.createFamily).not.toHaveBeenCalled();
  });

  it('shows error message when family creation fails', async () => {
    vi.mocked(familiesApi.familiesApi.createFamily).mockRejectedValue(
      new Error('Failed to create family'),
    );

    render(
      <TestWrapper>
        <AddFamilyPage />
      </TestWrapper>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText('Family Name')).toBeInTheDocument();
    });

    // Fill and submit form
    fireEvent.change(screen.getByLabelText('Family Name'), { target: { value: 'Test Family' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create Family' }));

    await waitFor(() => {
      expect(screen.getByText('Failed to create family')).toBeInTheDocument();
    });
  });

  it('shows loading state during submission', async () => {
    let resolveMutation = () => {};
    const mutationPromise = new Promise<FamilyRead>((resolve) => {
      resolveMutation = () => resolve({ id: 1 } as FamilyRead);
    });

    vi.mocked(familiesApi.familiesApi.createFamily).mockReturnValue(mutationPromise);

    render(
      <TestWrapper>
        <AddFamilyPage />
      </TestWrapper>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText('Family Name')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Family Name'), { target: { value: 'Test Family' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create Family' }));

    expect(screen.getByText('Creating...')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Creating...' })).toBeDisabled();

    // Resolve mutation to clean up
    resolveMutation();
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalled();
    });
  });

  it('navigates to families page when back link is clicked', async () => {
    render(
      <TestWrapper>
        <AddFamilyPage />
      </TestWrapper>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText('Family Name')).toBeInTheDocument();
    });

    const backLink = screen.getByText('← Families');
    expect(backLink.closest('a')).toHaveAttribute('href', '/families');
  });

  it('navigates to families page when cancel is clicked', async () => {
    render(
      <TestWrapper>
        <AddFamilyPage />
      </TestWrapper>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText('Family Name')).toBeInTheDocument();
    });

    const cancelLink = screen.getByText('Cancel');
    expect(cancelLink.closest('a')).toHaveAttribute('href', '/families');
  });

  it('shows loading spinner while fetching lookup data', () => {
    // Mock pending promises to keep loading state
    vi.mocked(adminApi.adminApi.fetchCommunities).mockImplementation(
      () => new Promise(() => {}), // Never resolves
    );

    render(
      <TestWrapper>
        <AddFamilyPage />
      </TestWrapper>,
    );

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });
});
