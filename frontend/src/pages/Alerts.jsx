import React, { useState, useEffect, useCallback } from 'react';
import { alertsAPI } from '../api/apiClient';
import Spinner from '../components/common/Spinner';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days  = Math.floor(hours / 24);
  if (days  > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (mins  > 0) return `${mins}m ago`;
  return 'just now';
}

export default function Alerts() {
  const [alerts,  setAlerts]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter,  setFilter]  = useState({ resolved: '', severity: '' });
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const fetchAlerts = useCallback(async () => {
    try {
      const params = { limit: 200 };
      if (filter.resolved !== '') params.resolved = filter.resolved;
      if (filter.severity)         params.severity = filter.severity;
      const res = await alertsAPI.getAll(params);
      setAlerts(res.data);
    } catch {
      toast.error('Failed to load alerts');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { fetchAlerts(); }, [fetchAlerts]);

  const handleResolve = async (id) => {
    try {
      await alertsAPI.resolve(id);
      toast.success('Alert resolved');
      fetchAlerts();
    } catch {
      toast.error('Failed to resolve alert');
    }
  };

  const handleResolveAll = async () => {
    if (!window.confirm('Mark ALL active alerts as resolved?')) return;
    try {
      await alertsAPI.resolveAll();
      toast.success('All alerts resolved');
      fetchAlerts();
    } catch {
      toast.error('Failed to resolve alerts');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this alert?')) return;
    try {
      await alertsAPI.delete(id);
      toast.success('Alert deleted');
      fetchAlerts();
    } catch {
      toast.error('Failed to delete alert');
    }
  };

  const activeCount = alerts.filter((a) => !a.is_resolved).length;

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Alerts</h1>
          <span className="text-muted text-sm">
            {activeCount} active · {alerts.length} total
          </span>
        </div>
        {isAdmin && activeCount > 0 && (
          <button className="btn btn-secondary" onClick={handleResolveAll}>
            ✓ Resolve All
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <label>Status</label>
        <select
          value={filter.resolved}
          onChange={(e) => setFilter((f) => ({ ...f, resolved: e.target.value }))}
        >
          <option value="">All</option>
          <option value="false">Active</option>
          <option value="true">Resolved</option>
        </select>

        <label>Severity</label>
        <select
          value={filter.severity}
          onChange={(e) => setFilter((f) => ({ ...f, severity: e.target.value }))}
        >
          <option value="">All</option>
          <option value="critical">Critical</option>
          <option value="warning">Warning</option>
          <option value="info">Info</option>
        </select>
      </div>

      <div className="card">
        {alerts.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">✅</div>
            <p>No alerts match the current filters.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Severity</th>
                  <th>Device</th>
                  <th>Type</th>
                  <th>Message</th>
                  <th>Time</th>
                  <th>Status</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {alerts.map((alert) => (
                  <tr key={alert.id}>
                    <td>
                      <span className={`badge badge-${alert.severity}`}>{alert.severity}</span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{alert.device_name}</div>
                      <div className="td-mono text-muted text-xs">{alert.device_ip}</div>
                    </td>
                    <td style={{ fontSize: 12 }}>
                      {alert.alert_type.replace(/_/g, ' ')}
                    </td>
                    <td style={{ fontSize: 13, maxWidth: 300 }}>{alert.message}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {timeAgo(alert.created_at)}
                    </td>
                    <td>
                      <span className={`badge badge-${alert.is_resolved ? 'unknown' : 'down'}`}>
                        {alert.is_resolved ? 'resolved' : 'active'}
                      </span>
                    </td>
                    {isAdmin && (
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          {!alert.is_resolved && (
                            <button
                              className="btn btn-sm btn-success"
                              onClick={() => handleResolve(alert.id)}
                              title="Resolve"
                            >✓</button>
                          )}
                          <button
                            className="btn btn-sm btn-danger"
                            onClick={() => handleDelete(alert.id)}
                            title="Delete"
                          >×</button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
