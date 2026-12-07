from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.deps import get_current_user
from app.models import Subject, Task, User
from app.schemas.common import SubjectCreate, SubjectOut, TaskCreate, TaskOut, TaskUpdate
from app.services.rewards import award_activity_reward

router = APIRouter(tags=["planner"])


@router.get("/subjects", response_model=list[SubjectOut])
async def list_subjects(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[Subject]:
    rows = (
        await db.execute(select(Subject).where(Subject.user_id == user.id).order_by(Subject.name))
    ).scalars().all()
    return list(rows)


@router.post("/subjects", response_model=SubjectOut)
async def create_subject(
    body: SubjectCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Subject:
    subject = Subject(user_id=user.id, name=body.name.strip(), color=body.color)
    db.add(subject)
    await db.commit()
    await db.refresh(subject)
    return subject


@router.get("/tasks", response_model=list[TaskOut])
async def list_tasks(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[Task]:
    rows = (
        await db.execute(select(Task).where(Task.user_id == user.id).order_by(Task.due_at.nulls_last()))
    ).scalars().all()
    return list(rows)


@router.post("/tasks", response_model=TaskOut)
async def create_task(
    body: TaskCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Task:
    task = Task(user_id=user.id, **body.model_dump())
    db.add(task)
    await db.commit()
    await db.refresh(task)
    return task


@router.patch("/tasks/{task_id}", response_model=TaskOut)
async def update_task(
    task_id: str,
    body: TaskUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Task:
    task = await db.get(Task, task_id)
    if task is None or task.user_id != user.id:
        raise HTTPException(status_code=404, detail="Task not found")
    data = body.model_dump(exclude_unset=True)
    if data.get("status") == "completed" and task.status != "completed":
        task.completed_at = datetime.now(timezone.utc)
        key = f"task_complete:{task.id}"
        try:
            await award_activity_reward(
                db,
                user_id=user.id,
                activity_type="task_complete",
                activity_id=str(task.id),
                xp=15,
                coins=5,
                idempotency_key=key,
                metadata={"task_id": str(task.id)},
            )
        except ValueError as exc:
            await db.rollback()
            raise HTTPException(status_code=400, detail=str(exc)) from exc
    for k, v in data.items():
        setattr(task, k, v)
    await db.commit()
    await db.refresh(task)
    return task


@router.delete("/tasks/{task_id}")
async def delete_task(
    task_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    task = await db.get(Task, task_id)
    if task is None or task.user_id != user.id:
        raise HTTPException(status_code=404, detail="Task not found")
    await db.delete(task)
    await db.commit()
    return {"deleted": True}
