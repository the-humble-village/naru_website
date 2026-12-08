// AI-assisted: see AI-ATTRIBUTION.md
/**
 * View for the user-management screen.
 *
 * Renders an `AdminUsersViewModel` and calls its handlers. It holds no state and
 * makes no requests; translation is its only hook, because wording is display.
 */
import { Role } from '@naru/shared';
import React from 'react';
import { Link } from 'react-router-dom';
import { RoleGate } from '../../../components/RoleGate';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { NameInput } from '../../../components/ui/NameInput';
import { useTranslation } from '../../../hooks';
import { formatDate } from '../../../utils/datetime';
import type { AdminUsersViewModel, UserFormViewModel } from './useAdminUsersPresenter';
import { type CheckedField, formatUserName, type SortColumn } from './userModel';

const SORT_FOCUS =
  'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-hv-green focus-visible:ring-offset-2';

const SELF_ROLE_TITLE = 'You cannot change your own admin role. Ask another admin to do it.';
const SELF_DELETE_TITLE = 'You cannot delete your own account';

const inputClass = (error: string | null) =>
  `w-full px-3 py-2 border rounded-md focus:outline-hidden focus:ring-2 focus:ring-hv-accent ${
    error ? 'border-red-500' : 'border-hv-border-input'
  }`;

const FieldError: React.FC<{ id: string; error: string | null }> = ({ id, error }) =>
  error ? (
    <p id={id} className="text-red-500 text-sm mt-1">
      {error}
    </p>
  ) : null;

const PageHeader: React.FC = () => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mb-6">
      <h1 className="text-2xl font-serif font-bold text-hv-charcoal">
        {t('common.user_management')}
      </h1>
      <Link to="/admin" className="text-hv-terracotta hover:underline transition-colors">
        ← {t('common.back_to_admin')}
      </Link>
    </div>
  );
};

