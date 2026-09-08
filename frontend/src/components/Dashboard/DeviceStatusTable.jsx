import React from 'react';
import { Link } from 'react-router-dom';
import Badge from '../common/Badge';

const ICONS = {
  router: '🔀', switch: '🔌', server: '🖥️', access_point: '📡', computer: '💻', mobile_phone: '📱',
};

function fmtBytes(bytes) {
  if (bytes == null) return '—';
  if (bytes >= 1e9) return (bytes / 1e9).toFixed(2) + ' GB';
  if (bytes >= 1e6) return (bytes / 1e6).toFixed(2) + ' MB';
  if (bytes >= 1e3) return (bytes / 1e3).toFixed(2) + ' KB';
  return bytes + ' B';
}

function fmtUptime(seconds) {
  if (seconds == null || seconds <= 0) return '—';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
}

function timeAgo(dateStr) {
  if (!dateStr) return '—';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (mins > 0) return `${mins}m ago`;
  return 'just now';
}

export default function DeviceStatusTable({ devices }) {
  if (!devices.length) {
    return (
      <div className="empty-state">
        <div className="empty-icon">🌐</div>
        <p>No devices found. Add devices to start monitoring.</p>
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Device</th>
            <th>IP</th>
            <th>Type</th>
            <th>Status</th>
            <th>CPU</th>
            <th>Memory</th>
            <th>BW In / Out</th>
            <th>System Uptime</th>
            <th>Status Time</th>
          </tr>
        </thead>
        <tbody>
          {devices.map((d) => (
            <tr key={d.id}>
              <td>
                <Link to={`/devices/${d.id}`} style={{ color: 'var(--color-primary)', fontWeight: 500 }}>
                  {ICONS[d.device_type] || '🔌'}&nbsp;{d.name}
                </Link>
                {d.location && (
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{d.location}</div>
                )}
              </td>
              <td className="td-mono">{d.ip_address}</td>
              <td>
                <span className="badge-type">{d.device_type.replace('_', ' ')}</span>
              </td>
              <td><Badge status={d.status} /></td>
              <td>{d.cpu_usage    != null ? `${d.cpu_usage.toFixed(1)}%`    : '—'}</td>
              <td>{d.memory_usage != null ? `${d.memory_usage.toFixed(1)}%` : '—'}</td>
              <td className="td-mono" style={{ fontSize: 11 }}>
                ↓{fmtBytes(d.bandwidth_in)} / ↑{fmtBytes(d.bandwidth_out)}
              </td>
              <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {fmtUptime(d.uptime)}
              </td>
              <td style={{ fontSize: 12 }}>
                {d.status === 'up' && d.up_since && (
                  <span style={{ color: 'var(--color-success)' }}>
                    ⬆ Up {timeAgo(d.up_since)}
                  </span>
                )}
                {d.status === 'down' && d.down_since && (
                  <span style={{ color: 'var(--color-danger)' }}>
                    ⬇ Down {timeAgo(d.down_since)}
                  </span>
                )}
                {d.status === 'unknown' && <span style={{ color: 'var(--text-muted)' }}>Unknown</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
