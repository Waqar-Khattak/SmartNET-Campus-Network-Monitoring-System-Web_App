import axios from 'axios';
import toast from 'react-hot-toast';

let warningTimer = null;
let expiryTimer = null;

const apiClient = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

const clearSessionTracking = () => {
  if (warningTimer) window.clearTimeout(warningTimer);
  if (expiryTimer) window.clearTimeout(expiryTimer);
  warningTimer = null;
  expiryTimer = null;
};

export const scheduleSessionTracking = () => {
  clearSessionTracking();
  const token = localStorage.getItem('access_token');
  if (!token) return;

  try {
    const payload = JSON.parse(window.atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    const expiresAt = Number(payload.exp || 0) * 1000;
    const now = Date.now();
    const warningInMs = expiresAt - now - 5 * 60 * 1000;
    const expiryInMs = expiresAt - now;

    if (warningInMs > 0) {
      warningTimer = window.setTimeout(() => {
        toast('Your session will expire in 5 minutes. Please save your work.', { id: 'session-warning', icon: '⏳' });
      }, warningInMs);
    }

    if (expiryInMs > 0) {
      expiryTimer = window.setTimeout(() => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }, expiryInMs);
    }
  } catch {
    // ignore malformed tokens
  }
};

// Attach JWT token to every request
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    scheduleSessionTracking();
  }
  return config;
});

// Redirect to login on 401 (expired) or 422 (malformed / stale token)
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 422) {
      clearSessionTracking();
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export { clearSessionTracking };
export default apiClient;

// ── Auth ─────────────────────────────────────────────────────────
export const authAPI = {
  login:      (data) => apiClient.post('/auth/login', data),
  me:         ()     => apiClient.get('/auth/me'),
  getUsers:   ()     => apiClient.get('/auth/users'),
  createUser: (data) => apiClient.post('/auth/users', data),
  updateUser: (id, data) => apiClient.put(`/auth/users/${id}`, data),
  deleteUser: (id)   => apiClient.delete(`/auth/users/${id}`),
};

// ── Devices ───────────────────────────────────────────────────────
export const devicesAPI = {
  getAll:   ()        => apiClient.get('/devices/'),
  getById:  (id)      => apiClient.get(`/devices/${id}`),
  create:   (data)    => apiClient.post('/devices/', data),
  update:   (id,data) => apiClient.put(`/devices/${id}`, data),
  delete:   (id)      => apiClient.delete(`/devices/${id}`),
  poll:     (id)      => apiClient.post(`/devices/${id}/poll`),
};

// ── Metrics ───────────────────────────────────────────────────────
export const metricsAPI = {
  getDeviceMetrics: (deviceId, params) => apiClient.get(`/metrics/device/${deviceId}`, { params }),
  getLatestMetrics: (deviceId)         => apiClient.get(`/metrics/device/${deviceId}/latest`),
  getSummary:       ()                 => apiClient.get('/metrics/summary'),
};

// ── Alerts ────────────────────────────────────────────────────────
export const alertsAPI = {
  getAll:     (params) => apiClient.get('/alerts/', { params }),
  getCount:   ()       => apiClient.get('/alerts/count'),
  resolve:    (id)     => apiClient.post(`/alerts/${id}/resolve`),
  resolveAll: ()       => apiClient.post('/alerts/resolve-all'),
  delete:     (id)     => apiClient.delete(`/alerts/${id}`),
};

// ── Dashboard ─────────────────────────────────────────────────────
export const dashboardAPI = {
  getSummary:        () => apiClient.get('/dashboard/summary'),
  getRecentAlerts:   () => apiClient.get('/dashboard/recent-alerts'),
  getDeviceStatuses: () => apiClient.get('/dashboard/device-statuses'),
  getBandwidthHistory: () => apiClient.get('/dashboard/bandwidth-history'),
};
