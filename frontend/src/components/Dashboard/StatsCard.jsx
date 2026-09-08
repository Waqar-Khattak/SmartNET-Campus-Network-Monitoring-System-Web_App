import React from 'react';

export default function StatsCard({ title, value, icon, color, badge }) {
  return (
    <div className="stats-card">
      <div className="stats-card-header">
        <span className="stats-card-title">{title}</span>
        <span className="stats-card-icon">{icon}</span>
      </div>
      <div className={`stats-card-value color-${color}`}>{value ?? '—'}</div>
      {badge && <div className="stats-card-badge">{badge}</div>}
    </div>
  );
}
