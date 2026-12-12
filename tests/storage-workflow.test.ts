import { sha } from "../src/core/domain";
import { it, expect, vi, afterEach } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { Clinic } from "../server/worker";
import { Drive } from "../server/drive";
import { seal, open } from "../server/crypto";
import { noDeletionScope } from "../src/core/patientDeletion";
const databases: DatabaseSync[] = [];
afterEach(() => {
  vi.restoreAllMocks();
  databases.splice(0).forEach((x) => x.close());
});
async function fixture() {
  const db = new DatabaseSync(":memory:");
  databases.push(db);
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
  const key = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString(
    "base64",
  );
  const clinic = new Clinic(
    {
      storage: {
        sql,
        transactionSync(fn: () => void) {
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
    {
      ENCRYPTION_KEY: key,
      SETUP_KEY: "test-setup",
      APP_ORIGIN: "https://test.example",
      REQUIRE_ONEDRIVE: "true",
    } as any,
  );
  let token = "";
  const request = (path: string, body?: any) =>
    clinic.fetch(
      new Request("https://test.example/api" + path, {
        method: body === undefined ? "GET" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    );
  const setup = await request("/setup", {
    key: "test-setup",
    username: "test-admin",
    name: "시험",
    password: "test-password-12345",
  });
  expect(setup.status, await setup.text()).toBe(200);
  const login = await request("/login", {
    username: "test-admin",
    password: "test-password-12345",
  });
  const session = (await login.json()) as any;
  expect(login.status, JSON.stringify(session)).toBe(200);
  token = session.token;
  const files = new Map<
    string,
    { id: string; body: string | ArrayBuffer; mime: string }
  >();
  const put = vi
    .spyOn(Drive.prototype, "put")
    .mockImplementation(
      async (path, body, mime = "application/octet-stream") => {
        const id = files.get(path)?.id || crypto.randomUUID();
        files.set(path, { id, body: body as string | ArrayBuffer, mime });
        return {
          id,
          size:
            typeof body === "string"
              ? Buffer.byteLength(body)
              : (body as ArrayBuffer).byteLength,
          eTag: "test",
        };
      },
    );
  vi.spyOn(Drive.prototype, "exists").mockImplementation(async (path) => {
    const f = files.get(path);
    return f ? { id: f.id, name: path.split("/").at(-1)!, size: 0 } : undefined;
  });
  vi.spyOn(Drive.prototype, "get").mockImplementation(async (id) => {
    const file = [...files.values()].find((x) => x.id === id);
    if (!file) throw new Error("missing mock file");
    return new Response(file.body);
  });
  const cmd = (
    type: string,
    payload: any,
    id: string,
    rev?: number,
    operationId = crypto.randomUUID(),
  ) =>
    request("/commands", {
      id: operationId,
      type,
      payload,
      entityId: id,
      baseRev: rev,
    });
  await cmd(
    "patient.create",
    {
      name: "테스트",
      sex: "M",
      dob: "1980-01-01",
      phone: "01000000000",
      address: "테스트동",
    },
    "patient",
  );
  await cmd(
    "consultation.create",
    { patientId: "patient", category: "보험" },
    "consult",
  );
  const upload = (
    id: string,
    data = "test-photo",
    time = "2026-09-19T05:22:56Z",
    consult = "consult",
  ) =>
    clinic.fetch(
      new Request("https://test.example/api/media", {
        method: "POST",
        body: data,
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "image/jpeg",
          "X-Consultation-Id": consult,
          "X-Upload-Id": id,
          "X-File-Name": "test.jpg",
          "X-Captured-At": time,
        },
      }),
    );
  return { db, key, request, cmd, upload, put, files, clinic };
}

it.each(["/restore", "/restore-jobs"])(
  "purges virtual OneDrive originals and restores sanitized history through %s without resurrecting patient data",
  async (route) => {
    const f = await fixture();
    const network = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("No live network in deletion audit"));
    vi.spyOn(Drive.prototype, "identity").mockResolvedValue("test-drive");
    vi.spyOn(Drive.prototype, "permanentRemove").mockImplementation(
      async (id) => {
        for (const [path, file] of f.files)
          if (file.id === id) f.files.delete(path);
      },
    );
    vi.spyOn(Drive.prototype, "folders").mockResolvedValue(undefined);
    vi.spyOn(Drive.prototype, "listCommits").mockImplementation(
      async (folder = "commits", root = "상담") =>
        [...f.files]
          .filter(([path]) => path.startsWith(`${root}/_codimate/${folder}/`))
          .map(([path, file]) => ({
            id: file.id,
            name: path.split("/").at(-1)!,
          }))
          .sort((a, b) => a.name.localeCompare(b.name)),
    );
    const account = f.db
      .prepare("SELECT id,value FROM secrets WHERE id LIKE 'user:%'")
      .get() as any;
    await Drive.prototype.put(
      `상담/_codimate/accounts/${account.id.slice(5)}.enc`,
      account.value,
    );
    expect(
      (
        await f.cmd(
          "patient.create",
          {
            name: "보존대상",
            sex: "F",
            dob: "1991-01-01",
            phone: "01011110000",
            address: "시험동",
          },
          "other",
        )
      ).status,
    ).toBe(200);
    expect((await f.upload("audit-photo")).status).toBe(200);
    const before = await (f.clinic as any).state(false);
    const patient = before.patients.find((p: any) => p.id === "patient");
    const c = before.consultations.find((c: any) => c.id === "consult");
    for (const id of ["patient", "other"]) {
      f.db
        .prepare("INSERT INTO vip_shares VALUES(?,?,?)")
        .run(id, "vip-" + id, await seal({ patientId: id }, f.key));
      f.db
        .prepare("INSERT INTO quote_shares VALUES(?,?,?,?,?)")
        .run(
          "quote-" + id,
          "meta",
          id === "patient" ? c.id : "other-consult",
          Date.now() + 60000,
          await seal({}, f.key),
        );
    }
    // A server-compacted receipt must still erase its complete OneDrive archive on explicit patient purge.
    const archivedRows = f.db
      .prepare("SELECT id,value FROM operations WHERE done=1")
      .all() as { id: string; value: string }[];
    for (const row of archivedRows) {
      const op = await open<any>(row.value, f.key);
      if (
        !op.changes.some(
          (c: any) => c.section === "consultations" && c.id === "consult",
        )
      )
        continue;
      f.db
        .prepare("UPDATE operations SET value=? WHERE id=?")
        .run(
          await seal(
            {
              ...op,
              archiveDigest: await sha(row.value),
              changes: op.changes.map((c: any) =>
                c.section === "consultations" ? { ...c, value: null } : c,
              ),
            },
            f.key,
          ),
          row.id,
        );
    }
    const deleted = await f.request("/commands", {
      id: crypto.randomUUID(),
      type: "patient.purge",
      payload: {
        items: [{ id: patient.id, rev: patient.rev }],
        confirmation: "영구삭제",
        scope: { ...noDeletionScope, profile: true },
      },
    });
    expect(deleted.status, await deleted.clone().text()).toBe(200);
    expect(f.db.prepare("SELECT patientId FROM vip_shares").all()).toEqual([
      { patientId: "other" },
    ]);
    expect(f.db.prepare("SELECT id FROM quote_shares").all()).toEqual([
      { id: "quote-other" },
    ]);
    expect((await f.request("/backup", {})).status).toBe(409);
    let phase = "";
    for (let i = 0; i < 100 && phase !== "done"; i++) {
      const result = await f.request("/patient-deletions", {});
      expect(result.status).toBe(200);
      const { job } = (await result.json()) as any;
      expect(job.error).toBeUndefined();
      phase = job.phase;
    }
    expect(phase).toBe("done");
    expect(
      [...f.files.keys()].some(
        (p) =>
          p.endsWith(".jpg") ||
          p.endsWith("/상담_consult.json") ||
          p.endsWith("/media/audit-photo.enc"),
      ),
    ).toBe(false);
    expect((await f.request("/media/audit-photo")).status).not.toBe(200);
    // A previously offline editor cannot overwrite a deleted consultation.
    expect(
      (
        await f.cmd(
          "consultation.save",
          { memo: "이전 기기 메모" },
          c.id,
          c.rev,
        )
      ).status,
    ).toBe(404);
    const exported = await f.request("/backup", {});
    expect(exported.status).toBe(200);
    const backup = await open<any>(
      ((await exported.json()) as any).encrypted,
      f.key,
    );
    expect(
      backup.entities.some(
        (r: any) => r.section === "patients" && r.id === patient.id,
      ),
    ).toBe(false);
    for (const row of backup.operations) {
      const op = await open<any>(row.value, f.key);
      expect(
        op.changes.some(
          (change: any) =>
            [patient.id, c.id].includes(change.id) && change.value !== null,
        ),
      ).toBe(false);
    }
    if (route === "/restore") {
      const restored = await f.request(route, {});
      expect(restored.status, await restored.clone().text()).toBe(200);
    } else {
      let response = await f.request(route, { action: "start" });
      expect(response.status, await response.clone().text()).toBe(200);
      let { job } = (await response.json()) as any;
      for (let i = 0; i < 100 && job.phase !== "ready"; i++) {
        response = await f.request(route, { action: "step", id: job.id });
        expect(response.status, await response.clone().text()).toBe(200);
        job = ((await response.json()) as any).job;
      }
      expect(job.phase).toBe("ready");
      response = await f.request(route, { action: "commit", id: job.id });
      expect(response.status, await response.clone().text()).toBe(200);
    }
    expect(
      f.db
        .prepare("SELECT id FROM entities WHERE section='patients' ORDER BY id")
        .all(),
    ).toEqual([{ id: "other" }]);
    expect(
      f.db
        .prepare("SELECT id FROM entities WHERE section='consultations'")
        .all(),
    ).toEqual([]);
    expect(f.db.prepare("SELECT id FROM media").all()).toEqual([]);
    expect(network).not.toHaveBeenCalled();
  },
);
it("patient photo names avoid collisions, upload retries are idempotent, and optional PDF-free record retains annotation selection", async () => {
  const f = await fixture();
  expect((await f.upload("upload-0001")).status).toBe(200);
  const path = "상담/보험/000001M테스트/260919_1422_56_M_테스트.jpg";
  expect(f.files.has(path)).toBe(true);
  expect((await f.upload("upload-0002", "second-photo")).status).toBe(200);
  expect(f.files.has(path.replace(".jpg", "_upload-0002.jpg"))).toBe(true);
  const count = f.put.mock.calls.length;
  expect((await f.upload("upload-0001")).status).toBe(200);
  expect(f.put.mock.calls.length).toBe(count);
  expect((await f.upload("upload-0001", "different")).status).toBe(409);
  const body = {
    lines: [],
    discount: { kind: "amount", value: 0 },
    vat: "separate",
    memo: "보험 중간 경과",
    photoColumns: 3,
    photos: [
      {
        id: "p1",
        mediaId: "upload-0001",
        name: "test",
        rotation: 25,
        selected: true,
        annotations: [],
      },
      {
        id: "p2",
        mediaId: "upload-0002",
        name: "test2",
        rotation: 0,
        selected: false,
        annotations: [],
      },
    ],
  };
  expect((await f.cmd("consultation.save", body, "consult", 1)).status).toBe(
    200,
  );
  const record = JSON.parse(
    f.files.get("상담/보험/000001M테스트/상담_consult.json")!.body as string,
  ).consultation;
  expect(record).toMatchObject({
    photoColumns: 3,
    memo: "보험 중간 경과",
    documents: [],
  });
  expect(record.photos[0]).toMatchObject({
    selected: true,
    rotation: 25,
    path,
  });
  expect(record.photos[1].selected).toBe(false);
  expect([...f.files.keys()].some((p) => p.endsWith(".pdf"))).toBe(false);
  expect(
    (
      await f.cmd(
        "consultation.create",
        {
          patientId: "patient",
          category: "보험",
          kind: "interim",
          sourceConsultationId: "consult",
        },
        "interim",
      )
    ).status,
  ).toBe(200);
  const state = (await (await f.request("/state")).json()) as any,
    interim = state.state.consultations.find((x: any) => x.id === "interim");
  expect(
    (
      await f.cmd(
        "consultation.save",
        { ...body, photos: interim.photos },
        "interim",
        1,
      )
    ).status,
  ).toBe(200);
  // Same patient's insurance images cannot be attached to cosmetic consultation.
  await f.cmd(
    "consultation.create",
    { patientId: "patient", category: "미용" },
    "cosmetic",
  );
  expect((await f.cmd("consultation.save", body, "cosmetic", 1)).status).toBe(
    409,
  );
});
it("a failed patient snapshot never reports a successful save; same operation retries without revision duplication", async () => {
  const f = await fixture();
  const original = f.put.getMockImplementation()!;
  let fail = true;
  f.put.mockImplementation(async (...args) => {
    if (fail && args[0].endsWith("/상담_consult.json"))
      throw new Error("simulated network loss");
    return original(...args);
  });
  const id = crypto.randomUUID(),
    payload = {
      lines: [],
      discount: { kind: "amount", value: 0 },
      vat: "separate",
      memo: "retry-safe",
      photos: [],
    };
  expect(
    (await f.cmd("consultation.save", payload, "consult", 1, id)).status,
  ).toBe(503);
  const rows = f.db
    .prepare(
      "SELECT value FROM entities WHERE section='consultations' AND id='consult'",
    )
    .all() as any[];
  expect((await open<any>(rows[0].value, f.key)).memo).toBe("");
  fail = false;
  expect(
    (await f.cmd("consultation.save", payload, "consult", 1, id)).status,
  ).toBe(200);
  const state = (await (await f.request("/state")).json()) as any;
  expect(state.state.consultations[0]).toMatchObject({
    rev: 2,
    memo: "retry-safe",
  });
});

function mockRootRename(f: Awaited<ReturnType<typeof fixture>>) {
  let root = "상담";
  const exists = vi.mocked(Drive.prototype.exists).getMockImplementation()!;
  vi.mocked(Drive.prototype.exists).mockImplementation(async (path) =>
    path === root
      ? { id: "root-folder", name: root, size: 0, folder: {} }
      : exists(path),
  );
  vi.spyOn(Drive.prototype, "item").mockImplementation(async () => ({
    id: "root-folder",
    name: root,
    folder: {},
  }));
  const rename = vi
    .spyOn(Drive.prototype, "renameFolder")
    .mockImplementation(async (_id, name) => {
      for (const [path, value] of [...f.files]) {
        if (path.startsWith(root + "/")) {
          f.files.delete(path);
          f.files.set(name + path.slice(root.length), value);
        }
      }
      root = name;
    });
  return { rename };
}

it("renames the whole storage root, preserves photos, and saves records, commits and new uploads under the new name", async () => {
  const f = await fixture();
  const { rename } = mockRootRename(f);
  await f.upload("photo-before");
  const before = [...f.files.values()].map((x) => x.id);
  const response = await f.request("/storage", {
    rootFolder: "코디메이트",
    baseRoot: "상담",
  });
  expect(response.status, await response.clone().text()).toBe(200);
  expect(rename).toHaveBeenCalledWith("root-folder", "코디메이트");
  expect(((await (await f.request("/state")).json()) as any).storageRoot).toBe(
    "코디메이트",
  );
  expect([...f.files.values()].map((x) => x.id)).toEqual(
    expect.arrayContaining(before),
  );
  expect(await (await f.request("/media/photo-before")).text()).toBe(
    "test-photo",
  );
  expect((await f.upload("photo-after")).status).toBe(200);
  expect([...f.files.keys()].some((x) => x.startsWith("상담/"))).toBe(false);
  expect(
    [...f.files.keys()].some((x) =>
      x.startsWith("코디메이트/_codimate/media/"),
    ),
  ).toBe(true);
  expect(
    (
      await f.cmd(
        "consultation.save",
        {
          lines: [],
          discount: { kind: "amount", value: 0 },
          vat: "separate",
          memo: "after rename",
          photos: [
            {
              id: "p1",
              mediaId: "photo-before",
              name: "before",
              rotation: 0,
              selected: true,
              annotations: [],
            },
          ],
        },
        "consult",
        1,
      )
    ).status,
  ).toBe(200);
  const snapshot = JSON.parse(
    f.files.get("코디메이트/보험/000001M테스트/상담_consult.json")!
      .body as string,
  );
  expect(snapshot.consultation.photos[0].path).toMatch(/^코디메이트\/보험\//);
  const locator = await open<any>(
    f.files.get(".codimate-storage.enc")!.body as string,
    f.key,
  );
  expect(locator.folderId).toBe("root-folder");
  // A second rename must also relocate references made before the first rename.
  expect(
    (
      await f.request("/storage", {
        rootFolder: "병원자료",
        baseRoot: "코디메이트",
      })
    ).status,
  ).toBe(200);
  expect(await (await f.request("/media/photo-before")).text()).toBe(
    "test-photo",
  );
  expect((await f.upload("photo-third")).status).toBe(200);
  expect(
    [...f.files.keys()]
      .filter((x) => x !== ".codimate-storage.enc")
      .every((x) => x.startsWith("병원자료/")),
  ).toBe(true);
});

it("rejects invalid names, stale settings and existing destinations without moving data", async () => {
  const f = await fixture();
  const { rename } = mockRootRename(f);
  for (const rootFolder of [
    "",
    "../코디메이트",
    "상담/새폴더",
    "끝.",
    "CON",
    "공백 ",
    "a".repeat(81),
  ]) {
    expect(
      (await f.request("/storage", { rootFolder, baseRoot: "상담" })).status,
    ).toBe(400);
  }
  expect(
    (
      await f.request("/storage", {
        rootFolder: "코디메이트",
        baseRoot: "이전",
      })
    ).status,
  ).toBe(409);
  f.files.set("코디메이트", { id: "other-folder", body: "", mime: "" });
  expect(
    (
      await f.request("/storage", {
        rootFolder: "코디메이트",
        baseRoot: "상담",
      })
    ).status,
  ).toBe(409);
  expect(rename).not.toHaveBeenCalled();
  expect(((await (await f.request("/state")).json()) as any).storageRoot).toBe(
    "상담",
  );
});

it("reconciles a rename whose response was lost before allowing the next upload", async () => {
  const f = await fixture();
  const { rename } = mockRootRename(f);
  const apply = rename.getMockImplementation()!;
  rename.mockImplementation(async (...args) => {
    await apply(...args);
    throw new Error("response lost");
  });
  expect(
    (
      await f.request("/storage", {
        rootFolder: "코디메이트",
        baseRoot: "상담",
      })
    ).status,
  ).toBe(503);
  expect((await f.upload("after-timeout")).status).toBe(200);
  expect(((await (await f.request("/state")).json()) as any).storageRoot).toBe(
    "코디메이트",
  );
  expect([...f.files.keys()].some((x) => x.startsWith("상담/"))).toBe(false);
  expect(
    f.db.prepare("SELECT id FROM secrets WHERE id='storage-rename'").all(),
  ).toEqual([]);
});

it("retains the original root after a rejected remote rename and retries safely", async () => {
  const f = await fixture();
  const { rename } = mockRootRename(f);
  rename.mockRejectedValueOnce(new Error("remote unavailable"));
  expect(
    (
      await f.request("/storage", {
        rootFolder: "코디메이트",
        baseRoot: "상담",
      })
    ).status,
  ).toBe(503);
  expect(((await (await f.request("/state")).json()) as any).storageRoot).toBe(
    "상담",
  );
  expect(
    (
      await f.request("/storage", {
        rootFolder: "코디메이트",
        baseRoot: "상담",
      })
    ).status,
  ).toBe(200);
});

it("flushes pending data before renaming and stops when that save fails", async () => {
  const f = await fixture();
  const { rename } = mockRootRename(f);
  f.put.mockRejectedValue(new Error("save unavailable"));
  expect(
    (
      await f.cmd(
        "patient.create",
        {
          name: "대기",
          sex: "F",
          dob: "1980-01-01",
          phone: "01000000001",
          address: "검증동",
        },
        "pending-patient",
      )
    ).status,
  ).toBe(503);
  expect(
    (
      await f.request("/storage", {
        rootFolder: "코디메이트",
        baseRoot: "상담",
      })
    ).status,
  ).toBe(503);
  expect(rename).not.toHaveBeenCalled();
});

it("only administrators can change the clinic storage root", async () => {
  const f = await fixture();
  const { rename } = mockRootRename(f);
  const row = f.db
    .prepare("SELECT id,value FROM secrets WHERE id LIKE 'user:%'")
    .get() as { id: string; value: string };
  const account = await open<any>(row.value, f.key);
  f.db
    .prepare("UPDATE secrets SET value=? WHERE id=?")
    .run(await seal({ ...account, role: "staff" }, f.key), row.id);
  expect(
    (
      await f.request("/storage", {
        rootFolder: "코디메이트",
        baseRoot: "상담",
      })
    ).status,
  ).toBe(403);
  expect(rename).not.toHaveBeenCalled();
});

it("reconnects an externally renamed folder only after matching receipts, administrator and media ancestry", async () => {
  const f = await fixture();
  const { rename } = mockRootRename(f);
  const account = f.db
    .prepare("SELECT id,value FROM secrets WHERE id LIKE 'user:%'")
    .get() as { id: string; value: string };
  await Drive.prototype.put(
    "상담/_codimate/accounts/" + account.id.slice(5) + ".enc",
    account.value,
  );
  await f.upload("external-photo");
  await Drive.prototype.renameFolder("root-folder", "코디메이트"); // User renames in OneDrive first.
  rename.mockClear();
  const readItem = vi.mocked(Drive.prototype.item).getMockImplementation()!;
  vi.mocked(Drive.prototype.item).mockImplementation(async (id) =>
    id === "root-folder"
      ? readItem(id)
      : { id, name: "photo", parentReference: { id: "root-folder" } },
  );
  vi.spyOn(Drive.prototype, "listCommits").mockImplementation(
    async (folder = "commits", root = "상담") =>
      [...f.files]
        .filter(([path]) => path.startsWith(`${root}/_codimate/${folder}/`))
        .map(([path, file]) => ({
          id: file.id,
          name: path.split("/").at(-1)!,
        })),
  );
  const result = await f.request("/storage", {
    rootFolder: "코디메이트",
    baseRoot: "상담",
  });
  expect(result.status, await result.clone().text()).toBe(200);
  expect(await result.json()).toMatchObject({
    reconnected: true,
    rootFolder: "코디메이트",
  });
  expect(rename).not.toHaveBeenCalled();
  expect(await (await f.request("/media/external-photo")).text()).toBe(
    "test-photo",
  );
  expect((await f.upload("after-external")).status).toBe(200);
  expect([...f.files.keys()].some((path) => path.startsWith("상담/"))).toBe(
    false,
  );
});

it("does not adopt an unrelated or incomplete folder when the previous root is missing", async () => {
  const f = await fixture();
  const { rename } = mockRootRename(f);
  await Drive.prototype.renameFolder("root-folder", "코디메이트");
  rename.mockClear();
  vi.spyOn(Drive.prototype, "listCommits").mockResolvedValue([]);
  expect(
    (
      await f.request("/storage", {
        rootFolder: "코디메이트",
        baseRoot: "상담",
      })
    ).status,
  ).toBe(409);
  expect(((await (await f.request("/state")).json()) as any).storageRoot).toBe(
    "상담",
  );
  expect(f.files.has(".codimate-storage.enc")).toBe(false);
  expect(rename).not.toHaveBeenCalled();
});

it("flushes catalogue changes without loading the entire catalogue history a second time", async () => {
  const f = await fixture();
  const { threeCatalogs } = await import("./fixtures/catalogs");
  const catalog = { ...threeCatalogs()[0], status: "draft" };
  const query = vi.spyOn(f.db, "prepare");
  const response = await f.cmd("catalog.save", { catalog }, catalog.id);
  expect(response.status, await response.text()).toBe(200);
  expect(
    query.mock.calls.filter(
      ([sql]) => sql === "SELECT section,value FROM entities",
    ),
  ).toHaveLength(0);
  expect(
    f.db.prepare("SELECT id FROM operations WHERE done=0").all(),
  ).toHaveLength(0);
});

it("bounds catalog saves to current bodies and revision headers even with a large archive", async () => {
  const f = await fixture();
  const { threeCatalogs } = await import("./fixtures/catalogs");
  const { catalogApplyGuard } = await import("../src/core/catalogApply");
  const { emptyState } = await import("../src/core/model");
  const catalogs = threeCatalogs();
  // 60 historical bodies, each with 250 KB of source material. Keep them in SQL,
  // not in a fixture array, so the test can inspect the command's retained size.
  for (let i = 0; i < 60; i++) {
    const c = {
      ...catalogs[0],
      id: "archive-" + i,
      version: "old-" + i,
      updatedAt: "2020-01-01",
      publishedAt: "2020-01-01",
      references: [{ sheet: "원본", rows: [["source-".repeat(35000)]] }],
    };
    f.db
      .prepare("INSERT INTO entities VALUES(?,?,?)")
      .run("catalogs", c.id, await seal(c, f.key));
    const r = {
      id: "revision-" + i,
      rev: 1,
      createdAt: "2020-01-01",
      updatedAt: "2020-01-01",
      catalogId: c.id,
      book: "미용",
      actorId: "test",
      action: "보관",
      changes: [],
      snapshot: c,
    };
    f.db
      .prepare("INSERT INTO entities VALUES(?,?,?)")
      .run("catalogRevisions", r.id, await seal(r, f.key));
  }
  for (const c of catalogs)
    f.db
      .prepare("INSERT INTO entities VALUES(?,?,?)")
      .run("catalogs", c.id, await seal(c, f.key));
  const c = structuredClone(catalogs[0]);
  c.status = "draft";
  c.products[0].name = "변경한 메뉴";
  const payload = {
    catalog: c,
    guard: catalogApplyGuard({ ...emptyState(), catalogs }, "미용"),
  };
  const operationId = crypto.randomUUID();
  const retained = await (f.clinic as any).commandCatalogState({
    type: "catalog.apply",
    id: operationId,
    payload,
  });
  expect(retained.catalogs.filter((x: any) => x.products.length)).toHaveLength(
    3,
  );
  expect(
    retained.catalogRevisions.every((r: any) => !r.snapshot.products),
  ).toBe(true);
  expect(retained.patients).toHaveLength(0);
  expect(JSON.stringify(retained).length).toBeLessThan(100000);
  const response = await f.cmd(
    "catalog.apply",
    payload,
    "request",
    undefined,
    operationId,
  );
  expect(response.status, await response.clone().text()).toBe(200);
  const saved = ((await response.json()) as any).changes.find(
    (x: any) => x.section === "catalogs",
  ).value;
  expect(saved.products[0].name).toBe("변경한 메뉴");
  const revisionCount = f.db
    .prepare(
      "SELECT count(*) AS n FROM entities WHERE section='catalogRevisions'",
    )
    .get()!.n;
  // Simulate losing the acknowledgement: same command receipt, then an old app
  // retrying identical content with a fresh command ID.
  const replay = await f.cmd(
    "catalog.apply",
    payload,
    "request",
    undefined,
    operationId,
  );
  expect(((await replay.json()) as any).replayed).toBe(true);
  const confirm = await f.cmd("catalog.apply", payload, "new-request");
  expect(confirm.status, await confirm.clone().text()).toBe(200);
  expect(
    ((await confirm.json()) as any).changes.find(
      (x: any) => x.section === "catalogs",
    ).id,
  ).toBe(operationId);
  expect(
    f.db
      .prepare(
        "SELECT count(*) AS n FROM entities WHERE section='catalogRevisions'",
      )
      .get()!.n,
  ).toBe(revisionCount);
  const workspace = (await (
    await f.request("/state?view=workspace")
  ).json()) as any;
  expect(
    workspace.state.catalogs.filter((x: any) => x.products.length),
  ).toHaveLength(3);
  const restoreState = await (f.clinic as any).commandCatalogState({
    id: crypto.randomUUID(),
    type: "catalog.restore",
    entityId: saved.id,
    payload: { revisionId: "revision-5" },
  });
  expect(
    restoreState.catalogRevisions.find((r: any) => r.id === "revision-5")
      .snapshot.references[0].rows[0][0].length,
  ).toBeGreaterThan(200000);
  expect(
    restoreState.catalogRevisions.filter((r: any) => r.snapshot.products),
  ).toHaveLength(1);
  const changed = structuredClone(payload);
  changed.catalog.products[0].name = "다른 내용";
  expect((await f.cmd("catalog.apply", changed, "other-request")).status).toBe(
    409,
  );
}, 30000);

it("persists VIP grants and point payments atomically with retry-safe receipts and daily birthday catch-up", async () => {
  const { defaultVipPolicy, pointBalance } =
    await import("../src/core/vipPoints");
  const f = await fixture();
  const clinic = f.clinic as any;
  const load = () => clinic.state(false);
  let s = await load();
  const patient = s.patients[0];
  const tomorrow = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
  }).format(new Date(Date.now() + 86400000));
  const birthdayMonthDay = tomorrow.slice(5);
  patient.dob = "1980-" + birthdayMonthDay;
  const consult = s.consultations[0];
  consult.status = "P";
  consult.quote.total = 6000000;
  const now = new Date().toISOString();
  const cash = {
    id: "old-cash",
    rev: 1,
    createdAt: now,
    updatedAt: now,
    kind: "receipt",
    amount: 5000000,
    date: now.slice(0, 10),
    method: "카드",
    memo: "",
    patientId: "patient",
    consultationId: "consult",
    actorId: s.users[0].id,
  };
  for (const [section, row] of [
    ["patients", patient],
    ["consultations", consult],
    ["ledger", cash],
  ] as const)
    f.db
      .prepare("INSERT OR REPLACE INTO entities VALUES(?,?,?)")
      .run(section, row.id, await seal(row, f.key));
  const policyOperation = crypto.randomUUID();
  const payload = { policy: { ...defaultVipPolicy, enabled: true } };
  const enabled = await f.cmd(
    "vip.policy",
    payload,
    "grades",
    undefined,
    policyOperation,
  );
  expect(enabled.status, await enabled.text()).toBe(200);
  expect(
    (await f.cmd("vip.policy", payload, "grades", undefined, policyOperation))
      .status,
  ).toBe(200);
  s = await load();
  expect(pointBalance(s, "patient")).toBe(100000);
  expect(s.vipAccounts).toHaveLength(1);
  const paymentId = crypto.randomUUID();
  const pay = {
    kind: "receipt",
    consultationId: "consult",
    amount: 10000,
    date: now.slice(0, 10),
    method: "VIP 포인트",
    memo: "",
  };
  const payment = await f.cmd(
    "ledger.create",
    pay,
    "point-payment",
    undefined,
    paymentId,
  );
  expect(payment.status, await payment.text()).toBe(200);
  expect(
    (await f.cmd("ledger.create", pay, "point-payment", undefined, paymentId))
      .status,
  ).toBe(200);
  s = await load();
  expect(pointBalance(s, "patient")).toBe(90000);
  expect(s.ledger.filter((l: any) => l.tender === "points")).toHaveLength(1);
  const snapshot = { entries: s.pointEntries.length, ledger: s.ledger.length };
  const rejected = await f.cmd(
    "ledger.create",
    { ...pay, amount: 100001 },
    "too-much",
  );
  expect(rejected.status).toBe(409);
  s = await load();
  expect({ entries: s.pointEntries.length, ledger: s.ledger.length }).toEqual(
    snapshot,
  );
  // Two daily retries, including a process restart after a committed operation,
  // preserve one birthday grant and retain its encrypted backup.
  const year = Number(now.slice(0, 4)) + 1;
  const birthday = `${year}-${birthdayMonthDay}T00:00:00.000Z`;
  await clinic.runVipDay(birthday);
  await clinic.runVipDay(birthday);
  await clinic.setSecret("vip-last-day", "");
  await clinic.runVipDay(birthday);
  s = await load();
  expect(
    s.pointEntries.filter((e: any) => e.benefitKey === `birthday:${year}`),
  ).toHaveLength(1);
  expect(
    f.db.prepare("SELECT count(*) as n FROM operations WHERE done=0").get()!.n,
  ).toBe(0);
  expect(
    [...f.files.keys()].some((path) =>
      path.includes(`vip-auto-${year}-${birthdayMonthDay}`),
    ),
  ).toBe(true);
});
it("persists quick consultation atomically, replays safely, hydrates it after reload and registers into directory", async () => {
  const f = await fixture();
  const operation = crypto.randomUUID();
  expect(
    (
      await f.cmd(
        "consultation.quickCreate",
        { category: "미용" },
        "quick-test",
        undefined,
        operation,
      )
    ).status,
  ).toBe(200);
  expect(
    (
      await f.cmd(
        "consultation.quickCreate",
        { category: "미용" },
        "quick-test",
        undefined,
        operation,
      )
    ).status,
  ).toBe(200);
  let state = ((await (await f.request("/state?view=workspace")).json()) as any)
    .state;
  expect(
    state.consultations.filter((c: any) => c.id === "quick-test"),
  ).toHaveLength(1);
  expect(
    state.patients.find((p: any) => p.id === "quick-quick-test")
      .registrationPending,
  ).toBe(true);
  const directory = (await (
    await f.request("/patients/search?search=바로상담")
  ).json()) as any;
  expect(directory.rows).toEqual([]);
  const p = state.patients.find((p: any) => p.id === "quick-quick-test");
  const response = await f.cmd(
    "patient.quickRegister",
    {
      targetId: "patient",
      targetRev: state.patients.find((p: any) => p.id === "patient").rev,
    },
    p.id,
    p.rev,
  );
  expect(response.status, await response.text()).toBe(200);
  state = ((await (await f.request("/state?view=workspace")).json()) as any)
    .state;
  expect(
    state.consultations.find((c: any) => c.id === "quick-test"),
  ).toMatchObject({ patientId: "patient", patient: { name: "테스트" } });
  expect(f.files.size).toBeGreaterThan(0);
});
it("persists quick cancellation and shared-list removal across workspace reloads", async () => {
  const f = await fixture();
  expect(
    (
      await f.cmd(
        "consultation.quickCreate",
        { category: "미용" },
        "quick-cleanup",
      )
    ).status,
  ).toBe(200);
  expect(
    (await f.cmd("consultation.quickCancel", {}, "quick-cleanup", 1)).status,
  ).toBe(200);
  const operation = crypto.randomUUID();
  expect(
    (await f.cmd("consultation.quickHide", {}, "quick-cleanup", 2, operation))
      .status,
  ).toBe(200);
  expect(
    (await f.cmd("consultation.quickHide", {}, "quick-cleanup", 2, operation))
      .status,
  ).toBe(200);
  const state = (
    (await (await f.request("/state?view=workspace")).json()) as any
  ).state;
  const c = state.consultations.find((c: any) => c.id === "quick-cleanup");
  expect(c).toMatchObject({ rev: 3, cancelled: true, quickStarted: true });
  expect(c.quickListHiddenAt).toBeTruthy();
  expect(state.patients.some((p: any) => p.id === c.patientId)).toBe(true);
  expect(f.files.size).toBeGreaterThan(0);
});

it("keeps backup and restore blocked while personal-drive recycle-bin deletion awaits explicit administrator attestation", async () => {
  const f = await fixture();
  const { PatientPurgeJobs } = await import("../server/patientPurge");
  const sql = {
    exec(q: string, ...args: any[]) {
      const rows = f.db.prepare(q).all(...args);
      return { toArray: () => rows };
    },
  };
  const jobs = new PatientPurgeJobs(sql, f.key, undefined);
  await jobs.enqueue(
    "manual-job",
    {
      patientIds: ["deleted-patient"],
      consultationIds: [],
      scope: { ...noDeletionScope, profile: true },
      protectedMediaIds: [],
      snapshots: [],
      inquiryIds: [],
    },
    "상담",
  );
  const job = (await jobs.active())!;
  job.phase = "awaiting-recycle-bin";
  job.driveId = "same-drive";
  job.manualCleanup = {
    folderId: "dedicated-folder",
    folderName: "코디메이트-영구삭제-시험작업",
  };
  f.db
    .prepare("UPDATE patient_purge SET value=? WHERE id=?")
    .run(await seal(job, f.key), job.id);
  vi.spyOn(Drive.prototype, "identity").mockResolvedValue("same-drive");
  vi.spyOn(Drive.prototype, "itemExists").mockResolvedValue(false);
  for (const route of ["/backup", "/restore", "/restore-jobs"])
    expect((await f.request(route, {})).status).toBe(409);
  expect(
    ((await (await f.request("/patient-deletions", {})).json()) as any).job
      .phase,
  ).toBe("awaiting-recycle-bin");
  expect(
    (
      await f.request("/patient-deletions/confirm-recycle-bin", {
        jobId: job.id,
        folderName: job.manualCleanup.folderName,
      })
    ).status,
  ).toBe(400);
  expect(
    (
      await f.request("/patient-deletions/confirm-recycle-bin", {
        confirmed: true,
        jobId: "stale-job",
        folderName: job.manualCleanup.folderName,
      })
    ).status,
  ).toBe(409);
  const result = await f.request("/patient-deletions/confirm-recycle-bin", {
    confirmed: true,
    jobId: job.id,
    folderName: job.manualCleanup.folderName,
  });
  expect(result.status, await result.clone().text()).toBe(200);
  expect(((await result.json()) as any).job).toMatchObject({
    phase: "done",
    manualCleanup: { confirmedAt: expect.any(String) },
  });
  expect((await jobs.active())?.manualCleanup?.confirmedBy).toBeTruthy();
});
