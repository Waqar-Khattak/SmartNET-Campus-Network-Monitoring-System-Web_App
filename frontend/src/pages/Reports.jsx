import React, { useState, useEffect } from 'react';
import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { devicesAPI, metricsAPI } from '../api/apiClient';
import Spinner from '../components/common/Spinner';
import toast from 'react-hot-toast';

const TOOLTIP_STYLE = {
  background: 'var(--bg-card)',
  border: '1px solid var(--border)',
  borderRadius: 6,
  fontSize: 12,
};

export default function Reports() {
  const [devices,        setDevices]        = useState([]);
  const [selectedDevice, setSelectedDevice] = useState('');
  const [timeRange,      setTimeRange]      = useState(24);
  const [metrics,        setMetrics]        = useState([]);
  const [loading,        setLoading]        = useState(false);
  const [devicesLoading, setDevicesLoading] = useState(true);

  // Load device list on mount
  useEffect(() => {
    devicesAPI.getAll()
      .then((res) => {
        setDevices(res.data);
        if (res.data.length > 0) setSelectedDevice(String(res.data[0].id));
      })
      .catch(() => toast.error('Failed to load devices'))
      .finally(() => setDevicesLoading(false));
  }, []);

  // Reload metrics when selection changes
  useEffect(() => {
    if (!selectedDevice) return;
    setLoading(true);
    metricsAPI.getDeviceMetrics(selectedDevice, { hours: timeRange, limit: 300 })
      .then((res) => setMetrics(res.data))
      .catch(() => toast.error('Failed to load metrics'))
      .finally(() => setLoading(false));
  }, [selectedDevice, timeRange]);

  const fmtTime = (ts) => {
    const d = new Date(ts);
    if (timeRange <= 1)
      return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const cpuData = metrics.filter((m) => m.metric_type === 'cpu_usage')
    .map((m) => ({ time: fmtTime(m.timestamp), value: m.value }));

  const memData = metrics.filter((m) => m.metric_type === 'memory_usage')
    .map((m) => ({ time: fmtTime(m.timestamp), value: m.value }));

  const bwIn  = metrics.filter((m) => m.metric_type === 'bandwidth_in');
  const bwOut = metrics.filter((m) => m.metric_type === 'bandwidth_out');
  const bwData = bwIn.map((m, i) => ({
    time: fmtTime(m.timestamp),
    download: parseFloat((m.value / 1024).toFixed(2)),
    upload:   bwOut[i] ? parseFloat((bwOut[i].value / 1024).toFixed(2)) : 0,
  }));
  const reachabilityData = metrics.filter((m) => m.metric_type === 'reachability')
    .map((m) => ({ time: fmtTime(m.timestamp), value: m.value > 0 ? 1 : 0 }));

  const hasData = cpuData.length > 0 || memData.length > 0 || bwData.length > 0 || reachabilityData.length > 0;

  // ── Export helpers ────────────────────────────────────────────
  const exportCSV = () => {
    if (!hasData) return;
    const deviceName = devices.find((d) => String(d.id) === String(selectedDevice))?.name || 'device';
    const rows = metrics.map((m) => ({
      device: deviceName,
      metric_type: m.metric_type,
      value: m.value,
      unit: m.unit,
      timestamp: m.timestamp,
    }));
    const header = ['device', 'metric_type', 'value', 'unit', 'timestamp'].join(',');
    const csv = [header, ...rows.map((r) =>
      [r.device, r.metric_type, r.value, r.unit, r.timestamp].join(',')
    )].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `${deviceName}_metrics_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPDF = () => {
    window.print();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Reports</h1>
          <span className="text-muted text-sm">Historical performance data</span>
        </div>
        {hasData && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary" onClick={exportCSV} title="Export data as CSV">
              ⬇ Export CSV
            </button>
            <button className="btn btn-secondary" onClick={exportPDF} title="Print / Save as PDF">
              🖨 Export PDF
            </button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <label>Device</label>
        <select
          value={selectedDevice}
          onChange={(e) => setSelectedDevice(e.target.value)}
          style={{ maxWidth: 240 }}
        >
          {devices.map((d) => (
            <option key={d.id} value={d.id}>{d.name} ({d.ip_address})</option>
          ))}
        </select>

        <label>Time Range</label>
        <select value={timeRange} onChange={(e) => setTimeRange(Number(e.target.value))}>
          <option value={1}>Last 1 hour</option>
          <option value={6}>Last 6 hours</option>
          <option value={24}>Last 24 hours</option>
          <option value={168}>Last 7 days</option>
        </select>
      </div>

      {loading ? <Spinner /> : !hasData ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">📊</div>
            <p>No metrics data for this device and time range.</p>
            <p style={{ marginTop: 8 }}>Make sure the device is active and has been polled at least once.</p>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {cpuData.length > 0 && (
            <div className="card">
              <div className="card-header"><h2>CPU Usage (%)</h2></div>
              <div style={{ padding: '16px 20px' }}>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={cpuData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} interval="preserveStartEnd" />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Line type="monotone" dataKey="value" stroke="#58a6ff" dot={false} name="CPU %" strokeWidth={1.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {memData.length > 0 && (
            <div className="card">
              <div className="card-header"><h2>Memory Usage (%)</h2></div>
              <div style={{ padding: '16px 20px' }}>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={memData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} interval="preserveStartEnd" />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Line type="monotone" dataKey="value" stroke="#3fb950" dot={false} name="Memory %" strokeWidth={1.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {bwData.length > 0 && (
            <div className="card">
              <div className="card-header"><h2>Bandwidth (KB)</h2></div>
              <div style={{ padding: '16px 20px' }}>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={bwData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} interval="preserveStartEnd" />
                    <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="download" fill="#58a6ff" name="Download (KB)" />
                    <Bar dataKey="upload"   fill="#3fb950" name="Upload (KB)"   />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {reachabilityData.length > 0 && (
            <div className="card">
              <div className="card-header"><h2>Reachability History</h2></div>
              <div style={{ padding: '16px 20px' }}>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={reachabilityData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} interval="preserveStartEnd" />
                    <YAxis domain={[0, 1]} ticks={[0, 1]} tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Line type="monotone" dataKey="value" stroke="#d29922" dot={false} name="Reachable" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
