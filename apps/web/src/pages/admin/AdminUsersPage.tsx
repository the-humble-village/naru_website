// AI-assisted: see AI-ATTRIBUTION.md
import React from 'react';
import { AdminUsersView } from './users/AdminUsersView';
import { useAdminUsersPresenter } from './users/useAdminUsersPresenter';

/**
 * AdminUsersPage - User management interface for admins.
 *
 * Model-view-presenter: the presenter owns state, queries and handlers, the view
 * renders what it is given, and this page only connects the two.
 */
export const AdminUsersPage: React.FC = () => {
  const viewModel = useAdminUsersPresenter();
  return <AdminUsersView {...viewModel} />;
};

export default AdminUsersPage;
