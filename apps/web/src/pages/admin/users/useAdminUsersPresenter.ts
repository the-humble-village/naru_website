// AI-assisted: see AI-ATTRIBUTION.md
/**
 * Presenter for the user-management screen.
 *
 * Owns every piece of state, query and mutation the screen needs and hands the
 * view an `AdminUsersViewModel`: data already shaped for display, plus the
 * handlers the view calls. The view renders it and nothing else.
 */
import {
  type TranslationKey,
  UserCreate,
  UserCreateSchema,
  UserPasswordResetSchema,
  UserRead,
  UserUpdate,
} from '@naru/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { usersApi } from '../../../api/users';
import { useTranslation } from '../../../hooks';
import { useAuthStore } from '../../../store/auth';
import {
  CHECKED_FIELDS,
  type CheckedField,
  EMPTY_FORM,
  FIELD_ERROR_KEYS,
  formFromUser,
  getErrorMessage,
  isValidEmail,
  isValidPassword,
  NOTHING_TOUCHED,
  preflight,
  REQUIRED_KEYS,
  type SortColumn,
  type SortDirection,
  sortUsers,
  type UserFormData,
} from './userModel';

export interface UserFormViewModel {
  isOpen: boolean;
  /** The user being edited, or null when creating one. */
  editingUser: UserRead | null;
  data: UserFormData;
  setField: <K extends keyof UserFormData>(key: K, value: UserFormData[K]) => void;
  /** The translated inline error for a field, or null while it is untouched or valid. */
  fieldError: (field: CheckedField) => string | null;
  isRequired: (field: CheckedField) => boolean;
  touchField: (field: CheckedField) => void;
  loginError: string | null;
  /** Leaving the login box marks it touched and asks the server whether it's free. */
  blurLogin: () => void;
  passwordError: string | null;
  blurPassword: () => void;
  confirmError: string | null;
  blurConfirm: () => void;
  /** An admin editing themselves can't change their own role. */
  roleLocked: boolean;
  /** The banner under the form after a failed save. */
  submitError: string | null;
  isSaving: boolean;
  open: () => void;
  startEdit: (user: UserRead) => void;
  cancel: () => void;
  submit: () => Promise<void>;
}

export interface UserDeleteViewModel {
  target: UserRead | null;
  error: string | null;
  isPending: boolean;
  request: (user: UserRead) => void;
  cancel: () => void;
  confirm: () => Promise<void>;
}

export interface AdminUsersViewModel {
  isLoading: boolean;
  loadError: Error | null;
  /** How many users there are, whatever the sort. */
  userCount: number;
  /** The table's rows, in the chosen order. */
  rows: UserRead[];
  sort: {
    column: SortColumn | null;
    direction: SortDirection;
    toggle: (column: SortColumn) => void;
  };
  isCurrentUser: (user: UserRead) => boolean;
  form: UserFormViewModel;
  remove: UserDeleteViewModel;
}

