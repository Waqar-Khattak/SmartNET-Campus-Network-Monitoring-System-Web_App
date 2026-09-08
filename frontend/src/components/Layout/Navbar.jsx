import React from 'react';
import { useLocation } from 'react-router-dom';

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/devices':   'Devices',
  '/alerts':    'Alerts',
  '/reports':   'Reports',
};

export default function Navbar({ onMenuClick }) {
  const location = useLocation();
  const title =
    PAGE_TITLES[location.pathname] ||
    (location.pathname.startsWith('/devices/') ? 'Device Detail' : 'CampusNet Monitor');

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <button className="mobile-menu-btn" onClick={onMenuClick} aria-label="Toggle menu">
          <span></span>
          <span></span>
          <span></span>
        </button>
        <span className="navbar-title">{title}</span>
      </div>
      <div className="navbar-right">
        <div className="polling-status">
          <div className="polling-dot" />
          <span>Live Monitoring</span>
        </div>
      </div>
    </nav>
  );
}
