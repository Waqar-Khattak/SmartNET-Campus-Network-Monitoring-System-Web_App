from datetime import datetime
from sqlalchemy import Column, Integer, String, Enum, Text, Boolean, DateTime
from sqlalchemy.orm import relationship
from models import Base


class Device(Base):
    __tablename__ = 'devices'

    id = Column(Integer, primary_key=True)
    name = Column(String(100), nullable=False)
    ip_address = Column(String(45), unique=True, nullable=False)
    device_type = Column(
        Enum('router', 'switch', 'server', 'access_point', 'computer', 'mobile_phone', name='device_types'),
        nullable=False
    )
    snmp_community = Column(String(100), default='public')
    snmp_version = Column(String(10), default='2c')
    snmp_port = Column(Integer, default=161)
    location = Column(String(255))
    description = Column(Text)
    is_active = Column(Boolean, default=True)
    status = Column(Enum('up', 'down', 'unknown', name='device_status'), default='unknown')
    last_seen = Column(DateTime, nullable=True)
    down_since = Column(DateTime, nullable=True)
    up_since = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    metrics = relationship('Metric', back_populates='device', cascade='all, delete-orphan', passive_deletes=True)
    alerts = relationship('Alert', back_populates='device', cascade='all, delete-orphan', passive_deletes=True)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'ip_address': self.ip_address,
            'device_type': self.device_type,
            'snmp_community': self.snmp_community,
            'snmp_version': self.snmp_version,
            'snmp_port': self.snmp_port,
            'location': self.location,
            'description': self.description,
            'is_active': self.is_active,
            'status': self.status,
            'last_seen': self.last_seen.isoformat() if self.last_seen else None,
            'down_since': self.down_since.isoformat() if self.down_since else None,
            'up_since': self.up_since.isoformat() if self.up_since else None,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
        }
