import React from 'react';

/**
 * status: 'up' | 'down' | 'unknown' | 'critical' | 'warning' | 'info'
 * label:  optional override text
 */
export default function Badge({ status, label }) {
  return (
    <span className={`badge badge-${status}`}>
      {label || status}
    </span>
  );
}
