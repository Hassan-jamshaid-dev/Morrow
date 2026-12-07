from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.deps import get_current_user
from app.models import Habit, HabitCompletion, PlayerProgress, User
from app.schemas.common import HabitCompleteRequest, HabitCreate, HabitOut, HabitUpdate
from app.services.rewards import (
    award_activity_reward,
    habit_is_scheduled_on,
    habit_reward_for_difficulty,
)

router = APIRouter(prefix="/habits", tags=["habits"])


@router.get("", response_model=list[HabitOut])
async def list_habits(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[Habit]:
    rows = (
        await db.execute(
            select(Habit).where(Habit.user_id == user.id).order_by(Habit.created_at.desc())
        )
    ).scalars().all()
    return list(rows)


@router.post("", response_model=HabitOut)
async def create_habit(
    body: HabitCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Habit:
    habit = Habit(user_id=user.id, **body.model_dump())
    db.add(habit)
    await db.commit()
    await db.refresh(habit)
    return habit


@router.patch("/{habit_id}", response_model=HabitOut)
async def update_habit(
    habit_id: str,
    body: HabitUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Habit:
    habit = await db.get(Habit, habit_id)
    if habit is None or habit.user_id != user.id:
        raise HTTPException(status_code=404, detail="Habit not found")
    for k, v in body.model_dump(exclude_unset=True).items():
        setattr(habit, k, v)
    await db.commit()
    await db.refresh(habit)
    return habit


@router.delete("/{habit_id}")
async def delete_habit(
    habit_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    habit = await db.get(Habit, habit_id)
    if habit is None or habit.user_id != user.id:
        raise HTTPException(status_code=404, detail="Habit not found")
    await db.delete(habit)
    await db.commit()
    return {"deleted": True}


@router.post("/{habit_id}/complete")
async def complete_habit(
    habit_id: str,
    body: HabitCompleteRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    habit = (
        await db.execute(
            select(Habit).where(Habit.id == habit_id, Habit.user_id == user.id).with_for_update()
        )
    ).scalar_one_or_none()
    if habit is None:
        raise HTTPException(status_code=404, detail="Habit not found")
    if habit.is_paused or habit.archived:
        raise HTTPException(status_code=400, detail="Habit is paused or archived")

    completion_date = body.completion_date or datetime.now(timezone.utc).date()
    if not habit_is_scheduled_on(habit.frequency, habit.schedule_days, completion_date):
        raise HTTPException(status_code=400, detail="Habit is not scheduled for this date")

    key = (body.idempotency_key or "").strip() or f"habit:{habit.id}:{completion_date.isoformat()}"

    existing = (
        await db.execute(
            select(HabitCompletion).where(
                HabitCompletion.habit_id == habit.id,
                HabitCompletion.completion_date == completion_date,
            )
        )
    ).scalar_one_or_none()
    if existing is not None:
        progress = await db.get(PlayerProgress, user.id)
        return {
            "duplicate": True,
            "completion_id": str(existing.id),
            "xp_awarded": existing.xp_awarded,
            "coins_awarded": existing.coins_awarded,
            "completion_date": existing.completion_date.isoformat(),
            "level": progress.level if progress else 1,
            "total_xp": progress.total_xp if progress else 0,
            "coins": progress.coins if progress else 0,
        }

    xp, coins = habit_reward_for_difficulty(habit.difficulty)
    try:
        reward = await award_activity_reward(
            db,
            user_id=user.id,
            activity_type="habit_complete",
            activity_id=str(habit.id),
            xp=xp,
            coins=coins,
            idempotency_key=key,
            metadata={
                "habit_id": str(habit.id),
                "completion_date": completion_date.isoformat(),
                "difficulty": habit.difficulty,
                "skill_type": "personal_growth",
                "skill_xp": xp,
            },
        )
    except ValueError as exc:
        await db.rollback()
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    if reward.get("duplicate"):
        xp = int(reward.get("xp_delta", xp))
        coins = int(reward.get("coin_delta", coins))

    completion = HabitCompletion(
        habit_id=habit.id,
        user_id=user.id,
        completion_date=completion_date,
        idempotency_key=key,
        xp_awarded=xp,
        coins_awarded=coins,
    )
    db.add(completion)
    try:
        await db.flush()
    except Exception:
        await db.rollback()
        existing = (
            await db.execute(
                select(HabitCompletion).where(
                    HabitCompletion.habit_id == habit.id,
                    HabitCompletion.completion_date == completion_date,
                )
            )
        ).scalar_one_or_none()
        progress = await db.get(PlayerProgress, user.id)
        if existing:
            return {
                "duplicate": True,
                "completion_id": str(existing.id),
                "xp_awarded": existing.xp_awarded,
                "coins_awarded": existing.coins_awarded,
                "completion_date": existing.completion_date.isoformat(),
                "level": progress.level if progress else 1,
                "total_xp": progress.total_xp if progress else 0,
                "coins": progress.coins if progress else 0,
            }
        raise

    await db.commit()
    return {
        "duplicate": bool(reward.get("duplicate")),
        "completion_id": str(completion.id),
        "xp_awarded": xp,
        "coins_awarded": coins,
        "completion_date": completion_date.isoformat(),
        "level": reward.get("level"),
        "total_xp": reward.get("total_xp"),
        "coins": reward.get("coins"),
        "skill_type": reward.get("skill_type"),
        "skill_xp_delta": reward.get("skill_xp_delta"),
    }
