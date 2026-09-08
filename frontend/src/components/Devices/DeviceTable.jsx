import React from 'react';
import { Link } from 'react-router-dom';
import Badge from '../common/Badge';

const ICONS = {
  router: '🔀', switch: '🔌', server: '🖥️', access_point: '📡', computer: '💻',
};

function timeSince(dateStr) {
  if (!dateStr) return '—';
  const diff  = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60000);
  if (mins < 2) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  return new Date(dateStr).toLocaleString();
}

function fmtUptime(seconds) {
  if (seconds == null || seconds <= 0) return '—';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
}

export default function DeviceTable({ devices, deviceUptime = {}, isAdmin, onEdit, onDelete, onPoll }) {
  if (!devices.length) {
    return (
      <div className="empty-state">
        <div className="empty-icon">🌐</div>
        <p>
          No devices found.{' '}
          {isAdmin && 'Click "Add Device" to register your first device.'}
        </p>
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Device</th>
            <th>IP Address</th>
            <th>Type</th>
            <th>Location</th>
            <th>Status</th>
            <th>SNMP</th>
            <th>Uptime</th>
            <th>Last Seen</th>
            {isAdmin && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {devices.map((device) => (
            <tr key={device.id}>
              <td>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>{ICONS[device.device_type] || '🔌'}</span>
                  <Link to={`/devices/${device.id}`} style={{ color: 'var(--color-primary)', fontWeight: 500 }}>
                    {device.name}
                  </Link>
                </div>
              </td>
              <td className="td-mono">{device.ip_address}</td>
              <td>
                <span className="badge-type">{device.device_type.replace('_', ' ')}</span>
              </td>
              <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                {device.location || '—'}
              </td>
              <td><Badge status={device.status} /></td>
              <td className="td-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {device.device_type !== 'computer' ? device.snmp_community : '—'}
              </td>
              <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {fmtUptime(deviceUptime[device.id])}
              </td>
              <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {timeSince(device.last_seen)}
              </td>
              {isAdmin && (
                <td>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => onPoll(device)}
                      title="Poll now"
                    >↺</button>
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => onEdit(device)}
                    >Edit</button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => onDelete(device)}
                    >Delete</button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
