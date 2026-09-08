from datetime import datetime, timedelta
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from models import get_db
from models.device import Device
from models.alert import Alert
from models.metric import Metric
from models.user import User
from routes.deps import get_current_user

router = APIRouter()


@router.get('/summary')
def get_summary(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return {
        'devices': {
            'total': db.query(Device).count(),
            'up': db.query(Device).filter(Device.status == 'up').count(),
            'down': db.query(Device).filter(Device.status == 'down').count(),
            'unknown': db.query(Device).filter(Device.status == 'unknown').count(),
        },
        'alerts': {
            'active': db.query(Alert).filter(Alert.is_resolved == False).count(),
            'critical': db.query(Alert).filter(Alert.severity == 'critical', Alert.is_resolved == False).count(),
        },
    }


@router.get('/recent-alerts')
def get_recent_alerts(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    alerts = (
        db.query(Alert)
        .filter(Alert.is_resolved == False)
        .order_by(Alert.created_at.desc()).limit(10).all()
    )
    return [a.to_dict() for a in alerts]


@router.get('/device-statuses')
def get_device_statuses(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    devices = db.query(Device).order_by(Device.name).all()
    result = []
    for device in devices:
        d = device.to_dict()
        for mtype in ('cpu_usage', 'memory_usage', 'bandwidth_in', 'bandwidth_out'):
            metric = (
                db.query(Metric)
                .filter(Metric.device_id == device.id, Metric.metric_type == mtype)
                .order_by(Metric.timestamp.desc()).first()
            )
            d[mtype] = metric.value if metric else None
        result.append(d)
    return result


@router.get('/bandwidth-history')
def get_bandwidth_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Return last-hour bandwidth metrics for up to 5 active devices."""
    since = datetime.utcnow() - timedelta(hours=1)
    devices = db.query(Device).filter(Device.is_active == True, Device.status == 'up').limit(5).all()

    result = []
    for device in devices:
        bw_in = (
            db.query(Metric)
            .filter(Metric.device_id == device.id,
                    Metric.metric_type == 'bandwidth_in',
                    Metric.timestamp >= since)
            .order_by(Metric.timestamp)
            .all()
        )
        bw_out = (
            db.query(Metric)
            .filter(Metric.device_id == device.id,
                    Metric.metric_type == 'bandwidth_out',
                    Metric.timestamp >= since)
            .order_by(Metric.timestamp)
            .all()
        )
        result.append({
            'device_id': device.id,
            'device_name': device.name,
            'bandwidth_in': [m.to_dict() for m in bw_in],
            'bandwidth_out': [m.to_dict() for m in bw_out],
        })
    return result
