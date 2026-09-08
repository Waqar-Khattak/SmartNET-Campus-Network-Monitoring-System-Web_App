import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
# Load .env from backend directory or project root
load_dotenv(BASE_DIR / '.env')
load_dotenv(BASE_DIR.parent / '.env')


class Config:
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-secret-key-change-in-production')

    # Database
    _db_type = os.getenv('DB_TYPE', 'sqlite').lower()
    if _db_type == 'mysql':
        SQLALCHEMY_DATABASE_URI = (
            f"mysql+pymysql://{os.getenv('DB_USER', 'root')}:"
            f"{os.getenv('DB_PASSWORD', '')}@"
            f"{os.getenv('DB_HOST', 'localhost')}:"
            f"{os.getenv('DB_PORT', '3306')}/"
            f"{os.getenv('DB_NAME', 'campus_monitor')}"
        )
    else:
        default_sqlite_path = BASE_DIR / 'campus_monitor.db'
        env_db_url = os.getenv('DATABASE_URL')
        if env_db_url:
            SQLALCHEMY_DATABASE_URI = env_db_url
        else:
            SQLALCHEMY_DATABASE_URI = f"sqlite:///{default_sqlite_path}"

    # JWT
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'jwt-secret-change-in-production')
    JWT_ALGORITHM = os.getenv('JWT_ALGORITHM', 'HS256')
    JWT_ACCESS_TOKEN_EXPIRES = int(os.getenv('JWT_ACCESS_TOKEN_EXPIRES', 86400))  # 24 hours

    # Polling
    POLLING_INTERVAL = int(os.getenv('POLLING_INTERVAL', '30'))  # seconds

    # Alert thresholds
    CPU_ALERT_THRESHOLD = float(os.getenv('CPU_ALERT_THRESHOLD', '70.0'))
    MEMORY_ALERT_THRESHOLD = float(os.getenv('MEMORY_ALERT_THRESHOLD', '75.0'))

    # SNMP
    SNMP_TIMEOUT = int(os.getenv('SNMP_TIMEOUT', '2'))
    SNMP_RETRIES = int(os.getenv('SNMP_RETRIES', '1'))

    # ICMP
    ICMP_TIMEOUT = int(os.getenv('ICMP_TIMEOUT', '2'))

    # Email / SMTP notifications
    MAIL_ENABLED = os.getenv('MAIL_ENABLED', 'false').lower() == 'true'
    MAIL_SERVER = os.getenv('MAIL_SERVER', 'smtp.gmail.com')
    MAIL_PORT = int(os.getenv('MAIL_PORT', '587'))
    MAIL_USE_TLS = os.getenv('MAIL_USE_TLS', 'true').lower() == 'true'
    MAIL_USERNAME = os.getenv('MAIL_USERNAME', '')
    MAIL_PASSWORD = os.getenv('MAIL_PASSWORD', '')
    MAIL_FROM = os.getenv('MAIL_FROM', '')
    MAIL_ADMIN_RECIPIENTS = [
        r.strip() for r in os.getenv('MAIL_ADMIN_RECIPIENTS', '').split(',')
        if r.strip()
    ]
