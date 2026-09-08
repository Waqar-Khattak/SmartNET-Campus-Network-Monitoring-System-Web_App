import React, { useState, useEffect, useCallback } from 'react';
import { dashboardAPI } from '../api/apiClient';
import StatsCard from '../components/Dashboard/StatsCard';
import DeviceStatusTable from '../components/Dashboard/DeviceStatusTable';
import BandwidthChart from '../components/Dashboard/BandwidthChart';
import AlertsPanel from '../components/Dashboard/AlertsPanel';
import Spinner from '../components/common/Spinner';
import { useInterval } from '../hooks/useInterval';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const [summary,       setSummary]       = useState(null);
  const [deviceStatuses, setDeviceStatuses] = useState([]);
  const [recentAlerts,  setRecentAlerts]  = useState([]);
  const [bandwidthData, setBandwidthData] = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [lastUpdated,   setLastUpdated]   = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const [summaryRes, statusesRes, alertsRes, bwRes] = await Promise.all([
        dashboardAPI.getSummary(),
        dashboardAPI.getDeviceStatuses(),
        dashboardAPI.getRecentAlerts(),
        dashboardAPI.getBandwidthHistory(),
      ]);
      setSummary(summaryRes.data);
      setDeviceStatuses(statusesRes.data);
      setRecentAlerts(alertsRes.data);
      setBandwidthData(bwRes.data);
      setLastUpdated(new Date());
    } catch {
      if (!loading) toast.error('Failed to refresh dashboard');
    } finally {
      setLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetchData(); }, [fetchData]);
  useInterval(fetchData, 15000); // auto-refresh every 15 seconds for real-time monitoring

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Network Dashboard</h1>
          <span className="text-muted text-sm">
            {lastUpdated ? `Last updated: ${lastUpdated.toLocaleTimeString()}` : ''}
          </span>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={fetchData}>
          ↺ Refresh
        </button>
      </div>

      {summary && (
        <div className="stats-grid">
          <StatsCard title="Total Devices" value={summary.devices.total}   icon="🌐" color="primary" />
          <StatsCard title="Online"        value={summary.devices.up}      icon="✅" color="success" />
          <StatsCard title="Offline"       value={summary.devices.down}    icon="❌" color="danger"  />
          <StatsCard
            title="Active Alerts"
            value={summary.alerts.active}
            icon="🔔"
            color="warning"
            badge={summary.alerts.critical > 0 ? `${summary.alerts.critical} critical` : null}
          />
        </div>
      )}

      <div className="dashboard-grid">
        {/* Left column */}
        <div>
          <div className="card">
            <div className="card-header">
              <h2>Device Status</h2>
              <span className="text-muted text-sm">{deviceStatuses.length} devices</span>
            </div>
            <DeviceStatusTable devices={deviceStatuses} />
          </div>

          <div className="card mt-4">
            <div className="card-header">
              <h2>Bandwidth Usage</h2>
              <span className="text-muted text-sm">Last hour</span>
            </div>
            <BandwidthChart data={bandwidthData} />
          </div>
        </div>

        {/* Right column */}
        <div>
          <div className="card">
            <div className="card-header">
              <h2>Recent Alerts</h2>
              <span className={`badge badge-${recentAlerts.length > 0 ? 'warning' : 'up'}`}>
                {recentAlerts.length} active
              </span>
            </div>
            <AlertsPanel alerts={recentAlerts} />
          </div>
        </div>
      </div>
    </div>
  );
}
