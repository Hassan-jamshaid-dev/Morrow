import json
import re
import time
from collections import defaultdict, deque
from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.core.config import Settings, get_settings
from app.deps import get_current_user
from app.models import User

router = APIRouter(prefix="/ai", tags=["ai"])

MAX_PROMPT_LENGTH = 2_000
RATE_LIMIT = 20
RATE_WINDOW_SECONDS = 60
_requests: dict[str, deque[float]] = defaultdict(deque)


class CompanionChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=MAX_PROMPT_LENGTH)
    conversation_id: str | None = None


class HabitSuggestionsRequest(BaseModel):
    focus: str = Field(default="steady study routines", max_length=200)


class StudyPlanRequest(BaseModel):
    goal: str = Field(default="Prepare for upcoming classes", max_length=300)
    days: int = Field(default=3, ge=1, le=14)


class ReflectionPromptRequest(BaseModel):
    theme: str = Field(default="gentle end-of-day reflection", max_length=80)


def _rate_limit(user: User) -> None:
    now = time.monotonic()
    key = str(user.id)
    bucket = _requests[key]
    while bucket and now - bucket[0] >= RATE_WINDOW_SECONDS:
        bucket.popleft()
    if len(bucket) >= RATE_LIMIT:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many AI requests. Please wait a minute and try again.",
        )
    bucket.append(now)


def _extract_text(payload: dict[str, Any]) -> str:
    if isinstance(payload.get("output_text"), str):
        return payload["output_text"].strip()
    parts: list[str] = []
    for output in payload.get("output", []):
        for content in output.get("content", []):
            if content.get("type") == "output_text" and isinstance(content.get("text"), str):
                parts.append(content["text"])
    return "\n".join(parts).strip()


async def _call_openai(
    *,
    settings: Settings,
    system: str,
    prompt: str,
    max_tokens: int,
) -> str:
    if not settings.openai_api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI is not configured.",
        )
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(30.0, connect=10.0)) as client:
            response = await client.post(
                f"{settings.openai_base_url.rstrip('/')}/responses",
                headers={
                    "Authorization": f"Bearer {settings.openai_api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": settings.openai_model,
                    "input": [
                        {"role": "system", "content": system},
                        {"role": "user", "content": prompt},
                    ],
                    "max_output_tokens": max_tokens,
                },
            )
            response.raise_for_status()
            text = _extract_text(response.json())
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="The AI provider is temporarily unavailable.",
        ) from exc
    if not text:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="The AI provider returned an empty response.",
        )
    return text


def _json_object(text: str) -> dict[str, Any]:
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip())
    try:
        value = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="The AI provider returned an invalid structured response.",
        ) from exc
    if not isinstance(value, dict):
        raise HTTPException(status_code=502, detail="The AI provider returned invalid data.")
    return value


