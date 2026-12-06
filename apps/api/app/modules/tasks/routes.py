from datetime import date
from typing import Annotated, Self
from uuid import UUID

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, StringConstraints, model_validator
from sqlalchemy import select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core.database import Database
from app.core.security import Owner
from app.modules.tasks.models import Task

Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=240)]
router = APIRouter(prefix="/tasks", tags=["tasks"])


class TaskCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: UUID
    title: Title
    planned_for: date | None = None


class TaskPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: Title | None = None
    planned_for: date | None = None
    completed: bool | None = None

    @model_validator(mode="after")
    def check_patch(self) -> Self:
        fields = self.model_fields_set
        if (
            not fields
            or ("title" in fields and self.title is None)
            or ("completed" in fields and self.completed is None)
        ):
            raise ValueError("Supply at least one change. Title and completion cannot be null.")
        return self


class TaskRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    planned_for: date | None
    completed: bool


@router.get("", operation_id="listTasks")
def list_tasks(owner: Owner, engine: Database) -> list[TaskRead]:
    with Session(engine) as session:
        query = (
            select(Task).where(Task.owner_id == owner).order_by(Task.created_at.desc(), Task.id)
        )
        return [TaskRead.model_validate(task) for task in session.scalars(query)]


@router.post("", operation_id="createTask")
def create_task(data: TaskCreate, owner: Owner, engine: Database) -> TaskRead:
    with Session(engine) as session, session.begin():
        statement = insert(Task).values(owner_id=owner, **data.model_dump())
        session.execute(statement.on_conflict_do_nothing(index_elements=["owner_id", "id"]))
        task = session.get_one(Task, (owner, data.id))
        return TaskRead.model_validate(task)


@router.patch("/{task_id}", operation_id="updateTask")
def update_task(task_id: UUID, data: TaskPatch, owner: Owner, engine: Database) -> TaskRead:
    with Session(engine) as session, session.begin():
        statement = (
            update(Task)
            .where(Task.owner_id == owner, Task.id == task_id)
            .values(**data.model_dump(exclude_unset=True))
            .returning(Task)
        )
        task = session.scalars(statement).one_or_none()
        if task is None:
            raise HTTPException(404, "Task not found")
        return TaskRead.model_validate(task)
