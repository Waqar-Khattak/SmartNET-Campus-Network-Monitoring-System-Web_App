# Smart Campus Network Monitoring System

A full-stack, **near-real-time network monitoring dashboard** for campus networks, built with **Python (FastAPI)** and **ReactJS**, using **SNMP** and **ICMP** to continuously monitor routers, switches, servers, access points, computers, and mobile phones.

## ✨ Key Features

| Feature | Details |
|---|---|
| 🔄 **Real-time Auto-Updates** | ICMP ping + SNMP polling every **30 seconds**, dashboard auto-refreshes every **15 seconds** |
| 📱 **Device Management** | Support for routers, switches, servers, access points, computers, and **mobile phones** |
| 📊 **Live Dashboard** | Real-time status grid, interactive bandwidth charts, live alerts panel |
| 🔔 **Smart Alerting** | Auto-generated alerts for device down, high CPU (70%), high memory (75%) with **auto-resolution** |
| 📧 **Email Notifications** | Real-time email alerts to administrators with HTML formatting |
| ⏱️ **Status Tracking** | Exact timestamps showing when devices went up/down |
| 📈 **Interactive Graphs** | Live CPU, memory, and bandwidth charts with real-time data (no more straight lines!) |
| 📊 **Historical Reports** | Per-device charts for CPU, memory, and bandwidth over customizable time ranges |
| 🔐 **Authentication** | JWT-based login with **admin** and **viewer** roles |
| 💾 **Database** | SQLite (default, zero config) or MySQL/MariaDB (production) |

### 🆕 Recent Improvements

- ✅ **Mobile Phone Support**: Track mobile devices with ICMP monitoring
- ✅ **Exact Up/Down Times**: See when each device changed status
- ✅ **Auto-Resolving Alerts**: Alerts automatically clear when issues are resolved
- ✅ **Enhanced Email Notifications**: Beautifully formatted HTML email alerts
- ✅ **Real-Time Graphs**: Bandwidth and metric charts update every 30 seconds
- ✅ **Faster Polling**: 30-second intervals for responsive monitoring
- ✅ **Lower Thresholds**: More sensitive alerting (70% CPU, 75% Memory)
- ✅ **Better UX**: Visual improvements, color-coded alerts, status indicators

---

## Project Structure

```
smart-campus-network-monitor/
├── backend/
│   ├── app.py                  # FastAPI application
│   ├── config.py               # Configuration (reads .env)
│   ├── requirements.txt
│   ├── .env                    # Environment variables
│   ├── models/                 # SQLAlchemy models
│   │   ├── user.py
│   │   ├── device.py
│   │   ├── metric.py
│   │   └── alert.py
│   ├── routes/                 # REST API blueprints
│   │   ├── auth.py
│   │   ├── devices.py
│   │   ├── metrics.py
│   │   ├── alerts.py
│   │   └── dashboard.py
│   └── services/               # Business logic
│       ├── icmp_service.py     # Subprocess ping
│       ├── snmp_service.py     # PySNMP hlapi
│       └── polling_service.py  # APScheduler background job
├── frontend/
│   ├── public/index.html
│   ├── src/
│   │   ├── App.jsx
│   │   ├── index.css           # Dark-theme global styles
│   │   ├── api/apiClient.js    # Axios + JWT interceptors
│   │   ├── contexts/AuthContext.jsx
│   │   ├── hooks/useInterval.js
│   │   ├── pages/              # Login, Dashboard, Devices, DeviceDetail, Alerts, Reports
│   │   └── components/         # Layout, Dashboard, Devices, common
│   ├── package.json
│   └── .env
└── database/
    ├── schema.sql              # MySQL DDL
    └── seed.sql                # Sample devices
```

---

## 🚀 Quick Start

### Upgrading from Previous Version?

If you have an existing installation, run the database migration:

```bash
cd backend
python migrate_db.py
```

This adds the new `down_since` and `up_since` columns and `mobile_phone` device type.

Then restart your services and update `.env` with email settings (see [.env.example](.env.example)).

### Fresh Installation

