// AI-assisted: see AI-ATTRIBUTION.md
import { UserRead } from '@naru/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usersApi } from '@/api/users';
import { useAdminUsersPresenter } from '@/pages/admin/users/useAdminUsersPresenter';

vi.mock('@/api/users', () => ({
  usersApi: {
    fetchUsers: vi.fn(),
    createUser: vi.fn(),
    updateUser: vi.fn(),
    resetUserPassword: vi.fn(),
    deleteUser: vi.fn(),
    checkLoginAvailability: vi.fn(),
  },
}));

const admin: UserRead = {
  id: 1,
  localId: null,
  login: 'admin',
  email: 'admin@test.com',
  firstName: 'Admin',
  lastName: 'User',
  role: 'ADMIN',
  lang: 'en',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
};

const caseworker: UserRead = {
  ...admin,
  id: 2,
  login: 'cw1',
  email: 'cw@test.com',
  firstName: 'Ana',
  lastName: 'Ruiz',
  role: 'CASEWORKER',
};

vi.mock('@/store/auth', () => ({
  useAuthStore: () => ({ user: admin, lang: 'en' }),
}));

const renderPresenter = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => useAdminUsersPresenter(), { wrapper });
};

describe('useAdminUsersPresenter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(usersApi.fetchUsers).mockResolvedValue([admin, caseworker]);
  });

  it('loads users and toggles the sort direction on a second click', async () => {
    const { result } = renderPresenter();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.userCount).toBe(2);

    act(() => result.current.sort.toggle('name'));
    expect(result.current.rows.map((u) => u.login)).toEqual(['admin', 'cw1']);

    act(() => result.current.sort.toggle('name'));
    expect(result.current.sort.direction).toBe('desc');
    expect(result.current.rows.map((u) => u.login)).toEqual(['cw1', 'admin']);
  });

  it('locks the role when an admin edits themselves', async () => {
    const { result } = renderPresenter();
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => result.current.form.startEdit(admin));
    expect(result.current.form.roleLocked).toBe(true);

    act(() => result.current.form.startEdit(caseworker));
    expect(result.current.form.roleLocked).toBe(false);
  });

  it('flags a taken login and sends nothing', async () => {
    const { result } = renderPresenter();
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => {
      result.current.form.open();
      result.current.form.setField('login', 'cw1');
    });
    await act(() => result.current.form.submit());

    expect(result.current.form.loginError).not.toBeNull();
    expect(usersApi.createUser).not.toHaveBeenCalled();
  });

  it('sends only the changed fields on update and closes the form', async () => {
    vi.mocked(usersApi.updateUser).mockResolvedValue({ ...caseworker, lang: 'es' });
    const { result } = renderPresenter();
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => result.current.form.startEdit(caseworker));
    act(() => result.current.form.setField('lang', 'es'));
    await act(() => result.current.form.submit());

    expect(usersApi.updateUser).toHaveBeenCalledWith(2, { lang: 'es' });
    expect(usersApi.resetUserPassword).not.toHaveBeenCalled();
    expect(result.current.form.isOpen).toBe(false);
  });

  it("keeps the delete dialog open with the server's reason on failure", async () => {
    vi.mocked(usersApi.deleteUser).mockRejectedValue(
      Object.assign(new Error('Request failed'), {
        isAxiosError: true,
        response: { data: { error: 'Cannot delete the last remaining admin' } },
      }),
    );
    const { result } = renderPresenter();
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => result.current.remove.request(caseworker));
    await act(() => result.current.remove.confirm());

    expect(result.current.remove.target).toBe(caseworker);
    expect(result.current.remove.error).toBe('Cannot delete the last remaining admin');
  });
});
