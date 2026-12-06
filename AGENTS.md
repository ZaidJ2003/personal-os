# Personal OS contributor instructions

- Read the README, release scope and relevant ADRs. Keep feature modules in the FastAPI monolith and add boundaries when behavior needs them.
- Use uv and npm workspaces with their lockfiles. Regenerate the client with `npm run api:generate` after a route or response schema change. Review the OpenAPI diff with the server change.
- Keep examples, screenshots and seed data synthetic. Keep secrets in local ignored environment files or provider secret stores. Bind development services to loopback.
- Add Alembic revisions for schema changes. Test upgrade and rollback on a disposable PostgreSQL database. Require verified identity and ownership at every data boundary before adding personal data.
- Run the checks in the README. Use Playwright for visible changes at desktop and phone widths, including keyboard interaction where relevant.
- Use short-lived feature branches and conventional commits. Obtain approval before remote pushes, main merges, paid services or public deployments.
