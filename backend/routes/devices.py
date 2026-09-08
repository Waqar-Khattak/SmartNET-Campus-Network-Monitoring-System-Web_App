from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from models import get_db
from models.device import Device
from models.user import User
from routes.deps import get_current_user, require_admin

router = APIRouter()


class DeviceCreateRequest(BaseModel):
    name: str
    ip_address: str
    device_type: str
    snmp_community: Optional[str] = 'public'
    snmp_version: Optional[str] = '2c'
    snmp_port: Optional[int] = 161
    location: Optional[str] = ''
    description: Optional[str] = ''
    is_active: Optional[bool] = True


class DeviceUpdateRequest(BaseModel):
    name: Optional[str] = None
    ip_address: Optional[str] = None
    device_type: Optional[str] = None
    snmp_community: Optional[str] = None
    snmp_version: Optional[str] = None
    snmp_port: Optional[int] = None
    location: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None


@router.get('')
@router.get('/')
def get_devices(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    devices = db.query(Device).order_by(Device.name).all()
    return [d.to_dict() for d in devices]


@router.get('/{device_id}')
def get_device(
    device_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Device not found')
    return device.to_dict()


@router.post('', status_code=status.HTTP_201_CREATED)
@router.post('/', status_code=status.HTTP_201_CREATED)
def create_device(
    data: DeviceCreateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    for field, val in [('name', data.name), ('ip_address', data.ip_address), ('device_type', data.device_type)]:
        if not val or not str(val).strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f'{field} is required',
            )

    if db.query(Device).filter(Device.ip_address == data.ip_address).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail='IP address already registered',
        )

    device = Device(
        name=data.name,
        ip_address=data.ip_address,
        device_type=data.device_type,
        snmp_community=data.snmp_community or 'public',
        snmp_version=data.snmp_version or '2c',
        snmp_port=int(data.snmp_port or 161),
        location=data.location or '',
        description=data.description or '',
        is_active=data.is_active if data.is_active is not None else True,
    )
    db.add(device)
    db.commit()
    db.refresh(device)
    return device.to_dict()


@router.put('/{device_id}')
def update_device(
    device_id: int,
    data: DeviceUpdateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Device not found')

    if data.name is not None:
        device.name = data.name
    if data.ip_address is not None:
        existing = db.query(Device).filter(Device.ip_address == data.ip_address).first()
        if existing and existing.id != device_id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail='IP address already in use',
            )
        device.ip_address = data.ip_address
    if data.device_type is not None:
        device.device_type = data.device_type
    if data.snmp_community is not None:
        device.snmp_community = data.snmp_community
    if data.snmp_version is not None:
        device.snmp_version = data.snmp_version
    if data.snmp_port is not None:
        device.snmp_port = int(data.snmp_port)
    if data.location is not None:
        device.location = data.location
    if data.description is not None:
        device.description = data.description
    if data.is_active is not None:
        device.is_active = bool(data.is_active)

    db.commit()
    db.refresh(device)
    return device.to_dict()


@router.delete('/{device_id}')
def delete_device(
    device_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Device not found')

    db.delete(device)
    db.commit()
    return {'message': 'Device deleted'}


@router.post('/{device_id}/poll')
def poll_device(
    device_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Manually trigger an immediate poll for a specific device."""
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Device not found')

    from services.polling_service import poll_single_device
    result = poll_single_device(device, db_session=db)
    return result
