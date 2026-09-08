import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { devicesAPI, metricsAPI, alertsAPI } from '../api/apiClient';
import Badge from '../components/common/Badge';
import Spinner from '../components/common/Spinner';
import { useInterval } from '../hooks/useInterval';
import toast from 'react-hot-toast';

const DEVICE_ICONS = {
  router: '🔀', switch: '🔌', server: '🖥️', access_point: '📡', computer: '💻', mobile_phone: '📱',
};

/* ── Metric card with optional progress bar ─────────────────────── */
function MetricCard({ label, value, unit, useBar }) {
  const pct = useBar && value != null ? Math.min(value, 100) : 0;
  const barClass = pct >= 90 ? 'progress-danger' : pct >= 70 ? 'progress-warning' : 'progress-success';

  return (
    <div className="metric-card">
      <div className="metric-card-label">{label}</div>
      <div>
        <span className="metric-card-value">
          {value != null ? value.toFixed(1) : '—'}
        </span>
        {value != null && unit && <span className="metric-card-unit">{unit}</span>}
      </div>
      {useBar && value != null && (
        <div className="progress-bar">
          <div className={`progress-bar-fill ${barClass}`} style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}

/* ── Simple recharts line chart ─────────────────────────────────── */
function SimpleChart({ data, dataKey, color, label, unit }) {
  if (!data.length) {
    return (
      <div className="empty-state" style={{ padding: '20px 0' }}>
        <p>No data available yet</p>
      </div>
    );
  }
  return (
    <ResponsiveContainer width="100%" height={180}>
      <LineChart data={data} margin={{ top: 5, right: 16, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
        <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} domain={[0, 'auto']} />
        <Tooltip
          contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 6 }}
          formatter={(v) => [`${v.toFixed(2)}${unit || ''}`, label]}
        />
        <Line type="monotone" dataKey={dataKey} stroke={color} dot={false} strokeWidth={1.5} />
      </LineChart>
    </ResponsiveContainer>
  );
}

/* ── Main page ───────────────────────────────────────────────────── */
export default function DeviceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [device,        setDevice]        = useState(null);
  const [latestMetrics, setLatestMetrics] = useState({});
  const [cpuHistory,    setCpuHistory]    = useState([]);
  const [memHistory,    setMemHistory]    = useState([]);
  const [bwHistory,     setBwHistory]     = useState([]);
  const [reachabilityHistory, setReachabilityHistory] = useState([]);
  const [deviceAlerts,  setDeviceAlerts]  = useState([]);
  const [loading,       setLoading]       = useState(true);

  const fmtTime = (ts) =>
    new Date(ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const fetchData = useCallback(async () => {
    try {
      const [deviceRes, latestRes, cpuRes, memRes, bwInRes, bwOutRes, reachRes, alertsRes] =
        await Promise.all([
          devicesAPI.getById(id),
          metricsAPI.getLatestMetrics(id),
          metricsAPI.getDeviceMetrics(id, { type: 'cpu_usage',    hours: 1 }),
          metricsAPI.getDeviceMetrics(id, { type: 'memory_usage', hours: 1 }),
          metricsAPI.getDeviceMetrics(id, { type: 'bandwidth_in', hours: 1 }),
          metricsAPI.getDeviceMetrics(id, { type: 'bandwidth_out',hours: 1 }),
          metricsAPI.getDeviceMetrics(id, { type: 'reachability', hours: 6 }),
          alertsAPI.getAll({ device_id: id, limit: 30 }),
        ]);

      setDevice(deviceRes.data);
      setLatestMetrics(latestRes.data);
      setCpuHistory(cpuRes.data.map((m) => ({ time: fmtTime(m.timestamp), value: m.value })));
      setMemHistory(memRes.data.map((m) => ({ time: fmtTime(m.timestamp), value: m.value })));

      // Merge bandwidth in/out by timestamp
      const bwMap = {};
      bwInRes.data.forEach((m)  => { bwMap[m.timestamp] = { time: fmtTime(m.timestamp), in:  m.value }; });
      bwOutRes.data.forEach((m) => {
        if (bwMap[m.timestamp]) bwMap[m.timestamp].out = m.value;
        else bwMap[m.timestamp] = { time: fmtTime(m.timestamp), out: m.value };
      });
      setBwHistory(Object.values(bwMap));
      setReachabilityHistory(reachRes.data.map((m) => ({
        time: fmtTime(m.timestamp),
        value: m.value > 0 ? 1 : 0,
      })));

      setDeviceAlerts(alertsRes.data);
    } catch (err) {
      if (err.response?.status === 404) {
        toast.error('Device not found');
        navigate('/devices');
      } else {
        toast.error('Failed to load device data');
      }
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useInterval(fetchData, 30000);

  const handlePoll = async () => {
    try {
      toast.loading('Polling device…', { id: 'poll' });
      await devicesAPI.poll(id);
      toast.success('Poll triggered', { id: 'poll' });
      setTimeout(fetchData, 2500);
    } catch {
      toast.error('Poll failed', { id: 'poll' });
    }
  };

  if (loading) return <Spinner />;
  if (!device) return null;

  const icon = DEVICE_ICONS[device.device_type] || '🔌';
  const showSNMP = device.device_type !== 'computer' && device.device_type !== 'mobile_phone';

  // Calculate status time display
  const statusTimeDisplay = () => {
    if (device.status === 'up' && device.up_since) {
      return `Up since ${new Date(device.up_since).toLocaleString()}`;
    } else if (device.status === 'down' && device.down_since) {
      return `Down since ${new Date(device.down_since).toLocaleString()}`;
    } else if (device.last_seen) {
      return `Last seen ${new Date(device.last_seen).toLocaleString()}`;
    }
    return '—';
  };

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
            <span style={{ fontSize: 26 }}>{icon}</span>
            <h1 style={{ marginBottom: 0 }}>{device.name}</h1>
            <Badge status={device.status} />
          </div>
          <span className="text-muted text-sm">
            <Link to="/devices" style={{ color: 'var(--text-secondary)' }}>Devices</Link>
            {' / '}{device.name}
          </span>
        </div>
        <button className="btn btn-secondary" onClick={handlePoll}>↺ Poll Now</button>
      </div>

      {/* Device info */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header"><h2>Device Information</h2></div>
        <div className="device-info-grid">
          {[
            ['IP Address',      <span className="td-mono">{device.ip_address}</span>],
            ['Type',            device.device_type.replace('_', ' ')],
            ['Location',        device.location || '—'],
            ['Status',          <Badge status={device.status} />],
            ['Status Time',     statusTimeDisplay()],
            ['SNMP Community',  showSNMP ? <span className="td-mono">{device.snmp_community}</span> : 'N/A'],
            ['SNMP Version',    showSNMP ? `v${device.snmp_version}` : 'N/A'],
            ['SNMP Port',       showSNMP ? <span className="td-mono">{device.snmp_port}</span> : 'N/A'],
          ].map(([lbl, val]) => (
            <div key={lbl} className="device-info-item">
              <span className="device-info-label">{lbl}</span>
              <span className="device-info-value">{val}</span>
            </div>
          ))}
          {device.description && (
            <div className="device-info-item" style={{ gridColumn: '1/-1' }}>
              <span className="device-info-label">Description</span>
              <span className="device-info-value">{device.description}</span>
            </div>
          )}
        </div>
      </div>

      {/* Latest metric cards */}
      <div className="metric-cards">
        <MetricCard label="CPU Usage"     value={latestMetrics.cpu_usage?.value}     unit="%" useBar />
        <MetricCard label="Memory Usage"  value={latestMetrics.memory_usage?.value}  unit="%" useBar />
        <MetricCard
          label="Bandwidth In"
          value={latestMetrics.bandwidth_in  ? latestMetrics.bandwidth_in.value  / 1024 : null}
          unit=" KB"
        />
        <MetricCard
          label="Bandwidth Out"
          value={latestMetrics.bandwidth_out ? latestMetrics.bandwidth_out.value / 1024 : null}
          unit=" KB"
        />
        <MetricCard
          label="Uptime"
          value={latestMetrics.uptime ? latestMetrics.uptime.value / 3600 : null}
          unit="h"
        />
      </div>

      {/* Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        {showSNMP && (
          <>
            <div className="card">
              <div className="card-header"><h2>CPU Usage (1 h)</h2></div>
              <div style={{ padding: '0 0 12px' }}>
                <SimpleChart data={cpuHistory} dataKey="value" color="#58a6ff" label="CPU" unit="%" />
              </div>
            </div>
            <div className="card">
              <div className="card-header"><h2>Memory Usage (1 h)</h2></div>
              <div style={{ padding: '0 0 12px' }}>
                <SimpleChart data={memHistory} dataKey="value" color="#3fb950" label="Memory" unit="%" />
              </div>
            </div>
          </>
        )}

        <div className="card">
          <div className="card-header"><h2>Reachability</h2></div>
          <div style={{ padding: '0 0 12px' }}>
            <SimpleChart data={reachabilityHistory} dataKey="value" color="#d29922" label="Reachable" unit="" />
          </div>
        </div>
      </div>

      {showSNMP && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        </div>
      )}

      {/* Alert history */}
      <div className="card">
        <div className="card-header">
          <h2>Alert History</h2>
          <span className="text-muted text-sm">{deviceAlerts.length} records</span>
        </div>
        {deviceAlerts.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">✅</div>
            <p>No alerts for this device.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Severity</th>
                  <th>Type</th>
                  <th>Message</th>
                  <th>Created</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {deviceAlerts.map((alert) => (
                  <tr key={alert.id}>
                    <td><span className={`badge badge-${alert.severity}`}>{alert.severity}</span></td>
                    <td style={{ fontSize: 12 }}>{alert.alert_type.replace('_', ' ')}</td>
                    <td style={{ fontSize: 13 }}>{alert.message}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {new Date(alert.created_at).toLocaleString()}
                    </td>
                    <td>
                      <span className={`badge badge-${alert.is_resolved ? 'unknown' : 'down'}`}>
                        {alert.is_resolved ? 'resolved' : 'active'}
                      </span>
                    </td>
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
