-- =============================================================
-- Smart Campus Network Monitor – MySQL Schema
-- Compatible with MySQL 8.0+
-- =============================================================

CREATE DATABASE IF NOT EXISTS campus_monitor
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE campus_monitor;

-- -------------------------------------------------------------
-- Users
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id           INT          AUTO_INCREMENT PRIMARY KEY,
    username     VARCHAR(50)  UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role         ENUM('admin','viewer') NOT NULL DEFAULT 'viewer',
    created_at   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- Devices
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS devices (
    id              INT   AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    ip_address      VARCHAR(45)  UNIQUE NOT NULL,
    device_type     ENUM('router','switch','server','access_point','computer') NOT NULL,
    snmp_community  VARCHAR(100) DEFAULT 'public',
    snmp_version    VARCHAR(10)  DEFAULT '2c',
    snmp_port       INT          DEFAULT 161,
    location        VARCHAR(255),
    description     TEXT,
    is_active       BOOLEAN      DEFAULT TRUE,
    status          ENUM('up','down','unknown') DEFAULT 'unknown',
    last_seen       TIMESTAMP    NULL,
    created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- Metrics
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS metrics (
    id          BIGINT  AUTO_INCREMENT PRIMARY KEY,
    device_id   INT     NOT NULL,
    metric_type VARCHAR(50) NOT NULL,   -- cpu_usage | memory_usage | bandwidth_in | bandwidth_out | uptime
    value       FLOAT   NOT NULL,
    unit        VARCHAR(20),
    timestamp   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_metrics_device FOREIGN KEY (device_id)
        REFERENCES devices(id) ON DELETE CASCADE,
    INDEX idx_device_metric_time (device_id, metric_type, timestamp)
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- Alerts
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS alerts (
    id          INT  AUTO_INCREMENT PRIMARY KEY,
    device_id   INT  NOT NULL,
    alert_type  VARCHAR(50) NOT NULL,  -- device_down | high_cpu | high_memory | high_bandwidth
    severity    ENUM('critical','warning','info') NOT NULL DEFAULT 'info',
    message     TEXT NOT NULL,
    is_resolved BOOLEAN   DEFAULT FALSE,
    resolved_at TIMESTAMP NULL,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_alerts_device FOREIGN KEY (device_id)
        REFERENCES devices(id) ON DELETE CASCADE,
    INDEX idx_device_resolved  (device_id, is_resolved),
    INDEX idx_severity_resolved (severity, is_resolved)
) ENGINE=InnoDB;
