from fastapi import APIRouter, Depends

from app.core.config import get_settings
from app.deps import get_current_user
from app.models import User
from app.schemas.common import AIStubRequest

router = APIRouter(prefix="/ai", tags=["ai"])


def _stub(kind: str, body: AIStubRequest) -> dict:
    settings = get_settings()
    return {
        "kind": kind,
        "stub": True,
        "openai_configured": bool(settings.openai_api_key),
        "prompt": body.prompt,
        "result": {
            "message": f"AI {kind} stub — wire OPENAI_API_KEY to enable live generation.",
            "items": [],
        },
    }


@router.post("/companion-chat")
async def companion_chat(
    body: AIStubRequest,
    _user: User = Depends(get_current_user),
) -> dict:
    return _stub("companion-chat", body)


@router.post("/habit-suggestions")
async def habit_suggestions(
    body: AIStubRequest,
    _user: User = Depends(get_current_user),
) -> dict:
    return _stub("habit-suggestions", body)


@router.post("/study-plan")
async def study_plan(
    body: AIStubRequest,
    _user: User = Depends(get_current_user),
) -> dict:
    return _stub("study-plan", body)


@router.post("/reflection-prompt")
async def reflection_prompt(
    body: AIStubRequest,
    _user: User = Depends(get_current_user),
) -> dict:
    return _stub("reflection-prompt", body)
