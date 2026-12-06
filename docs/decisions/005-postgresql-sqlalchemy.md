# ADR 005 · PostgreSQL and SQLAlchemy

**Context.** Future tasks, goals and commitments will need transactions, relationship constraints and coordinated schema changes.

**Alternatives.** SQLite favors local-only execution. A document database favors independently shaped records. Raw SQL gives maximum query control.

**Decision.** Use PostgreSQL with SQLAlchemy 2.x, psycopg and Alembic. Start with a migration baseline and a database reachability probe. Exercise migrations on real PostgreSQL.

**Trade-offs.** Persistence is portable and supports relational constraints. The team owns connection bounds, migration compatibility, backups and restore drills.

**Reconsider when.** Local-first storage becomes essential or measured query behavior calls for a specialized store.
