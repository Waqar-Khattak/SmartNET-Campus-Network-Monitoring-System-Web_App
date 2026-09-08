from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from models import get_db
from models.device import Device
from models.metric import Metric
from models.user import User
from routes.deps import get_current_user

router = APIRouter()


@router.get('/device/{device_id}')
def get_device_metrics(
    device_id: int,
    hours: int = Query(24),
    type: Optional[str] = Query(None),
    limit: int = Query(200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Device not found')

    since = datetime.utcnow() - timedelta(hours=hours)
    query = db.query(Metric).filter(
        Metric.device_id == device_id,
        Metric.timestamp >= since
    )
    if type:
        query = query.filter(Metric.metric_type == type)

    metrics = query.order_by(Metric.timestamp.desc()).limit(limit).all()
    return [m.to_dict() for m in reversed(metrics)]


@router.get('/device/{device_id}/latest')
def get_latest_metrics(
    device_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Device not found')

    result = {}
    for mtype in ('cpu_usage', 'memory_usage', 'bandwidth_in', 'bandwidth_out', 'uptime'):
        metric = (
            db.query(Metric)
            .filter(Metric.device_id == device_id, Metric.metric_type == mtype)
            .order_by(Metric.timestamp.desc())
            .first()
        )
        if metric:
            result[mtype] = metric.to_dict()
    return result


@router.get('/summary')
def get_metrics_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return latest metrics for every active device."""
    devices = db.query(Device).filter(Device.is_active == True).all()
    summary = []
    for device in devices:
        entry = {'device': device.to_dict(), 'metrics': {}}
        for mtype in ('cpu_usage', 'memory_usage', 'bandwidth_in', 'bandwidth_out'):
            latest = (
                db.query(Metric)
                .filter(Metric.device_id == device.id, Metric.metric_type == mtype)
                .order_by(Metric.timestamp.desc())
                .first()
            )
            if latest:
                entry['metrics'][mtype] = latest.to_dict()
        summary.append(entry)
    return summary
