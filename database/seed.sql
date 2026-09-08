-- =============================================================
-- Smart Campus Network Monitor – Seed Data
-- Run AFTER schema.sql
-- NOTE: The FastAPI app auto-creates the admin user on first run.
--       These sample devices are for testing/demo purposes.
-- =============================================================

USE campus_monitor;

-- Sample network devices (adjust IPs to match your lab environment)
INSERT INTO devices (name, ip_address, device_type, snmp_community, location, description) VALUES
  ('Core Router',          '192.168.1.1',   'router',       'public', 'Server Room',          'Main campus core router'),
  ('Distribution Switch',  '192.168.1.2',   'switch',       'public', 'Building A',           'L3 distribution switch'),
  ('Access Switch A1',     '192.168.1.3',   'switch',       'public', 'Building A – Floor 1', 'Access layer switch'),
  ('Web Server',           '192.168.1.10',  'server',       'public', 'Server Room',          'Campus web & portal server'),
  ('File Server',          '192.168.1.11',  'server',       'public', 'Server Room',          'NFS / SMB file server'),
  ('AP – Building A F1',   '192.168.1.20',  'access_point', 'public', 'Building A – Floor 1', 'Wi-Fi AP (802.11ac)'),
  ('AP – Building B F1',   '192.168.1.21',  'access_point', 'public', 'Building B – Floor 1', 'Wi-Fi AP (802.11ac)'),
  ('Admin PC',             '192.168.1.100', 'computer',     'public', 'Admin Office',         'IT administrator workstation'),
  ('Library PC 1',         '192.168.1.101', 'computer',     'public', 'Library',              'Student workstation');
