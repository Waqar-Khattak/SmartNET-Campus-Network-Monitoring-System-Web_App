from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from models import get_db
from models.alert import Alert
from models.user import User
from routes.deps import get_current_user, require_admin

router = APIRouter()


@router.get('')
@router.get('/')
def get_alerts(
    resolved: Optional[str] = Query(None),
    severity: Optional[str] = Query(None),
    device_id: Optional[int] = Query(None),
    limit: int = Query(100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Alert)
    if resolved is not None:
        is_resolved_bool = resolved.lower() == 'true'
        query = query.filter(Alert.is_resolved == is_resolved_bool)
    if severity:
        query = query.filter(Alert.severity == severity)
    if device_id is not None:
        query = query.filter(Alert.device_id == device_id)

    alerts = query.order_by(Alert.created_at.desc()).limit(limit).all()
    return [a.to_dict() for a in alerts]


@router.get('/count')
def get_alert_count(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return {
        'total_active': db.query(Alert).filter(Alert.is_resolved == False).count(),
        'critical': db.query(Alert).filter(Alert.severity == 'critical', Alert.is_resolved == False).count(),
        'warning': db.query(Alert).filter(Alert.severity == 'warning', Alert.is_resolved == False).count(),
        'info': db.query(Alert).filter(Alert.severity == 'info', Alert.is_resolved == False).count(),
    }


@router.post('/{alert_id}/resolve')
def resolve_alert(
    alert_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Alert not found')

    alert.is_resolved = True
    alert.resolved_at = datetime.utcnow()
    db.commit()
    db.refresh(alert)
    return alert.to_dict()


@router.post('/resolve-all')
def resolve_all_alerts(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    now = datetime.utcnow()
    db.query(Alert).filter(Alert.is_resolved == False).update(
        {'is_resolved': True, 'resolved_at': now},
        synchronize_session=False,
    )
    db.commit()
    return {'message': 'All active alerts resolved'}


@router.delete('/{alert_id}')
def delete_alert(
    alert_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Alert not found')

    db.delete(alert)
    db.commit()
    return {'message': 'Alert deleted'}
