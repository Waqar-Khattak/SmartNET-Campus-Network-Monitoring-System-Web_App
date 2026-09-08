import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import Config
from models import SessionLocal, init_db

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(name)s: %(message)s'
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    _seed_admin_user()

    from services.polling_service import init_scheduler, shutdown_scheduler
    init_scheduler()
    try:
        yield
    finally:
        shutdown_scheduler()


app = FastAPI(title='CampusNet Network Monitor', lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_credentials=False,
    allow_methods=['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allow_headers=['Content-Type', 'Authorization'],
)

from routes.auth import router as auth_router
from routes.devices import router as devices_router
from routes.metrics import router as metrics_router
from routes.alerts import router as alerts_router
from routes.dashboard import router as dashboard_router

app.include_router(auth_router, prefix='/api/auth')
app.include_router(devices_router, prefix='/api/devices')
app.include_router(metrics_router, prefix='/api/metrics')
app.include_router(alerts_router, prefix='/api/alerts')
app.include_router(dashboard_router, prefix='/api/dashboard')


def _seed_admin_user():
    from models.user import User
    import os
    db = SessionLocal()
    try:
        if db.query(User).filter(User.username == 'admin').first():
            return
        password = os.getenv('ADMIN_PASSWORD', 'admin123')
        admin = User(username='admin', role='admin')
        admin.set_password(password)
        db.add(admin)
        db.commit()
        logging.getLogger(__name__).info('Default admin user created')
    finally:
        db.close()


application = app
