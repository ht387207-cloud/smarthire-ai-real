from datetime import datetime, timedelta
import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.config import get_settings
from app.database import get_db
from app.models.user import User, UserRole
from app.models.profile import JobSeekerProfile, RecruiterProfile
from app.schemas.auth import (
    UserRegister,
    UserLogin,
    UserOut,
    Token,
    TokenRefresh,
    ForgotPassword,
    ResetPassword,
    MessageResponse,
)
from app.services.auth_service import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
    generate_reset_token,
    get_current_active_user,
)

logger = logging.getLogger(__name__)
settings = get_settings()
router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register(data: UserRegister, db: Session = Depends(get_db)):
    """Register a new job seeker or recruiter and create an initial profile stub."""
    norm_email = data.email.lower().strip()

    stmt = select(User).where(User.email == norm_email)
    existing_user = db.execute(stmt).scalar_one_or_none()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email address already exists.",
        )

    new_user = User(
        email=norm_email,
        hashed_password=hash_password(data.password),
        role=data.role,
        is_active=True,
        is_verified=False,
    )
    db.add(new_user)
    db.flush()

    if data.role == UserRole.job_seeker:
        seeker_profile = JobSeekerProfile(
            user_id=new_user.id,
            full_name=data.full_name.strip(),
            skills=[],
            education=[],
            work_experience=[],
            projects=[],
            certifications=[],
            preferred_locations=[],
            profile_completion_pct=15,
        )
        db.add(seeker_profile)
    elif data.role == UserRole.recruiter:
        recruiter_profile = RecruiterProfile(
            user_id=new_user.id,
            full_name=data.full_name.strip(),
        )
        db.add(recruiter_profile)

    db.commit()
    db.refresh(new_user)

    token_payload = {"sub": str(new_user.id), "email": new_user.email, "role": new_user.role.value}
    access_token = create_access_token(token_payload)
    refresh_token = create_refresh_token(token_payload)

    return Token(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        user=UserOut.model_validate(new_user),
    )


@router.post("/login", response_model=Token)
def login(data: UserLogin, db: Session = Depends(get_db)):
    """Authenticate user with email and password and issue JWT tokens."""
    norm_email = data.email.lower().strip()

    stmt = select(User).where(User.email == norm_email)
    user = db.execute(stmt).scalar_one_or_none()

    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is deactivated.",
        )

    token_payload = {"sub": str(user.id), "email": user.email, "role": user.role.value}
    access_token = create_access_token(token_payload)
    refresh_token = create_refresh_token(token_payload)

    return Token(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        user=UserOut.model_validate(user),
    )


@router.post("/refresh", response_model=Token)
def refresh_token_endpoint(data: TokenRefresh, db: Session = Depends(get_db)):
    """Issue a new access token using a valid refresh token."""
    payload = decode_token(data.refresh_token)
    if payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid token type: refresh token expected.",
        )

    user_id_str = payload.get("sub")
    if not user_id_str:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token payload.")

    import uuid
    user = db.execute(select(User).where(User.id == uuid.UUID(user_id_str))).scalar_one_or_none()
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found or inactive.")

    token_payload = {"sub": str(user.id), "email": user.email, "role": user.role.value}
    new_access_token = create_access_token(token_payload)
    new_refresh_token = create_refresh_token(token_payload)

    return Token(
        access_token=new_access_token,
        refresh_token=new_refresh_token,
        token_type="bearer",
        user=UserOut.model_validate(user),
    )


@router.post("/logout", response_model=MessageResponse)
def logout(current_user: User = Depends(get_current_active_user)):
    """Acknowledge user logout (tokens are statelessly invalidated client-side)."""
    return MessageResponse(message="Successfully logged out.")


@router.post("/forgot-password", response_model=MessageResponse)
def forgot_password(data: ForgotPassword, db: Session = Depends(get_db)):
    """Generate a password reset token and send instructions or log to console."""
    norm_email = data.email.lower().strip()
    user = db.execute(select(User).where(User.email == norm_email)).scalar_one_or_none()

    if user:
        reset_token = generate_reset_token()
        user.reset_token = reset_token
        user.reset_token_expires = datetime.utcnow() + timedelta(hours=1)
        db.commit()

        reset_link = f"{settings.FRONTEND_URL}/reset-password?token={reset_token}"
        logger.info(f"Password reset requested for {user.email}: {reset_link}")
        print(f"\n========================================\n[PASSWORD RESET LINK for {user.email}]:\n{reset_link}\n========================================\n")

    return MessageResponse(
        message="If this email is registered, you will receive password reset instructions."
    )


@router.post("/reset-password", response_model=MessageResponse)
def reset_password(data: ResetPassword, db: Session = Depends(get_db)):
    """Verify reset token and update user password."""
    stmt = select(User).where(
        User.reset_token == data.token,
        User.reset_token_expires > datetime.utcnow(),
    )
    user = db.execute(stmt).scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset token.",
        )

    user.hashed_password = hash_password(data.new_password)
    user.reset_token = None
    user.reset_token_expires = None
    db.commit()

    return MessageResponse(message="Password has been successfully reset. You may now log in.")


@router.get("/me", response_model=UserOut)
def get_current_user_info(current_user: User = Depends(get_current_active_user)):
    """Retrieve details for the currently authenticated user."""
    return UserOut.model_validate(current_user)
