import { it, expect, vi, afterEach } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { Clinic } from "../server/worker";
import { ServerRetention } from "../server/serverRetention";
import { Drive } from "../server/drive";
import { seal, open } from "../server/crypto";
import { sha, applyCommand } from "../src/core/domain";
import { emptyState, type User, type State } from "../src/core/model";
const dbs: DatabaseSync[] = [];
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  dbs.splice(0).forEach((db) => db.close());
});
async function fixture() {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime("2026-12-11T03:00:00.000Z");
  const db = new DatabaseSync(":memory:");
  dbs.push(db);
  const sql = {
    exec(q: string, ...args: any[]) {
      if (q.includes(";")) {
        db.exec(q);
        return { toArray: () => [] };
      }
      const rows = db.prepare(q).all(...args);
      return { toArray: () => rows };
    },
  };
  const key = Buffer.alloc(32, 7).toString("base64"),
    env = {
      ENCRYPTION_KEY: key,
      APP_ORIGIN: "https://test.example",
      REQUIRE_ONEDRIVE: "false",
    };
  const setAlarm = vi.fn(async () => {});
  const clinic = new Clinic(
    {
      storage: {
        sql,
        setAlarm,
        getAlarm: async () => null,
        transactionSync: (fn: () => void) => {
          db.exec("BEGIN");
          try {
            fn();
            db.exec("COMMIT");
          } catch (e) {
            db.exec("ROLLBACK");
            throw e;
          }
        },
      },
    } as any,
    env as any,
  );
  const staff: User = {
    id: "staff",
    username: "staff",
    name: "시험 직원",
    role: "coordinator",
    permissionLevel: "standard",
    active: true,
    permissions: { "money.read": true, "stats.read": true },
  };
  const admin: User = {
    ...staff,
    id: "admin",
    username: "admin",
    permissionLevel: "admin",
  };
  for (const user of [
    staff,
    admin,
    { ...staff, id: "other", username: "other" },
  ]) {
    db.prepare("INSERT INTO secrets VALUES(?,?)").run(
      "user:" + user.id,
      await seal({ ...user, passwordHash: "unused" }, key),
    );
    db.prepare("INSERT INTO secrets VALUES(?,?)").run(
      "session:" + (await sha(user.id)),
      await seal({ id: user.id, expires: Date.now() + 3600000 }, key),
    );
  }
  const request = (who: string, path: string, body?: unknown) =>
    clinic.fetch(
      new Request("https://test.example/api" + path, {
        method: body === undefined ? "GET" : "POST",
        headers: {
          Authorization: "Bearer " + who,
          "Content-Type": "application/json",
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    );
  const seed = async (s: State) => {
    for (const [section, rows] of Object.entries(s))
      if (section !== "users")
        for (const row of rows)
          db.prepare("INSERT OR REPLACE INTO entities VALUES(?,?,?)").run(
            section,
            row.id,
            await seal(row, key),
          );
  };
  let state = await applyCommand(
    emptyState(),
    staff,
    {
      id: crypto.randomUUID(),
      entityId: "consult",
      type: "consultation.quickCreate",
      payload: { category: "미용" },
    },
    "2026-09-01T01:00:00Z",
  );
  state.patients[0].registrationPending = false;
  await seed(state);
  const command = (
    who: string,
    type: string,
    payload: Record<string, unknown>,
    rev = 1,
  ) =>
    request(who, "/commands", {
      id: crypto.randomUUID(),
      type,
      entityId: "consult",
      baseRev: rev,
      payload,
    });
  const read = async (section: string, id: string) => {
    const row = db
      .prepare("SELECT value FROM entities WHERE section=? AND id=?")
      .get(section, id) as any;
    return row ? open<any>(row.value, key) : null;
  };
  return {
    db,
    sql,
    key,
    env,
    clinic,
    request,
    seed,
    command,
    read,
    state,
    staff,
    admin,
    setAlarm,
  };
}
it("enforces ownership on API commands and serves paged change details only to admins", async () => {
  const f = await fixture();
  expect(
    (
      await f.command("other", "consultation.reschedule", {
        date: "2026-12-10T10:00",
        reason: "정정",
      })
    ).status,
  ).toBe(403);
  const res = await f.command("staff", "consultation.reschedule", {
    date: "2026-12-10T10:00",
    reason: "시간 확인",
  });
  expect(res.status, await res.clone().text()).toBe(200);
  const body = (await res.json()) as any;
  expect(
    body.changes
      .filter((x: any) => x.section === "events")
      .every((x: any) => !x.value.consultationChange),
  ).toBe(true);
  expect((await f.request("staff", "/consultation-audit")).status).toBe(403);
  const audit = await f.request(
    "admin",
    "/consultation-audit?from=2026-12-11&to=2026-12-11",
  );
  const data = (await audit.json()) as any;
  expect(audit.status, JSON.stringify(data)).toBe(200);
  expect(data.entries).toHaveLength(1);
  expect(data.entries[0].consultationChange.reason).toBe("시간 확인");
  expect(
    (await f.request("admin", "/consultation-audit?from=bad")).status,
  ).toBe(400);
  const workspace = (await (
    await f.request("admin", "/state?view=workspace")
  ).json()) as any;
  expect(workspace.state.events.every((e: any) => !e.consultationChange)).toBe(
    true,
  );
});
it("cleans server rows and embedded old snapshots while leaving OneDrive entirely untouched and preserving money/signatures/shared photos", async () => {
  const f = await fixture(),
    c = f.state.consultations[0];
  c.historyDeletedAt = "2026-11-11T03:00:00Z";
  c.memo = "expired body";
  c.quote.total = 10000;
  c.documents = ["document-image"];
  c.photos = [
    { id: "p", mediaId: "private-photo" },
    { id: "shared", mediaId: "shared-photo" },
  ] as any;
  f.state.consultations.push({
    ...structuredClone(c),
    id: "live",
    historyDeletedAt: undefined,
    photos: [{ id: "shared", mediaId: "shared-photo" }] as any,
  });
  f.state.signatures.push({
    id: "signed",
    consultationId: c.id,
    image: "signature-bytes",
  } as any);
  f.state.ledger.push({
    id: "receipt",
    consultationId: c.id,
    amount: 5000,
  } as any);
  await f.seed(f.state);
  for (const id of ["private-photo", "shared-photo", "document-image"]) {
    f.db
      .prepare("INSERT INTO media VALUES(?,?)")
      .run(
        id,
        await seal(
          {
            id,
            consultationId: c.id,
            mime: "image/jpeg",
            remoteId: "remote-" + id,
          },
          f.key,
        ),
      );
    f.db
      .prepare("INSERT INTO secrets VALUES(?,?)")
      .run(`file:${id}:0`, await seal("image-bytes", f.key));
  }
  f.db
    .prepare(
      "INSERT INTO operations(id,actor,digest,value,done) VALUES(?,?,?,?,1)",
    )
    .run(
      "old-operation",
      "staff",
      "digest",
      await seal(
        {
          path: "상담/_codimate/commits/old.enc",
          changes: [
            { section: "consultations", id: c.id, value: c },
            ...f.state.events.map((e) => ({
              section: "events",
              id: e.id,
              value: e,
            })),
          ],
        },
        f.key,
      ),
    );
  f.db
    .prepare("INSERT INTO access_log VALUES(?,?,?,1)")
    .run(
      "expired-access",
      "2026-09-11T03:00:00Z",
      await seal({ at: "2026-09-11T03:00:00Z" }, f.key),
    );
  f.env.REQUIRE_ONEDRIVE = "true";
  const put = vi
    .spyOn(Drive.prototype, "put")
    .mockRejectedValue(new Error("No remote write permitted"));
  const remove = vi
    .spyOn(Drive.prototype, "permanentRemove")
    .mockRejectedValue(new Error("No remote delete permitted"));
  const identity = vi
    .spyOn(Drive.prototype, "identity")
    .mockRejectedValue(new Error("No remote call permitted"));
  await (f.clinic as any).runRetention();
  const jobs = new ServerRetention(f.sql, f.key);
  for (let i = 0; i < 20 && (await jobs.active())?.phase !== "done"; i++)
    await jobs.step();
  expect((await jobs.active())?.phase).toBe("done");
  const erased = await f.read("consultations", c.id);
  expect(erased.memo).toBe("");
  expect(erased.photos).toEqual([]);
  expect(erased.historyPurgedAt).toBeTruthy();
  expect(erased.quote.total).toBe(10000);
  expect(await f.read("ledger", "receipt")).toEqual(f.state.ledger[0]);
  expect(await f.read("signatures", "signed")).toEqual(f.state.signatures[0]);
  expect(
    f.db
      .prepare("SELECT id FROM media ORDER BY id")
      .all()
      .map((r: any) => r.id),
  ).toEqual(["document-image", "shared-photo"]);
  expect(f.db.prepare("SELECT id FROM access_log").all()).toEqual([]);
  const op = await open<any>(
    (
      f.db
        .prepare("SELECT value FROM operations WHERE id='old-operation'")
        .get() as any
    ).value,
    f.key,
  );
  expect(op.changes[0].value).toBeNull();
  expect(
    op.changes
      .filter((c: any) => c.section === "events")
      .every((c: any) => c.value === null),
  ).toBe(true);
  expect(put).not.toHaveBeenCalled();
  expect(remove).not.toHaveBeenCalled();
  expect(identity).not.toHaveBeenCalled();
  await (f.clinic as any).runRetention();
  expect((await jobs.active())?.phase).toBe("done");
});
it("hides expired bodies on state reads before a delayed cleanup alarm and rejects restoration at the exact deadline", async () => {
  const f = await fixture();
  f.state.consultations[0].historyDeletedAt = "2026-11-11T03:00:00Z";
  f.state.consultations[0].memo = "expired-private-body";
  await f.seed(f.state);
  const state = (await (
    await f.request("admin", "/state?view=workspace")
  ).json()) as any;
  expect(state.state.consultations[0].memo).toBe("");
  expect(state.state.consultations[0].historyPurgedAt).toBeTruthy();
  const restore = await f.command("admin", "consultation.historyRestore", {});
  expect(restore.status).toBe(409);
});
it("stores a job title without changing authorization and preserves it for older clients", async () => {
  const f = await fixture();
  const user = { ...f.staff, jobTitle: "상담실장" };
  expect((await f.request("admin", "/users", user)).status).toBe(200);
  expect((await f.request("admin", "/users", f.staff)).status).toBe(200);
  const row = f.db
    .prepare("SELECT value FROM secrets WHERE id='user:staff'")
    .get() as any;
  expect((await open<any>(row.value, f.key)).jobTitle).toBe("상담실장");
  expect(
    (await f.request("staff", "/users", { ...user, jobTitle: "원장" })).status,
  ).toBe(403);
  expect(
    (await f.request("admin", "/users", { ...user, jobTitle: "x".repeat(61) }))
      .status,
  ).toBe(400);
});
it("exposes calendar closures only with statistics permission", async () => {
  const f = await fixture();
  expect((await f.request("staff", "/calendar/closures")).status).toBe(200);
  const row = f.db
    .prepare("SELECT value FROM secrets WHERE id='user:staff'")
    .get() as any;
  const user = await open<any>(row.value, f.key);
  user.permissions["stats.read"] = false;
  f.db
    .prepare("UPDATE secrets SET value=? WHERE id='user:staff'")
    .run(await seal(user, f.key));
  expect((await f.request("staff", "/calendar/closures")).status).toBe(403);
});
