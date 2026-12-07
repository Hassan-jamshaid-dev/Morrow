from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.deps import get_current_user
from app.models import Goal, GoalCompletion, PlayerProgress, User
from app.schemas.common import GoalCompleteRequest, GoalCreate, GoalOut, GoalUpdate
from app.services.rewards import award_activity_reward, goal_period_key

router = APIRouter(prefix="/goals", tags=["goals"])


@router.get("", response_model=list[GoalOut])
async def list_goals(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[Goal]:
    rows = (
        await db.execute(select(Goal).where(Goal.user_id == user.id).order_by(Goal.created_at.desc()))
    ).scalars().all()
    return list(rows)


@router.post("", response_model=GoalOut)
async def create_goal(
    body: GoalCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Goal:
    if body.cadence not in ("daily", "weekly", "monthly"):
        raise HTTPException(status_code=400, detail="Invalid cadence")
    goal = Goal(user_id=user.id, **body.model_dump())
    db.add(goal)
    await db.commit()
    await db.refresh(goal)
    return goal


@router.patch("/{goal_id}", response_model=GoalOut)
async def update_goal(
    goal_id: str,
    body: GoalUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Goal:
    goal = await db.get(Goal, goal_id)
    if goal is None or goal.user_id != user.id:
        raise HTTPException(status_code=404, detail="Goal not found")
    for k, v in body.model_dump(exclude_unset=True).items():
        setattr(goal, k, v)
    await db.commit()
    await db.refresh(goal)
    return goal


@router.delete("/{goal_id}")
async def delete_goal(
    goal_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    goal = await db.get(Goal, goal_id)
    if goal is None or goal.user_id != user.id:
        raise HTTPException(status_code=404, detail="Goal not found")
    await db.delete(goal)
    await db.commit()
    return {"deleted": True}


@router.post("/{goal_id}/complete")
async def complete_goal(
    goal_id: str,
    body: GoalCompleteRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    goal = (
        await db.execute(
            select(Goal).where(Goal.id == goal_id, Goal.user_id == user.id).with_for_update()
        )
    ).scalar_one_or_none()
    if goal is None:
        raise HTTPException(status_code=404, detail="Goal not found")
    if goal.archived:
        raise HTTPException(status_code=400, detail="Goal is archived")

    period = goal_period_key(goal.cadence)
    key = (body.idempotency_key or "").strip() or f"goal:{goal.id}:{period}"

    row = (
        await db.execute(
            select(GoalCompletion).where(
                GoalCompletion.goal_id == goal.id, GoalCompletion.period_key == period
            )
        )
    ).scalar_one_or_none()

    if row is not None and row.completed:
        progress = await db.get(PlayerProgress, user.id)
        return {
            "duplicate": True,
            "goal_id": str(goal.id),
            "period_key": period,
            "progress": row.progress,
            "completed": True,
            "xp_awarded": row.xp_awarded,
            "coins_awarded": row.coins_awarded,
            "level": progress.level if progress else 1,
            "total_xp": progress.total_xp if progress else 0,
            "coins": progress.coins if progress else 0,
        }

    if row is None:
        row = GoalCompletion(
            goal_id=goal.id,
            user_id=user.id,
            period_key=period,
            progress=0,
            completed=False,
            idempotency_key=key,
        )
        db.add(row)
        await db.flush()

    row.progress = min(row.progress + 1, goal.target_count)
    newly_complete = row.progress >= goal.target_count and not row.completed
    reward: dict = {}
    xp = coins = 0

    if newly_complete:
        row.completed = True
        xp, coins = 25, 10
        try:
            reward = await award_activity_reward(
                db,
                user_id=user.id,
                activity_type="goal_complete",
                activity_id=str(goal.id),
                xp=xp,
                coins=coins,
                idempotency_key=key,
                metadata={"goal_id": str(goal.id), "period_key": period, "cadence": goal.cadence},
            )
        except ValueError as exc:
            await db.rollback()
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        row.xp_awarded = xp
        row.coins_awarded = coins

    await db.commit()
    progress = await db.get(PlayerProgress, user.id)
    return {
        "duplicate": bool(reward.get("duplicate", False)),
        "goal_id": str(goal.id),
        "period_key": period,
        "progress": row.progress,
        "completed": row.completed,
        "xp_awarded": row.xp_awarded,
        "coins_awarded": row.coins_awarded,
        "level": reward.get("level", progress.level if progress else 1),
        "total_xp": reward.get("total_xp", progress.total_xp if progress else 0),
        "coins": reward.get("coins", progress.coins if progress else 0),
    }
