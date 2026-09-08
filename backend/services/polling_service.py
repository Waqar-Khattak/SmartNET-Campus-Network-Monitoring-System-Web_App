import logging
from datetime import datetime

from config import Config
from models import SessionLocal

logger = logging.getLogger(__name__)
_scheduler = None

_UNITS = {
    'cpu_usage': '%',
    'memory_usage': '%',
    'bandwidth_in': 'bytes',
    'bandwidth_out': 'bytes',
    'uptime': 'seconds',
    'reachability': 'bool',
}


def _send_alert_email(device, alert_type: str, message: str, *, resolved: bool = False):
    from services.email_service import send_alert_email, build_alert_email

    recipients = Config.MAIL_ADMIN_RECIPIENTS
    if not (Config.MAIL_ENABLED and recipients and device):
        return
    if resolved:
        message = f'{device.name} is back online and the alert was auto-resolved.'
    subject, html = build_alert_email(device.name, device.ip_address, alert_type, message)
    send_alert_email(subject, html, recipients, vars(Config))


def _create_alert_if_absent(db, device_id: int, alert_type: str, severity: str, message: str):
    from models.alert import Alert
    from models.device import Device

    existing = db.query(Alert).filter(
        Alert.device_id == device_id,
        Alert.alert_type == alert_type,
        Alert.is_resolved == False,
    ).first()
    if not existing:
        db.add(Alert(device_id=device_id, alert_type=alert_type, severity=severity, message=message))
        try:
            device = db.query(Device).filter(Device.id == device_id).first()
            _send_alert_email(device, alert_type, message)
        except Exception as exc:
            logger.warning('Could not send alert email: %s', exc)


def _resolve_alert_if_exists(db, device_id: int, alert_type: str):
    from models.alert import Alert
    from models.device import Device

    existing = db.query(Alert).filter(
        Alert.device_id == device_id,
        Alert.alert_type == alert_type,
        Alert.is_resolved == False,
    ).first()
    if existing:
        existing.is_resolved = True
        existing.resolved_at = datetime.utcnow()
        try:
            device = db.query(Device).filter(Device.id == device_id).first()
            _send_alert_email(device, alert_type, '', resolved=True)
        except Exception as exc:
            logger.warning('Could not send resolve email: %s', exc)


def poll_single_device(device, db_session=None) -> dict:
    """Poll one device with ICMP and optional SNMP, then persist the results."""
    from models.alert import Alert
    from models.metric import Metric
    from services.icmp_service import ping_device
    from services.snmp_service import get_snmp_metrics

    owns_session = db_session is None
    db = db_session or SessionLocal()
    try:
        result = {
            'device_id': device.id,
            'ip_address': device.ip_address,
            'icmp_reachable': False,
            'metrics_collected': {},
        }
        is_reachable = ping_device(device.ip_address, timeout=Config.ICMP_TIMEOUT)
        result['icmp_reachable'] = is_reachable
        old_status = device.status

        if is_reachable:
            if old_status == 'down':
                logger.info('%s is now UP (was down)', device.name)
            device.status = 'up'
            device.last_seen = datetime.utcnow()
            if old_status != 'up':
                device.up_since = datetime.utcnow()
                device.down_since = None

            existing_down = db.query(Alert).filter(
                Alert.device_id == device.id,
                Alert.alert_type == 'device_down',
                Alert.is_resolved == False,
            ).first()
            if existing_down:
                existing_down.is_resolved = True
                existing_down.resolved_at = datetime.utcnow()
                _send_alert_email(device, 'device_down', '', resolved=True)

            if device.device_type in ('router', 'switch', 'server', 'access_point'):
                snmp_metrics = get_snmp_metrics(device)
                result['metrics_collected'] = snmp_metrics
                for metric_type, value in snmp_metrics.items():
                    db.add(Metric(
                        device_id=device.id,
                        metric_type=metric_type,
                        value=value,
                        unit=_UNITS.get(metric_type, ''),
                    ))
                    if metric_type == 'cpu_usage':
                        if value >= Config.CPU_ALERT_THRESHOLD:
                            _create_alert_if_absent(
                                db, device.id, 'high_cpu', 'warning',
                                f'High CPU on {device.name}: {value:.1f}% '
                                f'(threshold {Config.CPU_ALERT_THRESHOLD}%)',
                            )
                        else:
                            _resolve_alert_if_exists(db, device.id, 'high_cpu')
                    elif metric_type == 'memory_usage':
                        if value >= Config.MEMORY_ALERT_THRESHOLD:
                            _create_alert_if_absent(
                                db, device.id, 'high_memory', 'warning',
                                f'High memory on {device.name}: {value:.1f}% '
                                f'(threshold {Config.MEMORY_ALERT_THRESHOLD}%)',
                            )
                        else:
                            _resolve_alert_if_exists(db, device.id, 'high_memory')
            else:
                db.add(Metric(device_id=device.id, metric_type='reachability', value=1.0, unit='bool'))
        else:
            if old_status != 'down':
                logger.warning('%s is now DOWN', device.name)
                device.down_since = datetime.utcnow()
                device.up_since = None
                _create_alert_if_absent(
                    db, device.id, 'device_down', 'critical',
                    f'Device {device.name} ({device.ip_address}) is unreachable',
                )
            device.status = 'down'

        db.commit()
        return result
    except Exception:
        db.rollback()
        raise
    finally:
        if owns_session:
            db.close()


def _run_polling_job():
    from models.device import Device

    db = SessionLocal()
    try:
        devices = db.query(Device).filter(Device.is_active == True).all()
        logger.info('Polling %d active device(s)', len(devices))
        for device in devices:
            try:
                poll_single_device(device, db_session=db)
            except Exception as exc:
                db.rollback()
                logger.error('Error polling device %d (%s): %s', device.id, device.ip_address, exc)
    finally:
        db.close()


def init_scheduler():
    global _scheduler
    if _scheduler is not None:
        return
    try:
        from apscheduler.schedulers.background import BackgroundScheduler
        from apscheduler.triggers.interval import IntervalTrigger

        _scheduler = BackgroundScheduler(daemon=True)
        _scheduler.add_job(
            _run_polling_job,
            trigger=IntervalTrigger(seconds=Config.POLLING_INTERVAL),
            id='device_polling',
            name='Device Polling',
            replace_existing=True,
        )
        _scheduler.start()
        logger.info('Polling scheduler started (interval: %ds)', Config.POLLING_INTERVAL)
    except ImportError:
        logger.warning('APScheduler not installed - background polling disabled.')
    except Exception as exc:
        logger.error('Failed to start scheduler: %s', exc)


def shutdown_scheduler():
    global _scheduler
    if _scheduler is not None:
        _scheduler.shutdown(wait=False)
        _scheduler = None