import React from 'react';
import { Link } from 'react-router-dom';

function timeAgo(dateStr) {
  const diff  = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days  = Math.floor(hours / 24);
  if (days  > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (mins  > 0) return `${mins}m ago`;
  return 'just now';
}

export default function AlertsPanel({ alerts }) {
  if (!alerts?.length) {
    return (
      <div className="empty-state">
        <div className="empty-icon">✅</div>
        <p>No active alerts. All systems normal.</p>
      </div>
    );
  }

  // Count alerts by severity
  const criticalCount = alerts.filter(a => a.severity === 'critical').length;
  const warningCount = alerts.filter(a => a.severity === 'warning').length;

  return (
    <div className="alerts-panel">
      {criticalCount > 0 && (
        <div style={{
          padding: '8px 12px',
          marginBottom: '8px',
          background: 'rgba(248, 81, 73, 0.1)',
          border: '1px solid var(--color-danger)',
          borderRadius: '6px',
          fontSize: '13px',
          fontWeight: '600',
          color: 'var(--color-danger)',
        }}>
          🚨 {criticalCount} Critical Alert{criticalCount > 1 ? 's' : ''} - Immediate attention required!
        </div>
      )}
      {alerts.map((alert) => (
        <div key={alert.id} className="alert-item">
          <div className={`alert-indicator ${alert.severity}`} />
          <div className="alert-content">
            <div className="alert-message">{alert.message}</div>
            <div className="alert-meta">
              <span>{alert.device_name}</span>
              <span>·</span>
              <span>{timeAgo(alert.created_at)}</span>
            </div>
          </div>
        </div>
      ))}
      <div style={{ padding: '12px 16px', textAlign: 'center', borderTop: '1px solid var(--border)' }}>
        <Link to="/alerts" className="text-sm" style={{ color: 'var(--color-primary)' }}>
          View all alerts →
        </Link>
      </div>
    </div>
  );
}
