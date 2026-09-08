import React, { useState } from 'react';

const DEVICE_TYPES  = ['router', 'switch', 'server', 'access_point', 'computer', 'mobile_phone'];
const SNMP_VERSIONS = ['1', '2c', '3'];

const IP_REGEX = /^(\d{1,3}\.){3}\d{1,3}$/;

export default function DeviceForm({ device, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    name:           device?.name           || '',
    ip_address:     device?.ip_address     || '',
    device_type:    device?.device_type    || 'router',
    snmp_community: device?.snmp_community || 'public',
    snmp_version:   device?.snmp_version   || '2c',
    snmp_port:      device?.snmp_port      || 161,
    location:       device?.location       || '',
    description:    device?.description    || '',
    is_active:      device?.is_active !== false,
  });

  const [errors, setErrors] = useState({});

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: '' }));
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim())           e.name       = 'Name is required';
    if (!form.ip_address.trim())     e.ip_address = 'IP address is required';
    else if (!IP_REGEX.test(form.ip_address))
                                     e.ip_address = 'Invalid IPv4 address';
    if (!form.device_type)           e.device_type= 'Device type is required';
    return e;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    onSubmit({ ...form, snmp_port: Number(form.snmp_port) });
  };

  const showSNMP = form.device_type !== 'computer' && form.device_type !== 'mobile_phone';

  const fieldError = (field) =>
    errors[field] ? (
      <div style={{ color: 'var(--color-danger)', fontSize: 11, marginTop: 3 }}>
        {errors[field]}
      </div>
    ) : null;

  return (
    <form onSubmit={handleSubmit}>
      {/* Name + IP */}
      <div className="form-row">
        <div className="form-group">
          <label>Device Name *</label>
          <input
            type="text" value={form.name}
            onChange={(e) => set('name', e.target.value)}
            placeholder="e.g. Core Router"
          />
          {fieldError('name')}
        </div>
        <div className="form-group">
          <label>IP Address *</label>
          <input
            type="text" value={form.ip_address}
            onChange={(e) => set('ip_address', e.target.value)}
            placeholder="192.168.1.1"
          />
          {fieldError('ip_address')}
        </div>
      </div>

      {/* Type + Location */}
      <div className="form-row">
        <div className="form-group">
          <label>Device Type *</label>
          <select value={form.device_type} onChange={(e) => set('device_type', e.target.value)}>
            {DEVICE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
              </option>
            ))}
          </select>
          {fieldError('device_type')}
        </div>
        <div className="form-group">
          <label>Location</label>
          <input
            type="text" value={form.location}
            onChange={(e) => set('location', e.target.value)}
            placeholder="e.g. Server Room"
          />
        </div>
      </div>

      {/* SNMP fields (hidden for computers) */}
      {showSNMP && (
        <div className="form-row">
          <div className="form-group">
            <label>SNMP Community</label>
            <input
              type="text" value={form.snmp_community}
              onChange={(e) => set('snmp_community', e.target.value)}
              placeholder="public"
            />
          </div>
          <div className="form-row" style={{ gap: 8 }}>
            <div className="form-group">
              <label>SNMP Version</label>
              <select value={form.snmp_version} onChange={(e) => set('snmp_version', e.target.value)}>
                {SNMP_VERSIONS.map((v) => <option key={v} value={v}>v{v}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Port</label>
              <input
                type="number" value={form.snmp_port} min="1" max="65535"
                onChange={(e) => set('snmp_port', e.target.value)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Description */}
      <div className="form-group">
        <label>Description</label>
        <textarea
          value={form.description}
          onChange={(e) => set('description', e.target.value)}
          placeholder="Optional description…"
          rows={2}
        />
      </div>

      {/* Active toggle */}
      <div className="form-group">
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) => set('is_active', e.target.checked)}
          />
          Active (include in monitoring polls)
        </label>
      </div>

      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary">
          {device ? 'Update Device' : 'Add Device'}
        </button>
      </div>
    </form>
  );
}
