from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.deps import get_current_user
from app.models import CompanionProfile, InventoryItem, PlayerProgress, ShopItem, Transaction, User
from app.schemas.common import CompanionOut, EquipRequest, PurchaseRequest, ShopItemOut

router = APIRouter(prefix="/shop", tags=["shop"])


@router.get("/items", response_model=list[ShopItemOut])
async def list_items(db: AsyncSession = Depends(get_db)) -> list[ShopItem]:
    rows = (
        await db.execute(
            select(ShopItem).where(ShopItem.is_available.is_(True)).order_by(ShopItem.sort_order)
        )
    ).scalars().all()
    return list(rows)


@router.get("/inventory")
async def list_inventory(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[dict]:
    rows = (
        await db.execute(select(InventoryItem).where(InventoryItem.user_id == user.id))
    ).scalars().all()
    return [{"item_id": r.item_id, "acquired_at": r.acquired_at.isoformat()} for r in rows]


@router.post("/purchase")
async def purchase(
    body: PurchaseRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    item = (
        await db.execute(
            select(ShopItem).where(ShopItem.id == body.item_id, ShopItem.is_available.is_(True))
        )
    ).scalar_one_or_none()
    if item is None:
        raise HTTPException(status_code=404, detail="Item not available")

    key = f"shop_purchase:{user.id}:{body.item_id}"
    progress = (
        await db.execute(
            select(PlayerProgress).where(PlayerProgress.user_id == user.id).with_for_update()
        )
    ).scalar_one_or_none()
    if progress is None:
        raise HTTPException(status_code=404, detail="Player progress not found")

    owned = await db.get(InventoryItem, {"user_id": user.id, "item_id": body.item_id})
    if owned is not None:
        return {"duplicate": True, "item_id": body.item_id, "coins": progress.coins, "owned": True}

    prior_tx = (
        await db.execute(select(Transaction).where(Transaction.idempotency_key == key))
    ).scalar_one_or_none()
    if prior_tx is not None:
        if owned is None:
            db.add(InventoryItem(user_id=user.id, item_id=body.item_id))
            await db.commit()
        return {"duplicate": True, "item_id": body.item_id, "coins": progress.coins, "owned": True}

    if progress.coins < item.price_coins:
        raise HTTPException(status_code=400, detail="Insufficient coins")

    progress.coins -= item.price_coins
    progress.updated_at = datetime.now(timezone.utc)
    tx = Transaction(
        user_id=user.id,
        activity_type="shop_purchase",
        activity_id=body.item_id,
        xp_delta=0,
        coin_delta=-item.price_coins,
        idempotency_key=key,
        metadata_={"item_id": body.item_id, "price_coins": item.price_coins},
    )
    db.add(tx)
    db.add(InventoryItem(user_id=user.id, item_id=body.item_id))
    await db.commit()
    await db.refresh(progress)
    return {
        "duplicate": False,
        "item_id": body.item_id,
        "transaction_id": str(tx.id),
        "coins_spent": item.price_coins,
        "coins": progress.coins,
        "owned": True,
    }


@router.post("/equip", response_model=CompanionOut)
async def equip(
    body: EquipRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CompanionProfile:
    owned = await db.get(InventoryItem, {"user_id": user.id, "item_id": body.item_id})
    if owned is None:
        raise HTTPException(status_code=400, detail="Item not owned")
    item = await db.get(ShopItem, body.item_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found")
    companion = await db.get(CompanionProfile, user.id)
    if companion is None:
        raise HTTPException(status_code=404, detail="Companion profile not found")
    if item.equip_slot == "background":
        companion.equipped_background_id = body.item_id
    else:
        companion.equipped_outfit_id = body.item_id
    await db.commit()
    await db.refresh(companion)
    return companion


@router.post("/unequip/{slot}", response_model=CompanionOut)
async def unequip(
    slot: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CompanionProfile:
    companion = await db.get(CompanionProfile, user.id)
    if companion is None:
        raise HTTPException(status_code=404, detail="Companion profile not found")
    if slot == "background":
        companion.equipped_background_id = None
    else:
        companion.equipped_outfit_id = None
    await db.commit()
    await db.refresh(companion)
    return companion
