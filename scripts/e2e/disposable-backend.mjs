// Only Testcontainers-created databases are migrated. No existing app data is used.
import { createRequire } from "node:module";
import { randomUUID, randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { pathToFileURL, fileURLToPath } from "node:url";
const backend = fileURLToPath(
  new URL("../../../archkalinga-backend-v1.4/", import.meta.url),
);
const requireBackend = createRequire(`${backend}package.json`);
const load = (path) => import(pathToFileURL(`${backend}dist/${path}.js`).href);
requireBackend("reflect-metadata");
const { PostgreSqlContainer } = requireBackend("@testcontainers/postgresql");
const { GenericContainer } = requireBackend("testcontainers");
let postgres, redis, app, source;
async function close() {
  await app?.close();
  if (source?.isInitialized) await source.destroy();
  await redis?.stop();
  await postgres?.stop();
}
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, async () => {
    await close();
    process.exit(0);
  });
try {
  postgres = await new PostgreSqlContainer("postgres:18-alpine")
    .withDatabase("archkalinga_v14_test")
    .start();
  redis = await new GenericContainer("redis:7-alpine")
    .withExposedPorts(6379)
    .start();
  Object.assign(process.env, {
    NODE_ENV: "test",
    DATABASE_URL: postgres.getConnectionUri(),
    REDIS_URL: `redis://${redis.getHost()}:${redis.getMappedPort(6379)}/0`,
    SECRET_KEY: randomBytes(48).toString("hex"),
    WEB_ORIGIN: "http://localhost:17000",
    EMAIL_PROVIDER: "test",
    STORAGE_CLEANUP_DIRECTORY: "/tmp/archkalinga-screenshot-e2e-cleanup",
  });
  const { createDataSource } = await load("database/data-source");
  source = createDataSource();
  await source.initialize();
  await source.runMigrations({ transaction: "all" });
  const objects = new Map();
  const { Storage } = await load("common/storage/storage");
  Storage.prototype.put = async (key, bytes) => {
    objects.set(key, Buffer.from(bytes));
  };
  Storage.prototype.get = async (key) => {
    const bytes = objects.get(key);
    if (!bytes) throw new Error("TEST_OBJECT_MISSING");
    return { Body: { transformToByteArray: async () => bytes } };
  };
  Storage.prototype.remove = async (key) => {
    objects.delete(key);
  };
  const { createApplication } = await load("main");
  app = await createApplication();
  await app.listen(17014, "127.0.0.1");
  const entity = async (path, name) => (await load(path))[name];
  const User = await entity("users/entities/user.entity", "User");
  const UserSession = await entity(
    "users/entities/user-session.entity",
    "UserSession",
  );
  const Workspace = await entity(
    "workspaces/entities/workspace.entity",
    "Workspace",
  );
  const WorkspaceRole = await entity(
    "workspaces/entities/workspace-role.entity",
    "WorkspaceRole",
  );
  const WorkspaceMember = await entity(
    "workspaces/entities/workspace-member.entity",
    "WorkspaceMember",
  );
  const Project = await entity("projects/entities/project.entity", "Project");
  const ProjectRole = await entity(
    "projects/entities/project-role.entity",
    "ProjectRole",
  );
  const ProjectMembership = await entity(
    "projects/entities/project-membership.entity",
    "ProjectMembership",
  );
  const { Database } = await load("database/database");
  const db = app.get(Database);
  const { WorkspacesService } = await load(
    "workspaces/services/workspaces.service",
  );
  const { ProjectsService } = await load("projects/services/projects.service");
  const password = `E2e!${randomBytes(14).toString("hex")}`;
  const passwordHash = await requireBackend("argon2").hash(password);
  const accounts = {};
  for (const [key, displayName] of [
    ["john", "John — reportee"],
    ["joseph", "Joseph — assignee"],
    ["dev", "Dev — assignee"],
  ]) {
    accounts[key] = await source.manager.save(
      User,
      source.manager.create(User, {
        id: randomUUID(),
        email: `${key}@screenshot.example.test`,
        displayName,
        passwordHash,
        emailVerifiedAt: new Date(),
      }),
    );
  }
  const workspace = await new WorkspacesService(db).create(accounts.john.id, {
    name: "Screenshot workflow verification",
  });
  const project = await new ProjectsService(db).create(
    accounts.john.id,
    workspace.id,
    {
      name: "Building — screenshot E2E",
      timezone: "UTC",
      plannedStartDate: "2026-11-09",
    },
  );
  const workspaceEntity = await source.manager.findOneByOrFail(Workspace, {
    id: workspace.id,
  });
  const projectEntity = await source.manager.findOneByOrFail(Project, {
    id: project.id,
  });
  const workspaceRole = await source.manager.findOneByOrFail(WorkspaceRole, {
    workspace: { id: workspace.id },
    name: "Member",
  });
  const projectRole = await source.manager.findOneByOrFail(ProjectRole, {
    project: { id: project.id },
    name: "Member",
  });
  for (const key of ["joseph", "dev"]) {
    await source.manager.insert(WorkspaceMember, {
      workspace: workspaceEntity,
      user: accounts[key],
      role: workspaceRole,
    });
    await source.manager.insert(ProjectMembership, {
      project: projectEntity,
      user: accounts[key],
      role: projectRole,
    });
  }
  const { signToken } = await load("users/services/token-crypto");
  const { readEnvironment } = await load("configuration/environment");
  const fixture = {
    projectId: project.id,
    workspaceId: workspace.id,
    accounts: {},
  };
  for (const [key, user] of Object.entries(accounts)) {
    const session = await source.manager.save(
      UserSession,
      source.manager.create(UserSession, {
        id: randomUUID(),
        user,
        refreshTokenHash: randomUUID(),
        expiresAt: new Date(Date.now() + 3600000),
      }),
    );
    const token = await signToken(
      { sub: user.id, sid: session.id, kind: "access", generation: 0 },
      readEnvironment(),
    );
    const membership = await source.manager.findOneByOrFail(ProjectMembership, {
      project: { id: project.id },
      user: { id: user.id },
    });
    fixture.accounts[key] = {
      email: user.email,
      password,
      token,
      membershipId: membership.id,
    };
  }
  await writeFile(
    "/tmp/archkalinga-screenshot-fixture.json",
    JSON.stringify(fixture),
    { mode: 0o600 },
  );
  console.log("DISPOSABLE_BACKEND_READY");
} catch (error) {
  console.error(error);
  await close();
  process.exit(1);
}
