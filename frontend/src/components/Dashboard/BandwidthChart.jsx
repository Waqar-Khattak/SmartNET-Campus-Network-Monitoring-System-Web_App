import React from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from 'recharts';

const COLORS = ['#58a6ff', '#3fb950', '#d29922', '#f85149', '#a371f7'];

function fmtBytes(v) {
  if (v >= 1e6) return (v / 1e6).toFixed(1) + 'M';
  if (v >= 1e3) return (v / 1e3).toFixed(1) + 'K';
  return String(v);
}

/** Merge per-device bandwidth series into a flat array keyed by time string. */
function buildChartData(bandwidthData) {
  if (!bandwidthData?.length) return [];
  const map = {};

  bandwidthData.forEach((device) => {
    const process = (series, suffix) => {
      series?.forEach((m) => {
        const time = new Date(m.timestamp).toLocaleTimeString('en-US', {
          hour: '2-digit', minute: '2-digit',
        });
        if (!map[time]) map[time] = { time };
        map[time][`${device.device_name}${suffix}`] = m.value;
      });
    };
    process(device.bandwidth_in,  '_in');
    process(device.bandwidth_out, '_out');
  });

  return Object.values(map).sort((a, b) => a.time.localeCompare(b.time));
}

export default function BandwidthChart({ data }) {
  if (!data?.length) {
    return (
      <div className="empty-state chart-container">
        <div className="empty-icon">📊</div>
        <p>No bandwidth data yet. Data appears after the first poll cycle.</p>
      </div>
    );
  }

  const chartData = buildChartData(data);

  return (
    <div className="chart-container">
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
          <YAxis tickFormatter={fmtBytes} tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
          <Tooltip
            contentStyle={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 6,
              fontSize: 12,
            }}
            formatter={(v) => [fmtBytes(v) + 'B/s']}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {data.map((device, idx) => [
            <Line
              key={`${device.device_name}_in`}
              type="monotone"
              dataKey={`${device.device_name}_in`}
              stroke={COLORS[idx % COLORS.length]}
              dot={false}
              strokeWidth={1.5}
              name={`${device.device_name} ↓`}
            />,
            <Line
              key={`${device.device_name}_out`}
              type="monotone"
              dataKey={`${device.device_name}_out`}
              stroke={COLORS[idx % COLORS.length]}
              strokeDasharray="5 5"
              dot={false}
              strokeWidth={1.5}
              name={`${device.device_name} ↑`}
            />,
          ])}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
