from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.deps import get_current_user
from app.models import FocusSession, Subject, User
from app.schemas.common import FocusFinishRequest, FocusOut, FocusStartRequest
from app.services.rewards import award_activity_reward, focus_reward_for_elapsed

router = APIRouter(prefix="/focus", tags=["focus"])


def _elapsed(session: FocusSession, now: datetime | None = None) -> int:
    now = now or datetime.now(timezone.utc)
    if session.status == "paused" and session.paused_at is not None:
        end = session.paused_at
    elif session.ended_at is not None:
        end = session.ended_at
    else:
        end = now
    raw = max(int((end - session.started_at).total_seconds()) - (session.accumulated_pause_seconds or 0), 0)
    return min(raw, session.planned_seconds)


@router.get("/active", response_model=FocusOut | None)
async def active_session(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> FocusSession | None:
    return (
        await db.execute(
            select(FocusSession)
            .where(FocusSession.user_id == user.id, FocusSession.status.in_(("active", "paused")))
            .order_by(FocusSession.started_at.desc())
            .limit(1)
        )
    ).scalar_one_or_none()


@router.post("/start", response_model=FocusOut)
async def start_session(
    body: FocusStartRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> FocusSession:
    active = (
        await db.execute(
            select(FocusSession)
            .where(FocusSession.user_id == user.id, FocusSession.status.in_(("active", "paused")))
            .order_by(FocusSession.started_at.desc())
            .limit(1)
        )
    ).scalar_one_or_none()
    if active is not None:
        return active

    if body.subject_id is not None:
        subject = await db.get(Subject, body.subject_id)
        if subject is None or subject.user_id != user.id:
            raise HTTPException(status_code=404, detail="Subject not found")

    key = (body.idempotency_key or "").strip() or None
    if key:
        existing = (
            await db.execute(
                select(FocusSession).where(
                    FocusSession.idempotency_key == key, FocusSession.user_id == user.id
                )
            )
        ).scalar_one_or_none()
        if existing:
            return existing

    session = FocusSession(
        user_id=user.id,
        subject_id=body.subject_id,
        status="active",
        planned_seconds=body.planned_seconds,
        idempotency_key=key,
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return session


@router.post("/{session_id}/pause", response_model=FocusOut)
async def pause_session(
    session_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> FocusSession:
    session = (
        await db.execute(
            select(FocusSession)
            .where(FocusSession.id == session_id, FocusSession.user_id == user.id)
            .with_for_update()
        )
    ).scalar_one_or_none()
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")
    if session.status == "active":
        session.status = "paused"
        session.paused_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(session)
    return session


@router.post("/{session_id}/resume", response_model=FocusOut)
async def resume_session(
    session_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> FocusSession:
    session = (
        await db.execute(
            select(FocusSession)
            .where(FocusSession.id == session_id, FocusSession.user_id == user.id)
            .with_for_update()
        )
    ).scalar_one_or_none()
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")
    if session.status == "paused":
        extra = 0
        if session.paused_at is not None:
            extra = max(int((datetime.now(timezone.utc) - session.paused_at).total_seconds()), 0)
        session.accumulated_pause_seconds += extra
        session.status = "active"
        session.paused_at = None
        await db.commit()
        await db.refresh(session)
    return session


@router.post("/{session_id}/finish")
async def finish_session(
    session_id: str,
    body: FocusFinishRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    session = (
        await db.execute(
            select(FocusSession)
            .where(FocusSession.id == session_id, FocusSession.user_id == user.id)
            .with_for_update()
        )
    ).scalar_one_or_none()
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")

    if session.status in ("completed", "cancelled"):
        return {
            "duplicate": True,
            "session_id": str(session.id),
            "status": session.status,
            "elapsed_seconds": session.elapsed_seconds,
            "xp_awarded": session.xp_awarded,
            "coins_awarded": session.coins_awarded,
        }

    now = datetime.now(timezone.utc)
    if session.status == "paused" and session.paused_at is not None:
        session.accumulated_pause_seconds += max(int((now - session.paused_at).total_seconds()), 0)
        session.paused_at = None
        session.status = "active"

    session.ended_at = now
    elapsed = _elapsed(session, now)
    xp, coins = focus_reward_for_elapsed(elapsed, session.planned_seconds)
    key = (body.idempotency_key or "").strip() or f"focus_finish:{session.id}"

    reward: dict = {"duplicate": False, "xp_delta": 0, "coin_delta": 0}
    if xp > 0 or coins > 0:
        try:
            reward = await award_activity_reward(
                db,
                user_id=user.id,
                activity_type="focus_complete",
                activity_id=str(session.id),
                xp=xp,
                coins=coins,
                idempotency_key=key,
                metadata={
                    "session_id": str(session.id),
                    "elapsed_seconds": elapsed,
                    "planned_seconds": session.planned_seconds,
                },
            )
        except ValueError as exc:
            await db.rollback()
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    session.status = "completed"
    session.elapsed_seconds = elapsed
    session.xp_awarded = xp
    session.coins_awarded = coins
    session.idempotency_key = session.idempotency_key or key
    await db.commit()

    return {
        "duplicate": bool(reward.get("duplicate")),
        "session_id": str(session.id),
        "status": session.status,
        "elapsed_seconds": elapsed,
        "xp_awarded": xp,
        "coins_awarded": coins,
        "level": reward.get("level"),
        "total_xp": reward.get("total_xp"),
        "coins": reward.get("coins"),
    }


@router.post("/{session_id}/cancel", response_model=FocusOut)
async def cancel_session(
    session_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> FocusSession:
    session = (
        await db.execute(
            select(FocusSession)
            .where(FocusSession.id == session_id, FocusSession.user_id == user.id)
            .with_for_update()
        )
    ).scalar_one_or_none()
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")
    if session.status in ("completed", "cancelled"):
        return session

    now = datetime.now(timezone.utc)
    if session.status == "paused" and session.paused_at is not None:
        session.accumulated_pause_seconds += max(int((now - session.paused_at).total_seconds()), 0)
        session.paused_at = None
    session.status = "cancelled"
    session.ended_at = now
    session.elapsed_seconds = _elapsed(session, now)
    session.xp_awarded = 0
    session.coins_awarded = 0
    await db.commit()
    await db.refresh(session)
    return session
