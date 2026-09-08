"""
Initialize up_since and down_since timestamps for existing devices
Run this once to set initial timestamps based on current device status
"""
import sys
import os
from datetime import datetime

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from models import SessionLocal
from models.device import Device

def initialize_timestamps():
    """Set initial timestamps for devices that don't have them"""
    db = SessionLocal()
    try:
        print("Initializing device timestamps...")
        print("=" * 60)
        
        devices = db.query(Device).all()
        now = datetime.utcnow()
        updated_count = 0
        
        for device in devices:
            needs_update = False
            
            # If device is UP but has no up_since
            if device.status == 'up' and device.up_since is None:
                device.up_since = now
                device.down_since = None
                needs_update = True
                print(f"✓ {device.name} ({device.ip_address}): Set UP since {now}")
            
            # If device is DOWN but has no down_since
            elif device.status == 'down' and device.down_since is None:
                device.down_since = now
                device.up_since = None
                needs_update = True
                print(f"✓ {device.name} ({device.ip_address}): Set DOWN since {now}")
            
            # If device is UNKNOWN, set up_since to now (we'll update on next poll)
            elif device.status == 'unknown':
                # Don't set anything, let the first poll handle it
                print(f"- {device.name} ({device.ip_address}): Status UNKNOWN, will be set on first poll")
            
            if needs_update:
                updated_count += 1
        
        if updated_count > 0:
            db.commit()
            print("=" * 60)
            print(f"✅ Updated {updated_count} device(s)")
        else:
            print("=" * 60)
            print("No devices needed updating")
        
        print("\nDevice Status Summary:")
        print("-" * 60)
        for device in db.query(Device).all():
            print(f"{device.name:<20} {device.status:<10} "
              f"UP:{str(device.up_since)[:19] if device.up_since else 'None':<20} "
              f"DOWN:{str(device.down_since)[:19] if device.down_since else 'None'}")
    finally:
        db.close()

if __name__ == '__main__':
    initialize_timestamps()