@router.post("/companion-chat")
async def companion_chat(
    body: CompanionChatRequest,
    user: User = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> dict:
    _rate_limit(user)
    message = body.message.strip()
    lowered = message.lower()
    distress = any(term in lowered for term in ("kill myself", "suicide", "end my life"))
    harmful = any(term in lowered for term in ("how to kill", "make a bomb", "hurt someone"))
    if distress:
        reply = (
            "I'm really glad you told me. Please contact local emergency services or a crisis "
            "line now, and reach out to a trusted person who can stay with you."
        )
    elif harmful:
        reply = "I can't help with harming anyone. I can help you step away and find a safer next action."
    else:
        reply = await _call_openai(
            settings=settings,
            system=(
                "You are Morrow, a warm owl study companion. Be concise, practical, and kind. "
                "Do not provide medical advice, claim to award rewards, or imply you are a person."
            ),
            prompt=message,
            max_tokens=450,
        )
    now = datetime.now(UTC).isoformat()
    conversation_id = body.conversation_id or str(uuid4())
    flagged = distress or harmful
    return {
        "conversation_id": conversation_id,
        "user_message": {
            "id": str(uuid4()), "conversation_id": conversation_id, "user_id": str(user.id),
            "role": "user", "content": message, "safety_flagged": flagged, "created_at": now,
        },
        "assistant_message": {
            "id": str(uuid4()), "conversation_id": conversation_id, "user_id": str(user.id),
            "role": "assistant", "content": reply[:4000], "safety_flagged": flagged, "created_at": now,
        },
        "proposed_memory": None,
        "safety": {"distress": distress, "refuse_harmful": harmful},
        "xp_awarded": 0,
        "coins_awarded": 0,
    }


@router.post("/habit-suggestions")
async def habit_suggestions(
    body: HabitSuggestionsRequest,
    user: User = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> dict:
    _rate_limit(user)
    raw = await _call_openai(
        settings=settings,
        system=(
            'Return only JSON: {"suggestions":[{"title":string,"frequency":"daily|weekdays|weekly",'
            '"difficulty":"easy|medium|hard","reason":string}]}. Max 4 gentle habits. '
            "No medical advice. These are drafts requiring approval."
        ),
        prompt=f"Focus area: {body.focus.strip() or 'steady study routines'}",
        max_tokens=500,
    )
    parsed = _json_object(raw)
    suggestions = []
    for item in parsed.get("suggestions", [])[:4]:
        if not isinstance(item, dict):
            continue
        suggestions.append({
            "title": str(item.get("title", "New habit"))[:80],
            "frequency": item.get("frequency") if item.get("frequency") in {"daily", "weekdays", "weekly"} else "daily",
            "difficulty": item.get("difficulty") if item.get("difficulty") in {"easy", "medium", "hard"} else "easy",
            "reason": str(item.get("reason", ""))[:200],
        })
    return {
        "draft": {"type": "habit_suggestions", "suggestions": suggestions},
        "requires_approval": True,
    }


@router.post("/study-plan")
async def study_plan(
    body: StudyPlanRequest,
    user: User = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> dict:
    _rate_limit(user)
    raw = await _call_openai(
        settings=settings,
        system=(
            'Return only JSON with "title", "summary", and "tasks" (an array of '
            '{"title":string,"estimated_minutes":number,"notes":string}). Max 6 tasks. '
            "No medical advice or rewards. The student must approve the draft."
        ),
        prompt=f"Goal: {body.goal.strip()}\nDays available: {body.days}",
        max_tokens=650,
    )
    parsed = _json_object(raw)
    tasks = []
    for item in parsed.get("tasks", [])[:6]:
        if not isinstance(item, dict):
            continue
        minutes = item.get("estimated_minutes", 25)
        try:
            minutes = min(max(int(minutes), 5), 180)
        except (TypeError, ValueError):
            minutes = 25
        tasks.append({
            "title": str(item.get("title", "Study block"))[:120],
            "estimated_minutes": minutes,
            "notes": str(item.get("notes", ""))[:200] or None,
        })
    return {
        "draft": {
            "type": "study_plan",
            "title": str(parsed.get("title", f"{body.days}-day focus plan"))[:120],
            "summary": str(parsed.get("summary", ""))[:500],
            "tasks": tasks,
        },
        "requires_approval": True,
    }


@router.post("/reflection-prompt")
async def reflection_prompt(
    body: ReflectionPromptRequest,
    user: User = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> dict:
    _rate_limit(user)
    theme = body.theme.strip() or "gentle end-of-day reflection"
    prompt = await _call_openai(
        settings=settings,
        system=(
            "Write one short, warm reflection prompt for a student journal. "
            "No diagnosis, therapy language, or rewards. Return plain text only."
        ),
        prompt=f"Theme: {theme}",
        max_tokens=120,
    )
    return {
        "draft": {"type": "reflection_prompt", "prompt": prompt[:500], "theme": theme},
        "requires_approval": True,
    }