### 1 — Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn app:app --host 0.0.0.0 --port 5000 --reload
```

The FastAPI server starts at **http://localhost:5000**.  
On first run it creates the SQLite database and seeds a default admin user.

**Default login:** `admin` / `admin123`

---

### 2 — Frontend

```bash
cd frontend
npm install
npm start
```

The React app opens at **http://localhost:3000**.

---

## Production – MySQL Setup

1. Create the database and tables:
   ```bash
   mysql -u root -p < database/schema.sql
   ```
2. (Optional) Insert sample devices:
   ```bash
   mysql -u root -p < database/seed.sql
   ```
3. Update `backend/.env`:
   ```
   DB_TYPE=mysql
   DB_USER=root
   DB_PASSWORD=your_password
   DB_HOST=localhost
   DB_PORT=3306
   DB_NAME=campus_monitor
   ```

---

## Environment Variables (`backend/.env`)

See [.env.example](.env.example) for a complete configuration template.

| Variable | Default | Description |
|---|---|---|
| `SECRET_KEY` | (set a strong value) | Application secret |
| `JWT_SECRET_KEY` | (set a strong value) | JWT signing key |
| `DB_TYPE` | `sqlite` | `sqlite` or `mysql` |
| `POLLING_INTERVAL` | `30` | ⭐ Seconds between polls (lowered to 30 for real-time updates) |
| `CPU_ALERT_THRESHOLD` | `70` | ⭐ CPU % that triggers a warning alert (lowered for sensitivity) |
| `MEMORY_ALERT_THRESHOLD` | `75` | ⭐ Memory % that triggers a warning alert (lowered for sensitivity) |
| `SNMP_TIMEOUT` | `2` | SNMP request timeout (s) |
| `ICMP_TIMEOUT` | `2` | Ping timeout (s) |
| `MAIL_ENABLED` | `false` | ⭐ Enable email notifications (`true`/`false`) |
| `MAIL_SERVER` | `smtp.gmail.com` | ⭐ SMTP server address |
| `MAIL_PORT` | `587` | ⭐ SMTP port (587 for TLS) |
| `MAIL_USE_TLS` | `true` | ⭐ Use TLS encryption |
| `MAIL_USERNAME` | — | ⭐ SMTP username (email address) |
| `MAIL_PASSWORD` | — | ⭐ SMTP password (use App Password for Gmail) |
| `MAIL_FROM` | `MAIL_USERNAME` | ⭐ From address for emails |
| `MAIL_ADMIN_RECIPIENTS` | — | ⭐ Comma-separated admin email addresses |

### 📧 Setting Up Email Notifications

1. For **Gmail**:
   - Enable 2-Step Verification at https://myaccount.google.com/security
   - Generate App Password at https://myaccount.google.com/apppasswords
   - Use the 16-character App Password as `MAIL_PASSWORD`
   
2. Update `.env`:
   ```bash
   MAIL_ENABLED=true
   MAIL_USERNAME=your-email@gmail.com
   MAIL_PASSWORD=your-16-char-app-password
   MAIL_ADMIN_RECIPIENTS=admin1@example.com,admin2@example.com
   ```

3. Restart backend: `sudo systemctl restart campusnet`

See [SETUP_GUIDE.md](SETUP_GUIDE.md) for detailed instructions.

---

## REST API Reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/login` | — | Obtain JWT token |
| GET | `/api/auth/me` | JWT | Current user info |
| GET | `/api/devices/` | JWT | List all devices |
| POST | `/api/devices/` | admin | Add a device |
| PUT | `/api/devices/{id}` | admin | Update a device |
| DELETE | `/api/devices/{id}` | admin | Delete a device |
| POST | `/api/devices/{id}/poll` | JWT | Trigger immediate poll |
| GET | `/api/metrics/device/{id}` | JWT | Historical metrics (params: `type`, `hours`, `limit`) |
| GET | `/api/metrics/device/{id}/latest` | JWT | Latest metric per type |
| GET | `/api/alerts/` | JWT | List alerts (params: `resolved`, `severity`, `device_id`) |
| POST | `/api/alerts/{id}/resolve` | admin | Resolve one alert |
| POST | `/api/alerts/resolve-all` | admin | Resolve all active alerts |
| GET | `/api/dashboard/summary` | JWT | Device/alert counts |
| GET | `/api/dashboard/device-statuses` | JWT | All devices with latest metrics |
| GET | `/api/dashboard/bandwidth-history` | JWT | Last-hour bandwidth for active devices |

---

## SNMP OIDs Monitored

| Metric | OID |
|---|---|
| System Uptime | `1.3.6.1.2.1.1.3.0` |
| CPU Load | `1.3.6.1.2.1.25.3.3.1.2.1` |
| Memory Total | `1.3.6.1.2.1.25.2.3.1.5.1` |
| Memory Used | `1.3.6.1.2.1.25.2.3.1.6.1` |
| Interface In Octets | `1.3.6.1.2.1.2.2.1.10.1` |
| Interface Out Octets | `1.3.6.1.2.1.2.2.1.16.1` |

---

## Technology Stack

- **Backend:** Python 3.10+, FastAPI, Uvicorn, SQLAlchemy, PyJWT, APScheduler, PySNMP, PyMySQL
- **Frontend:** React 18, React Router v6, Recharts, Axios, react-hot-toast
- **Database:** SQLite (dev) / MySQL 8.0 (production)
- **Protocols:** SNMP v2c (via pysnmp), ICMP (via system `ping`)

---

## 🐛 Troubleshooting

### Graphs Show Straight Lines
- **Wait 5-10 minutes** for data collection after adding a device
- Verify device has **SNMP enabled** (for routers/switches/servers)
- Check **SNMP community string** is correct
- Test manually: `snmpwalk -v2c -c public <device-ip>`

### No Alerts Showing Up
- Lower thresholds in `.env`: `CPU_ALERT_THRESHOLD=50.0`
- Check logs: `journalctl -u campusnet -f`
- Verify polling is running: Check "Last Updated" time on dashboard

### Email Notifications Not Working
- Ensure `MAIL_ENABLED=true` in `.env`
- For Gmail: Use **App Password**, not your regular password
- Check `MAIL_ADMIN_RECIPIENTS` is set correctly
- Test email: See [SETUP_GUIDE.md](SETUP_GUIDE.md) for testing instructions
- Check logs: `tail -f backend/logs/app.log`

### Devices Not Auto-Updating
- Check service status: `systemctl status campusnet`
- Verify polling scheduler started: Check logs for "Polling scheduler started"
- Restart service: `sudo systemctl restart campusnet`

For more troubleshooting help, see [SETUP_GUIDE.md](SETUP_GUIDE.md).

---

## Security Notes

- Change `SECRET_KEY` and `JWT_SECRET_KEY` before deploying to production.
- The dashboard is restricted to authenticated users with JWT tokens.
- Admin role required for write operations (add/edit/delete devices, resolve/delete alerts).
- SNMP community strings are stored in the database; use read-only communities.
