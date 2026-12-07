from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.deps import get_current_user
from app.models import User
from app.schemas.common import AwardRewardRequest
from app.services.rewards import award_activity_reward

router = APIRouter(prefix="/rewards", tags=["rewards"])


@router.post("/award")
async def award(
    body: AwardRewardRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    try:
        result = await award_activity_reward(
            db,
            user_id=user.id,
            activity_type=body.activity_type,
            activity_id=body.activity_id,
            xp=body.xp,
            coins=body.coins,
            idempotency_key=body.idempotency_key,
            metadata=body.metadata,
        )
        await db.commit()
        return result
    except ValueError as exc:
        await db.rollback()
        raise HTTPException(status_code=400, detail=str(exc)) from exc
