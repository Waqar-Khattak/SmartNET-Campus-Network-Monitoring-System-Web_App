import React, { useState, useEffect, useCallback } from 'react';
import { authAPI } from '../api/apiClient';
import Modal from '../components/common/Modal';
import Spinner from '../components/common/Spinner';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

const EMPTY_FORM = { username: '', password: '', role: 'viewer' };

export default function Users() {
  const [users,      setUsers]      = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [showModal,  setShowModal]  = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [form,       setForm]       = useState(EMPTY_FORM);
  const [editForm,   setEditForm]   = useState({ role: 'viewer', password: '' });
  const [passwordForm, setPasswordForm] = useState({ newPassword: '', confirmPassword: '' });
  const [submitting, setSubmitting] = useState(false);
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);
  const { user: me } = useAuth();

  const fetchUsers = useCallback(async () => {
    try {
      const res = await authAPI.getUsers();
      setUsers(res.data);
    } catch {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.username.trim() || !form.password.trim()) {
      toast.error('Username and password are required');
      return;
    }
    setSubmitting(true);
    try {
      await authAPI.createUser(form);
      toast.success(`User "${form.username}" created`);
      setShowModal(false);
      setForm(EMPTY_FORM);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create user');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (u) => {
    if (!window.confirm(`Delete user "${u.username}"? This cannot be undone.`)) return;
    try {
      await authAPI.deleteUser(u.id);
      toast.success(`User "${u.username}" deleted`);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete user');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (!me) return;
    if (passwordForm.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setPasswordSubmitting(true);
    try {
      await authAPI.updateUser(me.id, { password: passwordForm.newPassword });
      toast.success('Password updated successfully');
      setPasswordForm({ newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update password');
    } finally {
      setPasswordSubmitting(false);
    }
  };

  const openEditModal = (u) => {
    setSelectedUser(u);
    setEditForm({ role: u.role, password: '' });
    setShowEditModal(true);
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;
    try {
      const payload = {};
      if (editForm.role !== selectedUser.role) payload.role = editForm.role;
      if (editForm.password.trim()) payload.password = editForm.password.trim();
      if (Object.keys(payload).length === 0) {
        toast.error('No changes to save');
        return;
      }
      await authAPI.updateUser(selectedUser.id, payload);
      toast.success(`User "${selectedUser.username}" updated`);
      setShowEditModal(false);
      setSelectedUser(null);
      setEditForm({ role: 'viewer', password: '' });
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update user');
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">User Management</h1>
          <p className="page-subtitle">{users.length} registered user{users.length !== 1 ? 's' : ''}</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm(EMPTY_FORM); setShowModal(true); }}>
          + Add User
        </button>
      </div>

      {me && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-header"><h2>Change Your Password</h2></div>
          <div style={{ padding: 20 }}>
            <form onSubmit={handlePasswordChange} className="device-form">
              <div className="form-group">
                <label>New Password</label>
                <input
                  type="password"
                  className="form-input"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  placeholder="Minimum 6 characters"
                />
              </div>
              <div className="form-group">
                <label>Confirm Password</label>
                <input
                  type="password"
                  className="form-input"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  placeholder="Re-enter password"
                />
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={passwordSubmitting}>
                  {passwordSubmitting ? 'Updating…' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Users Table */}
      <div className="card">
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Username</th>
                <th>Role</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td style={{ color: 'var(--text-muted)' }}>{u.id}</td>
                  <td>
                    <span style={{ fontWeight: 600 }}>{u.username}</span>
                    {u.id === me?.id && (
                      <span style={{
                        marginLeft: 8, fontSize: 11, background: 'var(--accent-blue)',
                        color: '#fff', borderRadius: 4, padding: '1px 6px',
                      }}>
                        You
                      </span>
                    )}
                  </td>
                  <td>
                    <span className={`badge ${u.role === 'admin' ? 'badge-up' : 'badge-unknown'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(u)}>
                        Edit
                      </button>
                      {u.id !== me?.id ? (
                        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(u)}>
                          Delete
                        </button>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create User Modal */}
      {showModal && (
        <Modal title="Create New User" onClose={() => setShowModal(false)}>
          <form onSubmit={handleCreate} className="device-form">
            <div className="form-group">
              <label>Username</label>
              <input
                className="form-input"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="e.g. jsmith"
                autoFocus
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                className="form-input"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 6 characters"
              />
            </div>
            <div className="form-group">
              <label>Role</label>
              <select
                className="form-input"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <option value="viewer">Viewer (read-only)</option>
                <option value="admin">Admin (full access)</option>
              </select>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Creating…' : 'Create User'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit User Modal */}
      {showEditModal && selectedUser && (
        <Modal title={`Edit ${selectedUser.username}`} onClose={() => setShowEditModal(false)}>
          <form onSubmit={handleEdit} className="device-form">
            <div className="form-group">
              <label>Role</label>
              <select
                className="form-input"
                value={editForm.role}
                onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
              >
                <option value="viewer">Viewer</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="form-group">
              <label>New Password (optional)</label>
              <input
                type="password"
                className="form-input"
                value={editForm.password}
                onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                placeholder="Leave blank to keep current password"
              />
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save Changes
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