export const useAdminUsersPresenter = (): AdminUsersViewModel => {
  const { user: currentUser } = useAuthStore();
  const { t } = useTranslation();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRead | null>(null);
  const [formData, setFormData] = useState<UserFormData>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  // A field's error waits until it is first left (or the form is submitted), so
  // it doesn't fire on every keystroke of a half-typed address. After that it
  // updates live, clearing as soon as the value is fixed.
  const [touched, setTouched] = useState(NOTHING_TOUCHED);
  // Same rule for the password boxes: no "too short" or "don't match" while
  // they're half typed.
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [loginTouched, setLoginTouched] = useState(false);
  // The login last checked against the server, set when the field is left.
  const [checkedLogin, setCheckedLogin] = useState('');
  const [confirmTouched, setConfirmTouched] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<UserRead | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  // Null keeps the server's order until a header is clicked.
  const [sortColumn, setSortColumn] = useState<SortColumn | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const queryClient = useQueryClient();
  const invalidateUsers = () => queryClient.invalidateQueries({ queryKey: ['users'] });

  const {
    data: users = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ['users'],
    queryFn: usersApi.fetchUsers,
  });

  const createUserMutation = useMutation({
    mutationFn: usersApi.createUser,
    onSuccess: invalidateUsers,
  });

  const updateUserMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: UserUpdate }) => usersApi.updateUser(id, data),
    onSuccess: invalidateUsers,
  });

  // Password reset mutation (dedicated admin endpoint)
  const resetPasswordMutation = useMutation({
    mutationFn: ({ id, password }: { id: number; password: string }) =>
      usersApi.resetUserPassword(id, { password }),
    onSuccess: invalidateUsers,
  });

  // The loaded list can't see soft-deleted users, whose logins are still
  // reserved, so the server has the final word. Asked once the field is left
  // rather than per keystroke.
  const editingId = editingUser?.id;
  const { data: loginAvailability } = useQuery({
    queryKey: ['users', 'login-availability', checkedLogin, editingId],
    queryFn: () => usersApi.checkLoginAvailability(checkedLogin, editingId),
    enabled: showCreateForm && checkedLogin !== '' && checkedLogin !== editingUser?.login,
  });

  const deleteUserMutation = useMutation({
    mutationFn: (id: number) => usersApi.deleteUser(id),
    onSuccess: invalidateUsers,
  });

  const resetTouched = () => {
    setTouched(NOTHING_TOUCHED);
    setPasswordTouched(false);
    setConfirmTouched(false);
    setLoginTouched(false);
    setCheckedLogin('');
  };

  const trimmed: Record<CheckedField, string> = {
    email: formData.email.trim(),
    firstName: formData.firstName.trim(),
    lastName: formData.lastName.trim(),
  };

  // Required for a new user, and for an existing one who already has a value
  // (it can be changed, not removed). Accounts created before these fields were
  // required can still be edited without filling them in.
  const isRequired = (field: CheckedField): boolean =>
    editingUser === null || Boolean(editingUser[field]);

  const fieldProblem = (field: CheckedField): TranslationKey | null => {
    const value = trimmed[field];
    if (value === '') return isRequired(field) ? REQUIRED_KEYS[field] : null;
    if (field === 'email' && !isValidEmail(value)) return 'admin.invalid_email';
    return null;
  };

  const fieldError = (field: CheckedField): string | null => {
    const key = touched[field] ? fieldProblem(field) : null;
    return key ? t(key) : null;
  };

  /** The sentence to show for a field that failed `preflight`. */
  const fieldErrorMessage = (field: string): string => {
    const key = FIELD_ERROR_KEYS[field];
    return key ? t(key) : t('admin.invalid_form');
  };

  // The list check is instant and live; the server answer only applies while
  // the field still holds the login it was asked about.
  const loginProblem = ((): TranslationKey | null => {
    const login = formData.login;
    if (login === '') return 'admin.invalid_login';
    if (users.some((u) => u.login === login && u.id !== editingId)) return 'admin.login_taken';
    if (loginAvailability && checkedLogin === login && !loginAvailability.available) {
      return loginAvailability.deleted ? 'admin.login_taken_deleted' : 'admin.login_taken';
    }
    return null;
  })();
  const loginError = loginTouched && loginProblem ? t(loginProblem) : null;

  // A typo in a password nobody can see locks the user out, so it has to be
  // typed twice. Both blank is fine on edit: that keeps the current password.
  const passwordsMismatch = formData.password !== formData.confirmPassword;
  const confirmError = confirmTouched && passwordsMismatch ? t('admin.passwords_mismatch') : null;
  // Blank is only allowed on edit, where it means "keep the current password".
  const passwordInvalid =
    formData.password === '' ? editingUser === null : !isValidPassword(formData.password);
  const passwordError = passwordTouched && passwordInvalid ? t('admin.invalid_password') : null;

  /**
   * Flags every bad field under its input and moves focus to the first one;
   * returns false if submit should stop. The ids are the view's input ids.
   */
  const checkFields = (): boolean => {
    setTouched({ email: true, firstName: true, lastName: true });
    setLoginTouched(true);
    setPasswordTouched(true);
    setConfirmTouched(true);
    if (loginProblem) {
      document.getElementById('user-login')?.focus();
      return false;
    }
    const firstBad = CHECKED_FIELDS.find((field) => fieldProblem(field) !== null);
    if (firstBad) {
      document.getElementById(`user-${firstBad}`)?.focus();
      return false;
    }
    if (passwordInvalid) {
      document.getElementById('user-password')?.focus();
      return false;
    }
    if (passwordsMismatch) {
      document.getElementById('user-confirmPassword')?.focus();
      return false;
    }
    return true;
  };

  const closeForm = () => {
    setShowCreateForm(false);
    setEditingUser(null);
    setFormError(null);
    setFormData(EMPTY_FORM);
    resetTouched();
  };

  const handleCreate = async () => {
    setFormError(null);
    if (!checkFields()) return;
    const createData: UserCreate = {
      login: formData.login,
      email: trimmed.email,
      firstName: trimmed.firstName,
      lastName: trimmed.lastName,
      password: formData.password,
      role: formData.role,
      lang: formData.lang,
    };
    const invalid = preflight(UserCreateSchema, createData);
    if (invalid !== null) {
      setFormError(fieldErrorMessage(invalid));
      return;
    }

    try {
      await createUserMutation.mutateAsync(createData);
      closeForm();
    } catch (err) {
      setFormError(getErrorMessage(err, t('admin.try_again')));
    }
  };

  const handleUpdate = async () => {
    if (!editingUser) return;
    setFormError(null);
    if (!checkFields()) return;

    // Only send changed fields
    const dataToSave: UserUpdate = {};
    if (formData.login !== editingUser.login) {
      dataToSave.login = formData.login;
    }
    // Blank only gets past checkFields() for a user who never had that value, so
    // there's nothing to send.
    for (const field of CHECKED_FIELDS) {
      const value = trimmed[field];
      if (value !== '' && value !== (editingUser[field] ?? '')) {
        dataToSave[field] = value;
      }
    }
    if (formData.role !== editingUser.role) {
      dataToSave.role = formData.role;
    }
    if (formData.lang !== editingUser.lang) {
      dataToSave.lang = formData.lang;
    }

    // Checked before the update fires, so a too-short password cannot leave the
    // other field edits already saved while the reset half fails.
    if (formData.password) {
      const invalid = preflight(UserPasswordResetSchema, { password: formData.password });
      if (invalid !== null) {
        setFormError(fieldErrorMessage(invalid));
        return;
      }
    }

    try {
      if (Object.keys(dataToSave).length > 0) {
        await updateUserMutation.mutateAsync({ id: editingUser.id, data: dataToSave });
      }
      if (formData.password) {
        await resetPasswordMutation.mutateAsync({
          id: editingUser.id,
          password: formData.password,
        });
      }
      closeForm();
    } catch (err) {
      setFormError(getErrorMessage(err, t('admin.try_again')));
    }
  };

  const startEdit = (user: UserRead) => {
    setFormError(null);
    resetTouched();
    setEditingUser(user);
    setFormData(formFromUser(user));
    setShowCreateForm(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    try {
      await deleteUserMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
    } catch (err) {
      // Keep the dialog open so the server's reason (e.g. "Cannot delete the
      // last remaining admin") stays visible.
      setDeleteError(getErrorMessage(err, 'Failed to delete user'));
    }
  };

  const isCurrentUser = (user: UserRead) => currentUser?.id === user.id;

  const toggleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      setSortDirection((direction) => (direction === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const rows = useMemo(
    () => sortUsers(users, sortColumn, sortDirection),
    [users, sortColumn, sortDirection],
  );

  // Mirrors the server guard: an admin may not demote themselves out of ADMIN.
  const roleLocked =
    editingUser !== null && isCurrentUser(editingUser) && editingUser.role === 'ADMIN';

  return {
    isLoading,
    loadError: error,
    userCount: users.length,
    rows,
    sort: { column: sortColumn, direction: sortDirection, toggle: toggleSort },
    isCurrentUser,
    form: {
      isOpen: showCreateForm,
      editingUser,
      data: formData,
      setField: (key, value) => setFormData((prev) => ({ ...prev, [key]: value })),
      fieldError,
      isRequired,
      touchField: (field) => setTouched((prev) => ({ ...prev, [field]: true })),
      loginError,
      blurLogin: () => {
        setLoginTouched(true);
        setCheckedLogin(formData.login);
      },
      passwordError,
      blurPassword: () => setPasswordTouched(true),
      confirmError,
      blurConfirm: () => setConfirmTouched(true),
      roleLocked,
      submitError: formError,
      isSaving:
        createUserMutation.isPending ||
        updateUserMutation.isPending ||
        resetPasswordMutation.isPending,
      open: () => setShowCreateForm(true),
      startEdit,
      cancel: closeForm,
      submit: editingUser ? handleUpdate : handleCreate,
    },
    remove: {
      target: deleteTarget,
      error: deleteError,
      isPending: deleteUserMutation.isPending,
      request: (user) => {
        setDeleteError(null);
        setDeleteTarget(user);
      },
      cancel: () => {
        setDeleteTarget(null);
        setDeleteError(null);
      },
      confirm: confirmDelete,
    },
  };
};
