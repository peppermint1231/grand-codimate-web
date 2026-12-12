import { ServerRetention, serverRetentionSchema } from "./serverRetention";
import { retentionChanges } from "./consultationRetention";
import { auditDeadline } from "../src/core/consultationLifecycle";
import { PatientPurgeJobs, patientPurgeSchema } from "./patientPurge";
import { validProfilePhoto } from "../src/core/profilePhoto";
import {
  normalizedDeletionScope,
  deletionScopeSchema,
  type PatientPurgePlan,
} from "../src/core/patientDeletion";
import { guideAccountReport } from "../src/core/guideLearningReport";
import type { GuideProgress } from "../src/core/userGuide";
import { guideLearning } from "./guideLearning";
import { lookupRoad } from "./addressLookup";
import {
  patientCohorts,
  defaultPatientCohorts,
} from "../src/core/patientCohorts";
import { ReadProtection, ReadProtectionError } from "./readProtection";
import { patientIdentityKey } from "../src/core/patientIdentity";
import { directoryRegions } from "../src/core/addressRegion";
import { entitySectionRows } from "./entityRows";
import { storageQuotaResponse } from "./storageQuota";
import { PatientDirectory } from "./patientDirectory";
import { z } from "zod";
import { validDay, validRequestedSlot } from "../src/core/appointments";
import { version as appVersion } from "../package.json";
import { patientConcerns } from "../src/core/patientDiscovery";
import {
  VipShares,
  vipShareSchema,
  vipPortalData,
  vipPortalHTML,
} from "./vipShares";
import { reconcileGradeBenefits } from "../src/core/gradeBenefits";
import { reconcileVip, seoulDay, vipPolicy } from "../src/core/vipPoints";
import { catalogApplyGuard } from "../src/core/catalogApply";
import { topQuoteReasons } from "../src/core/quoteReasons";
import { RestoreJobs, restoreSchema } from "./restoreJobs";
import {
  handleIntake,
  IntakeIndex,
  intakeMarketingBatch,
  type IntakeSettings,
} from "./intake";
import {
  patientIndex,
  searchPatients,
  type PatientSearchRow,
} from "../src/core/patientSearch";
import { buildAnalytics } from "../src/core/analytics";
import {
  lightCatalog,
  visibleChanges,
  diffStateChanges,
  isEntityDeletion,
} from "../src/core/stateChanges";
import {
  QuoteShares,
  quoteShareInput,
  quoteShareHTML,
  quoteShareHeaders,
} from "./quoteShares";
import { validQuoteConsent } from "../src/core/quoteConsent";
import { fetchEventSource } from "./eventCatalog";
import { eventAvailability } from "../src/core/eventCatalog";
import {
  jobRoles,
  permissionLevels,
  normalizeUser,
  isAdministrator,
  canUseExecutiveFeatures,
} from "../src/core/model";
import { Inquiries } from "./inquiries";
import {
  inquiryInput,
  publicProducts,
  publicCategories,
  type Inquiry,
} from "../src/core/discovery";
import { concerns } from "../src/core/concerns";
import {
  DEFAULT_STORAGE_ROOT,
  validStorageRoot,
  relocateStoragePath,
  patientFolder,
  photoFileName,
} from "../src/core/storagePaths";
import bundledRelease from "../releases/android-latest.json";
import { latestRelease, parseRelease } from "../src/core/appRelease";
import { DurableObject } from "cloudflare:workers";
import {
  emptyState,
  latestCatalogs,
  catalogBook,
  emptyQuote,
  allowed,
  permissions,
  type State,
  type User,
  type Command,
} from "../src/core/model";
import { applyCommand, DomainError, ensure, sha } from "../src/core/domain";
import {
  seal,
  open,
  hashPassword,
  hashInitialPassword,
  verifyPassword,
} from "./crypto";
import {
  Drive,
  exchange,
  loginUrl,
  type OAuthTokens,
  type DriveEnv,
} from "./drive";
interface Env extends DriveEnv {
  CLINIC: DurableObjectNamespace<Clinic>;
  ASSETS: Fetcher;
  ENCRYPTION_KEY: string;
  SETUP_KEY: string;
  REQUIRE_ONEDRIVE: string;
}
type MediaSession = {
  id: string;
  actorId: string;
  consultationId: string;
  patientId: string;
  category: string;
  name: string;
  mime: string;
  size: number;
  fingerprint: string;
  capturedAt: string;
  path?: string;
  uploadUrl?: string;
  expires?: string;
  remoteId?: string;
  offset: number;
  hashes: Record<string, string>;
  chunkSize: number;
};
type Account = User & { passwordHash: string };
type Change = { section: keyof State; id: string; value: unknown };
const json = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
export default {
  async fetch(req: Request, env: Env) {
    const u = new URL(req.url);
    if (!u.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    const origin = req.headers.get("Origin");
    const origins = [
      env.APP_ORIGIN,
      "https://localhost",
      "capacitor://localhost",
    ];
    if (origin && !origins.includes(origin))
      return json({ error: "허용되지 않은 출처입니다" }, 403);
    if (req.method === "OPTIONS")
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": origin || env.APP_ORIGIN,
          "Access-Control-Allow-Credentials": "true",
          "Access-Control-Allow-Headers":
            "Content-Type,Authorization,X-File-Name,X-Consultation-Id,X-Upload-Id,X-Captured-At",
          "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS",
        },
      });
    let res: Response;
    try {
      res = await env.CLINIC.get(env.CLINIC.idFromName("hospital")).fetch(req);
    } catch (error) {
      // Isolate resets can bypass Clinic.fetch's catch. Keep JSON and native
      // CORS headers even then, so a transient failure never clears a session.
      res =
        storageQuotaResponse(error) ||
        json(
          {
            error:
              "서버 연결이 일시적으로 중단되었습니다. 잠시 후 다시 연결해주세요.",
            code: "SERVER_TEMPORARILY_UNAVAILABLE",
          },
          503,
        );
    }
    const h = new Headers(res.headers);
    if (origin) {
      h.set("Access-Control-Allow-Origin", origin);
      h.set("Access-Control-Allow-Credentials", "true");
      h.set("Vary", "Origin");
    }
    return new Response(res.body, { status: res.status, headers: h });
  },
} satisfies ExportedHandler<Env>;
export class Clinic extends DurableObject<Env> {
  private queue: Promise<unknown> = Promise.resolve();
  private intakeReads: Promise<unknown> = Promise.resolve();
  // A newly issued form on this instance cannot have an unknown remote receipt.
  // After an isolate restart, fall back to remote recovery for safe retries.
  private inquiryEpoch = crypto.randomUUID();
  private intakeIndex = new IntakeIndex();
  private sql: SqlStorage;
  private readProtection: ReadProtection;
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.readProtection = new ReadProtection(ctx.storage.sql);
    this.sql = this.readProtection.sql;
    this.sql.exec(patientPurgeSchema);
    this.sql.exec(serverRetentionSchema);
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS access_log(id TEXT PRIMARY KEY,at TEXT NOT NULL,value TEXT NOT NULL,backedUp INTEGER NOT NULL DEFAULT 0);CREATE TABLE IF NOT EXISTS entities(section TEXT,id TEXT,value TEXT NOT NULL,PRIMARY KEY(section,id));CREATE TABLE IF NOT EXISTS operations(id TEXT PRIMARY KEY,actor TEXT,digest TEXT,value TEXT,done INTEGER DEFAULT 0);CREATE TABLE IF NOT EXISTS secrets(id TEXT PRIMARY KEY,value TEXT);CREATE TABLE IF NOT EXISTS media(id TEXT PRIMARY KEY,value TEXT);CREATE TABLE IF NOT EXISTS inquiries(id TEXT PRIMARY KEY,value TEXT NOT NULL,expires INTEGER NOT NULL,remoteId TEXT);CREATE INDEX IF NOT EXISTS inquiries_expiry ON inquiries(expires);CREATE TABLE IF NOT EXISTS quote_shares(id TEXT,part TEXT,consultationId TEXT,expires INTEGER,value TEXT,PRIMARY KEY(id,part));CREATE INDEX IF NOT EXISTS quote_shares_expiry ON quote_shares(expires);",
    );
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS consultation_audit(id TEXT PRIMARY KEY,consultationId TEXT NOT NULL,at TEXT NOT NULL);CREATE INDEX IF NOT EXISTS consultation_audit_at ON consultation_audit(at);",
    );
    this.sql.exec(restoreSchema);
    this.sql.exec(vipShareSchema);
  }
  private async secret<T>(id: string) {
    const row = this.sql
      .exec<{ value: string }>("SELECT value FROM secrets WHERE id=?", id)
      .toArray()[0];
    return row ? open<T>(row.value, this.env.ENCRYPTION_KEY) : undefined;
  }
  private async setSecret(id: string, v: unknown) {
    this.sql.exec(
      "INSERT OR REPLACE INTO secrets VALUES(?,?)",
      id,
      await seal(v, this.env.ENCRYPTION_KEY),
    );
  }
  private retentionJobs() {
    return new ServerRetention(this.sql, this.env.ENCRYPTION_KEY);
  }
  private purgeJobs() {
    return new PatientPurgeJobs(
      this.sql,
      this.env.ENCRYPTION_KEY,
      this.env.REQUIRE_ONEDRIVE === "true" ? this.drive() : undefined,
    );
  }
  private async requirePurgeComplete() {
    const job = await this.purgeJobs().active();
    ensure(
      !job || job.phase === "done",
      "영구삭제 자료 정리가 끝난 뒤 백업·복구·저장 폴더 변경을 진행하세요",
      409,
    );
  }
  private async account(id: string) {
    const account = await this.secret<Account>("user:" + id);
    return account ? normalizeUser(account) : undefined;
  }
  /** Read encrypted rows one at a time, without retaining the complete SQL result. */
  private entityRows(section: keyof State, nativePatients = false) {
    return entitySectionRows(this.sql, section, nativePatients);
  }
  private async commandCatalogState(cmd: Command) {
    const s = await this.state(false, []);
    // Old catalogue bodies and unrelated patient records are not command inputs.
    for await (const row of this.entityRows("catalogs")) {
      const c = await open<State["catalogs"][number]>(
        row.value,
        this.env.ENCRYPTION_KEY,
      );
      s.catalogs.push(lightCatalog(c, false));
    }
    const keep = new Set<string>([
      cmd.entityId || "",
      String(cmd.payload.baseCatalogId || ""),
    ]);
    for (const book of ["미용", "보험", "이벤트"] as const) {
      const guard = catalogApplyGuard(s, book);
      keep.add(guard.workingId);
      keep.add(guard.publishedId);
    }
    for (let i = 0; i < s.catalogs.length; i++) {
      const c = s.catalogs[i];
      if (!keep.has(c.id)) continue;
      const row = this.sql
        .exec<{ value: string }>(
          "SELECT value FROM entities WHERE section='catalogs' AND id=?",
          c.id,
        )
        .toArray()[0];
      s.catalogs[i] = await open(row.value, this.env.ENCRYPTION_KEY);
    }
    for await (const row of this.entityRows("catalogRevisions")) {
      const r = await open<State["catalogRevisions"][number]>(
        row.value,
        this.env.ENCRYPTION_KEY,
      );
      s.catalogRevisions.push(
        cmd.type === "catalog.restore" && r.id === cmd.payload.revisionId
          ? r
          : {
              ...r,
              changes: [],
              snapshot: {
                rev: r.snapshot.rev,
                status: r.snapshot.status,
              } as State["catalogs"][number],
            },
      );
    }
    return s;
  }
  private async state(
    includeHistory = true,
    sections?: (keyof State)[],
    workspace = false,
  ) {
    const s = emptyState();
    const requested =
      sections ||
      (Object.keys(s) as (keyof State)[]).filter(
        (section) => includeHistory || section !== "catalogRevisions",
      );
    for (const section of requested) {
      for await (const row of this.entityRows(section, true)) {
        let item = await open<any>(row.value, this.env.ENCRYPTION_KEY);
        if (!includeHistory && row.section === "catalogs")
          item = lightCatalog(item, !workspace);
        (s[row.section] as unknown[]).push(item);
      }
    }
    if (!sections || sections.includes("patients")) {
      await this.includePatients(s, [
        ...s.consultations.map((c) => c.patientId),
        ...s.ledger.map((l) => l.patientId),
        ...s.notes.map((n) => n.patientId),
        ...s.vipAccounts.map((a) => a.patientId),
        ...s.benefitAccounts.map((a) => a.patientId),
      ]);
    }
    if (workspace) {
      const keep = new Set(latestCatalogs(s).map((c) => c.id));
      const versions = new Set(
        s.consultations.flatMap((c) => [
          c.catalogVersion,
          ...Object.values(c.catalogVersions || {}),
          ...c.quote.lines.map((l) => l.catalogVersion || ""),
        ]),
      );
      for (let i = 0; i < s.catalogs.length; i++) {
        const c = s.catalogs[i];
        if (!keep.has(c.id) && !versions.has(c.version)) continue;
        const row = this.sql
          .exec<{ value: string }>(
            "SELECT value FROM entities WHERE section='catalogs' AND id=?",
            c.id,
          )
          .toArray()[0];
        s.catalogs[i] = lightCatalog(
          await open(row.value, this.env.ENCRYPTION_KEY),
        );
      }
    }
    const rows = this.sql
      .exec<{ id: string }>("SELECT id FROM secrets WHERE id LIKE ?", "user:%")
      .toArray();
    for (const r of rows) {
      const a = await this.secret<Account>(r.id);
      if (a) {
        const { passwordHash, ...u } = a;
        s.users.push(normalizeUser(u));
      }
    }
    return s;
  }
  private directory?: PatientDirectory;
  private patientDirectory() {
    return (this.directory ||= new PatientDirectory(
      this.sql,
      this.env.ENCRYPTION_KEY,
      (fn) => this.ctx.storage.transactionSync(fn),
    ));
  }
  private async includePatients(s: State, ids: string[]) {
    const present = new Set(s.patients.map((p) => p.id));
    for (const id of new Set(ids.filter(Boolean))) {
      if (present.has(id)) continue;
      const row = this.sql
        .exec<{ value: string }>(
          "SELECT value FROM entities WHERE section='patients' AND id=?",
          id,
        )
        .toArray()[0];
      if (row) s.patients.push(await open(row.value, this.env.ENCRYPTION_KEY));
    }
  }
  private async auditAccess(
    actorId: string,
    action: string,
    targetId = "",
    detail = "",
  ) {
    const id = crypto.randomUUID(),
      at = new Date().toISOString();
    this.sql.exec(
      "INSERT INTO access_log(id,at,value) VALUES(?,?,?)",
      id,
      at,
      await seal(
        { id, at, actorId, action, targetId, detail },
        this.env.ENCRYPTION_KEY,
      ),
    );
    if (this.ctx.storage.setAlarm) {
      const alarm = this.ctx.storage.getAlarm
        ? await this.ctx.storage.getAlarm()
        : null;
      if (!alarm || alarm > Date.now() + 60000)
        await this.ctx.storage.setAlarm(Date.now() + 60000);
    }
  }
  private async flushAccess() {
    const rows = this.sql
      .exec<{ id: string; value: string }>(
        "SELECT id,value FROM access_log WHERE backedUp=0 ORDER BY at LIMIT 200",
      )
      .toArray();
    if (!rows.length) return;
    if (this.env.REQUIRE_ONEDRIVE === "true")
      await this.drive().put(
        `${await this.storageRoot()}/_codimate/access/${rows[0].id}.enc`,
        await seal(rows, this.env.ENCRYPTION_KEY),
      );
    for (const row of rows)
      this.sql.exec("UPDATE access_log SET backedUp=1 WHERE id=?", row.id);
  }
  private driveClient?: Drive;
  private drive() {
    return (this.driveClient ||= new Drive(async () => {
      let t = await this.secret<OAuthTokens>("drive");
      ensure(t, "OneDrive 연결이 필요합니다", 503);
      if (t.expires_at < Date.now() + 60000) {
        t = await exchange(this.env, {
          grant_type: "refresh_token",
          refresh_token: t.refresh_token,
        });
        await this.setSecret("drive", t);
      }
      return t.access_token;
    }));
  }
  private async user(req: Request) {
    const token =
      req.headers.get("Authorization")?.replace(/^Bearer /, "") ||
      req.headers.get("Cookie")?.match(/(?:^|; )codimate=([^;]+)/)?.[1];
    ensure(token, "로그인이 필요합니다", 401);
    const session = await this.secret<{ id: string; expires: number }>(
      "session:" + (await sha(token)),
    );
    ensure(
      session && session.expires > Date.now(),
      "로그인 세션이 만료되었습니다",
      401,
    );
    const u = await this.account(session.id);
    ensure(u?.active, "계정이 비활성화되었습니다", 401);
    ensure(
      !u.mustChangePassword ||
        ["/api/state", "/api/password", "/api/logout"].includes(
          new URL(req.url).pathname,
        ),
      "처음 로그인한 계정입니다. 비밀번호를 먼저 변경하세요",
      403,
    );
    return u;
  }
  private async saveAccount(account: Account) {
    if (this.env.REQUIRE_ONEDRIVE === "true")
      await this.drive().put(
        (await this.storageRoot()) +
          "/_codimate/accounts/" +
          account.id +
          ".enc",
        await seal(account, this.env.ENCRYPTION_KEY),
      );
    await this.setSecret("user:" + account.id, account);
  }
  private async revokeSessions(id: string) {
    for (const row of this.sql
      .exec<{ id: string }>(
        "SELECT id FROM secrets WHERE id LIKE ?",
        "session:%",
      )
      .toArray()) {
      const session = await this.secret<{ id: string }>(row.id);
      if (session?.id === id)
        this.sql.exec("DELETE FROM secrets WHERE id=?", row.id);
    }
  }
  private async inquiryStore() {
    return new Inquiries(
      this.sql,
      this.env.ENCRYPTION_KEY,
      this.env.REQUIRE_ONEDRIVE === "true" ? this.drive() : undefined,
      await this.storageRoot(),
    );
  }
  private async runVipDay(now = new Date().toISOString()) {
    const day = seoulDay(now);
    if ((await this.secret<string>("vip-last-day")) === day) return;
    const before = await this.state(false, [
      "patients",
      "ledger",
      "policies",
      "vipAccounts",
      "pointEntries",
      "benefitAccounts",
    ]);
    if (
      !vipPolicy(before).enabled &&
      !before.policies[0]?.grades.some((g) => g.benefits?.enabled) &&
      !before.pointEntries.some(
        (e) => e.expiresAt || e.creditParts?.some((p) => p.expiresAt),
      )
    )
      return;
    const id = "vip-auto-" + day;
    const receipt = this.sql
      .exec("SELECT id FROM operations WHERE id=?", id)
      .toArray()[0];
    if (!receipt) {
      const after = structuredClone(before);
      reconcileVip(after, now, id);
      reconcileGradeBenefits(after, now, id);
      const changes = diffStateChanges(before, after);
      if (changes.length) {
        changes.push({
          section: "events",
          id,
          value: {
            id,
            rev: 1,
            createdAt: now,
            updatedAt: now,
            actorId: "system-vip",
            kind: "vip.auto",
            text: `VIP 자동 혜택 ${changes.filter((c) => c.section === "pointEntries").length}건 처리`,
            operationId: id,
          },
        });
        await this.persistChanges(
          id,
          "system-vip",
          await sha(JSON.stringify({ id, day })),
          changes,
        );
      }
    }
    await this.setSecret("vip-last-day", day);
  }
  private async runRetention(now = new Date().toISOString()) {
    const active = await this.retentionJobs().active();
    if (active && active.phase !== "done") return;
    if ((await this.secret<string>("retention-last-check")) === seoulDay(now))
      return;
    const before = await this.state(false, [
      "patients",
      "consultations",
      "opinions",
      "events",
    ]);
    for (const e of before.events)
      if (e.consultationId && auditDeadline(e.createdAt) > Date.parse(now))
        this.sql.exec(
          "INSERT OR REPLACE INTO consultation_audit VALUES(?,?,?)",
          e.id,
          e.consultationId,
          e.createdAt,
        );
    const root = await this.storageRoot();
    const { after, plan } = retentionChanges(before, now, root);
    const expiredAccess = this.sql
      .exec<{ id: string; at: string }>("SELECT id,at FROM access_log")
      .toArray()
      .filter((row) => auditDeadline(row.at) <= Date.parse(now));
    plan.expiredAccessIds = expiredAccess.map((row) => row.id);
    const changes = diffStateChanges(before, after);
    if (changes.length || expiredAccess.length) {
      const id = "retention-" + crypto.randomUUID();
      await this.persistChanges(
        id,
        "system-retention",
        await sha(id),
        changes,
        plan,
      );
    }
    await this.setSecret("retention-last-check", seoulDay(now));
  }
  async alarm() {
    const run = this.queue.then(() =>
      this.readProtection.run("alarm", "POST", async () => {
        try {
          if (
            (await this.secret("restore-required")) ||
            this.sql.exec("SELECT id FROM restore_job LIMIT 1").toArray().length
          )
            return;
          await this.settleStorageRename();
          await this.flush();
          await this.runRetention();
          await this.retentionJobs().step();
          await this.flushAccess();
          const purge = await this.purgeJobs().step();
          if (
            purge &&
            purge.phase !== "done" &&
            purge.phase !== "awaiting-recycle-bin"
          )
            return;
          await this.runVipDay();
          this.patientDirectory().scanAddresses(100);
          await this.patientDirectory().step(200);
          const store = await this.inquiryStore();
          await store.purge();
          new QuoteShares(this.sql, this.env.ENCRYPTION_KEY).purge();
          await store.flush();
        } finally {
          const queued =
            this.sql
              .exec("SELECT id FROM inquiries WHERE remoteId='' LIMIT 1")
              .toArray().length ||
            this.sql
              .exec("SELECT id FROM access_log WHERE backedUp=0 LIMIT 1")
              .toArray().length ||
            this.sql
              .exec("SELECT id FROM operations WHERE done=0 LIMIT 1")
              .toArray().length;
          const purge = await this.purgeJobs().active();
          const retention = await this.retentionJobs().active();
          await this.ctx.storage.setAlarm(
            retention && retention.phase !== "done"
              ? Date.now() + 2000
              : purge &&
                  purge.phase !== "done" &&
                  purge.phase !== "awaiting-recycle-bin"
                ? Date.now() + (purge.error ? 60000 : 2000)
                : !this.patientDirectory().status().ready ||
                    this.patientDirectory().status().dirty ||
                    this.patientDirectory().addresses.pending()
                  ? Date.now() + 1000
                  : queued
                    ? Date.now() + 60000
                    : Math.min(
                        Date.now() + 3600_000,
                        Date.parse(
                          seoulDay(new Date().toISOString()) +
                            "T00:00:00+09:00",
                        ) + 86400000,
                      ),
          );
        }
      }),
    );
    this.queue = run.catch(() => undefined);
    await run;
    // Network address lookup runs outside the write queue so slow providers cannot block login or consultation saves.
    await this.readProtection.run("address-lookup", "POST", async () => {
      if (
        (await this.secret("restore-required")) ||
        this.sql.exec("SELECT id FROM restore_job LIMIT 1").toArray().length
      )
        return;
      const key = await this.secret<string>("address-lookup-key");
      if (!key) return;
      const addresses = this.patientDirectory().addresses;
      const jobs = await this.serializeDirectory(async () => {
        const result = [];
        for (let i = 0; i < 3; i++) {
          const job = await addresses.next();
          if (!job) break;
          result.push(job);
        }
        return result;
      });
      const results = await Promise.all(
        jobs.map(async (job) => ({
          job,
          result: await lookupRoad(job.query, key),
        })),
      );
      await this.serializeDirectory(async () => {
        if (
          (await this.secret("restore-required")) ||
          this.sql.exec("SELECT id FROM restore_job LIMIT 1").toArray().length
        )
          return;
        for (const { job, result } of results)
          addresses.complete(job.id, result, job.attempts);
        const next = addresses.nextTime();
        if (
          addresses.pending() ||
          this.patientDirectory().status().dirty ||
          next !== undefined
        ) {
          const at =
            addresses.pending() || this.patientDirectory().status().dirty
              ? Date.now() + 1000
              : Math.max(Date.now() + 2000, next!);
          const existing = await this.ctx.storage.getAlarm?.();
          await this.ctx.storage.setAlarm(
            !existing || at < existing ? at : existing,
          );
        }
      });
    });
  }
  private serializeDirectory<T>(fn: () => Promise<T> | T): Promise<T> {
    const run = this.queue.then(fn);
    this.queue = run.catch(() => undefined);
    return run;
  }
  private async catalogState() {
    const state = emptyState();
    for await (const row of this.entityRows("policies"))
      state.policies.push(await open(row.value, this.env.ENCRYPTION_KEY));
    for await (const row of this.entityRows("catalogs"))
      state.catalogs.push(
        lightCatalog(await open(row.value, this.env.ENCRYPTION_KEY), false),
      );
    const current = latestCatalogs(state);
    state.catalogs = [];
    for (const catalog of current) {
      const row = this.sql
        .exec<{ value: string }>(
          "SELECT value FROM entities WHERE section='catalogs' AND id=?",
          catalog.id,
        )
        .toArray()[0];
      state.catalogs.push(
        lightCatalog(await open(row.value, this.env.ENCRYPTION_KEY)),
      );
    }
    return state;
  }
  private async persistChanges(
    id: string,
    actor: string,
    digest: string,
    changes: Change[],
    purge?: PatientPurgePlan,
  ) {
    const seq = Date.now().toString().padStart(16, "0");
    const value = await seal(
      {
        changes,
        purge,
        ...(purge?.retentionAt ? { serverOnly: true } : {}),
        operation: { id, actor, digest },
        path: `${await this.storageRoot()}/_codimate/commits/${seq}_${id}.enc`,
      },
      this.env.ENCRYPTION_KEY,
    );
    this.sql.exec(
      "INSERT INTO operations(id,actor,digest,value) VALUES(?,?,?,?)",
      id,
      actor,
      digest,
      value,
    );
    await this.flush();
  }
  private async storageRoot() {
    return (await this.secret<string>("storage-root")) || DEFAULT_STORAGE_ROOT;
  }
  private async settleStorageRename() {
    const pending = await this.secret<{ folderId: string }>("storage-rename");
    if (!pending) return;
    const item = await this.drive().item(pending.folderId);
    ensure(
      item.folder && validStorageRoot(item.name),
      "저장 폴더를 확인하세요",
      409,
    );
    await this.setSecret("storage-root", item.name);
    this.sql.exec("DELETE FROM secrets WHERE id=?", "storage-rename");
  }
  private async verifyMovedStorage(
    root: string,
    folderId: string,
    user: Account,
  ) {
    const message =
      "기존 자료가 보관된 폴더인지 확인할 수 없습니다. 원래 폴더를 복원한 뒤 다시 시도하세요";
    // Recognize an out-of-app rename only when the destination contains the
    // clinic's complete known receipt set and the current administrator backup.
    const rows = this.sql
      .exec<{ value: string }>(
        "SELECT value FROM operations WHERE done=1 ORDER BY rowid",
      )
      .toArray();
    ensure(rows.length > 0, message, 409);
    const commits = await this.drive().listCommits("commits", root);
    const byName = new Map(commits.map((item) => [item.name, item]));
    for (const row of rows) {
      const op = await open<{ path: string; serverOnly?: boolean }>(
        row.value,
        this.env.ENCRYPTION_KEY,
      );
      if (op.serverOnly) continue;
      ensure(byName.has(op.path.split("/").at(-1)), message, 409);
    }
    const archivedRows = [];
    for (const row of rows) {
      const op = await open<{
        path: string;
        serverOnly?: boolean;
        archiveDigest?: string;
      }>(row.value, this.env.ENCRYPTION_KEY);
      if (!op.serverOnly) archivedRows.push({ row, op });
    }
    ensure(archivedRows.length > 0, message, 409);
    const { row: last, op: lastOp } = archivedRows.at(-1)!;
    const lastFile = byName.get(lastOp.path.split("/").at(-1))!;
    ensure(
      (await sha(await (await this.drive().get(lastFile.id)).text())) ===
        (lastOp.archiveDigest || (await sha(last.value))),
      message,
      409,
    );
    const accountFile = await this.drive().exists(
      `${root}/_codimate/accounts/${user.id}.enc`,
    );
    ensure(accountFile, message, 409);
    const account = await open<Account>(
      await (await this.drive().get(accountFile.id)).text(),
      this.env.ENCRYPTION_KEY,
    );
    ensure(
      account.id === user.id && account.passwordHash === user.passwordHash,
      message,
      409,
    );
    // When media exists, its stable item ID must actually descend from this
    // folder. A copied folder with different item IDs is not an in-place rename.
    for (const row of this.sql
      .exec<{ value: string }>("SELECT value FROM media")
      .toArray()) {
      const media = await open<{ remoteId?: string }>(
        row.value,
        this.env.ENCRYPTION_KEY,
      );
      if (!media.remoteId) continue;
      let id: string | undefined = media.remoteId;
      for (let depth = 0; id && id !== folderId && depth < 10; depth++) {
        id = (await this.drive().item(id)).parentReference?.id;
      }
      ensure(id === folderId, message, 409);
      break;
    }
  }
  private async flush() {
    const root = await this.storageRoot();
    const rows = this.sql
      .exec<{ id: string }>(
        "SELECT id FROM operations WHERE done=0 ORDER BY rowid",
      )
      .toArray();
    for (const item of rows) {
      const row = this.sql
        .exec<{ id: string; value: string }>(
          "SELECT id,value FROM operations WHERE id=? AND done=0",
          item.id,
        )
        .toArray()[0];
      if (!row) continue;
      const op = await open<{
        changes: Change[];
        path: string;
        purge?: PatientPurgePlan;
      }>(row.value, this.env.ENCRYPTION_KEY);
      if (this.env.REQUIRE_ONEDRIVE === "true" && !op.purge?.retentionAt) {
        for (const change of op.changes.filter(
          (x) => x.section === "consultations" && x.value !== null,
        )) {
          const c = change.value as State["consultations"][number];
          let patient = op.changes.find(
            (x) => x.section === "patients" && x.id === c.patientId,
          )?.value as State["patients"][number] | undefined;
          if (!patient) {
            const row = this.sql
              .exec<{ value: string }>(
                "SELECT value FROM entities WHERE section='patients' AND id=?",
                c.patientId,
              )
              .toArray()[0];
            if (row)
              patient = await open<State["patients"][number]>(
                row.value,
                this.env.ENCRYPTION_KEY,
              );
          }
          if (patient) {
            const photos = await Promise.all(
              c.photos.map(async (p) => {
                const m = await this.media(p.mediaId);
                const { thumbnail, ...photo } = p;
                return {
                  ...photo,
                  fileName: m?.name,
                  oneDriveItemId: m?.remoteId,
                  path: m?.path ? relocateStoragePath(m.path, root) : undefined,
                };
              }),
            );
            await this.drive().put(
              `${patientFolder(patient, c.category, await this.storageRoot())}/상담_${c.id}.json`,
              JSON.stringify(
                { schemaVersion: 1, consultation: { ...c, photos } },
                null,
                2,
              ),
              "application/json",
            );
          }
        }
        await this.drive().put(
          relocateStoragePath(op.path, root),
          row.value,
          "application/json",
        );
      }
      if (op.purge?.retentionAt)
        await this.retentionJobs().enqueue(row.id, op.purge);
      else if (op.purge) await this.purgeJobs().enqueue(row.id, op.purge, root);
      const encrypted: Change[] = [];
      for (const c of op.changes)
        encrypted.push({
          ...c,
          value: isEntityDeletion(c)
            ? null
            : await seal(c.value, this.env.ENCRYPTION_KEY),
        });
      const directory = this.patientDirectory();
      this.ctx.storage.transactionSync(() => {
        for (const c of encrypted)
          if (isEntityDeletion(c))
            this.sql.exec(
              "DELETE FROM entities WHERE section=? AND id=?",
              c.section,
              c.id,
            );
          else
            this.sql.exec(
              "INSERT OR REPLACE INTO entities VALUES(?,?,?)",
              c.section,
              c.id,
              c.value,
            );
        for (const c of op.changes) {
          if (c.section === "events") {
            const event = c.value as State["events"][number] | null;
            if (!event)
              this.sql.exec("DELETE FROM consultation_audit WHERE id=?", c.id);
            else if (event.consultationId)
              this.sql.exec(
                "INSERT OR REPLACE INTO consultation_audit VALUES(?,?,?)",
                event.id,
                event.consultationId,
                event.createdAt,
              );
          }
        }
        directory.track(op.changes);
        if (op.purge) {
          for (const id of op.purge.consultationIds)
            this.sql.exec(
              "DELETE FROM quote_shares WHERE consultationId=?",
              id,
            );
          if (op.purge.scope.money)
            for (const id of op.purge.patientIds)
              this.sql.exec("DELETE FROM vip_shares WHERE patientId=?", id);
        }
        this.sql.exec("UPDATE operations SET done=1 WHERE id=?", row.id);
      });
    }
  }
  async fetch(req: Request): Promise<Response> {
    // Source HTML is read-only and must not hold the clinic's write queue
    // while a third-party website is slow. Authentication still runs per request.
    const sourceRequest =
      req.method === "GET" &&
      new URL(req.url).pathname === "/api/catalog/event-source";
    // A large external survey read must not block consultation writes. Keep
    // survey reads mutually serialized to bound their streaming-parser memory.
    const intakeLookup =
      (req.method === "GET" &&
        new URL(req.url).pathname === "/api/intake/search") ||
      (req.method === "POST" &&
        ["/api/intake/select", "/api/intake/analytics-sync"].includes(
          new URL(req.url).pathname,
        ));
    const run = sourceRequest
      ? (async () => {
          const user = await this.user(req);

          ensure(
            allowed(user, "catalog.edit"),
            "단가표 관리 권한이 필요합니다",
            403,
          );
          return json(await fetchEventSource(new URL(req.url).searchParams));
        })()
      : intakeLookup
        ? this.intakeReads.then(() =>
            this.readProtection.run(new URL(req.url).pathname, req.method, () =>
              this.route(req),
            ),
          )
        : this.queue.then(() =>
            this.readProtection.run(new URL(req.url).pathname, req.method, () =>
              this.route(req),
            ),
          );
    if (intakeLookup) this.intakeReads = run.catch(() => undefined);
    else if (!sourceRequest) this.queue = run.catch(() => undefined);
    try {
      return await run;
    } catch (e) {
      if (e instanceof ReadProtectionError) {
        const response = json(
          {
            error: e.message,
            code: "READ_SURGE_PROTECTED",
            retryAfter: e.retryAfter,
          },
          429,
        );
        response.headers.set("Retry-After", String(e.retryAfter));
        return response;
      }
      const quota = storageQuotaResponse(e);
      if (quota) return quota;
      const message =
        e instanceof Error ? e.message : "처리 중 오류가 발생했습니다";
      return json(
        { error: message },
        e instanceof DomainError
          ? e.status
          : e instanceof Error && e.name === "ZodError"
            ? 400
            : 503,
      );
    }
  }
  private async route(req: Request) {
    const url = new URL(req.url),
      path = url.pathname;
    const body = async () => {
      ensure(
        Number(req.headers.get("content-length") || 0) < 8_000_000,
        "요청이 너무 큽니다",
        413,
      );
      return (await req.json()) as Record<string, any>;
    };
    if (
      (req.method !== "GET" || path === "/api/onedrive/callback") &&
      ![
        "/api/login",
        "/api/logout",
        "/api/restore-jobs",
        "/api/access",
      ].includes(path) &&
      this.sql.exec("SELECT id FROM restore_job LIMIT 1").toArray().length
    )
      throw new DomainError(
        "원본 확인 중입니다. 복구를 완료하거나 취소한 뒤 변경하세요",
        409,
      );
    if (path === "/api/health")
      return json({
        ok: true,
        version: appVersion,
        mode:
          this.env.REQUIRE_ONEDRIVE === "true"
            ? "onedrive"
            : "local-development",
        configured: !!this.env.ENCRYPTION_KEY,
        needsSetup: !this.sql
          .exec("SELECT id FROM secrets WHERE id LIKE ? LIMIT 1", "user:%")
          .toArray().length,
      });
    if (path === "/api/app-release" && req.method === "GET")
      return json(latestRelease(await this.secret("release"), bundledRelease));
    if (path === "/api/setup" && req.method === "POST") {
      const b = await body();
      ensure(
        this.env.SETUP_KEY && b.key === this.env.SETUP_KEY,
        "설정 키를 확인하세요",
        403,
      );
      ensure(
        !this.sql
          .exec("SELECT id FROM secrets WHERE id LIKE ? LIMIT 1", "user:%")
          .toArray().length,
        "초기 관리자가 이미 있습니다",
        409,
      );
      ensure(
        typeof b.username === "string" &&
          /^[a-zA-Z0-9_.-]{3,40}$/.test(b.username) &&
          typeof b.name === "string" &&
          b.name.trim(),
        "계정 정보를 확인하세요",
      );
      ensure(
        b.role === undefined || jobRoles.includes(b.role),
        "직무 역할을 확인하세요",
      );
      const a: Account = {
        id: crypto.randomUUID(),
        username: b.username,
        name: b.name,
        role: jobRoles.includes(b.role) ? b.role : "admin",
        permissionLevel: "admin",
        active: true,
        permissions: {},
        passwordHash: await hashPassword(b.password),
      };
      await this.setSecret("user:" + a.id, a);
      return json({ ok: true });
    }
    if (path === "/api/login-ids" && req.method === "GET") {
      const s = await this.state(false, []);
      return json({
        usernames: s.users
          .filter((u) => u.active)
          .map((u) => u.username)
          .sort(),
      });
    }
    if (path === "/api/login" && req.method === "POST") {
      const b = await body();
      const key =
        "attempt:" +
        (await sha(String(b.username) + req.headers.get("CF-Connecting-IP")));
      const attempts = await this.secret<{ count: number; until: number }>(key);
      ensure(
        !attempts || attempts.until < Date.now() || attempts.count < 5,
        "로그인 시도가 많습니다. 5분 후 다시 시도하세요",
        429,
      );
      const s = await this.state(false, []),
        user = s.users.find((u) => u.username === b.username),
        a = user ? await this.account(user.id) : null;
      const ok =
        a?.active &&
        typeof b.password === "string" &&
        (await verifyPassword(b.password, a.passwordHash));
      await this.setSecret(key, {
        count: ok
          ? 0
          : (attempts && attempts.until > Date.now() ? attempts.count : 0) + 1,
        until: Date.now() + 300000,
      });
      ensure(ok, "아이디 또는 비밀번호를 확인하세요", 401);
      const token = crypto.randomUUID() + crypto.randomUUID();
      await this.setSecret("session:" + (await sha(token)), {
        id: a!.id,
        expires: Date.now() + 30 * 24 * 3600000,
      });
      const response = json({ token, user });
      response.headers.set(
        "Set-Cookie",
        `codimate=${token}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=2592000${this.env.APP_ORIGIN.startsWith("https") ? "; Secure" : ""}`,
      );
      return response;
    }
    if (path === "/api/onedrive/callback") {
      const state = url.searchParams.get("state");
      const expected = await this.secret<{ value: string; expires: number }>(
        "oauth",
      );
      ensure(
        state && state === expected?.value && expected.expires > Date.now(),
        "인증 요청이 만료되었습니다",
        403,
      );
      const purge = await this.purgeJobs().active();
      if (purge && purge.phase !== "done")
        ensure(
          purge.driveId,
          "진행 중인 이전 삭제 작업의 OneDrive를 확인할 수 없습니다. 연결을 변경하지 않고 기존 정리 상태를 확인하세요",
          409,
        );
      await this.setSecret("oauth", {});
      const tokens = await exchange(this.env, {
        grant_type: "authorization_code",
        code: url.searchParams.get("code") || "",
      });
      if (purge && purge.phase !== "done") {
        // A failed/expired token must be repairable, but a different drive must
        // never turn missing originals into false successful deletions.
        const candidate = new Drive(async () => tokens.access_token);
        ensure(
          (await candidate.identity()) === purge.driveId,
          "영구삭제 진행 중에는 기존 OneDrive 계정으로만 다시 연결할 수 있습니다",
          409,
        );
        ensure(
          (await candidate.exists(purge.root))?.folder,
          "영구삭제 중인 저장 폴더가 없습니다. 기존 폴더 위치를 확인하세요",
          409,
        );
        await this.setSecret("drive", tokens);
        this.driveClient = undefined;
        return Response.redirect(this.env.APP_ORIGIN + "/?connected=1", 302);
      }
      await this.setSecret("drive", tokens);
      // A stable item ID finds renamed roots even on a fresh recovery server.
      const locator = await this.drive().exists(".codimate-storage.enc");
      if (locator) {
        const saved = await open<{ folderId: string }>(
          await (await this.drive().get(locator.id)).text(),
          this.env.ENCRYPTION_KEY,
        );
        const item = await this.drive().item(saved.folderId);
        ensure(
          item.folder && validStorageRoot(item.name),
          "저장 폴더를 확인하세요",
          409,
        );
        await this.setSecret("storage-root", item.name);
      }
      await this.settleStorageRename();
      await this.drive().folders(
        (await this.storageRoot()) + "/_codimate/accounts",
      );
      const savedAccounts = await this.drive().listCommits(
        "accounts",
        await this.storageRoot(),
      );
      // Connecting a recovery server must never overwrite the source accounts
      // or add its temporary bootstrap administrator to the source backup.
      for (const row of savedAccounts.length
        ? []
        : this.sql
            .exec<{ id: string }>(
              "SELECT id FROM secrets WHERE id LIKE ?",
              "user:%",
            )
            .toArray()) {
        const account = await this.secret<Account>(row.id);
        if (account)
          await this.drive().put(
            (await this.storageRoot()) +
              "/_codimate/accounts/" +
              account.id +
              ".enc",
            await seal(account, this.env.ENCRYPTION_KEY),
          );
      }
      for (const folder of ["commits", "media"])
        await this.drive().folders(
          (await this.storageRoot()) + "/_codimate/" + folder,
        );
      if (savedAccounts.length) {
        const localUsers = this.sql
          .exec<{ id: string }>(
            "SELECT id FROM secrets WHERE id LIKE ?",
            "user:%",
          )
          .toArray();
        const unknownAccount = localUsers.some(
          (u) => !savedAccounts.some((a) => a.name === u.id.slice(5) + ".enc"),
        );
        const missingHistory =
          !this.sql.exec("SELECT id FROM operations LIMIT 1").toArray()
            .length &&
          (await this.drive().listCommits("commits", await this.storageRoot()))
            .length > 0;
        if (unknownAccount || missingHistory)
          await this.setSecret("restore-required", true);
      }
      return Response.redirect(this.env.APP_ORIGIN + "/?connected=1", 302);
    }
    if (path.startsWith("/api/public/vip/") && req.method === "GET") {
      const share = await new VipShares(this.sql, this.env.ENCRYPTION_KEY).get(
        path.slice("/api/public/vip/".length),
      );
      const headers = {
        ...quoteShareHeaders,
        "Content-Type": "text/html; charset=utf-8",
      };
      const unavailable = () =>
        new Response(
          "이 VIP 조회 링크는 사용할 수 없습니다. 병원에 새 QR을 요청해주세요.",
          { status: 410, headers },
        );
      if (
        !share ||
        (await this.secret("restore-required")) ||
        this.sql.exec("SELECT id FROM restore_job LIMIT 1").toArray().length
      )
        return unavailable();
      const actor = await this.account(share.actorId);
      if (
        !actor?.active ||
        !allowed(actor, "money.read") ||
        !allowed(actor, "export")
      )
        return unavailable();
      const state = await this.state(false, [
        "patients",
        "vipAccounts",
        "pointEntries",
        "ledger",
        "policies",
      ]);
      const data = vipPortalData(state, share.patientId);
      // A revoke or reissue while the state was loading invalidates this response too.
      if (
        !data ||
        !(await new VipShares(this.sql, this.env.ENCRYPTION_KEY).get(
          share.token,
        ))
      )
        return unavailable();
      return new Response(vipPortalHTML(data), { headers });
    }
    if (path.startsWith("/api/public/quotes/") && req.method === "GET") {
      const parts = path.split("/");
      const token = parts[4],
        store = new QuoteShares(this.sql, this.env.ENCRYPTION_KEY);
      const share = await store.get(token);
      const unavailable = () =>
        new Response(
          "이 견적서 링크는 만료되었거나 사용할 수 없습니다. 병원에 새 링크를 요청해주세요.",
          {
            status: 410,
            headers: {
              ...quoteShareHeaders,
              "Content-Type": "text/plain; charset=utf-8",
            },
          },
        );
      if (
        !share ||
        share.expires <= Date.now() ||
        (await this.secret("restore-required"))
      )
        return unavailable();
      const entity = async <T>(section: string, id: string) => {
        const row = this.sql
          .exec<{ value: string }>(
            "SELECT value FROM entities WHERE section=? AND id=?",
            section,
            id,
          )
          .toArray()[0];
        return row ? open<T>(row.value, this.env.ENCRYPTION_KEY) : undefined;
      };
      const c = await entity<State["consultations"][number]>(
        "consultations",
        share.consultationId,
      );
      const consent = await entity<State["quoteConsents"][number]>(
        "quoteConsents",
        share.consentId,
      );
      const actor = await this.account(share.actorId);
      const patient =
        c && (await entity<State["patients"][number]>("patients", c.patientId));
      if (
        !c ||
        !patient ||
        patient.archived ||
        patient.mergedInto ||
        !actor ||
        !allowed(actor, "export") ||
        !allowed(actor, "money.read") ||
        !(await validQuoteConsent(c, consent))
      )
        return unavailable();
      if (parts.length === 5)
        return new Response(quoteShareHTML(token, share), {
          headers: {
            ...quoteShareHeaders,
            "Content-Type": "text/html; charset=utf-8",
          },
        });
      const n = Number(parts[5]);
      if (
        parts.length !== 6 ||
        !/^\d+$/.test(parts[5]) ||
        n < 0 ||
        n >= share.count
      )
        return unavailable();
      return new Response(await store.page(share.id, n), {
        headers: {
          ...quoteShareHeaders,
          "Content-Type": "image/jpeg",
          ...(url.searchParams.has("download")
            ? {
                "Content-Disposition": `attachment; filename="quote-${n + 1}.jpg"`,
              }
            : {}),
        },
      });
    }
    if (path === "/api/public/catalog" && req.method === "GET") {
      const token = await seal(
        {
          id: crypto.randomUUID(),
          expires: Date.now() + 3600_000,
          epoch: this.inquiryEpoch,
        },
        this.env.ENCRYPTION_KEY,
      );
      const state = await this.catalogState();
      return json({
        products: publicProducts(state),
        categories: publicCategories(state),
        patientConcerns,
        closedDates:
          (await this.secret<{ dates: string[] }>("booking-closures"))?.dates ||
          [],
        token,
      });
    }
    if (path === "/api/public/inquiries" && req.method === "POST") {
      ensure(
        !(await this.secret("restore-required")) &&
          !this.sql.exec("SELECT id FROM restore_job LIMIT 1").toArray().length,
        "접수 준비 중입니다. 잠시 후 다시 시도하세요",
        503,
      );
      await this.settleStorageRename();
      const text = await req.text();
      ensure(text.length < 64_000, "입력 내용이 너무 깁니다", 413);
      const input = inquiryInput.parse(JSON.parse(text));
      if (input.visitType)
        ensure(
          validRequestedSlot(
            input.requestedDate || "",
            input.requestedTime || "",
            Date.now(),
            (await this.secret<{ dates: string[] }>("booking-closures"))
              ?.dates || [],
          ),
          "휴진일 또는 선택할 수 없는 시간입니다. 다른 일정을 선택해주세요",
        );
      const ticket = await open<{
        id: string;
        expires: number;
        epoch?: string;
      }>(input.token, this.env.ENCRYPTION_KEY);
      ensure(
        ticket.expires > Date.now() && /^[\w-]{8,100}$/.test(ticket.id),
        "입력 시간이 만료되었습니다. 새로고침 후 다시 접수하세요",
        400,
      );
      const store = await this.inquiryStore(),
        digest = await sha(JSON.stringify({ ...input, token: undefined }));
      const previous =
        (await store.get(ticket.id)) ||
        (ticket.epoch !== this.inquiryEpoch
          ? await store.recover(ticket.id)
          : undefined);
      if (previous) {
        ensure(
          previous.digest === digest,
          "이미 접수한 내용입니다. 새 접수를 시작하세요",
          409,
        );
        return json({ ok: true, receipt: ticket.id });
      }
      const rateKey =
        "public-rate:" +
        (await sha(req.headers.get("CF-Connecting-IP") || "local"));
      const rate = await this.secret<{ count: number; expires: number }>(
        rateKey,
      );
      ensure(
        !rate || rate.expires < Date.now() || rate.count < 10,
        "접수가 많습니다. 잠시 후 다시 시도하세요",
        429,
      );
      await this.setSecret(rateKey, {
        count: rate && rate.expires > Date.now() ? rate.count + 1 : 1,
        expires:
          rate && rate.expires > Date.now()
            ? rate.expires
            : Date.now() + 600_000,
      });
      const publicState = await this.catalogState();
      const available = publicProducts(publicState);
      const categories = [
        ...publicCategories(publicState),
        ...patientConcerns.map((c) => ({ ...c, folderId: c.id })),
      ];
      const chosenCategories = input.concerns.map(
        (id) =>
          categories.find((c) => c.id === id) ||
          categories.find((c) => c.folderId === id),
      );
      ensure(
        chosenCategories.every(Boolean) &&
          input.answers.every((id) =>
            chosenCategories.some((c) => c?.questions.some((q) => q.id === id)),
          ),
        "선택한 고민을 확인하세요",
      );
      ensure(
        input.concerns.length || input.selections.length,
        "관심 고민 또는 시술을 선택하세요",
      );
      const keys = new Set<string>();
      const selections = input.selections.map((selection) => {
        const product = available.find(
            (p) =>
              p.id === selection.productId &&
              p.catalogVersion === selection.catalogVersion,
          ),
          option = product?.options.find((o) => o.id === selection.optionId);
        ensure(
          product && option,
          "단가표가 갱신되었습니다. 새로고침 후 관심 시술을 다시 선택하세요",
          409,
        );
        const key =
          selection.catalogVersion +
          ":" +
          selection.productId +
          ":" +
          selection.optionId;
        ensure(!keys.has(key), "중복된 시술 선택입니다");
        keys.add(key);
        return {
          ...selection,
          book: product.book,
          name: product.name,
          label: option.label,
        };
      });
      const now = new Date().toISOString();
      const backupAt = Date.now() + 5_000;
      const existingAlarm = await this.ctx.storage.getAlarm();
      if (!existingAlarm || existingAlarm > backupAt)
        await this.ctx.storage.setAlarm(backupAt);
      await store.save(
        {
          id: ticket.id,
          createdAt: now,
          expiresAt: new Date(
            Math.max(
              Date.now(),
              Date.parse((input.requestedDate || "") + "T00:00:00+09:00") || 0,
            ) +
              30 * 86400_000,
          ).toISOString(),
          status: "new",
          rev: 1,
          visitType: input.visitType,
          requestedDate: input.requestedDate,
          requestedTime: input.requestedTime,
          requests: input.requests,
          ...(input.requestedDate && input.requestedTime
            ? {
                schedule: {
                  date: input.requestedDate,
                  time: input.requestedTime,
                  coordinatorId: "",
                  confirmed: false,
                  updatedBy: "patient",
                  updatedAt: now,
                },
              }
            : {}),
          digest,
          person: input.person,
          selections,
          concerns: input.concerns,
          concernLabels: chosenCategories.map((c) => c!.name),
          answerLabels: input.answers.map(
            (id) =>
              chosenCategories
                .flatMap((c) => c!.questions)
                .find((q) => q.id === id)!.label,
          ),
          answers: input.answers,
          consent: {
            personal: true,
            sensitive: true,
            version: input.visitType ? "2026-10-06" : "2026-09-21",
            at: now,
          },
        },
        true,
      );
      return json({ ok: true, receipt: ticket.id });
    }
    const user = await this.user(req);
    if (path.startsWith("/api/restore")) {
      await this.requirePurgeComplete();
    }
    if (path === "/api/profile-photo" && req.method === "POST") {
      const b = z
        .object({ photo: z.string() })
        .strict()
        .parse(await body());
      ensure(
        validProfilePhoto(b.photo),
        "프로필 사진은 32KB 이하, 가로·세로 320px 이하의 JPEG여야 합니다.",
      );
      await this.saveAccount({ ...user, profilePhoto: b.photo || undefined });
      return json({ ok: true, photo: b.photo });
    }
    if (path === "/api/password" && req.method === "POST") {
      const b = await body();
      const key = "password-attempt:" + user.id;
      const attempts = await this.secret<{ count: number; until: number }>(key);
      ensure(
        !attempts || attempts.until < Date.now() || attempts.count < 5,
        "비밀번호 확인 시도가 많습니다. 5분 후 다시 시도하세요",
        429,
      );
      const verified =
        typeof b.currentPassword === "string" &&
        (await verifyPassword(b.currentPassword, user.passwordHash));
      await this.setSecret(key, {
        count: verified
          ? 0
          : (attempts && attempts.until > Date.now() ? attempts.count : 0) + 1,
        until: Date.now() + 300000,
      });
      ensure(verified, "현재 비밀번호를 확인하세요", 403);
      ensure(
        typeof b.password === "string" &&
          b.password.length >= 12 &&
          b.password.length <= 128,
        "새 비밀번호는 12~128자로 입력하세요",
      );
      ensure(
        b.password !== user.username && b.password !== b.currentPassword,
        "아이디 및 현재 비밀번호와 다른 새 비밀번호를 입력하세요",
      );
      const updated = {
        ...user,
        passwordHash: await hashPassword(b.password),
        mustChangePassword: false,
      };
      await this.saveAccount(updated);
      await this.revokeSessions(user.id);
      const token = crypto.randomUUID() + crypto.randomUUID();
      await this.setSecret("session:" + (await sha(token)), {
        id: user.id,
        expires: Date.now() + 30 * 24 * 3600000,
      });
      const { passwordHash, ...safeUser } = updated;
      const response = json({ ok: true, token, user: safeUser });
      response.headers.set(
        "Set-Cookie",
        `codimate=${token}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=2592000${this.env.APP_ORIGIN.startsWith("https") ? "; Secure" : ""}`,
      );
      return response;
    }
    if (path === "/api/state" && user.mustChangePassword)
      return json({
        state: emptyState(),
        user: { ...user, passwordHash: undefined },
        pending: 0,
        mode:
          this.env.REQUIRE_ONEDRIVE === "true"
            ? "onedrive"
            : "local-development",
      });
    if (path === "/api/guide-progress/accounts") {
      ensure(
        isAdministrator(user),
        "관리자만 학습 현황을 열람할 수 있습니다",
        403,
      );
      ensure(req.method === "GET", "지원하지 않는 요청입니다", 405);
      const accounts = [];
      // Only account records and small learning metadata; never patient records or practice checkpoints.
      for (const row of this.sql
        .exec<{ id: string }>(
          "SELECT id FROM secrets WHERE id LIKE ?",
          "user:%",
        )
        .toArray()) {
        const account = await this.secret<Account>(row.id);
        if (!account) continue;
        const progress = await this.secret<GuideProgress>(
          "guide-progress:" + account.id,
        );
        accounts.push(
          guideAccountReport(
            normalizeUser(account),
            progress || { lessons: {} },
          ),
        );
      }
      accounts.sort(
        (a, b) =>
          Number(b.active) - Number(a.active) ||
          a.name.localeCompare(b.name, "ko"),
      );
      return json({ accounts });
    }
    if (path === "/api/guide-progress")
      return json(
        await guideLearning(req, user.id, {
          get: <T>(key: string) => this.secret<T>(key),
          put: (key, value) => this.setSecret(key, value),
          remove: (key) => {
            this.sql.exec("DELETE FROM secrets WHERE id=?", key);
          },
        }),
      );
    await this.settleStorageRename();
    const admin = () =>
      ensure(isAdministrator(user), "관리자만 가능합니다", 403);
    const executive = () =>
      ensure(canUseExecutiveFeatures(user), "관리자·임원만 가능합니다", 403);
    if (
      path === "/api/intake/analytics-status" ||
      path === "/api/intake/analytics-sync"
    ) {
      ensure(allowed(user, "stats.read"), "통계 열람 권한이 필요합니다", 403);
      const settings = await this.secret<IntakeSettings>("intake-settings"),
        directory = this.patientDirectory();
      if (req.method === "GET")
        return json({ configured: !!settings, ...directory.intakeStatus() });
      ensure(
        req.method === "POST" && path.endsWith("analytics-sync"),
        "지원하지 않는 요청입니다",
        405,
      );
      ensure(settings, "관리자가 초진설문지 연동을 먼저 설정해 주세요", 409);
      await this.serializeDirectory(() => directory.ready());
      const current = await this.drive().exists(
        `${settings.folder}/data/records.json`,
      );
      ensure(current?.eTag, "초진설문지 동기화 정보를 확인할 수 없습니다", 503);
      let status = directory.intakeStatus();
      if (status.tag !== current.eTag) {
        directory.resetIntakeCursor();
        status = directory.intakeStatus();
      }
      if (status.done && status.tag === current.eTag)
        return json({ configured: true, ...status });
      if (status.tag && status.cursor >= status.total)
        return json({
          configured: true,
          ...(await this.serializeDirectory(() =>
            directory.cleanIntake(status.tag),
          )),
        });
      try {
        const batch = await intakeMarketingBatch(
          this.drive(),
          settings,
          this.intakeIndex,
          status.cursor,
          current.eTag,
          (id, fingerprint, tag) => directory.knownIntake(id, fingerprint, tag),
        );
        return json({
          configured: true,
          ...(await this.serializeDirectory(() =>
            directory.applyIntake(batch),
          )),
        });
      } catch (e) {
        if (e instanceof DomainError && e.status === 409)
          directory.resetIntakeCursor();
        throw e;
      }
    }
    if (path.startsWith("/api/intake/"))
      return json(
        await handleIntake(req, {
          user,
          drive: this.drive(),
          index: this.intakeIndex,
          getSettings: () => this.secret("intake-settings"),
          saveSettings: (value) => this.setSecret("intake-settings", value),
          patients: (fields, originalId) =>
            this.serializeDirectory(() =>
              this.patientDirectory().candidates(fields, originalId),
            ),
          audit: (action, target) => this.auditAccess(user.id, action, target),
        }),
      );
    if (
      [
        "/api/commands",
        "/api/quote-shares",
        "/api/vip-shares",
        "/api/users",
        "/api/media",
        "/api/admin-handover",
        "/api/sync",
        "/api/update",
        "/api/storage",
      ].includes(path) &&
      req.method === "POST"
    )
      ensure(
        !(await this.secret("restore-required")),
        "기존 OneDrive 자료가 있습니다. 원본에서 재구축한 뒤 변경하세요.",
        409,
      );
    if (path === "/api/restore-jobs") {
      executive();
      const store = new RestoreJobs(
        this.ctx.storage,
        this.drive(),
        this.env.ENCRYPTION_KEY,
        await this.storageRoot(),
      );
      if (req.method === "GET") return json({ job: await store.status() });
      const b = await body();
      if (b.action === "start") {
        await (await this.inquiryStore()).flush();
        return json({ job: await store.start(user.id) });
      }
      ensure(typeof b.id === "string", "복구 작업 ID가 필요합니다");
      if (b.action === "step") return json({ job: await store.step(b.id) });
      if (b.action === "cancel") {
        await store.cancel(b.id);
        return json({ ok: true, job: null });
      }
      if (b.action === "commit") {
        const result = await store.commit(b.id);
        this.patientDirectory().reset();
        this.sql.exec("DELETE FROM secrets WHERE id=?", "retention-last-check");
        this.sql.exec("DELETE FROM server_retention");
        await this.runRetention();
        await this.ctx.storage.setAlarm?.(Date.now() + 1000);
        const response = json(result);
        response.headers.set(
          "Set-Cookie",
          "codimate=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0",
        );
        return response;
      }
      throw new DomainError("복구 작업을 확인하세요");
    }
    if (
      req.method !== "GET" &&
      !["/api/logout", "/api/access"].includes(path) &&
      this.sql.exec("SELECT id FROM restore_job LIMIT 1").toArray().length
    )
      throw new DomainError(
        "원본 복구 확인 중입니다. 복구를 완료하거나 취소한 뒤 변경하세요",
        409,
      );
    if (path === "/api/vip-shares") {
      ensure(
        allowed(user, "money.read") && allowed(user, "export"),
        "금액 열람·내보내기 권한이 필요합니다",
        403,
      );
      const input =
        req.method === "GET"
          ? { patientId: url.searchParams.get("patientId"), action: "list" }
          : await body();
      ensure(
        typeof input.patientId === "string" && input.patientId.length > 0,
        "환자를 선택하세요",
      );
      const state = await this.state(false, ["patients", "vipAccounts"]);
      const patient = state.patients.find((p) => p.id === input.patientId);
      ensure(
        patient &&
          !patient.archived &&
          !patient.mergedInto &&
          state.vipAccounts.some(
            (a) => a.patientId === patient.id && !a.mergedInto,
          ),
        "VIP 환자만 조회 QR을 발급할 수 있습니다",
        409,
      );
      const store = new VipShares(this.sql, this.env.ENCRYPTION_KEY);
      const present = (s: Awaited<ReturnType<VipShares["forPatient"]>>) =>
        s
          ? {
              id: s.id,
              url: this.env.APP_ORIGIN + "/api/public/vip/" + s.token,
              createdAt: s.createdAt,
            }
          : null;
      if (req.method === "GET")
        return json({ share: present(await store.forPatient(patient.id)) });
      ensure(req.method === "POST", "지원하지 않는 요청입니다", 405);
      if (input.action === "revoke") {
        store.remove(patient.id);
        await this.auditAccess(user.id, "vip.share.revoke", patient.id);
        return json({ share: null });
      }
      ensure(
        input.action === "create" || input.action === "regenerate",
        "QR 작업을 확인하세요",
      );
      const existing = await store.forPatient(patient.id);
      const issuer = existing && (await this.account(existing.actorId));
      if (
        existing &&
        input.action === "create" &&
        issuer?.active &&
        allowed(issuer, "money.read") &&
        allowed(issuer, "export")
      )
        return json({ share: present(existing) });
      const share = await store.create(patient.id, user.id);
      await this.auditAccess(user.id, "vip.share." + input.action, patient.id);
      return json({ share: present(share) });
    }
    if (path === "/api/quote-shares") {
      ensure(
        allowed(user, "export") && allowed(user, "money.read"),
        "견적서 내보내기 권한이 없습니다",
        403,
      );
      const store = new QuoteShares(this.sql, this.env.ENCRYPTION_KEY);
      store.purge();
      if (req.method === "GET")
        return json({
          shares: await store.list(
            url.searchParams.get("consultationId") || "",
          ),
        });
      if (req.method === "POST") {
        await this.flush();
        const text = await req.text();
        ensure(
          text.length <= 24_000_000,
          "견적서 파일이 너무 큽니다. 다운로드를 이용해주세요",
          413,
        );
        const b = JSON.parse(text);
        if (b.revokeId) {
          ensure(typeof b.consultationId === "string", "상담을 선택하세요");
          const list = await store.list(b.consultationId);
          ensure(
            list.some((x) => x.id === b.revokeId),
            "링크를 찾을 수 없습니다",
            404,
          );
          store.remove(b.revokeId);
          return json({ ok: true });
        }
        const input = quoteShareInput.parse(b),
          state = await this.state(false, [
            "patients",
            "consultations",
            "quoteConsents",
          ]);
        const c = state.consultations.find(
          (x) => x.id === input.consultationId,
        );
        const consent = state.quoteConsents.find(
          (x) => x.id === input.consentId,
        );
        ensure(
          c && (await validQuoteConsent(c, consent)),
          "현재 견적의 동의·서명이 필요합니다",
          409,
        );
        const patient = state.patients.find((x) => x.id === c.patientId);
        ensure(
          patient && !patient.archived && !patient.mergedInto,
          "사용할 수 없는 환자 자료입니다",
          409,
        );
        ensure(
          (await store.list(c.id)).length < 10,
          "사용 중인 링크를 만료시킨 뒤 다시 발급해주세요",
        );
        const result = await store.create(input, user.id);
        if (!(await this.ctx.storage.getAlarm()))
          await this.ctx.storage.setAlarm(Date.now() + 3600_000);
        return json({
          id: result.id,
          url: this.env.APP_ORIGIN + "/api/public/quotes/" + result.token,
          expires: result.expires,
          count: result.count,
        });
      }
    }
    if (path === "/api/catalog/event-source" && req.method === "GET") {
      ensure(
        allowed(user, "catalog.edit"),
        "단가표 관리 권한이 필요합니다",
        403,
      );
      return json(await fetchEventSource(url.searchParams));
    }
    if (path === "/api/inquiries" && req.method === "GET") {
      ensure(allowed(user, "patient.edit"), "환자정보 권한이 필요합니다", 403);
      const patientState = await this.state(false, ["patients"]);
      const patients = patientState.patients;
      const appointments = [];
      for await (const row of this.entityRows("consultations")) {
        const c = await open<import("../src/core/model").Consultation>(
          row.value,
          this.env.ENCRYPTION_KEY,
        );
        if (c.intakeSource)
          await this.includePatients(patientState, [c.patientId]);
        const patient = patients.find((p) => p.id === c.patientId);
        if (
          !c.intakeSource ||
          c.intakeSource.calendarHidden ||
          !patient ||
          patient.archived ||
          patient.mergedInto
        )
          continue;
        appointments.push({
          id: c.id,
          patientId: c.patientId,
          name: patient.name,
          rev: c.rev,
          phone: patient.phone,
          receivedAt: c.intakeSource.receivedAt,
          canReassign: isAdministrator(user) || c.ownerId === user.id,
          date: c.appointment?.slice(0, 10) || "",
          time: c.appointment?.slice(11, 16) || "",
          coordinatorId: c.ownerId,
          completed: c.status !== "H",
          confirmed: c.attendance === "예약" || c.attendance === "방문",
          cancelled: c.cancelled,
        });
      }
      return json({
        closures: (await this.secret("booking-closures")) || {
          rev: 0,
          dates: [],
        },
        inquiries: await (await this.inquiryStore()).list(),
        appointments,
      });
    }
    if (path === "/api/inquiries/manage" && req.method === "POST") {
      ensure(allowed(user, "patient.edit"), "환자정보 권한이 필요합니다", 403);
      ensure(
        !(await this.secret("restore-required")),
        "복구를 마친 뒤 변경하세요",
        409,
      );
      const b = z
        .object({
          id: z.string().min(1).max(100),
          consultationId: z.string().min(1).max(120).optional(),
          rev: z.number().int().min(0),
          action: z.enum(["assign", "delete"]),
          ownerId: z.string().max(100).optional(),
        })
        .parse(await body());
      const store = await this.inquiryStore();
      if (b.consultationId) {
        await this.flush();
        const row = this.sql
          .exec<{ value: string }>(
            "SELECT value FROM entities WHERE section='consultations' AND id=?",
            b.consultationId,
          )
          .toArray()[0];
        ensure(row, "상담 기록을 찾을 수 없습니다", 404);
        const c = await open<State["consultations"][number]>(
          row.value,
          this.env.ENCRYPTION_KEY,
        );
        ensure(
          c.intakeSource,
          "상담요청에서 연결된 상담만 관리할 수 있습니다",
          400,
        );
        if (b.action === "delete" && c.intakeSource.calendarHidden) {
          await store.remove(c.intakeSource.receiptId);
          return json({ ok: true });
        }
        ensure(
          c.rev === b.rev,
          "상담이 변경되었습니다. 목록을 새로고침해주세요",
          409,
        );
        const before = await this.state(false, ["users"]);
        before.consultations = [c];
        let after: State;
        if (b.action === "assign") {
          after = await applyCommand(before, user, {
            id: crypto.randomUUID(),
            type: "consultation.owner",
            entityId: c.id,
            baseRev: c.rev,
            payload: {
              ownerId: b.ownerId,
              reason: "상담요청 목록에서 상담자 변경",
            },
          });
        } else {
          after = structuredClone(before);
          const next = after.consultations[0];
          next.intakeSource!.calendarHidden = true;
          next.rev++;
          next.updatedAt = new Date().toISOString();
        }
        await this.persistChanges(
          crypto.randomUUID(),
          user.id,
          await sha(JSON.stringify(b)),
          diffStateChanges(before, after),
        );
        if (b.action === "delete") await store.remove(c.intakeSource.receiptId);
      } else {
        const record = await store.get(b.id);
        if (!record && b.action === "delete") return json({ ok: true });
        ensure(
          record && record.status !== "converted",
          "상담으로 연결되었거나 삭제된 요청입니다. 목록을 새로고침해주세요",
          409,
        );
        ensure(
          (record.rev || 0) === b.rev,
          "요청이 변경되었습니다. 목록을 새로고침해주세요",
          409,
        );
        if (b.action === "delete") await store.remove(record.id);
        else {
          const owner = (await this.state(false, ["users"])).users.find(
            (u) => u.id === b.ownerId && u.active,
          );
          ensure(owner, "활성 직원 계정을 선택하세요");
          await store.save({
            ...record,
            rev: (record.rev || 0) + 1,
            schedule: {
              date: record.schedule?.date || record.requestedDate || "",
              time: record.schedule?.time || record.requestedTime || "",
              confirmed: record.schedule?.confirmed || false,
              coordinatorId: owner.id,
              updatedBy: user.id,
              updatedAt: new Date().toISOString(),
            },
          });
        }
      }
      await this.auditAccess(
        user.id,
        "inquiry." + b.action,
        b.consultationId || b.id,
      );
      return json({ ok: true });
    }
    if (path === "/api/inquiries/closures" && req.method === "POST") {
      ensure(allowed(user, "patient.edit"), "환자정보 권한이 필요합니다", 403);
      const b = await body();
      ensure(
        typeof b.date === "string" &&
          validDay(b.date) &&
          ["add", "remove"].includes(b.action),
        "휴진 날짜를 확인하세요",
      );
      const current = (await this.secret<{ rev: number; dates: string[] }>(
        "booking-closures",
      )) || { rev: 0, dates: [] };
      ensure(
        b.rev === current.rev,
        "휴진일이 변경되었습니다. 새로고침 후 다시 저장하세요",
        409,
      );
      const dates =
        b.action === "add"
          ? [...new Set([...current.dates, b.date])].sort()
          : current.dates.filter((d) => d !== b.date);
      ensure(dates.length <= 366, "휴진일은 최대 366일까지 등록할 수 있습니다");
      const closures = { rev: current.rev + 1, dates };
      await this.setSecret("booking-closures", closures);
      await this.auditAccess(user.id, "inquiry.closure." + b.action, b.date);
      return json({ closures });
    }
    if (path === "/api/inquiries/schedule" && req.method === "POST") {
      ensure(allowed(user, "patient.edit"), "환자정보 권한이 필요합니다", 403);
      ensure(
        !(await this.secret("restore-required")),
        "복구를 마친 뒤 일정을 변경하세요",
        409,
      );
      const b = await body();
      ensure(typeof b.id === "string", "접수 ID를 확인하세요");
      const store = await this.inquiryStore(),
        record = await store.get(b.id);
      ensure(
        record && Date.parse(record.expiresAt) > Date.now(),
        "접수가 없거나 만료되었습니다",
        404,
      );
      ensure(
        record.status !== "converted",
        "이미 상담으로 연결되었습니다. 해당 상담에서 변경하세요",
        409,
      );
      ensure(
        b.rev === (record.rev || 0),
        "다른 직원이 변경했습니다. 새로고침 후 다시 확인하세요",
        409,
      );
      ensure(
        ["save", "confirm", "cancel", "reopen"].includes(b.action),
        "일정 작업을 확인하세요",
      );
      if (b.action !== "cancel") {
        ensure(
          typeof b.date === "string" &&
            typeof b.time === "string" &&
            validRequestedSlot(
              b.date,
              b.time,
              Date.now(),
              (await this.secret<{ dates: string[] }>("booking-closures"))
                ?.dates || [],
            ),
          "상담 가능한 날짜와 시간을 선택하세요",
        );
        const owner = (await this.state(false, ["users"])).users.find(
          (u) => u.id === b.coordinatorId && u.active,
        );
        ensure(!b.coordinatorId || owner, "활성 상담자를 선택하세요");
        ensure(
          b.action !== "confirm" || owner,
          "일정 확정 전 상담자를 배정하세요",
        );
      }
      const next = {
        ...record,
        rev: (record.rev || 0) + 1,
        status:
          b.action === "cancel" ? ("cancelled" as const) : ("new" as const),
        ...(b.action !== "cancel"
          ? {
              schedule: {
                date: b.date,
                time: b.time,
                coordinatorId: b.coordinatorId || "",
                confirmed: b.action === "confirm",
                updatedBy: user.id,
                updatedAt: new Date().toISOString(),
              },
              expiresAt: new Date(
                Math.max(Date.now(), Date.parse(b.date + "T00:00:00+09:00")) +
                  30 * 86400000,
              ).toISOString(),
            }
          : {}),
      };
      await store.save(next);
      await this.auditAccess(
        user.id,
        "inquiry.schedule." + b.action,
        record.id,
      );
      return json({ inquiry: next });
    }
    if (path === "/api/inquiries/convert" && req.method === "POST") {
      ensure(allowed(user, "patient.edit"), "환자정보 권한이 필요합니다", 403);
      ensure(
        !(await this.secret("restore-required")),
        "원본에서 재구축한 뒤 접수를 연결하세요",
        409,
      );
      const b = await body();
      ensure(typeof b.id === "string", "접수 ID를 확인하세요");
      await this.flush();
      const existing = this.sql
        .exec<{ value: string }>(
          "SELECT value FROM entities WHERE section='consultations' AND id=?",
          "inquiry-" + b.id,
        )
        .toArray()[0];
      const already = existing
        ? await open<State["consultations"][number]>(
            existing.value,
            this.env.ENCRYPTION_KEY,
          )
        : undefined;
      if (already) {
        await (
          await this.inquiryStore()
        ).complete(b.id, already.patientId, already.id);
        return json({
          ok: true,
          patientId: already.patientId,
          consultationId: already.id,
        });
      }
      const store = await this.inquiryStore(),
        inquiry = await store.get(b.id);
      ensure(
        inquiry && Date.parse(inquiry.expiresAt) > Date.now(),
        "접수가 없거나 보관 기간이 만료되었습니다",
        404,
      );
      ensure(
        inquiry.status !== "cancelled",
        "취소된 요청은 다시 접수한 뒤 상담을 시작하세요",
        409,
      );
      const before = await this.state(
        false,
        (Object.keys(emptyState()) as (keyof State)[]).filter(
          (section) =>
            !["catalogs", "catalogRevisions", "events"].includes(section),
        ),
      );
      before.catalogs = (await this.catalogState()).catalogs;
      if (b.patientId) await this.includePatients(before, [b.patientId]);
      const consultationId = "inquiry-" + inquiry.id;
      let consultation = before.consultations.find(
        (c) => c.id === consultationId,
      );
      if (!consultation) {
        let after = before;
        const patientId = b.patientId || "inquiry-" + inquiry.id;
        if (!b.patientId)
          after = await applyCommand(after, user, {
            id: inquiry.id + "-patient",
            type: "patient.create",
            entityId: patientId,
            payload: b.person,
          });
        after = await applyCommand(after, user, {
          id: inquiry.id + "-consult",
          type: "consultation.create",
          entityId: consultationId,
          payload: { patientId, category: b.category },
        });
        const current = after.consultations.find(
          (c) => c.id === consultationId,
        )!;
        const lines = inquiry.selections.flatMap((selection) => {
          const catalog = latestCatalogs(after).find(
              (c) => catalogBook(c) === selection.book,
            ),
            product = catalog?.products.find(
              (p) =>
                p.id === selection.productId &&
                p.active &&
                (!p.webEvent || eventAvailability(p.webEvent) === "current"),
            ),
            option = product?.options.find(
              (o) =>
                o.id === selection.optionId &&
                !o.review &&
                o.price !== null &&
                o.tax !== "unknown",
            );
          return product && option && catalog
            ? [
                {
                  id: crypto.randomUUID(),
                  productId: product.id,
                  optionId: option.id,
                  catalogVersion: catalog.version,
                  book: catalogBook(catalog),
                  quantity: 1,
                  discount: { kind: "amount", value: 0 },
                },
              ]
            : [];
        });
        const labels =
          inquiry.concernLabels ||
          inquiry.concerns.map(
            (id) => concerns.find((c) => c.id === id)?.name || id,
          );
        const answers =
          inquiry.answerLabels ||
          inquiry.answers.map(
            (id) =>
              concerns.flatMap((c) => [...c.questions]).find((q) => q.id === id)
                ?.label || id,
          );
        const memo = [
          "맞춤 시술 찾기 접수",
          inquiry.visitType === "first"
            ? "처음 방문"
            : inquiry.visitType === "returning"
              ? "재방문"
              : "",
          inquiry.requests ? "환자 요청사항: " + inquiry.requests : "",
          ...labels,
          ...answers,
          ...inquiry.selections.map(
            (x) => `${x.book} · ${x.name} / ${x.label}`,
          ),
          "검토되지 않은 옵션은 장바구니에 추가하지 않았습니다. 상담 후 확인하세요.",
        ].join("\n");
        after = await applyCommand(after, user, {
          id: inquiry.id + "-save",
          type: "consultation.save",
          entityId: consultationId,
          baseRev: current.rev,
          payload: {
            lines,
            discount: { kind: "amount", value: 0 },
            vat: "separate",
            memo,
            photos: [],
            catalogVersions: current.catalogVersions,
            catalogVersion: current.catalogVersion,
          },
        });
        if (
          inquiry.schedule?.coordinatorId &&
          inquiry.schedule.coordinatorId !== user.id
        ) {
          after = await applyCommand(after, user, {
            id: inquiry.id + "-owner",
            type: "consultation.owner",
            entityId: consultationId,
            baseRev: after.consultations.find((c) => c.id === consultationId)!
              .rev,
            payload: {
              ownerId: inquiry.schedule.coordinatorId,
              reason: "맞춤 시술 찾기 일정 배정",
            },
          });
        }
        const booked = after.consultations.find(
          (c) => c.id === consultationId,
        )!;
        if (inquiry.schedule) {
          booked.appointment =
            inquiry.schedule.date + "T" + inquiry.schedule.time;
          booked.attendance = inquiry.schedule.confirmed ? "예약" : "미정";
        }
        after.consultations.find((c) => c.id === consultationId)!.intakeSource =
          {
            receiptId: inquiry.id,
            receivedAt: inquiry.createdAt,
            consentVersion: inquiry.consent.version,
            personalConsent: inquiry.consent.personal,
            sensitiveConsent: inquiry.consent.sensitive,
          };
        const changes: Change[] = [];
        for (const section of Object.keys(before) as (keyof State)[]) {
          if (section === "users") continue;
          for (const value of after[section])
            if (
              JSON.stringify(before[section].find((x) => x.id === value.id)) !==
              JSON.stringify(value)
            )
              changes.push({ section, id: value.id, value });
        }
        await this.persistChanges(
          inquiry.id + "-convert",
          user.id,
          await sha(JSON.stringify(b)),
          changes,
        );
        consultation = after.consultations.find(
          (c) => c.id === consultationId,
        )!;
      }
      await store.complete(inquiry.id, consultation.patientId, consultation.id);
      return json({
        ok: true,
        patientId: consultation.patientId,
        consultationId: consultation.id,
      });
    }
    if (path === "/api/storage" && req.method === "GET") {
      admin();
      const rootFolder = await this.storageRoot();
      const name = url.searchParams.get("name") || rootFolder;
      ensure(validStorageRoot(name), "폴더 이름을 확인하세요");
      const item =
        this.env.REQUIRE_ONEDRIVE === "true"
          ? await this.drive().exists(name)
          : undefined;
      return json({
        rootFolder,
        name,
        item: item
          ? {
              id: item.id,
              name: item.name,
              size: item.size,
              folder: item.folder,
            }
          : null,
      });
    }
    if (path === "/api/storage" && req.method === "POST") {
      admin();
      await this.requirePurgeComplete();
      const b = await body();
      ensure(
        validStorageRoot(b.rootFolder),
        "폴더 이름은 80자 이내로 입력하고 경로 구분자·특수문자·끝의 마침표를 제외하세요",
      );
      const current = await this.storageRoot();
      ensure(
        b.baseRoot === current,
        "다른 기기에서 저장 폴더를 변경했습니다. 새로고침 후 다시 시도하세요",
        409,
      );
      if (b.rootFolder === current)
        return json({ ok: true, rootFolder: current });
      if (this.env.REQUIRE_ONEDRIVE === "true") {
        const source = await this.drive().exists(current);
        const target = await this.drive().exists(b.rootFolder);
        if (!source && target?.folder) {
          ensure(
            this.sql.exec("SELECT id FROM operations WHERE done=0").toArray()
              .length === 0,
            "대기 작업이 있습니다. OneDrive 폴더를 원래 이름으로 복원하고 저장 재시도 후 변경하세요",
            409,
          );
          await this.verifyMovedStorage(b.rootFolder, target.id, user);
          await this.drive().put(
            ".codimate-storage.enc",
            await seal({ folderId: target.id }, this.env.ENCRYPTION_KEY),
          );
          await this.setSecret("storage-root", b.rootFolder);
          return json({
            ok: true,
            rootFolder: b.rootFolder,
            reconnected: true,
          });
        }
        ensure(
          source?.folder,
          "현재 저장 폴더가 없습니다. OneDrive 연결과 폴더를 확인하세요",
          409,
        );
        ensure(
          !target || target.id === source.id,
          "같은 이름의 파일이나 폴더가 이미 있습니다. 다른 이름을 입력하세요",
          409,
        );
        await this.flush();
        // Write the stable locator BEFORE renaming, so recovery works even if
        // the process stops after Graph accepts PATCH but before local commit.
        await this.drive().put(
          ".codimate-storage.enc",
          await seal({ folderId: source.id }, this.env.ENCRYPTION_KEY),
        );
        await this.setSecret("storage-rename", { folderId: source.id });
        await this.drive().renameFolder(source.id, b.rootFolder);
        await this.settleStorageRename();
      } else {
        await this.flush();
        await this.setSecret("storage-root", b.rootFolder);
      }
      return json({ ok: true, rootFolder: await this.storageRoot() });
    }
    if (path === "/api/backup" && req.method === "POST") {
      executive();
      await this.requirePurgeComplete();
      const snapshot = {
        version: 1,
        createdAt: new Date().toISOString(),
        entities: this.sql.exec("SELECT * FROM entities").toArray(),
        operations: this.sql
          .exec("SELECT * FROM operations WHERE done=1")
          .toArray(),
        accounts: this.sql
          .exec("SELECT * FROM secrets WHERE id LIKE ?", "user:%")
          .toArray(),
        media: this.sql.exec("SELECT * FROM media").toArray(),
        storageRoot: await this.storageRoot(),
      };
      return json({
        encrypted: await seal(snapshot, this.env.ENCRYPTION_KEY),
        note: "사진·PDF 원본은 OneDrive에서 별도로 백업해야 합니다.",
      });
    }
    if (path === "/api/update" && req.method === "GET")
      return json(latestRelease(await this.secret("release"), bundledRelease));
    if (path === "/api/update" && req.method === "POST") {
      admin();
      const b = await body();
      ensure(!!parseRelease(b), "버전·APK 주소·SHA-256을 확인하세요");
      const release = {
        versionCode: b.versionCode,
        version: b.version,
        notes: b.notes,
        url: b.url,
        sha256: b.sha256,
        publishedAt: new Date().toISOString(),
        actorId: user.id,
      };
      if (this.env.REQUIRE_ONEDRIVE === "true")
        await this.drive().put(
          (await this.storageRoot()) + "/_codimate/update.json",
          JSON.stringify(release),
          "application/json",
        );
      await this.setSecret("release", release);
      return json({ ok: true });
    }
    if (path === "/api/logout") {
      const token =
        req.headers.get("Authorization")?.replace(/^Bearer /, "") ||
        req.headers.get("Cookie")?.match(/codimate=([^;]+)/)?.[1];
      if (token)
        this.sql.exec(
          "DELETE FROM secrets WHERE id=?",
          "session:" + (await sha(token)),
        );
      const r = json({ ok: true });
      r.headers.set(
        "Set-Cookie",
        "codimate=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0",
      );
      return r;
    }
    if (path === "/api/quote-reasons" && req.method === "GET") {
      ensure(allowed(user, "money.read"), "금액 열람 권한이 필요합니다", 403);
      const consultations: State["consultations"] = [];
      for (const row of this.sql
        .exec<{ value: string }>(
          "SELECT value FROM entities WHERE section=?",
          "consultations",
        )
        .toArray())
        consultations.push(await open(row.value, this.env.ENCRYPTION_KEY));
      return json({ reasons: topQuoteReasons(consultations) });
    }
    if (path === "/api/opinions") {
      // Poll only opinions, including during consultation editing. Avoid loading
      // the full catalogue/history state for notification checks.
      const opinions = [];
      for (const row of this.sql
        .exec<{ value: string }>(
          "SELECT value FROM entities WHERE section=?",
          "opinions",
        )
        .toArray())
        opinions.push(await open(row.value, this.env.ENCRYPTION_KEY));
      return json({ opinions });
    }
    if (path === "/api/access" && req.method === "POST") {
      const b = await body();
      ensure(
        ["patient.view", "consultation.view"].includes(b.action) &&
          typeof b.targetId === "string" &&
          b.targetId.length <= 100,
        "조회 기록 형식이 다릅니다",
      );
      const section =
        b.action === "patient.view" ? "patients" : "consultations";
      ensure(
        this.sql
          .exec(
            "SELECT id FROM entities WHERE section=? AND id=?",
            section,
            b.targetId,
          )
          .toArray().length,
        "자료가 없습니다",
        404,
      );
      await this.auditAccess(user.id, b.action, b.targetId);
      return json({ ok: true });
    }
    if (path === "/api/consultation-audit" && req.method === "GET") {
      admin();
      const cursor = Number(
        url.searchParams.get("before") || Number.MAX_SAFE_INTEGER,
      );
      ensure(
        Number.isSafeInteger(cursor) && cursor > 0,
        "목록 위치를 확인하세요",
      );
      const from = url.searchParams.get("from") || "0000",
        to = url.searchParams.get("to") || "9999";
      ensure(
        (from === "0000" || validDay(from)) && (to === "9999" || validDay(to)),
        "조회 날짜를 확인하세요",
      );
      const rows = this.sql
        .exec<{ rowid: number; value: string }>(
          "SELECT a.rowid,e.value FROM consultation_audit a JOIN entities e ON e.section='events' AND e.id=a.id WHERE a.rowid<? AND a.at>=? AND a.at<=? ORDER BY a.rowid DESC LIMIT 51",
          cursor,
          from === "0000"
            ? from
            : new Date(from + "T00:00:00+09:00").toISOString(),
          to === "9999"
            ? to
            : new Date(to + "T23:59:59.999+09:00").toISOString(),
        )
        .toArray();
      const entries = [];
      for (const row of rows.slice(0, 50)) {
        const e = await open<State["events"][number]>(
          row.value,
          this.env.ENCRYPTION_KEY,
        );
        if (auditDeadline(e.createdAt) <= Date.now()) continue;
        if (!allowed(user, "money.read") && e.consultationChange)
          e.consultationChange.fields = e.consultationChange.fields.filter(
            (f) => !f.field.startsWith("quote"),
          );
        entries.push(e);
      }
      return json({
        entries,
        next: rows.length > 50 ? String(rows[49].rowid) : null,
      });
    }
    if (path === "/api/calendar/closures" && req.method === "GET") {
      ensure(allowed(user, "stats.read"), "통계 열람 권한이 필요합니다", 403);
      return json(
        (await this.secret("booking-closures")) || { rev: 0, dates: [] },
      );
    }
    if (path === "/api/access-log") {
      admin();
      let beforeAt = "9999",
        beforeId = "~";
      const cursor = url.searchParams.get("before");
      if (cursor) {
        try {
          const pair = JSON.parse(cursor);
          ensure(
            Array.isArray(pair) &&
              pair.length === 2 &&
              pair.every((x) => typeof x === "string"),
            "목록 위치를 확인하세요",
          );
          [beforeAt, beforeId] = pair;
        } catch {
          throw new DomainError("목록 위치를 확인하세요");
        }
      }
      const rows = this.sql
        .exec<{ id: string; at: string; value: string; backedUp: number }>(
          "SELECT id,at,value,backedUp FROM access_log WHERE at<? OR (at=? AND id<?) ORDER BY at DESC,id DESC LIMIT 51",
          beforeAt,
          beforeAt,
          beforeId,
        )
        .toArray();
      const entries = [];
      for (const row of rows.slice(0, 50))
        entries.push({
          ...(await open<object>(row.value, this.env.ENCRYPTION_KEY)),
          backedUp: !!row.backedUp,
        });
      return json({
        entries,
        next:
          rows.length > 50 ? JSON.stringify([rows[49].at, rows[49].id]) : null,
      });
    }
    if (path === "/api/admin-handover" && req.method === "POST") {
      admin();
      const b = await body();
      ensure(
        typeof b.targetId === "string" &&
          b.targetId !== user.id &&
          typeof b.reason === "string" &&
          b.reason.trim().length >= 2 &&
          b.reason.length <= 1000,
        "인계받을 직원과 사유를 확인하세요",
      );
      const attempts = await this.secret<{ count: number; until: number }>(
        "handover-attempt:" + user.id,
      );
      ensure(
        !attempts || attempts.until < Date.now() || attempts.count < 5,
        "비밀번호 확인 시도가 많습니다. 5분 후 다시 시도하세요",
        429,
      );
      const account = await this.account(user.id);
      const verified =
        typeof b.password === "string" &&
        (await verifyPassword(b.password, account!.passwordHash));
      await this.setSecret("handover-attempt:" + user.id, {
        count: verified ? 0 : (attempts?.count || 0) + 1,
        until: Date.now() + 300000,
      });
      ensure(verified, "현재 관리자 비밀번호가 다릅니다", 403);
      const target = await this.account(b.targetId);
      ensure(target?.active, "활성 직원 계정을 선택하세요");
      const next = {
        ...target,
        permissionLevel: "admin" as const,
        legacyPermissionDefaults: false,
        permissions: {},
      };
      const outgoing =
        b.keepAdministrator === false
          ? {
              ...account!,
              permissionLevel: "executive" as const,
              legacyPermissionDefaults: false,
              permissions: {},
            }
          : account!;
      await this.auditAccess(
        user.id,
        "admin.handover.request",
        target.id,
        b.reason,
      );
      const targetCipher = await seal(next, this.env.ENCRYPTION_KEY),
        outgoingCipher = await seal(outgoing, this.env.ENCRYPTION_KEY);
      if (this.env.REQUIRE_ONEDRIVE === "true") {
        await this.drive().put(
          `${await this.storageRoot()}/_codimate/accounts/${target.id}.enc`,
          targetCipher,
        );
        if (b.keepAdministrator === false)
          await this.drive().put(
            `${await this.storageRoot()}/_codimate/accounts/${user.id}.enc`,
            outgoingCipher,
          );
      }
      this.ctx.storage.transactionSync(() => {
        this.sql.exec(
          "INSERT OR REPLACE INTO secrets VALUES(?,?)",
          "user:" + target.id,
          targetCipher,
        );
        this.sql.exec(
          "INSERT OR REPLACE INTO secrets VALUES(?,?)",
          "user:" + user.id,
          outgoingCipher,
        );
      });
      await this.auditAccess(
        user.id,
        "admin.handover.complete",
        target.id,
        b.reason,
      );
      return json({ ok: true });
    }
    if (path === "/api/address-regions") {
      admin();
      const directory = this.patientDirectory();
      if (req.method === "POST") {
        const b = await body();
        if (b.recheckPatientIds !== undefined) {
          ensure(
            Array.isArray(b.recheckPatientIds) &&
              b.recheckPatientIds.length <= 200 &&
              b.recheckPatientIds.every(
                (id: unknown) =>
                  typeof id === "string" && id.length > 0 && id.length <= 200,
              ),
            "주소 재점검은 한 번에 200명까지 가능합니다",
          );
          for (const id of new Set(b.recheckPatientIds as string[]))
            this.sql.exec(
              "INSERT OR IGNORE INTO patient_directory_dirty SELECT id FROM patient_directory WHERE id=?",
              id,
            );
        }
        if (b.key !== undefined) {
          ensure(
            typeof b.key === "string" && /^[A-Za-z0-9_-]{16,128}$/.test(b.key),
            "카카오 로컬 REST API 키를 확인해주세요",
          );
          await this.setSecret("address-lookup-key", b.key);
        }
        if (b.remove) await this.setSecret("address-lookup-key", "");
        if (b.restart || b.key) directory.addresses.restart();
        await this.auditAccess(
          user.id,
          "address.regions.refresh",
          "",
          b.key
            ? "조회 연결 설정"
            : b.remove
              ? "조회 연결 해제"
              : "지역 재점검",
        );
        await this.ctx.storage.setAlarm(Date.now() + 1000);
      } else ensure(req.method === "GET", "지원하지 않는 요청입니다", 405);
      const status = directory.addresses.status();
      return json({
        ...status,
        configured: !!(await this.secret("address-lookup-key")),
        directoryReady: directory.status().ready,
      });
    }
    if (path === "/api/read-protection") {
      admin();
      return json({
        ...this.readProtection.status(),
        directory: this.patientDirectory().status(),
      });
    }
    if (path === "/api/patient-index") {
      admin();
      if (req.method === "POST") {
        const next = await this.patientDirectory().step(250);
        await this.ctx.storage.setAlarm?.(Date.now() + 1000);
        return json(next);
      }
      return json(this.patientDirectory().status());
    }
    if (path === "/api/patients/search") {
      const p = url.searchParams;
      return json(
        await this.patientDirectory().search(
          {
            search: (p.get("search") || "").slice(0, 200),
            grade: p.get("grade") || "",
            sort: p.get("sort") || "recent",
            unpaid: p.get("unpaid") === "true",
            owner: p.get("owner") || "",
            consultStatus: p.get("consultStatus") || "",
            since: p.get("since") || "",
            archived: p.get("archived") === "true",
            duplicateOnly: p.get("duplicateOnly") === "true",
            page: Number(p.get("page") || 0),
            addressStatus: p.get("addressStatus") || "",
          },
          allowed(user, "money.read"),
        ),
      );
    }
    if (path === "/api/patients/matches") {
      const s = await this.state(false, ["patients"]);
      await this.includePatients(s, [url.searchParams.get("id") || ""]);
      const patient = s.patients.find(
        (p) => p.id === url.searchParams.get("id"),
      );
      ensure(patient, "환자가 없습니다", 404);
      const matchResult = await this.patientDirectory().matches(patient);
      const matches = matchResult.patients;
      const patients = matches.slice(0, 100).map((p) =>
        allowed(user, "money.read")
          ? p
          : {
              ...p,
              ...(p.external
                ? { external: { ...p.external, totalPaid: null } }
                : {}),
              ...(p.importSummary
                ? { importSummary: { ...p.importSummary, totalPaid: null } }
                : {}),
            },
      );
      return json({ patients, total: matchResult.total });
    }
    if (path.startsWith("/api/patients/") && req.method === "GET") {
      const id = decodeURIComponent(path.slice("/api/patients/".length));
      const s = emptyState();
      await this.includePatients(s, [id]);
      ensure(s.patients.length, "환자가 없습니다", 404);
      this.patientDirectory().enrichRegions(s.patients);
      const p = s.patients[0];
      if (!allowed(user, "money.read") && p.external)
        p.external = { ...p.external, totalPaid: null };
      return json({ patient: p });
    }
    if (path === "/api/analytics") {
      ensure(allowed(user, "stats.read"), "통계 열람 권한이 필요합니다", 403);
      await this.auditAccess(user.id, "statistics.view");
      const filter = {
        from: url.searchParams.get("from") || "",
        to: url.searchParams.get("to") || "",
        ownerId: url.searchParams.get("ownerId") || "",
        book: url.searchParams.get("book") || "",
        cohorts: url.searchParams.has("cohorts")
          ? patientCohorts
              .filter((c) =>
                (url.searchParams.get("cohorts") || "")
                  .split(",")
                  .includes(c.id),
              )
              .map((c) => c.id)
          : defaultPatientCohorts,
      };
      ensure(
        !filter.book || ["미용", "보험", "이벤트"].includes(filter.book),
        "단가표 구분을 확인하세요",
      );
      try {
        const s = await this.state(false);
        const directory = await this.patientDirectory().statistics(
          filter.from,
          filter.to,
          filter.ownerId,
        );
        this.patientDirectory().enrichCohorts(s.patients);
        const report = buildAnalytics(s, filter, allowed(user, "money.read"));
        if (!filter.ownerId && !filter.book)
          report.patients.registered = this.patientDirectory().registeredReport(
            filter.from,
            filter.to,
            filter.cohorts,
          );
        report.patientDirectory = directory.directory;
        report.audience = await this.patientDirectory().marketingReport(
          filter.cohorts,
          allowed(user, "money.read"),
        );
        return json(report);
      } catch (e) {
        if (e instanceof DomainError) throw e;
        throw new DomainError((e as Error).message, 400);
      }
    }
    if (path.startsWith("/api/catalogs/")) {
      const id = decodeURIComponent(path.slice("/api/catalogs/".length));
      const row = this.sql
        .exec<{ value: string }>(
          "SELECT value FROM entities WHERE section='catalogs' AND id=?",
          id,
        )
        .toArray()[0];
      ensure(row, "단가표가 없습니다", 404);
      const catalog = await open<State["catalogs"][number]>(
        row.value,
        this.env.ENCRYPTION_KEY,
      );
      ensure(
        allowed(user, "catalog.edit") || catalog.status === "published",
        "단가표 권한이 없습니다",
        403,
      );
      return json({ catalog });
    }
    if (path === "/api/catalog-history") {
      ensure(
        allowed(user, "catalog.edit"),
        "단가표 관리 권한이 필요합니다",
        403,
      );
      const book = new URL(req.url).searchParams.get("book");
      const revisions = [];
      for await (const row of this.entityRows("catalogRevisions")) {
        const revision = await open<State["catalogRevisions"][number]>(
          row.value,
          this.env.ENCRYPTION_KEY,
        );
        if (!book || revision.book === book) {
          const { snapshot, ...summary } = revision;
          revisions.push({ ...summary, snapshot: { status: snapshot.status } });
        }
      }
      return json({ revisions: revisions.reverse() });
    }
    if (path === "/api/state") {
      const s = await this.state(
        new URL(req.url).searchParams.get("view") !== "workspace",
        undefined,
        new URL(req.url).searchParams.get("view") === "workspace",
      );
      if (url.searchParams.get("patientId"))
        await this.includePatients(s, [url.searchParams.get("patientId")!]);
      const retained = retentionChanges(
        {
          ...emptyState(),
          consultations: s.consultations,
          opinions: s.opinions,
          events: s.events,
        },
        new Date().toISOString(),
        "",
      ).after;
      s.consultations = retained.consultations;
      s.opinions = retained.opinions;
      s.events = retained.events.filter(
        (e) => e.kind !== "consultation.retention",
      );
      this.patientDirectory().enrichRegions(s.patients);
      if (url.searchParams.get("view") === "workspace") {
        const keep = new Set(latestCatalogs(s).map((c) => c.id));
        const versions = new Set(
          s.consultations.flatMap((c) => [
            c.catalogVersion,
            ...Object.values(c.catalogVersions || {}),
          ]),
        );
        s.catalogs = s.catalogs.map((c) =>
          lightCatalog(c, keep.has(c.id) || versions.has(c.version)),
        );
      }
      s.events = s.events.map(
        ({ consultationChange, ...metadata }) => metadata,
      );
      if (!allowed(user, "note.read")) s.notes = [];
      if (!allowed(user, "money.read")) {
        s.patients = s.patients.map((p) =>
          p.external
            ? { ...p, external: { ...p.external, totalPaid: null } }
            : p,
        );
        s.ledger = [];
        s.benefitAccounts = [];
        s.vipAccounts = [];
        s.pointEntries = [];
        s.quoteConsents = [];
        s.consultations = s.consultations.map((c) => ({
          ...c,
          quote: emptyQuote(),
          priceReasonHistory: [],
        }));
      }
      if (!allowed(user, "catalog.edit")) {
        s.catalogs = s.catalogs.filter((c) => c.status === "published");
        s.catalogRevisions = [];
      }
      return json({
        state: s,
        user: { ...user, passwordHash: undefined },
        pending: this.sql
          .exec("SELECT id FROM operations WHERE done=0")
          .toArray().length,
        driveConnected: !!(await this.secret("drive")),
        storageRoot: await this.storageRoot(),
        publicUrl: this.env.APP_ORIGIN + "/discover",
        restoreRequired: !!(await this.secret("restore-required")),
        mode:
          this.env.REQUIRE_ONEDRIVE === "true"
            ? "onedrive"
            : "local-development",
      });
    }
    if (path === "/api/onedrive/connect") {
      admin();
      ensure(
        this.env.MICROSOFT_CLIENT_ID && this.env.MICROSOFT_CLIENT_SECRET,
        "Microsoft 앱 등록 설정이 필요합니다",
        503,
      );
      const value = crypto.randomUUID();
      await this.setSecret("oauth", { value, expires: Date.now() + 600000 });
      return json({ url: loginUrl(this.env, value) });
    }
    if (path === "/api/patient-deletions") {
      admin();
      await this.flush();
      if (req.method === "POST") {
        const result = await this.purgeJobs().step();
        if (
          result &&
          result.phase !== "done" &&
          result.phase !== "awaiting-recycle-bin"
        )
          await this.ctx.storage.setAlarm?.(Date.now() + 2000);
        return json({ job: result });
      }
      return json({
        job: this.purgeJobs().public(await this.purgeJobs().active()),
      });
    }
    if (
      path === "/api/patient-deletions/confirm-recycle-bin" &&
      req.method === "POST"
    ) {
      admin();
      const b = await body();
      ensure(
        b.confirmed === true &&
          typeof b.jobId === "string" &&
          typeof b.folderName === "string",
        "휴지통에서 해당 폴더를 영구삭제한 뒤 확인하세요",
      );
      const result = await this.purgeJobs().confirmRecycleBin(
        b.jobId,
        b.folderName,
        user.id,
      );
      await this.ctx.storage.setAlarm?.(Date.now() + 2000);
      return json({ job: result });
    }
    if (path === "/api/users/reset-password" && req.method === "POST") {
      admin();
      const b = await body();
      ensure(typeof b.id === "string", "계정을 선택하세요");
      const account = await this.account(b.id);
      ensure(account, "계정을 찾을 수 없습니다", 404);
      await this.saveAccount({
        ...account,
        passwordHash: await hashInitialPassword(account.username),
        mustChangePassword: true,
      });
      await this.revokeSessions(account.id);
      return json({ ok: true, username: account.username });
    }
    if (path === "/api/users" && req.method === "POST") {
      admin();
      const b = await body();
      ensure(
        jobRoles.includes(b.role) &&
          permissionLevels.includes(b.permissionLevel) &&
          typeof b.username === "string" &&
          /^[a-zA-Z0-9_.-]{3,40}$/.test(b.username) &&
          typeof b.name === "string" &&
          b.name.trim(),
        "계정 정보를 확인하세요",
      );
      const id = b.id || crypto.randomUUID(),
        old = await this.account(id),
        state = await this.state(false, []);
      ensure(/^[\w-]{1,100}$/.test(id), "계정 ID를 확인하세요");
      ensure(
        !state.users.some((u) => u.username === b.username && u.id !== id),
        "이미 사용 중인 아이디입니다",
      );
      ensure(
        id !== user.id || (b.active && b.permissionLevel === "admin"),
        "현재 관리자 계정은 비활성화하거나 강등할 수 없습니다",
      );
      const a: Account = {
        id,
        profilePhoto: old?.profilePhoto,
        username: b.username,
        name: b.name,
        role: b.role,
        jobTitle:
          b.jobTitle === undefined
            ? old?.jobTitle
            : z.string().trim().max(60).parse(b.jobTitle),
        permissionLevel: b.permissionLevel,
        active: !!b.active,
        permissions: Object.fromEntries(
          Object.entries(b.permissions || {}).filter(
            ([k, v]) =>
              permissions.includes(k as any) && typeof v === "boolean",
          ),
        ),
        mustChangePassword:
          !old || !!b.password || old.mustChangePassword === true,
        passwordHash:
          !old || (old.mustChangePassword && old.username !== b.username)
            ? await hashInitialPassword(b.username)
            : b.password
              ? await hashPassword(b.password)
              : old.passwordHash,
      };
      await this.saveAccount(a);
      if (
        b.password ||
        !a.active ||
        (old?.mustChangePassword && old.username !== a.username)
      )
        await this.revokeSessions(id);
      return json({ ok: true });
    }
    if (path === "/api/commands" && req.method === "POST") {
      const cmd = (await body()) as Command;
      const digest = await sha(JSON.stringify(cmd));
      const previous = this.sql
        .exec<{ actor: string; digest: string; done: number }>(
          "SELECT actor,digest,done FROM operations WHERE id=?",
          cmd.id,
        )
        .toArray()[0];
      if (previous) {
        ensure(
          previous.actor === user.id && previous.digest === digest,
          "작업 ID를 다른 내용에 재사용할 수 없습니다",
          409,
        );
        await this.flush();
        // A retry may arrive after later edits. Return the current records, never
        // the original operation snapshot, so an acknowledged retry cannot roll back UI data.
        const operationRow = this.sql
          .exec<{ value: string }>(
            "SELECT value FROM operations WHERE id=?",
            cmd.id,
          )
          .toArray()[0];
        const original = await open<{ changes: Change[] }>(
          operationRow.value,
          this.env.ENCRYPTION_KEY,
        );
        const changes: Change[] = [];
        for (const changed of original.changes) {
          if (changed.section === "catalogRevisions") continue;
          const current = this.sql
            .exec<{ value: string }>(
              "SELECT value FROM entities WHERE section=? AND id=?",
              changed.section,
              changed.id,
            )
            .toArray()[0];
          if (current)
            changes.push({
              ...changed,
              value: await open(current.value, this.env.ENCRYPTION_KEY),
            });
          else if (isEntityDeletion({ ...changed, value: null }))
            changes.push({ ...changed, value: null });
        }
        return json({
          ok: true,
          replayed: true,
          changes: visibleChanges(changes, user),
        });
      }
      await this.flush();
      const before = cmd.type.startsWith("catalog.")
        ? await this.commandCatalogState(cmd)
        : cmd.type === "patient.import.enrich"
          ? await this.state(false, [
              "policies",
              "vipAccounts",
              "pointEntries",
              "ledger",
            ])
          : cmd.type === "patient.import"
            ? await this.state(false, ["policies"])
            : await this.state(false);
      if (
        cmd.type === "patient.import" ||
        cmd.type === "patient.import.enrich"
      ) {
        const ids = Array.isArray(cmd.payload.rows)
          ? cmd.payload.rows
              .map((p: any) => p.id)
              .filter((id: unknown) => typeof id === "string")
          : [];
        ensure(ids.length <= 250, "한 번에 250명까지 가져올 수 있습니다");
        await this.includePatients(before, ids);
      } else {
        await this.includePatients(before, [
          cmd.entityId || "",
          String(cmd.payload.patientId || ""),
          String(cmd.payload.referredByPatientId || ""),
          String(cmd.payload.fromId || ""),
          String(cmd.payload.toId || ""),
          String(cmd.payload.targetId || ""),
        ]);
      }
      if (["patient.archiveBatch", "patient.purge"].includes(cmd.type)) {
        ensure(
          Array.isArray(cmd.payload.items) && cmd.payload.items.length <= 30,
          "한 번에 30명까지 선택하세요",
        );
        await this.includePatients(
          before,
          cmd.payload.items.map((x: any) => String(x.id || "")),
        );
      }
      if (cmd.type === "patient.purge") {
        admin();
        const active = await this.purgeJobs().active();
        ensure(
          !active || active.phase === "done",
          "이전 영구삭제 자료 정리를 마친 뒤 다시 시도하세요",
          409,
        );
      }
      const after = await applyCommand(before, user, cmd);
      if (
        cmd.type === "consultation.finalize" ||
        cmd.type === "consultation.save"
      ) {
        const c = after.consultations.find((c) => c.id === cmd.entityId)!;
        for (const id of [...c.photos.map((p) => p.mediaId), ...c.documents]) {
          const m = await this.media(id);
          ensure(
            m &&
              (m.consultationId === c.id ||
                (!c.documents.includes(id) &&
                  before.consultations.some(
                    (source) =>
                      source.id === m.consultationId &&
                      source.patientId === c.patientId &&
                      source.category === c.category,
                  ))),
            "같은 환자·구분의 사진 업로드를 먼저 완료하세요",
            409,
          );
          if (
            this.env.REQUIRE_ONEDRIVE === "true" &&
            m.remoteId &&
            !m.path &&
            m.mime.startsWith("image/")
          ) {
            // Copy legacy photos on first save. Preserve old files and stable app media IDs.
            const patient = after.patients.find((p) => p.id === c.patientId)!;
            const source = before.consultations.find(
              (x) => x.id === m.consultationId,
            )!;
            const capturedAt =
              c.photos.find((p) => p.mediaId === id)?.capturedAt ||
              m.capturedAt ||
              source.createdAt;
            const folder = patientFolder(
                patient,
                c.category,
                await this.storageRoot(),
              ),
              name = photoFileName(patient, capturedAt, m.mime);
            const reservation = await this.secret<{ path: string }>(
              "legacy-path:" + id,
            );
            let path = reservation?.path
              ? relocateStoragePath(reservation.path, await this.storageRoot())
              : `${folder}/${name}`;
            if (!reservation) {
              if (await this.drive().exists(path))
                path = path.replace(/(\.[^.]+)$/, "_" + id + "$1");
              await this.setSecret("legacy-path:" + id, { path });
            }
            const bytes = await (
              await this.drive().get(m.remoteId)
            ).arrayBuffer();
            const copied = await this.drive().put(path, bytes, m.mime);
            ensure(
              copied.size === m.size,
              "기존 사진 복사 크기가 다릅니다",
              503,
            );
            const value = await seal(
              {
                ...m,
                id,
                path,
                name: path.split("/").at(-1),
                capturedAt,
                remoteId: copied.id,
              },
              this.env.ENCRYPTION_KEY,
            );
            await this.drive().put(
              `${await this.storageRoot()}/_codimate/media/${id}.enc`,
              value,
            );
            this.sql.exec(
              "INSERT OR REPLACE INTO media VALUES(?,?)",
              id,
              value,
            );
          }
        }
      }
      const changes = diffStateChanges(before, after);
      if (cmd.type === "catalog.apply" && !changes.length) {
        const current = latestCatalogs(after).find(
          (c) =>
            catalogBook(c) ===
            catalogBook(cmd.payload.catalog as State["catalogs"][number]),
        );
        if (current)
          changes.push({ section: "catalogs", id: current.id, value: current });
      }
      let purge: PatientPurgePlan | undefined;
      if (cmd.type === "patient.purge") {
        const patientIds = (cmd.payload.items as { id: string }[]).map(
            (x) => x.id,
          ),
          scope = normalizedDeletionScope(
            deletionScopeSchema.parse(cmd.payload.scope),
          ),
          consultations = before.consultations.filter((c) =>
            patientIds.includes(c.patientId),
          ),
          root = await this.storageRoot();
        purge = {
          patientIds,
          scope,
          consultationIds: consultations.map((c) => c.id),
          documentMediaIds: consultations.flatMap((c) => c.documents),
          recordIds: Object.fromEntries(
            Object.entries(before).map(([section, rows]) => [
              section,
              (rows as any[])
                .filter(
                  (v) =>
                    patientIds.includes(v.patientId) ||
                    consultations.some(
                      (c) => c.id === v.consultationId || c.id === v.id,
                    ),
                )
                .map((v) => v.id),
            ]),
          ),
          protectedMediaIds: after.consultations.flatMap((c) => [
            ...c.photos.map((p) => p.mediaId),
            ...c.documents,
          ]),
          snapshots: consultations.map((c) => {
            const patient = before.patients.find((p) => p.id === c.patientId)!,
              next = after.consultations.find((x) => x.id === c.id);
            return {
              path: `${patientFolder(patient, c.category, root)}/상담_${c.id}.json`,
              consultationId: c.id,
              ...(next
                ? {
                    content: JSON.stringify({
                      schemaVersion: 1,
                      consultation: next,
                    }),
                  }
                : {}),
            };
          }),
          inquiryIds: scope.profile
            ? consultations.flatMap((c) =>
                c.intakeSource ? [c.intakeSource.receiptId] : [],
              )
            : [],
        };
      }
      await this.persistChanges(cmd.id, user.id, digest, changes, purge);
      if (purge || cmd.type === "consultation.historyDelete")
        await this.ctx.storage.setAlarm?.(Date.now() + 1000);
      if (
        ["vip.policy", "grade.policy"].includes(cmd.type) &&
        this.ctx.storage.setAlarm
      )
        await this.ctx.storage.setAlarm(Date.now() + 60000);
      return json({
        ok: true,
        changes: visibleChanges(changes, user),
        savedTo:
          this.env.REQUIRE_ONEDRIVE === "true" ? "OneDrive" : "개발 서버",
      });
    }
    if (path === "/api/sync" && req.method === "POST") {
      await this.flush();
      return json({ ok: true });
    }
    if (path === "/api/restore" && req.method === "POST") {
      executive();
      await (await this.inquiryStore()).flush();
      ensure(
        this.sql.exec("SELECT id FROM operations WHERE done=0").toArray()
          .length === 0,
        "대기 작업을 먼저 처리하세요",
        409,
      );
      const commits = await this.drive().listCommits(
        "commits",
        await this.storageRoot(),
      );
      const changes: Change[] = [];
      const receipts: {
        id: string;
        actor: string;
        digest: string;
        value: string;
      }[] = [];
      for (const item of commits) {
        const raw = await (await this.drive().get(item.id)).text();
        const op = await open<{
          changes: Change[];
          operation?: { id: string; actor: string; digest: string };
        }>(raw, this.env.ENCRYPTION_KEY);
        changes.push(...op.changes);
        if (op.operation) receipts.push({ ...op.operation, value: raw });
      }
      const encrypted = await Promise.all(
        changes.map(async (c) => ({
          ...c,
          value: isEntityDeletion(c)
            ? null
            : await seal(c.value, this.env.ENCRYPTION_KEY),
        })),
      );
      const restored: { table: string; id: string; value: string }[] = [];
      let activeAdmins = 0;
      for (const folder of ["accounts", "media"]) {
        await this.drive().folders(
          (await this.storageRoot()) + "/_codimate/" + folder,
        );
        for (const item of await this.drive().listCommits(
          folder,
          await this.storageRoot(),
        )) {
          const value = await (await this.drive().get(item.id)).text();
          const record = await open<{
            id: string;
            role: User["role"];
            permissionLevel?: User["permissionLevel"];
            active: boolean;
          }>(value, this.env.ENCRYPTION_KEY);
          ensure(record.id, "복구 파일 ID가 없습니다");
          if (folder === "accounts" && isAdministrator(record)) activeAdmins++;
          restored.push({
            table: folder === "accounts" ? "secrets" : "media",
            id: (folder === "accounts" ? "user:" : "") + record.id,
            value,
          });
        }
      }
      const inquiries: {
        id: string;
        value: string;
        expires: number;
        remoteId: string;
      }[] = [];
      await this.drive().folders(
        `${await this.storageRoot()}/_codimate/inquiries`,
      );
      for (const item of await this.drive().listCommits(
        "inquiries",
        await this.storageRoot(),
      )) {
        const value = await (await this.drive().get(item.id)).text();
        const record = await open<Inquiry>(value, this.env.ENCRYPTION_KEY);
        ensure(
          record.id && Number.isFinite(Date.parse(record.expiresAt)),
          "접수 복구 기록을 확인하세요",
        );
        inquiries.push({
          id: record.id,
          value,
          expires: Date.parse(record.expiresAt),
          remoteId: item.id,
        });
      }
      if (inquiries.length)
        await this.ctx.storage.setAlarm(Date.now() + 60_000);
      ensure(
        activeAdmins > 0,
        "원본에 활성 관리자 계정이 없습니다. 기존 서버를 유지합니다.",
        409,
      );
      this.ctx.storage.transactionSync(() => {
        this.patientDirectory().reset();
        this.sql.exec("DELETE FROM entities");
        this.sql.exec("DELETE FROM quote_shares");
        this.sql.exec("DELETE FROM operations");
        this.sql.exec("DELETE FROM media");
        this.sql.exec("DELETE FROM inquiries");
        for (const row of inquiries)
          this.sql.exec(
            "INSERT INTO inquiries VALUES(?,?,?,?)",
            row.id,
            row.value,
            row.expires,
            row.remoteId,
          );
        this.sql.exec(
          "DELETE FROM secrets WHERE id LIKE ? OR id LIKE ?",
          "user:%",
          "session:%",
        );
        this.sql.exec("DELETE FROM secrets WHERE id=?", "restore-required");
        for (const r of receipts)
          this.sql.exec(
            "INSERT OR REPLACE INTO operations(id,actor,digest,value,done) VALUES(?,?,?,?,1)",
            r.id,
            r.actor,
            r.digest,
            r.value,
          );
        for (const r of restored)
          this.sql.exec(
            `INSERT OR REPLACE INTO ${r.table} VALUES(?,?)`,
            r.id,
            r.value,
          );
        for (const c of encrypted)
          if (isEntityDeletion(c))
            this.sql.exec(
              "DELETE FROM entities WHERE section=? AND id=?",
              c.section,
              c.id,
            );
          else
            this.sql.exec(
              "INSERT OR REPLACE INTO entities VALUES(?,?,?)",
              c.section,
              c.id,
              c.value,
            );
      });
      this.sql.exec("DELETE FROM secrets WHERE id=?", "retention-last-check");
      this.sql.exec("DELETE FROM server_retention");
      await this.runRetention();
      await this.ctx.storage.setAlarm?.(Date.now() + 1000);
      const response = json({
        ok: true,
        commits: commits.length,
        requiresLogin: true,
      });
      response.headers.set(
        "Set-Cookie",
        "codimate=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0",
      );
      return response;
    }
    if (path.startsWith("/api/media-sessions") && req.method === "POST") {
      ensure(
        !(await this.secret("restore-required")),
        "복구를 완료한 뒤 업로드하세요",
        409,
      );
      const starting = path === "/api/media-sessions";
      const input = starting ? await body() : null;
      const id = starting
        ? String(input!.id)
        : decodeURIComponent(path.slice("/api/media-sessions/".length));
      ensure(/^[\w-]{8,100}$/.test(id), "업로드 ID를 확인하세요");
      let session = await this.secret<MediaSession>("media-session:" + id);
      const consultationId = starting
        ? String(input!.consultationId)
        : session?.consultationId;
      ensure(
        !(await this.purgeJobs().blocksMedia(id, {
          consultationId: consultationId || "",
          mime: String(input?.mime || session?.mime || ""),
        })),
        "삭제 중이거나 삭제된 파일입니다. 새 파일로 추가하세요",
        409,
      );
      const state = await this.state(false, ["patients", "consultations"]),
        c = state.consultations.find((c) => c.id === consultationId);
      ensure(
        c &&
          !c.cancelled &&
          (isAdministrator(user) ||
            (c.ownerId === user.id && c.status === "H")),
        "사진·문서 업로드 권한이 없습니다",
        403,
      );
      if (starting) {
        const b = input!;
        ensure(
          Number.isInteger(b.size) &&
            b.size > 0 &&
            b.size <= 25_000_000 &&
            ["image/jpeg", "image/png", "application/pdf"].includes(b.mime) &&
            /^[a-f0-9]{64}$/.test(b.sha256) &&
            typeof b.name === "string" &&
            b.name.length <= 300,
          "파일 크기·형식을 확인하세요",
        );
        const fingerprint = "sha256:" + b.sha256;
        const previous = await this.media(id);
        if (previous) {
          ensure(
            previous.consultationId === c.id &&
              previous.fingerprint === fingerprint,
            "업로드 ID 충돌",
            409,
          );
          return json({ id, offset: previous.size, done: true });
        }
        if (session)
          ensure(
            session.actorId === user.id &&
              session.fingerprint === fingerprint &&
              session.consultationId === c.id,
            "업로드 ID 충돌",
            409,
          );
        if (session?.offset === session?.size && session) {
          await this.finishMediaSession(session);
          return json({ id, offset: session.size, done: true });
        }
        if (
          !session ||
          (session.uploadUrl && Date.parse(session.expires || "") < Date.now())
        ) {
          const patient = state.patients.find((p) => p.id === c.patientId)!;
          const capturedAt = b.capturedAt || new Date().toISOString();
          ensure(
            Number.isFinite(Date.parse(capturedAt)),
            "촬영 날짜를 확인하세요",
          );
          const originalName = b.name.replace(/[\\/:*?"<>|]/g, "_");
          const name =
            b.mime === "application/pdf"
              ? originalName
              : photoFileName(patient, capturedAt, b.mime);
          let uploadPath = `${patientFolder(patient, c.category, await this.storageRoot())}/${name}`;
          session = {
            id,
            actorId: user.id,
            consultationId: c.id,
            patientId: c.patientId,
            category: c.category,
            name,
            mime: b.mime,
            size: b.size,
            fingerprint,
            capturedAt,
            offset: 0,
            hashes: {},
            chunkSize: 327680,
          };
          if (this.env.REQUIRE_ONEDRIVE === "true") {
            if (await this.drive().exists(uploadPath))
              uploadPath = uploadPath.replace(
                /(\.[^.]+)$/,
                "_" + id + "_" + crypto.randomUUID().slice(0, 8) + "$1",
              );
            const remote = await this.drive().startUpload(uploadPath, b.size);
            Object.assign(session, {
              path: uploadPath,
              name: uploadPath.split("/").at(-1),
              uploadUrl: remote.uploadUrl,
              expires: remote.expirationDateTime,
            });
          }
          await this.setSecret("media-session:" + id, session);
        }
        return json({ id, offset: session.offset, chunkSize: 3276800 });
      }
      ensure(
        session && session.actorId === user.id,
        "업로드를 다시 시작하세요",
        409,
      );
      const offset = Number(url.searchParams.get("offset")),
        data = await req.arrayBuffer();
      ensure(
        Number.isInteger(offset) &&
          offset >= 0 &&
          offset % 327680 === 0 &&
          data.byteLength > 0 &&
          data.byteLength <= 3276800 &&
          offset + data.byteLength <= session.size &&
          (offset + data.byteLength === session.size ||
            data.byteLength % 327680 === 0),
        "파일 조각 범위를 확인하세요",
      );
      const digest = await sha(Buffer.from(data).toString("base64"));
      if (session.hashes[String(offset)])
        ensure(
          session.hashes[String(offset)] === digest,
          "파일 조각이 변경되었습니다",
          409,
        );
      if (offset < session.offset)
        return json({
          id,
          offset: session.offset,
          done: !!(await this.media(id)),
        });
      ensure(
        offset === session.offset,
        "앞 조각의 전송을 먼저 완료하세요",
        409,
      );
      if (session.uploadUrl) {
        try {
          const result = await this.drive().uploadPart(
            session.uploadUrl,
            data,
            offset,
            session.size,
          );
          if (result.id) {
            ensure(result.size === session.size, "파일 크기를 확인하세요", 503);
            session.remoteId = result.id;
            session.offset = session.size;
          } else {
            const next = Number(result.nextExpectedRanges?.[0]?.split("-")[0]);
            ensure(
              Number.isInteger(next) &&
                next >= offset + data.byteLength &&
                next <= session.size,
              "업로드 응답을 확인하세요",
              503,
            );
            session.offset = next;
            if (result.expirationDateTime)
              session.expires = result.expirationDateTime;
          }
        } catch (e: any) {
          if (e.expired) {
            session.expires = "1970-01-01";
            await this.setSecret("media-session:" + id, session);
          }
          throw new DomainError(e.message, 503);
        }
      } else {
        const bytes = new Uint8Array(data);
        for (let i = 0; i < bytes.length; i += session.chunkSize)
          await this.setSecret(
            `file:${id}:${offset + i}`,
            Buffer.from(bytes.slice(i, i + session.chunkSize)).toString(
              "base64",
            ),
          );
        session.offset += data.byteLength;
      }
      session.hashes[String(offset)] = digest;
      await this.setSecret("media-session:" + id, session);
      if (session.offset === session.size)
        await this.finishMediaSession(session);
      return json({
        id,
        offset: session.offset,
        done: session.offset === session.size,
      });
    }
    if (path === "/api/media" && req.method === "POST") {
      const consultationId = req.headers.get("X-Consultation-Id") || "";
      const s = await this.state(false, ["patients", "consultations"]),
        c = s.consultations.find((c) => c.id === consultationId);
      ensure(
        c &&
          (isAdministrator(user) ||
            (c.ownerId === user.id && c.status === "H")),
        "사진·문서 업로드 권한이 없습니다",
        403,
      );
      const mime = req.headers.get("Content-Type") || "";
      ensure(
        ["image/jpeg", "image/png", "application/pdf"].includes(mime),
        "지원하지 않는 파일 형식",
      );
      const data = await req.arrayBuffer();
      ensure(
        data.byteLength <= 8_000_000,
        "파일은 8MB 이하로 업로드하세요",
        413,
      );
      const id = req.headers.get("X-Upload-Id") || crypto.randomUUID();
      ensure(/^[\w-]{8,100}$/.test(id), "업로드 ID를 확인하세요");
      ensure(
        !(await this.purgeJobs().blocksMedia(id, { consultationId, mime })),
        "삭제 중이거나 삭제된 파일입니다. 새 파일로 추가하세요",
        409,
      );
      const fingerprint = await sha(Buffer.from(data).toString("base64"));
      const previous = await this.media(id);
      if (previous) {
        ensure(
          previous.consultationId === c.id &&
            previous.fingerprint === fingerprint,
          "업로드 ID 충돌",
          409,
        );
        return json({ id });
      }
      const name = decodeURIComponent(
        req.headers.get("X-File-Name") || "photo",
      ).replace(/[\\/:*?"<>|]/g, "_");
      let remoteId: string | undefined, storagePath: string | undefined;
      const capturedAt =
        req.headers.get("X-Captured-At") || new Date().toISOString();
      ensure(Number.isFinite(Date.parse(capturedAt)), "촬영 날짜를 확인하세요");
      if (this.env.REQUIRE_ONEDRIVE === "true") {
        const patient = s.patients.find((p) => p.id === c.patientId)!;
        const folder = patientFolder(
          patient,
          c.category,
          await this.storageRoot(),
        );
        const filename =
          mime === "application/pdf"
            ? name
            : photoFileName(patient, capturedAt, mime);
        const reserved = await this.secret<{
          path: string;
          fingerprint: string;
        }>("upload-path:" + id);
        if (reserved) {
          ensure(reserved.fingerprint === fingerprint, "업로드 ID 충돌", 409);
          storagePath = relocateStoragePath(
            reserved.path,
            await this.storageRoot(),
          );
        } else {
          storagePath = `${folder}/${filename}`;
          if (await this.drive().exists(storagePath))
            storagePath = storagePath.replace(/(\.[^.]+)$/, "_" + id + "$1");
          await this.setSecret("upload-path:" + id, {
            path: storagePath,
            fingerprint,
          });
        }
        const r = await this.drive().put(storagePath, data, mime);
        ensure(
          r.size === data.byteLength,
          "업로드 파일 크기가 일치하지 않습니다",
        );
        remoteId = r.id;
      } else {
        const a = new Uint8Array(data);
        for (let i = 0; i < a.length; i += 300000)
          await this.setSecret(
            "file:" + id + ":" + i,
            Buffer.from(a.slice(i, i + 300000)).toString("base64"),
          );
      }
      const value = await seal(
        {
          id,
          name: storagePath?.split("/").at(-1) || name,
          path: storagePath,
          capturedAt,
          patientId: c.patientId,
          category: c.category,
          mime,
          consultationId,
          remoteId,
          fingerprint,
          size: data.byteLength,
        },
        this.env.ENCRYPTION_KEY,
      );
      if (remoteId)
        await this.drive().put(
          (await this.storageRoot()) + "/_codimate/media/" + id + ".enc",
          value,
        );
      this.sql.exec("INSERT INTO media VALUES(?,?)", id, value);
      return json({ id });
    }
    if (path.startsWith("/api/media/")) {
      const id = path.split("/").pop()!,
        m = await this.media(id);
      ensure(m, "파일이 없습니다", 404);
      ensure(
        !(await this.purgeJobs().blocksMedia(id, m)),
        "삭제된 파일입니다",
        404,
      );
      // Stored consultation PDFs contain the unredacted quotation. Hiding
      // amounts in /state alone does not protect these downloadable documents.
      if (m.mime === "application/pdf")
        ensure(
          allowed(user, "money.read") && allowed(user, "export"),
          "상담 문서 열람·내보내기 권한이 없습니다",
          403,
        );
      let data: ArrayBuffer;
      if (m.remoteId)
        data = await (await this.drive().get(m.remoteId)).arrayBuffer();
      else {
        const a = new Uint8Array(m.size);
        for (let i = 0; i < m.size; i += m.chunkSize || 300000) {
          const s = await this.secret<string>("file:" + id + ":" + i);
          ensure(s, "파일 조각이 없습니다", 503);
          a.set(Buffer.from(s, "base64"), i);
        }
        data = a.buffer;
      }
      return new Response(data, {
        headers: {
          "Content-Type": m.mime,
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
    throw new DomainError("API를 찾을 수 없습니다", 404);
  }
  private async finishMediaSession(session: MediaSession) {
    const { uploadUrl, expires, offset, hashes, actorId, ...metadata } =
      session;
    const value = await seal(metadata, this.env.ENCRYPTION_KEY);
    if (this.env.REQUIRE_ONEDRIVE === "true")
      await this.drive().put(
        `${await this.storageRoot()}/_codimate/media/${session.id}.enc`,
        value,
      );
    this.sql.exec(
      "INSERT OR REPLACE INTO media VALUES(?,?)",
      session.id,
      value,
    );
    await this.setSecret("media-session:" + session.id, {
      ...session,
      uploadUrl: undefined,
    });
  }
  private async media(id: string) {
    const row = this.sql
      .exec<{ value: string }>("SELECT value FROM media WHERE id=?", id)
      .toArray()[0];
    return row
      ? open<{
          consultationId: string;
          remoteId?: string;
          size: number;
          chunkSize?: number;
          mime: string;
          fingerprint?: string;
          name?: string;
          path?: string;
          capturedAt?: string;
        }>(row.value, this.env.ENCRYPTION_KEY)
      : undefined;
  }
}
