from __future__ import annotations

from datetime import date, datetime, timezone
from typing import Any
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import PlayerProgress, Skill, Transaction

SKILL_TYPES = ("knowledge", "focus", "balance", "personal_growth")


def level_from_total_xp(total_xp: int) -> int:
    xp = max(int(total_xp or 0), 0)
    level = 1
    cumulative = 0
    while level < 500:
        needed = 100 + 25 * (level - 1)
        if xp < cumulative + needed:
            return level
        cumulative += needed
        level += 1
    return 500


def skill_type_for_activity(activity_type: str) -> str:
    return {
        "habit_complete": "personal_growth",
        "focus_complete": "focus",
        "task_complete": "knowledge",
        "goal_complete": "balance",
    }.get(activity_type, "balance")


def habit_reward_for_difficulty(difficulty: str) -> tuple[int, int]:
    if difficulty == "easy":
        return 10, 5
    if difficulty == "hard":
        return 35, 15
    return 20, 10


def habit_is_scheduled_on(frequency: str, schedule_days: list[int] | None, on: date) -> bool:
    dow = on.weekday()  # Mon=0..Sun=6 in Python
    # Match Postgres extract(dow): Sun=0..Sat=6
    pg_dow = (dow + 1) % 7
    if frequency == "daily":
        return True
    if frequency == "weekdays":
        return 1 <= pg_dow <= 5
    days = schedule_days or []
    return pg_dow in days


def focus_reward_for_elapsed(elapsed_seconds: int, planned_seconds: int) -> tuple[int, int]:
    effective = min(max(elapsed_seconds or 0, 0), max(planned_seconds or 0, 0))
    if effective < 60:
        return 0, 0
    minutes = effective // 60
    return min(minutes, 120), min(minutes // 2, 60)


def goal_period_key(cadence: str, at: datetime | None = None) -> str:
    at = at or datetime.now(timezone.utc)
    d = at.astimezone(timezone.utc).date()
    if cadence == "daily":
        return d.isoformat()
    if cadence == "weekly":
        iso = d.isocalendar()
        return f"{iso.year}-W{iso.week:02d}"
    return f"{d.year:04d}-{d.month:02d}"


async def ensure_user_skills(db: AsyncSession, user_id: UUID) -> None:
    for skill_type in SKILL_TYPES:
        existing = await db.get(Skill, {"user_id": user_id, "skill_type": skill_type})
        if existing is None:
            db.add(Skill(user_id=user_id, skill_type=skill_type))
    await db.flush()


async def award_activity_reward(
    db: AsyncSession,
    *,
    user_id: UUID,
    activity_type: str,
    activity_id: str | None,
    xp: int,
    coins: int,
    idempotency_key: str,
    metadata: dict[str, Any] | None = None,
) -> dict[str, Any]:
    key = (idempotency_key or "").strip()
    if not key:
        raise ValueError("Idempotency key required")

    v_xp = max(int(xp or 0), 0)
    v_coins = max(int(coins or 0), 0)
    meta = dict(metadata or {})

    await ensure_user_skills(db, user_id)

    progress = (
        await db.execute(
            select(PlayerProgress).where(PlayerProgress.user_id == user_id).with_for_update()
        )
    ).scalar_one_or_none()
    if progress is None:
        raise ValueError("Player progress not found")

    existing = (
        await db.execute(select(Transaction).where(Transaction.idempotency_key == key))
    ).scalar_one_or_none()
    if existing is not None:
        return {
            "duplicate": True,
            "transaction_id": str(existing.id),
            "xp_delta": existing.xp_delta,
            "coin_delta": existing.coin_delta,
            "level": progress.level,
            "total_xp": progress.total_xp,
            "coins": progress.coins,
            "skill_type": (existing.metadata_ or {}).get("skill_type"),
            "skill_xp_delta": int((existing.metadata_ or {}).get("skill_xp_delta") or 0),
        }

    skill = meta.get("skill_type") or skill_type_for_activity(activity_type)
    skill_xp = max(int(meta.get("skill_xp", v_xp) or 0), 0)
    meta = {**meta, "skill_type": skill, "skill_xp_delta": skill_xp}

    tx = Transaction(
        user_id=user_id,
        activity_type=activity_type,
        activity_id=activity_id,
        xp_delta=v_xp,
        coin_delta=v_coins,
        idempotency_key=key,
        metadata_=meta,
    )
    db.add(tx)
    try:
        async with db.begin_nested():
            await db.flush()
    except IntegrityError:
        existing = (
            await db.execute(select(Transaction).where(Transaction.idempotency_key == key))
        ).scalar_one()
        return {
            "duplicate": True,
            "transaction_id": str(existing.id),
            "xp_delta": existing.xp_delta,
            "coin_delta": existing.coin_delta,
            "level": progress.level,
            "total_xp": progress.total_xp,
            "coins": progress.coins,
            "skill_type": (existing.metadata_ or {}).get("skill_type"),
            "skill_xp_delta": int((existing.metadata_ or {}).get("skill_xp_delta") or 0),
        }

    progress.total_xp = progress.total_xp + v_xp
    progress.coins = progress.coins + v_coins
    progress.level = level_from_total_xp(progress.total_xp)
    progress.updated_at = datetime.now(timezone.utc)

    if skill_xp > 0:
        skill_row = await db.get(Skill, {"user_id": user_id, "skill_type": skill})
        if skill_row is not None:
            skill_row.xp = skill_row.xp + skill_xp
            skill_row.level = level_from_total_xp(skill_row.xp)
            skill_row.updated_at = datetime.now(timezone.utc)

    await db.flush()
    return {
        "duplicate": False,
        "transaction_id": str(tx.id),
        "xp_delta": v_xp,
        "coin_delta": v_coins,
        "level": progress.level,
        "total_xp": progress.total_xp,
        "coins": progress.coins,
        "skill_type": skill,
        "skill_xp_delta": skill_xp,
    }
