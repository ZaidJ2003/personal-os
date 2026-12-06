from alembic import context
from sqlalchemy import create_engine, pool

from app.core.config import Settings
from app.core.database import Base
from app.modules.tasks import models as task_models
from app.modules.voice import models as voice_models

settings = Settings()
# Import modules before reading the shared registry.
assert task_models.Task.metadata is voice_models.VoiceUsage.metadata
target_metadata = Base.metadata

if context.is_offline_mode():
    context.configure(
        url=settings.sqlalchemy_url(), target_metadata=target_metadata, literal_binds=True
    )
    with context.begin_transaction():
        context.run_migrations()
else:
    engine = create_engine(
        settings.sqlalchemy_url(), poolclass=pool.NullPool, hide_parameters=True
    )
    with engine.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()
