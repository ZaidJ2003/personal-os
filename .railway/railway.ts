import { defineRailway, postgres, preserve, project, service } from "railway/iac";

export default defineRailway((context) => {
  const database = postgres("Postgres");
  const api = service("api", {
    preDeploy: "alembic upgrade head",
    healthcheck: "/ready",
    healthcheckTimeout: 60,
    replicas: 1,
    env: {
      PERSONAL_OS_ENVIRONMENT: context.isEnvironment("production") ? "production" : "preview",
      PERSONAL_OS_DATABASE_URL: database.env.DATABASE_URL,
      PERSONAL_OS_CORS_ORIGINS: preserve(),
    },
  });

  // The release workflow uploads the reviewed revision. A GitHub-connected source
  // would also deploy on push, bypassing the explicit release trigger.
  return project("personal-os", { resources: [database, api] });
});