const UserForm: React.FC<{ form: UserFormViewModel }> = ({ form }) => {
  const { t } = useTranslation();
  const { data, editingUser, setField } = form;

  /** Props shared by the inline-checked inputs: blur tracking, a11y and the error border. */
  const checkedInputProps = (field: CheckedField) => {
    const error = form.fieldError(field);
    const required = form.isRequired(field);
    return {
      onBlur: () => form.touchField(field),
      required,
      'aria-required': required,
      'aria-invalid': error ? true : undefined,
      'aria-describedby': error ? `user-${field}-error` : undefined,
      className: inputClass(error),
    };
  };

  const requiredMark = (field: CheckedField) =>
    form.isRequired(field) ? <span className="text-red-500"> *</span> : null;

  return (
    <div className="p-6 border-b border-hv-border bg-hv-page">
      <h3 className="text-lg font-serif font-semibold text-hv-charcoal mb-4">
        {editingUser ? t('admin.edit_user_title') : t('common.create_new_user')}
      </h3>
      <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="user-login" className="block text-sm font-medium text-hv-charcoal mb-1">
              {t('common.col_login')} <span className="text-red-500">*</span>
            </label>
            <input
              id="user-login"
              placeholder={t('admin.placeholder_login')}
              type="text"
              value={data.login}
              onChange={(e) => setField('login', e.target.value)}
              onBlur={form.blurLogin}
              className={inputClass(form.loginError)}
              required
              aria-invalid={form.loginError ? true : undefined}
              aria-describedby={form.loginError ? 'user-login-error' : undefined}
              autoComplete="off"
            />
            <FieldError id="user-login-error" error={form.loginError} />
          </div>
          <div>
            <label htmlFor="user-email" className="block text-sm font-medium text-hv-charcoal mb-1">
              {t('common.col_email')}
              {requiredMark('email')}
            </label>
            <input
              id="user-email"
              placeholder={t('admin.placeholder_email')}
              type="email"
              value={data.email}
              onChange={(e) => setField('email', e.target.value)}
              autoComplete="off"
              {...checkedInputProps('email')}
            />
            <FieldError id="user-email-error" error={form.fieldError('email')} />
          </div>
          <div>
            <label
              htmlFor="user-firstName"
              className="block text-sm font-medium text-hv-charcoal mb-1"
            >
              {t('common.first_name')}
              {requiredMark('firstName')}
            </label>
            <NameInput
              id="user-firstName"
              placeholder={t('admin.placeholder_first_name')}
              value={data.firstName}
              onChange={(e) => setField('firstName', e.target.value)}
              {...checkedInputProps('firstName')}
            />
            <FieldError id="user-firstName-error" error={form.fieldError('firstName')} />
          </div>
          <div>
            <label
              htmlFor="user-lastName"
              className="block text-sm font-medium text-hv-charcoal mb-1"
            >
              {t('common.last_name')}
              {requiredMark('lastName')}
            </label>
            <NameInput
              id="user-lastName"
              placeholder={t('admin.placeholder_last_name')}
              value={data.lastName}
              onChange={(e) => setField('lastName', e.target.value)}
              {...checkedInputProps('lastName')}
            />
            <FieldError id="user-lastName-error" error={form.fieldError('lastName')} />
          </div>
          <div>
            <label
              htmlFor="user-password"
              className="block text-sm font-medium text-hv-charcoal mb-1"
            >
              {editingUser ? (
                t('common.new_password')
              ) : (
                <>
                  {t('common.password')} <span className="text-red-500">*</span>
                </>
              )}
            </label>
            <input
              id="user-password"
              type="password"
              value={data.password}
              onChange={(e) => setField('password', e.target.value)}
              onBlur={form.blurPassword}
              className={inputClass(form.passwordError)}
              aria-invalid={form.passwordError ? true : undefined}
              aria-describedby={form.passwordError ? 'user-password-error' : undefined}
              required={!editingUser}
              minLength={12}
              autoComplete="new-password"
              placeholder={
                editingUser ? t('admin.placeholder_password_keep') : t('admin.placeholder_password')
              }
            />
            <FieldError id="user-password-error" error={form.passwordError} />
            {/* The create case needs its own hint: the edit-only version below
                meant a new user's first sign that 12 is required was a 400. */}
            <p className="text-xs text-hv-gray mt-1">
              {editingUser
                ? 'Leave blank to keep the current password. At least 12 characters to reset it. Resetting a password signs the user out on all devices.'
                : 'At least 12 characters.'}
            </p>
          </div>
          <div>
            <label
              htmlFor="user-confirmPassword"
              className="block text-sm font-medium text-hv-charcoal mb-1"
            >
              {editingUser ? (
                t('common.confirm_new_password')
              ) : (
                <>
                  {t('common.confirm_password')} <span className="text-red-500">*</span>
                </>
              )}
            </label>
            <input
              id="user-confirmPassword"
              type="password"
              value={data.confirmPassword}
              onChange={(e) => setField('confirmPassword', e.target.value)}
              onBlur={form.blurConfirm}
              className={inputClass(form.confirmError)}
              required={!editingUser || data.password !== ''}
              aria-invalid={form.confirmError ? true : undefined}
              aria-describedby={form.confirmError ? 'user-confirmPassword-error' : undefined}
              autoComplete="new-password"
            />
            <FieldError id="user-confirmPassword-error" error={form.confirmError} />
          </div>
          <div>
            <label htmlFor="user-role" className="block text-sm font-medium text-hv-charcoal mb-1">
              {t('common.col_role')}
            </label>
            <select
              id="user-role"
              value={data.role}
              onChange={(e) => setField('role', e.target.value as Role)}
              disabled={form.roleLocked}
              title={form.roleLocked ? SELF_ROLE_TITLE : undefined}
              className="w-full px-3 py-2 border border-hv-border-input rounded-md focus:outline-hidden focus:ring-2 focus:ring-hv-accent disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="CASEWORKER">{t('role.caseworker')}</option>
              <option value="SUPERVISOR">{t('role.supervisor')}</option>
              <option value="ADMIN">{t('role.admin')}</option>
            </select>
            {form.roleLocked && <p className="text-xs text-hv-gray mt-1">{SELF_ROLE_TITLE}</p>}
          </div>
          <div>
            <label
              htmlFor="user-language"
              className="block text-sm font-medium text-hv-charcoal mb-1"
            >
              {t('admin.language')}
            </label>
            <select
              id="user-language"
              value={data.lang}
              onChange={(e) => setField('lang', e.target.value)}
              className="w-full px-3 py-2 border border-hv-border-input rounded-md focus:outline-hidden focus:ring-2 focus:ring-hv-accent"
            >
              <option value="en">{t('lang.english')}</option>
              <option value="es">{t('lang.spanish')}</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end space-x-3">
          <button
            type="button"
            onClick={form.cancel}
            className="px-4 py-2 text-hv-gray border border-hv-border rounded-md hover:bg-hv-page transition-colors"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={form.submit}
            disabled={form.isSaving}
            className="px-4 py-2 bg-hv-terracotta text-white rounded-md hover:bg-hv-terracotta-hover disabled:opacity-50 transition-colors"
          >
            {form.isSaving
              ? t('common.saving')
              : editingUser
                ? t('common.update_user')
                : t('common.create_user')}
          </button>
        </div>
        {form.submitError && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3">
            <p className="text-hv-crisis text-sm" role="alert">
              {editingUser ? t('admin.update_user_failed') : t('admin.create_user_failed')}{' '}
              {form.submitError}
            </p>
          </div>
        )}
      </form>
    </div>
  );
};

