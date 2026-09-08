"""Migrate existing databases for the current device model."""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy import inspect, text

from config import Config
from models import engine


def migrate_database():
    db_uri = Config.SQLALCHEMY_DATABASE_URI
    print('Starting database migration...')

    try:
        if db_uri.startswith('sqlite'):
            inspector = inspect(engine)
            columns = {column['name'] for column in inspector.get_columns('devices')}
            for column in ('down_since', 'up_since'):
                if column not in columns:
                    with engine.begin() as connection:
                        connection.execute(text(f'ALTER TABLE devices ADD COLUMN {column} DATETIME'))
                    print(f'Added {column} column')
                else:
                    print(f'{column} column already exists')
            print('SQLite migration completed. Mobile phone devices work automatically.')
        elif 'mysql' in db_uri or 'mariadb' in db_uri:
            with engine.begin() as connection:
                for column in ('down_since', 'up_since'):
                    try:
                        connection.execute(text(f'ALTER TABLE devices ADD COLUMN {column} DATETIME NULL'))
                    except Exception as exc:
                        if 'Duplicate column' not in str(exc):
                            raise
                connection.execute(text(
                    "ALTER TABLE devices MODIFY COLUMN device_type "
                    "ENUM('router', 'switch', 'server', 'access_point', 'computer', 'mobile_phone') NOT NULL"
                ))
            print('MySQL/MariaDB migration completed.')
        else:
            raise RuntimeError('Unknown database type')
    except Exception as exc:
        print(f'Migration failed: {exc}')
        raise


if __name__ == '__main__':
    migrate_database()