// AI-assisted: see AI-ATTRIBUTION.md
import { UserRead } from '@naru/shared';
import { describe, expect, it } from 'vitest';
import {
  formatUserName,
  formFromUser,
  getErrorMessage,
  sortUsers,
} from '@/pages/admin/users/userModel';

const user = (overrides: Partial<UserRead>): UserRead => ({
  id: 1,
  localId: null,
  login: 'login',
  email: null,
  firstName: null,
  lastName: null,
  role: 'CASEWORKER',
  lang: 'en',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  ...overrides,
});

describe('formatUserName', () => {
  it('joins first and last name', () => {
    expect(formatUserName(user({ firstName: 'Ana', lastName: 'Ruiz' }))).toBe('Ana Ruiz');
  });

  it('falls back to the login when there is no name', () => {
    expect(formatUserName(user({ login: 'cw1' }))).toBe('cw1');
  });
});

describe('formFromUser', () => {
  it('blanks the password and turns null fields into empty strings', () => {
    const form = formFromUser(user({ login: 'cw1', firstName: 'Ana', role: 'SUPERVISOR' }));
    expect(form).toEqual({
      login: 'cw1',
      email: '',
      firstName: 'Ana',
      lastName: '',
      password: '',
      confirmPassword: '',
      role: 'SUPERVISOR',
      lang: 'en',
    });
  });
});

describe('getErrorMessage', () => {
  it("prefers the API body's error over axios' generic message", () => {
    const err = Object.assign(new Error('Request failed with status code 400'), {
      isAxiosError: true,
      response: { data: { error: 'Cannot delete the last remaining admin' } },
    });
    expect(getErrorMessage(err, 'fallback')).toBe('Cannot delete the last remaining admin');
  });

  it('uses the fallback when there is nothing better', () => {
    expect(getErrorMessage('boom', 'fallback')).toBe('fallback');
  });
});

describe('sortUsers', () => {
  const users = [
    user({ id: 1, firstName: 'Zoe', role: 'CASEWORKER' }),
    user({ id: 2, firstName: 'Ana', role: 'ADMIN' }),
    user({ id: 3, firstName: 'Bea', role: 'CASEWORKER' }),
  ];
  const ids = (list: UserRead[]) => list.map((u) => u.id);

  it("keeps the server's order with no column", () => {
    expect(sortUsers(users, null, 'asc')).toBe(users);
  });

  it('sorts by name either way', () => {
    expect(ids(sortUsers(users, 'name', 'asc'))).toEqual([2, 3, 1]);
    expect(ids(sortUsers(users, 'name', 'desc'))).toEqual([1, 3, 2]);
  });

  it('sorts by role rank, keeping names alphabetical within a role', () => {
    expect(ids(sortUsers(users, 'role', 'asc'))).toEqual([2, 3, 1]);
    expect(ids(sortUsers(users, 'role', 'desc'))).toEqual([3, 1, 2]);
  });
});