export const AdminUsersView: React.FC<AdminUsersViewModel> = ({
  isLoading,
  loadError,
  userCount,
  rows,
  sort,
  isCurrentUser,
  form,
  remove,
}) => {
  const { t } = useTranslation();

  const roleName = (role: Role) => {
    switch (role) {
      case 'ADMIN':
        return t('role.admin');
      case 'SUPERVISOR':
        return t('role.supervisor');
      case 'CASEWORKER':
        return t('role.caseworker');
    }
  };

  const sortableHeader = (column: SortColumn, label: string) => {
    const sorted = sort.column === column;
    return (
      <th
        scope="col"
        aria-sort={sorted ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}
        className="px-6 py-3 text-left text-xs font-medium text-hv-sage uppercase tracking-wider"
      >
        <button
          type="button"
          onClick={() => sort.toggle(column)}
          className={`inline-flex items-center gap-1 rounded-sm uppercase tracking-wider hover:text-hv-charcoal ${SORT_FOCUS}`}
        >
          {label}
          <span aria-hidden="true" className="text-hv-gray">
            {sorted ? (sort.direction === 'asc' ? '▲' : '▼') : '⇅'}
          </span>
        </button>
      </th>
    );
  };

  if (isLoading) {
    return (
      <div>
        <PageHeader />
        <div className="bg-white p-6 rounded-xl border border-hv-border">
          <p className="text-hv-gray">Loading users...</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div>
        <PageHeader />
        <div className="bg-white p-6 rounded-xl border border-hv-border">
          <p className="text-red-600">Failed to load users: {loadError.message}</p>
        </div>
      </div>
    );
  }

  return (
    <RoleGate requiredRole="ADMIN">
      <div>
        <PageHeader />

        <div className="bg-white rounded-xl border border-hv-border">
          <div className="flex justify-between items-center p-6 border-b border-hv-border">
            <h2 className="text-lg font-serif font-semibold text-hv-charcoal">
              {t('admin.users')} ({userCount})
            </h2>
            <button
              onClick={form.open}
              className="bg-hv-terracotta text-white px-4 py-2 rounded-md hover:bg-hv-terracotta-hover transition-colors"
            >
              {t('common.add_user')}
            </button>
          </div>

          {form.isOpen && <UserForm form={form} />}

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-hv-page">
                <tr>
                  {sortableHeader('name', t('common.col_name'))}
                  <th className="px-6 py-3 text-left text-xs font-medium text-hv-sage uppercase tracking-wider">
                    {t('common.col_email')}
                  </th>
                  {sortableHeader('role', t('common.col_role'))}
                  <th className="px-6 py-3 text-left text-xs font-medium text-hv-sage uppercase tracking-wider">
                    {t('admin.language')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-hv-sage uppercase tracking-wider">
                    {t('common.col_created')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-hv-sage uppercase tracking-wider">
                    {t('common.col_actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-hv-border">
                {rows.map((user) => (
                  <tr key={user.id} className="hover:bg-hv-page">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-medium text-hv-charcoal">
                        {formatUserName(user)}
                        {isCurrentUser(user) && (
                          <span className="ml-2 text-xs font-normal text-hv-gray">
                            ({t('common.you')})
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-hv-sage">
                      {user.email || '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          user.role === 'ADMIN'
                            ? 'bg-red-100 text-red-800'
                            : user.role === 'SUPERVISOR'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-green-100 text-green-800'
                        }`}
                      >
                        {roleName(user.role)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-hv-sage">
                      {user.lang === 'en' ? t('lang.english') : t('lang.spanish')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-hv-sage">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm space-x-3">
                      <button
                        onClick={() => form.startEdit(user)}
                        className="text-hv-terracotta hover:underline transition-colors"
                      >
                        {t('admin.edit_entity_title')}
                      </button>
                      <button
                        onClick={() => remove.request(user)}
                        disabled={isCurrentUser(user) || remove.isPending}
                        title={
                          isCurrentUser(user) ? SELF_DELETE_TITLE : `Delete ${formatUserName(user)}`
                        }
                        className="text-hv-crisis hover:underline disabled:opacity-50 disabled:cursor-not-allowed disabled:no-underline transition-colors"
                      >
                        {t('common.delete')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {userCount === 0 && (
            <div className="p-6 text-center text-hv-gray">
              No users found. Create your first user to get started.
            </div>
          )}
        </div>

        {remove.target && (
          <ConfirmDialog
            open
            title="Delete user"
            confirmLabel="Delete"
            busy={remove.isPending}
            message={
              <div className="space-y-2">
                <p>
                  Delete <strong>{formatUserName(remove.target)}</strong> ({remove.target.login})?
                  They will immediately lose access and will no longer be able to sign in.
                </p>
                {remove.error && <p className="text-hv-crisis font-medium">{remove.error}</p>}
              </div>
            }
            warning={
              remove.target.role === 'ADMIN'
                ? 'This is an admin account. The last remaining admin cannot be deleted.'
                : undefined
            }
            onConfirm={remove.confirm}
            onCancel={remove.cancel}
          />
        )}
      </div>
    </RoleGate>
  );
};
