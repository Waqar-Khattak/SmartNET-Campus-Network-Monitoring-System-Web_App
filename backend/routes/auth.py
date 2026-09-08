from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional

from models import get_db
from models.user import User
from routes.deps import create_access_token, get_current_user, require_admin

router = APIRouter()


class LoginRequest(BaseModel):
    username: str
    password: str


class CreateUserRequest(BaseModel):
    username: str
    password: str
    role: Optional[str] = 'viewer'


class UpdateUserRequest(BaseModel):
    password: Optional[str] = None
    role: Optional[str] = None


@router.post('/login')
def login(data: LoginRequest, db: Session = Depends(get_db)):
    if not data.username or not data.password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Username and password required',
        )

    user = db.query(User).filter(User.username == data.username).first()
    if not user or not user.check_password(data.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Invalid credentials',
        )

    access_token = create_access_token(
        user_id=user.id,
        username=user.username,
        role=user.role,
    )
    return {'access_token': access_token, 'user': user.to_dict()}


@router.get('/me')
def get_current_user_profile(current_user: User = Depends(get_current_user)):
    return current_user.to_dict()


@router.get('/users')
def get_users(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    users = db.query(User).order_by(User.created_at).all()
    return [u.to_dict() for u in users]


@router.post('/users', status_code=status.HTTP_201_CREATED)
def create_user(
    data: CreateUserRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if not data.username or not data.password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Username and password required',
        )

    if db.query(User).filter(User.username == data.username).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail='Username already exists',
        )

    role = data.role if data.role in ('admin', 'viewer') else 'viewer'
    user = User(username=data.username, role=role)
    user.set_password(data.password)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user.to_dict()


@router.put('/users/{user_id}')
def update_user(
    user_id: int,
    data: UpdateUserRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    caller_id = current_user.id
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='User not found')

    # Self-service password change
    if caller_id == user_id and data.password is not None:
        password = data.password or ''
        if len(password) < 6:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail='Password must be at least 6 characters',
            )
        user.set_password(password)
        db.commit()
        return {'message': 'Password updated'}

    # Admin-only role changes (and other admin updates)
    if current_user.role != 'admin':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail='Admin access required',
        )

    if data.role is not None:
        if data.role not in ('admin', 'viewer'):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail='Role must be admin or viewer',
            )
        user.role = data.role

    if data.password is not None and data.password:
        if len(data.password) < 6:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail='Password must be at least 6 characters',
            )
        user.set_password(data.password)

    db.commit()
    db.refresh(user)
    return user.to_dict()


@router.delete('/users/{user_id}')
def delete_user(
    user_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if admin.id == user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Cannot delete your own account',
        )

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='User not found')

    db.delete(user)
    db.commit()
    return {'message': 'User deleted'}
