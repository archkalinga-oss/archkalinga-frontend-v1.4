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
    WEB_ORIGIN: "http://localhost:18000",
    EMAIL_PROVIDER: "test",
    STORAGE_CLEANUP_DIRECTORY: "/tmp/archkalinga-change-request-e2e-cleanup",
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
  await app.listen(18014, "127.0.0.1");
  const entity = async (path, name) => (await load(path))[name];
  const User = await entity("users/entities/user.entity", "User");
  const UserSession = await entity(
    "users/entities/user-session.entity",
    "UserSession",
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
    ["john", "Root reportee"],
    ["joseph", "Middle reportee"],
    ["dev", "First reportee"],
    ["requester", "Original requester"],
    ["outsider", "Outside participant"],
  ]) {
    accounts[key] = await source.manager.save(
      User,
      source.manager.create(User, {
        id: randomUUID(),
        email: `${key}@requests.example.test`,
        displayName,
        passwordHash,
        emailVerifiedAt: new Date(),
      }),
    );
  }
  const workspace = await new WorkspacesService(db).create(accounts.john.id, {
    name: "Request integration studio",
  });
  const project = await new ProjectsService(db).create(
    accounts.john.id,
    workspace.id,
    {
      name: "Request integration project",
      timezone: "UTC",
      plannedStartDate: "2026-11-09",
    },
  );
  // Seed membership rows only; every task/request operation below uses compiled HTTP.
  for (const key of ["joseph", "dev", "requester"]) {
    await source.query(
      `insert into workspace_members(workspace_pkid,user_pkid,role_pkid) select w.pkid,u.pkid,wm.role_pkid from workspaces w join workspace_members wm on wm.workspace_pkid=w.pkid join users owner on owner.pkid=wm.user_pkid and owner.id=$3 join users u on u.id=$2 where w.id=$1`,
      [workspace.id, accounts[key].id, accounts.john.id],
    );
    await source.query(
      `insert into project_memberships(project_pkid,user_pkid,role_pkid) select p.pkid,u.pkid,pm.role_pkid from projects p join project_memberships pm on pm.project_pkid=p.pkid join users owner on owner.pkid=pm.user_pkid and owner.id=$3 join users u on u.id=$2 where p.id=$1`,
      [project.id, accounts[key].id, accounts.john.id],
    );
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
    const membership = await source.manager.findOneBy(ProjectMembership, {
      project: { id: project.id },
      user: { id: user.id },
    });
    fixture.accounts[key] = {
      email: user.email,
      password,
      token,
      id: user.id,
      membershipId: membership?.id,
    };
  }
  const base = `http://127.0.0.1:18014/projects/${project.id}`;
  async function api(actor, path, body) {
    const response = await fetch(base + path, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: `Bearer ${fixture.accounts[actor].token}`,
        "Content-Type": "application/json",
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const data = await response.json();
    if (!response.ok)
      throw new Error(`${response.status} ${JSON.stringify(data)}`);
    return data;
  }
  async function createTask(actor, assignee, title, branchFrom) {
    const result = await api(actor, "/task-submissions", {
      idempotencyKey: randomUUID(),
      task: { title, assigneeUserIds: [fixture.accounts[assignee].id] },
      checklists: [{ localId: "work", title: "Executable work" }],
      ...(branchFrom ? { branchFrom } : {}),
    });
    const task = result.current;
    await api(assignee, `/tasks/${task.id}/assignment-decision`, {
      decision: "ACCEPT",
      expectedRevision: 1,
      idempotencyKey: randomUUID(),
    });
    return { id: task.id, checklistId: task.checklist[0].id };
  }
  fixture.root = await createTask("john", "joseph", "Root design");
  fixture.middle = await createTask("joseph", "dev", "Middle design", {
    checklistItemId: fixture.root.checklistId,
    expectedRevision: 1,
  });
  fixture.leaf = await createTask("dev", "requester", "Leaf design", {
    checklistItemId: fixture.middle.checklistId,
    expectedRevision: 1,
  });
  fixture.request = await api(
    "requester",
    `/change-requests/tasks/${fixture.leaf.id}`,
    {
      title: "Correct beam opening",
      reason: "Opening conflicts with approved design",
      impactType: "SCOPE",
      proposedChanges: "Provide a corrected detail",
      idempotencyKey: randomUUID(),
    },
  );
  await writeFile(
    "/tmp/archkalinga-change-request-fixture.json",
    JSON.stringify(fixture),
    { mode: 0o600 },
  );
  console.log("DISPOSABLE_CHANGE_REQUEST_BACKEND_READY");
} catch (error) {
  console.error(error);
  await close();
  process.exit(1);
}
