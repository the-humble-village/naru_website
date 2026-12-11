// AI-assisted: see AI-ATTRIBUTION.md
/**
 * Model for the user-management screen: the form's shape, its validation rules
 * and the table's sort order, as plain functions with no React or network.
 *
 * The presenter (`useAdminUsersPresenter`) holds state and calls these; the
 * view never imports this file except for types.
 */
import { Role, type TranslationKey, UserCreateSchema, UserRead } from '@naru/shared';
import axios from 'axios';
import { z } from 'zod';
import { parseZodErrors } from '../../../hooks/useFieldErrors';

export interface UserFormData {
  login: string;
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  confirmPassword: string;
  role: Role;
  lang: string;
}

export const EMPTY_FORM: UserFormData = {
  login: '',
  email: '',
  firstName: '',
  lastName: '',
  password: '',
  confirmPassword: '',
  role: 'CASEWORKER',
  lang: 'en',
};

/** The form's starting values when editing an existing user. */
export const formFromUser = (user: UserRead): UserFormData => ({
  login: user.login,
  email: user.email || '',
  firstName: user.firstName || '',
  lastName: user.lastName || '',
  password: '', // Blank means "keep the current password"
  confirmPassword: '',
  role: user.role,
  lang: user.lang,
});

/**
 * Pull the server's message out of an API failure.
 *
 * The backend error handler responds with `{ error: string }` (see app.ts
 * onError), so domain messages such as "Cannot delete the last remaining admin"
 * only live on the response body — axios' own `.message` is just
 * "Request failed with status code 400".
 */
export const getErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: string } | undefined;
    if (data?.error) return data.error;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
};

/**
 * A plain sentence for each field the user form can get wrong. Zod's own
 * messages ("String must contain at least 12 character(s)") aren't fit to show,
 * and gluing the field name on front ("email: Invalid email") read worse.
 */
export const FIELD_ERROR_KEYS: Partial<Record<string, TranslationKey>> = {
  login: 'admin.invalid_login',
  email: 'admin.invalid_email',
  firstName: 'admin.first_name_required',
  lastName: 'admin.last_name_required',
  password: 'admin.invalid_password',
};

/** Fields checked inline, under the input, in the order they appear on the form. */
export type CheckedField = 'email' | 'firstName' | 'lastName';
export const CHECKED_FIELDS: CheckedField[] = ['email', 'firstName', 'lastName'];
export const NOTHING_TOUCHED: Record<CheckedField, boolean> = {
  email: false,
  firstName: false,
  lastName: false,
};
export const REQUIRED_KEYS: Record<CheckedField, TranslationKey> = {
  email: 'admin.email_required',
  firstName: 'admin.first_name_required',
  lastName: 'admin.last_name_required',
};

/**
 * Validate against the shared schema before hitting the network, returning the
 * name of the first field that fails, or null if the payload is good.
 *
 * The save button is an onClick, not a submit, so the `minLength` attributes on
 * these inputs never trigger browser validation — without this the first sign
 * that a password is too short is a 400 from the server. Reusing the schema
 * keeps the client rule from drifting away from the server's.
 */
export const preflight = <T>(schema: z.ZodType<T>, data: unknown): string | null => {
  const result = schema.safeParse(data);
  if (result.success) return null;
  return Object.keys(parseZodErrors(result.error))[0] ?? '';
};

/**
 * The shared schema's own email rule, so the inline check can't drift from the
 * one the server enforces.
 */
export const isValidEmail = (email: string): boolean =>
  UserCreateSchema.shape.email.safeParse(email).success;

/** Likewise the server's password rule (length), checked as it is typed. */
export const isValidPassword = (password: string): boolean =>
  UserCreateSchema.shape.password.safeParse(password).success;

export const formatUserName = (user: UserRead): string => {
  const parts = [user.firstName, user.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : user.login;
};

export type SortColumn = 'name' | 'role';
export type SortDirection = 'asc' | 'desc';

// Ascending role order runs down the hierarchy, Admin first.
const ROLE_RANK: Record<Role, number> = { ADMIN: 0, SUPERVISOR: 1, CASEWORKER: 2 };

/** A sorted copy of `users`; a null column keeps the server's order. */
export const sortUsers = (
  users: UserRead[],
  column: SortColumn | null,
  direction: SortDirection,
): UserRead[] => {
  if (!column) return users;
  const byName = (a: UserRead, b: UserRead) =>
    formatUserName(a).localeCompare(formatUserName(b), undefined, {
      sensitivity: 'base',
      numeric: true,
    });
  const sign = direction === 'asc' ? 1 : -1;
  return [...users].sort((a, b) => {
    if (column === 'role') {
      // Within a role, users stay alphabetical whichever way the roles run.
      return sign * (ROLE_RANK[a.role] - ROLE_RANK[b.role]) || byName(a, b);
    }
    return sign * byName(a, b);
  });
};
