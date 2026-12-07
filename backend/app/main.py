from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import get_settings
from app.db import SessionLocal
from app.models import ShopItem
from app.routers import ai, auth, focus, goals, habits, planner, rewards, shop

SHOP_SEED = [
    ("basic_hat", "Basic Hat", "A soft felt hat for hatchling adventures.", "accessory", "accessory", 100, 10, "#D9A77E"),
    ("scarf", "Cozy Scarf", "Dream-lavender wrap for chilly study nights.", "accessory", "accessory", 150, 20, "#B8A6D9"),
    ("glasses", "Scholar Glasses", "Clear lenses for focused reading.", "accessory", "accessory", 200, 30, "#8C9FC5"),
    ("special_outfit", "Special Outfit", "A starry cloak for your owl companion.", "outfit", "outfit", 300, 5, "#B8A6D9"),
    ("room_background", "Room Background", "Warm ivory nest with soft sand shelves.", "environment", "background", 400, 50, "#EAE3D8"),
    ("special_environment", "Special Environment", "Floating island vista behind your owl.", "environment", "background", 700, 60, "#A9B99A"),
]


async def seed_shop() -> None:
    async with SessionLocal() as db:
        for row in SHOP_SEED:
            existing = await db.get(ShopItem, row[0])
            if existing is None:
                db.add(
                    ShopItem(
                        id=row[0],
                        name=row[1],
                        description=row[2],
                        category=row[3],
                        equip_slot=row[4],
                        price_coins=row[5],
                        sort_order=row[6],
                        accent_color=row[7],
                    )
                )
        await db.commit()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        await seed_shop()
    except Exception:
        # DB may be unavailable at import/boot; migrate first.
        pass
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title="Morrow API", version="0.1.0", lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(auth.router, prefix="/api")
    app.include_router(rewards.router, prefix="/api")
    app.include_router(habits.router, prefix="/api")
    app.include_router(focus.router, prefix="/api")
    app.include_router(shop.router, prefix="/api")
    app.include_router(goals.router, prefix="/api")
    app.include_router(planner.router, prefix="/api")
    app.include_router(ai.router, prefix="/api")

    @app.get("/health")
    async def health() -> dict:
        return {"status": "ok"}

    return app


app = create_app()
