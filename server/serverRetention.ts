import { auditDeadline } from "../src/core/consultationLifecycle";
import { sha } from "../src/core/domain";
import { open, seal } from "./crypto";
import {
  purgeChange,
  type PatientPurgePlan,
} from "../src/core/patientDeletion";
export const serverRetentionSchema =
  "CREATE TABLE IF NOT EXISTS server_retention(id TEXT PRIMARY KEY,value TEXT NOT NULL);";
type Job = {
  id: string;
  plan: PatientPurgePlan;
  phase: "operations" | "media" | "done";
  cursor: number;
  maxOperation: number;
};
/** Server-only, bounded cleanup. Never calls OneDrive, independently of manual purge jobs. */
export class ServerRetention {
  constructor(
    private sql: any,
    private key: string,
  ) {}
  async active(): Promise<Job | null> {
    const row = this.sql
      .exec("SELECT value FROM server_retention ORDER BY rowid DESC LIMIT 1")
      .toArray()[0];
    return row ? open(row.value, this.key) : null;
  }
  private async save(job: Job) {
    this.sql.exec(
      "INSERT OR REPLACE INTO server_retention VALUES(?,?)",
      job.id,
      await seal(job, this.key),
    );
  }
  async enqueue(id: string, plan: PatientPurgePlan) {
    if (
      this.sql.exec("SELECT id FROM server_retention WHERE id=?", id).toArray()
        .length
    )
      return;
    await this.save({
      id,
      plan,
      phase: "operations",
      cursor: 0,
      maxOperation:
        this.sql.exec("SELECT MAX(rowid) AS n FROM operations").toArray()[0]
          ?.n || 0,
    });
  }
  async step() {
    const job = await this.active();
    if (!job || job.phase === "done") return;
    if (job.phase === "operations") {
      const rows = this.sql
        .exec(
          "SELECT rowid,id,value FROM operations WHERE done=1 AND rowid>? AND rowid<=? ORDER BY rowid LIMIT 50",
          job.cursor,
          job.maxOperation,
        )
        .toArray();
      for (const row of rows) {
        const op = await open<any>(row.value, this.key);
        job.plan.documentMediaIds = [
          ...new Set([
            ...(job.plan.documentMediaIds || []),
            ...op.changes.flatMap((c: any) =>
              c.section === "consultations" &&
              job.plan.consultationIds.includes(c.id)
                ? c.value?.documents || []
                : [],
            ),
          ]),
        ];
        const next = {
          ...op,
          changes: op.changes.map((c: any) => purgeChange(c, job.plan)),
        };
        const stamp = Number(
          String(op.path || "").match(/commits\/(\d{16})_/)?.[1],
        );
        const at =
          Number.isFinite(stamp) && stamp > 0
            ? new Date(stamp).toISOString()
            : op.changes
                .map((c: any) => c.value?.updatedAt || c.value?.createdAt || "")
                .sort()
                .at(-1);
        if (at && auditDeadline(at) <= Date.parse(job.plan.retentionAt!))
          next.changes = next.changes.map((c: any) =>
            ["consultations", "events"].includes(c.section)
              ? { section: c.section, id: c.id, value: null }
              : c,
          );
        if (next.purge) delete next.purge; // Durable purge jobs already own their descriptors.
        if (JSON.stringify(next) !== JSON.stringify(op)) {
          next.archiveDigest = op.archiveDigest || (await sha(row.value));
          this.sql.exec(
            "UPDATE operations SET value=? WHERE id=?",
            await seal(next, this.key),
            row.id,
          );
        }
        job.cursor = row.rowid;
      }
      if (!rows.length) {
        job.phase = "media";
        job.cursor = 0;
      }
    } else {
      const protectedNow = new Set(job.plan.protectedMediaIds);
      for (const row of this.sql
        .exec("SELECT value FROM entities WHERE section='consultations'")
        .toArray()) {
        const c = await open<any>(row.value, this.key);
        for (const id of [
          ...c.photos.map((p: any) => p.mediaId),
          ...c.documents,
        ])
          protectedNow.add(id);
      }
      const rows = this.sql
        .exec(
          "SELECT rowid,id,value FROM media WHERE rowid>? ORDER BY rowid LIMIT 50",
          job.cursor,
        )
        .toArray();
      for (const row of rows) {
        const m = await open<any>(row.value, this.key);
        if (
          job.plan.consultationIds.includes(m.consultationId) &&
          !protectedNow.has(row.id) &&
          !job.plan.documentMediaIds?.includes(row.id) &&
          String(m.mime).startsWith("image/")
        ) {
          this.sql.exec("INSERT OR IGNORE INTO erased_media VALUES(?)", row.id);
          this.sql.exec("DELETE FROM media WHERE id=?", row.id);
          const prefix = `file:${row.id}:`;
          this.sql.exec(
            "DELETE FROM secrets WHERE substr(id,1,?)=? OR id=?",
            prefix.length,
            prefix,
            `media-session:${row.id}`,
          );
        }
        job.cursor = row.rowid;
      }
      if (!rows.length) {
        for (const id of job.plan.expiredAccessIds || [])
          this.sql.exec("DELETE FROM access_log WHERE id=?", id);
        job.phase = "done";
        job.plan = {
          ...job.plan,
          snapshots: [],
          protectedMediaIds: [],
          documentMediaIds: [],
          expiredAccessIds: [],
        };
      }
    }
    await this.save(job);
  }
}
