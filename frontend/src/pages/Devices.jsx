import React, { useState, useEffect, useCallback } from 'react';
import { devicesAPI, metricsAPI } from '../api/apiClient';
import DeviceTable from '../components/Devices/DeviceTable';
import DeviceForm from '../components/Devices/DeviceForm';
import Modal from '../components/common/Modal';
import Spinner from '../components/common/Spinner';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

export default function Devices() {
  const [devices,      setDevices]      = useState([]);
  const [deviceUptime, setDeviceUptime] = useState({});
  const [loading,      setLoading]      = useState(true);
  const [showModal,    setShowModal]    = useState(false);
  const [editingDevice, setEditingDevice] = useState(null);
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const fetchDevices = useCallback(async () => {
    try {
      const res = await devicesAPI.getAll();
      const devicesData = res.data;
      setDevices(devicesData);

      const uptimeResults = await Promise.all(
        devicesData.map(async (device) => {
          try {
            const latestRes = await metricsAPI.getLatestMetrics(device.id);
            return { id: device.id, uptime: latestRes.data.uptime?.value ?? null };
          } catch {
            return { id: device.id, uptime: null };
          }
        })
      );

      const uptimeMap = Object.fromEntries(uptimeResults.map((entry) => [entry.id, entry.uptime]));
      setDeviceUptime(uptimeMap);
    } catch {
      toast.error('Failed to load devices');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDevices(); }, [fetchDevices]);

  const openAdd = () => {
    setEditingDevice(null);
    setShowModal(true);
  };

  const openEdit = (device) => {
    setEditingDevice(device);
    setShowModal(true);
  };

  const handleDelete = async (device) => {
    if (!window.confirm(`Delete device "${device.name}"? This cannot be undone.`)) return;
    try {
      await devicesAPI.delete(device.id);
      toast.success('Device deleted');
      fetchDevices();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete device');
    }
  };

  const handlePoll = async (device) => {
    try {
      toast.loading(`Polling ${device.name}…`, { id: 'poll' });
      await devicesAPI.poll(device.id);
      toast.success(`${device.name} polled`, { id: 'poll' });
      setTimeout(fetchDevices, 2000);
    } catch {
      toast.error('Poll failed', { id: 'poll' });
    }
  };

  const handleFormSubmit = async (data) => {
    try {
      if (editingDevice) {
        await devicesAPI.update(editingDevice.id, data);
        toast.success('Device updated');
      } else {
        await devicesAPI.create(data);
        toast.success('Device added');
      }
      setShowModal(false);
      fetchDevices();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Operation failed');
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Devices</h1>
          <span className="text-muted text-sm">{devices.length} registered</span>
        </div>
        {isAdmin && (
          <button className="btn btn-primary" onClick={openAdd}>
            + Add Device
          </button>
        )}
      </div>

      <div className="card">
        <DeviceTable
          devices={devices}
          deviceUptime={deviceUptime}
          isAdmin={isAdmin}
          onEdit={openEdit}
          onDelete={handleDelete}
          onPoll={handlePoll}
        />
      </div>

      {showModal && (
        <Modal
          title={editingDevice ? 'Edit Device' : 'Add Device'}
          onClose={() => setShowModal(false)}
        >
          <DeviceForm
            device={editingDevice}
            onSubmit={handleFormSubmit}
            onCancel={() => setShowModal(false)}
          />
        </Modal>
      )}
    </div>
  );
}
