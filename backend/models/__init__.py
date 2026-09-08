from contextlib import contextmanager
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from config import Config

connect_args = {}
if Config.SQLALCHEMY_DATABASE_URI.startswith('sqlite'):
    connect_args = {'check_same_thread': False}

engine = create_engine(
    Config.SQLALCHEMY_DATABASE_URI,
    connect_args=connect_args,
    pool_pre_ping=True
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    """FastAPI dependency that provides a database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@contextmanager
def get_db_context():
    """Context manager for database sessions in background tasks and scripts."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """Create all tables in the database."""
    # Import all models so that Base.metadata has them registered
    import models.user
    import models.device
    import models.metric
    import models.alert
    Base.metadata.create_all(bind=engine)
