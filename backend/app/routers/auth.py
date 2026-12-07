from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.db import get_db
from app.deps import get_current_user
from app.models import CompanionProfile, PlayerProgress, Profile, Skill, User
from app.schemas.common import (
    LoginRequest,
    MeOut,
    OnboardingRequest,
    ProfileOut,
    RefreshRequest,
    RegisterRequest,
    TokenPair,
)
from app.services.rewards import SKILL_TYPES

router = APIRouter(prefix="/auth", tags=["auth"])


async def _seed_user_rows(db: AsyncSession, user: User) -> None:
    db.add(Profile(id=user.id))
    db.add(PlayerProgress(user_id=user.id))
    db.add(CompanionProfile(user_id=user.id, companion_id="owl", evolution_stage="hatchling"))
    for skill_type in SKILL_TYPES:
        db.add(Skill(user_id=user.id, skill_type=skill_type))
    await db.flush()


@router.post("/register", response_model=TokenPair)
async def register(body: RegisterRequest, db: AsyncSession = Depends(get_db)) -> TokenPair:
    email = body.email.lower().strip()
    existing = (
        await db.execute(select(User).where(User.email == email))
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    user = User(id=uuid4(), email=email, password_hash=hash_password(body.password))
    db.add(user)
    await db.flush()
    await _seed_user_rows(db, user)
    await db.commit()

    return TokenPair(
        access_token=create_access_token(user.id, user.email),
        refresh_token=create_refresh_token(user.id),
    )


@router.post("/login", response_model=TokenPair)
async def login(body: LoginRequest, db: AsyncSession = Depends(get_db)) -> TokenPair:
    email = body.email.lower().strip()
    user = (await db.execute(select(User).where(User.email == email))).scalar_one_or_none()
    if user is None or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    return TokenPair(
        access_token=create_access_token(user.id, user.email),
        refresh_token=create_refresh_token(user.id),
    )


@router.post("/refresh", response_model=TokenPair)
async def refresh(body: RefreshRequest, db: AsyncSession = Depends(get_db)) -> TokenPair:
    try:
        payload = decode_token(body.refresh_token)
        if payload.get("type") != "refresh":
            raise ValueError("wrong type")
        user_id = payload["sub"]
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh") from exc

    user = await db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    return TokenPair(
        access_token=create_access_token(user.id, user.email),
        refresh_token=create_refresh_token(user.id),
    )


@router.get("/me", response_model=MeOut)
async def me(user: User = Depends(get_current_user)) -> MeOut:
    return MeOut(
        id=user.id,
        email=user.email,
        profile=user.profile,
        progress=user.progress,
        companion=user.companion,
    )


@router.post("/onboarding", response_model=ProfileOut)
async def complete_onboarding(
    body: OnboardingRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ProfileOut:
    profile = await db.get(Profile, user.id)
    if profile is None:
        raise HTTPException(status_code=404, detail="Profile not found")
    profile.display_name = body.display_name.strip()
    profile.academic_goals = body.academic_goals
    profile.wellbeing_goals = body.wellbeing_goals
    profile.preferred_routine = body.preferred_routine
    if body.notification_preferences is not None:
        profile.notification_preferences = body.notification_preferences
    if body.timezone is not None:
        profile.timezone = body.timezone
    profile.onboarding_completed = True
    await db.commit()
    await db.refresh(profile)
    return profile


@router.delete("/account")
async def delete_account(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    # Bulk DELETE + DB ON DELETE CASCADE. Avoid session.delete(user): loaded
    # one-to-ones (companion/profile/progress) use the FK as PK, and ORM
    # cascade tries to NULL those columns → AssertionError.
    user_id = user.id
    await db.execute(delete(User).where(User.id == user_id))
    await db.commit()
    return {"deleted": True}
