from datetime import date, datetime, time
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


class ProfileOut(ORMModel):
    id: UUID
    display_name: str | None
    avatar_id: str | None
    timezone: str | None
    onboarding_completed: bool
    academic_goals: list[str]
    wellbeing_goals: list[str]
    preferred_routine: str | None
    notification_preferences: dict[str, Any]
    created_at: datetime
    updated_at: datetime


class ProgressOut(ORMModel):
    user_id: UUID
    level: int
    total_xp: int
    coins: int
    updated_at: datetime


class CompanionOut(ORMModel):
    user_id: UUID
    companion_id: str
    companion_level: int
    evolution_stage: str
    equipped_outfit_id: str | None
    equipped_background_id: str | None
    updated_at: datetime


class MeOut(BaseModel):
    id: UUID
    email: EmailStr
    profile: ProfileOut | None = None
    progress: ProgressOut | None = None
    companion: CompanionOut | None = None


class OnboardingRequest(BaseModel):
    display_name: str = Field(min_length=1, max_length=80)
    academic_goals: list[str] = []
    wellbeing_goals: list[str] = []
    preferred_routine: str = "flexible"
    notification_preferences: dict[str, Any] | None = None
    timezone: str | None = None


class AwardRewardRequest(BaseModel):
    activity_type: str
    activity_id: str | None = None
    xp: int = 0
    coins: int = 0
    idempotency_key: str
    metadata: dict[str, Any] = {}


class HabitCreate(BaseModel):
    title: str = Field(min_length=1)
    category: str = "general"
    frequency: str = "daily"
    schedule_days: list[int] = Field(default_factory=lambda: [0, 1, 2, 3, 4, 5, 6])
    difficulty: str = "medium"
    reminder_time: time | None = None


class HabitUpdate(BaseModel):
    title: str | None = None
    category: str | None = None
    frequency: str | None = None
    schedule_days: list[int] | None = None
    difficulty: str | None = None
    reminder_time: time | None = None
    is_paused: bool | None = None
    archived: bool | None = None


class HabitOut(ORMModel):
    id: UUID
    user_id: UUID
    title: str
    category: str
    frequency: str
    schedule_days: list[int]
    difficulty: str
    reminder_time: time | None
    is_paused: bool
    archived: bool
    created_at: datetime
    updated_at: datetime


class HabitCompleteRequest(BaseModel):
    completion_date: date | None = None
    idempotency_key: str | None = None


class FocusStartRequest(BaseModel):
    planned_seconds: int = Field(ge=60, le=14400)
    subject_id: UUID | None = None
    idempotency_key: str | None = None


class FocusFinishRequest(BaseModel):
    idempotency_key: str | None = None


class FocusOut(ORMModel):
    id: UUID
    user_id: UUID
    subject_id: UUID | None
    status: str
    planned_seconds: int
    started_at: datetime
    paused_at: datetime | None
    accumulated_pause_seconds: int
    ended_at: datetime | None
    elapsed_seconds: int | None
    xp_awarded: int
    coins_awarded: int
    idempotency_key: str | None
    created_at: datetime
    updated_at: datetime


class ShopItemOut(ORMModel):
    id: str
    name: str
    description: str
    category: str
    equip_slot: str
    price_coins: int
    is_available: bool
    sort_order: int
    accent_color: str


class PurchaseRequest(BaseModel):
    item_id: str


class EquipRequest(BaseModel):
    item_id: str


class GoalCreate(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    description: str = ""
    cadence: str
    target_count: int = Field(default=1, ge=1, le=100)
    reminder_enabled: bool = False
    reminder_time: time | None = None


class GoalUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    cadence: str | None = None
    target_count: int | None = Field(default=None, ge=1, le=100)
    reminder_enabled: bool | None = None
    reminder_time: time | None = None
    archived: bool | None = None


class GoalOut(ORMModel):
    id: UUID
    user_id: UUID
    title: str
    description: str
    cadence: str
    target_count: int
    reminder_enabled: bool
    reminder_time: time | None
    archived: bool
    created_at: datetime
    updated_at: datetime


class GoalCompleteRequest(BaseModel):
    idempotency_key: str | None = None


class SubjectCreate(BaseModel):
    name: str = Field(min_length=1)
    color: str = "#B8A6D9"


class SubjectOut(ORMModel):
    id: UUID
    user_id: UUID
    name: str
    color: str
    archived: bool
    created_at: datetime
    updated_at: datetime


class TaskCreate(BaseModel):
    title: str = Field(min_length=1)
    subject_id: UUID | None = None
    notes: str | None = None
    due_at: datetime | None = None
    priority: str = "medium"


class TaskUpdate(BaseModel):
    title: str | None = None
    subject_id: UUID | None = None
    notes: str | None = None
    due_at: datetime | None = None
    priority: str | None = None
    status: str | None = None


class TaskOut(ORMModel):
    id: UUID
    user_id: UUID
    subject_id: UUID | None
    title: str
    notes: str | None
    due_at: datetime | None
    priority: str
    status: str
    completed_at: datetime | None
    created_at: datetime
    updated_at: datetime


class AIStubRequest(BaseModel):
    prompt: str | None = None
    context: dict[str, Any] = {}
