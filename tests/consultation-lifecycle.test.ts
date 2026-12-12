import { it, expect } from "vitest";
import { applyCommand } from "../src/core/domain";
import { emptyState, type User, type State } from "../src/core/model";
import {
  auditDeadline,
  canRestoreConsultation,
  isEmptyConsultation,
  parseConsultationTime,
  consultationAudit,
} from "../src/core/consultationLifecycle";
import { retentionChanges } from "../server/consultationRetention";
import { calendarBuckets } from "../src/core/workCalendar";
const staff: User = {
  id: "staff",
  name: "시험 직원",
  username: "staff",
  role: "coordinator",
  permissionLevel: "standard",
  active: true,
  permissions: { "money.read": true },
};
const admin: User = { ...staff, id: "admin", permissionLevel: "admin" };
const other: User = { ...staff, id: "other" };
const now = "2026-12-11T03:00:00.000Z";
const cmd = (
  s: State,
  u: User,
  type: string,
  payload: Record<string, unknown> = {},
  rev = s.consultations[0]?.rev,
  date = now,
) =>
  applyCommand(
    s,
    u,
    {
      id: crypto.randomUUID(),
      entityId: "consult",
      baseRev: rev,
      type,
      payload,
    },
    date,
  );
async function fixture() {
  return cmd(
    emptyState(),
    staff,
    "consultation.quickCreate",
    { category: "미용" },
    undefined,
    "2026-12-09T01:00:00.000Z",
  );
}
it("allows own finalized edits with a reason, denies another owner, and audits changed fields", async () => {
  const s = await fixture();
  s.consultations[0].status = "F";
  const payload = {
    lines: [],
    discount: { kind: "amount", value: 0 },
    vat: "separate",
    memo: "수정한 메모",
    photos: [],
    reason: "내용 정정",
  };
  await expect(
    cmd(s, other, "consultation.save", payload),
  ).rejects.toMatchObject({ status: 403 });
  await expect(
    cmd(s, staff, "consultation.save", { ...payload, reason: "" }),
  ).rejects.toThrow("사유");
  const next = await cmd(s, staff, "consultation.save", payload);
  expect(next.consultations[0].memo).toBe("수정한 메모");
  expect(next.events.at(-1)?.consultationChange?.fields).toContainEqual({
    field: "memo",
    before: "",
    after: "수정한 메모",
  });
});
it("moves the consultation date in Korea time with mandatory reason and immutable ledger dates", async () => {
  const s = await fixture();
  s.consultations[0].status = "P";
  s.consultations[0].quote.total = 10000;
  s.ledger.push({
    id: "receipt",
    rev: 1,
    createdAt: now,
    updatedAt: now,
    consultationId: "consult",
    patientId: s.patients[0].id,
    kind: "receipt",
    amount: 7000,
    date: "2026-12-11",
    method: "카드",
    memo: "",
    actorId: "staff",
  });
  for (const payload of [
    { date: "2026-12-10T09:30", reason: " " },
    { date: "2026-02-30T09:30", reason: "정정" },
    { date: "2027-01-01T09:30", reason: "정정" },
  ])
    await expect(
      cmd(s, staff, "consultation.reschedule", payload),
    ).rejects.toThrow();
  const out = await cmd(s, staff, "consultation.reschedule", {
    date: "2026-12-10T09:30",
    reason: "상담 시각 정정",
  });
  expect(out.consultations[0].createdAt).toBe("2026-12-10T00:30:00.000Z");
  expect(out.ledger).toEqual(s.ledger);
  const b = calendarBuckets(out, true);
  expect(b.get("2026-12-10")?.contract).toBe(10000);
  expect(b.get("2026-12-11")?.cash).toBe(7000);
  expect(out.events.at(-1)?.consultationChange?.reason).toBe("상담 시각 정정");
  expect(() => parseConsultationTime("2026-12-10T24:00")).toThrow();
});
it("restores only as administrator strictly before 30 days; re-deletion starts a new deadline", async () => {
  let s = await fixture();
  s.patients[0].registrationPending = false;
  s = await cmd(
    s,
    staff,
    "consultation.historyDelete",
    { items: [{ id: "consult", rev: 1 }] },
    1,
    "2026-11-11T03:00:00.000Z",
  );
  expect(
    canRestoreConsultation(admin, s.consultations[0], Date.parse(now) - 1),
  ).toBe(true);
  expect(
    canRestoreConsultation(admin, s.consultations[0], Date.parse(now)),
  ).toBe(false);
  await expect(
    cmd(s, staff, "consultation.historyRestore", {}, 2, "2026-12-10T03:00:00Z"),
  ).rejects.toMatchObject({ status: 403 });
  await expect(
    cmd(s, admin, "consultation.historyRestore", {}, 2),
  ).rejects.toThrow("復구".replace("復", "복"));
  const restored = await cmd(
    s,
    admin,
    "consultation.historyRestore",
    {},
    2,
    "2026-12-10T03:00:00Z",
  );
  expect(restored.consultations[0].historyDeletedAt).toBeUndefined();
  const deleted = await cmd(
    restored,
    staff,
    "consultation.historyDelete",
    { items: [{ id: "consult", rev: 3 }] },
    3,
    now,
  );
  expect(
    canRestoreConsultation(admin, deleted.consultations[0], Date.parse(now)),
  ).toBe(true);
});
it("rejects stale restores, deleted edits and mixed-owner delete batches atomically", async () => {
  const s = await fixture();
  s.consultations.push({
    ...structuredClone(s.consultations[0]),
    id: "other-consult",
    ownerId: "other",
  });
  await expect(
    cmd(s, staff, "consultation.historyDelete", {
      items: [
        { id: "consult", rev: 1 },
        { id: "other-consult", rev: 1 },
      ],
    }),
  ).rejects.toMatchObject({ status: 403 });
  expect(s.consultations[0].historyDeletedAt).toBeUndefined();
  const out = await cmd(s, staff, "consultation.historyDelete", {
    items: [{ id: "consult", rev: 1 }],
  });
  await expect(
    cmd(out, admin, "consultation.historyRestore", {}, 1),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    cmd(out, staff, "consultation.reschedule", {
      date: "2026-12-10T10:00",
      reason: "정정",
    }),
  ).rejects.toThrow("삭제된");
});
it("discards truly untouched consultations without retaining a pending patient, and refuses meaningful or concurrent data", async () => {
  const s = await fixture();
  expect(isEmptyConsultation(s.consultations[0], s)).toBe(true);
  const out = await cmd(s, staff, "consultation.discardEmpty");
  expect(out.consultations).toEqual([]);
  expect(out.patients).toEqual([]);
  await expect(
    cmd(s, other, "consultation.discardEmpty"),
  ).rejects.toMatchObject({ status: 403 });
  for (const patch of [
    { memo: "기록" },
    { rev: 2 },
    { quote: { ...s.consultations[0].quote, total: 1000 } },
    { appointment: "2026-12-12" },
    { intakeSource: { receiptId: "inquiry" } },
    { photos: [{ id: "photo" }] },
  ]) {
    const changed = structuredClone(s);
    Object.assign(changed.consultations[0], patch);
    await expect(
      cmd(changed, staff, "consultation.discardEmpty", {}, 1),
    ).rejects.toThrow();
  }
  const linked = structuredClone(s);
  linked.opinions.push({ id: "opinion", consultationId: "consult" } as any);
  await expect(
    cmd(linked, staff, "consultation.discardEmpty"),
  ).rejects.toThrow();
});
it("retains existing registered patients when closing an empty consultation", async () => {
  const s = await fixture();
  s.patients[0].registrationPending = false;
  expect((await cmd(s, staff, "consultation.discardEmpty")).patients).toEqual(
    s.patients,
  );
});
it("expires audit by three calendar months including leap/month ends, retaining only financial links after 30 days", async () => {
  expect(new Date(auditDeadline("2026-11-30T14:59:00Z")).toISOString()).toBe(
    "2027-02-28T14:59:00.000Z",
  );
  expect(new Date(auditDeadline("2023-11-30T15:00:00Z")).toISOString()).toBe(
    "2024-02-29T15:00:00.000Z",
  );
  const s = await fixture();
  const c = s.consultations[0];
  c.historyDeletedAt = "2026-11-11T03:00:00.000Z";
  c.memo = "삭제할 내용";
  c.quote.total = 10000;
  c.documents = ["signed-pdf"];
  c.photos = [
    { id: "photo", mediaId: "image", thumbnail: "large-data" } as any,
  ];
  s.events.push({
    id: "expired",
    rev: 1,
    createdAt: "2026-09-11T03:00:00.000Z",
    updatedAt: now,
    actorId: "staff",
    kind: "consultation.save",
    text: "상담 저장",
    consultationId: c.id,
    operationId: "op",
    consultationChange: {
      reason: "정정",
      fields: [{ field: "memo", before: "", after: "본문" }],
    },
  });
  const { after } = retentionChanges(s, now, "상담");
  expect(after.consultations[0].memo).toBe("");
  expect(after.consultations[0].photos).toEqual([]);
  expect(after.consultations[0].quote.total).toBe(10000);
  expect(after.consultations[0].documents).toEqual(["signed-pdf"]);
  expect(after.events.some((e) => e.id === "expired")).toBe(false);
  expect(s.consultations[0].memo).toBe("삭제할 내용");
  const again = retentionChanges(after, now, "상담").after;
  expect(again).toEqual(after);
});
it("audits only leaf changes, never photo thumbnail copies", async () => {
  const s = await fixture();
  const a = s.consultations[0],
    b = structuredClone(a);
  a.photos = [{ id: "p", thumbnail: "old" } as any];
  b.photos = [{ id: "p", thumbnail: "new" } as any];
  expect(consultationAudit(a, b, "").fields).toEqual([]);
});
it("counts all visible statuses but keeps financial dates, reversals and points independent", async () => {
  const s = await fixture();
  const c = s.consultations[0];
  c.status = "P";
  c.quote.total = 10000;
  s.consultations.push(
    { ...structuredClone(c), id: "held", status: "H" },
    { ...structuredClone(c), id: "failed", status: "F" },
    { ...structuredClone(c), id: "cancel", cancelled: true },
  );
  expect(calendarBuckets(s, true).get("2026-12-09")).toMatchObject({
    success: 1,
    total: 3,
    held: 1,
    contract: 10000,
  });
  expect(calendarBuckets(s, false).get("2026-12-09")?.contract).toBe(0);
  c.historyDeletedAt = now;
  expect(calendarBuckets(s, true).get("2026-12-09")).toMatchObject({
    success: 0,
    total: 2,
    contract: 10000,
  });
});

it("preserves an unreadable quotation when its owner updates the consultation memo", async () => {
  const s = await fixture();
  const c = s.consultations[0];
  c.status = "P";
  c.quote.total = 50000;
  c.quote.subtotal = 50000;
  const out = await cmd(
    s,
    { ...staff, permissions: { "money.read": false } },
    "consultation.save",
    {
      lines: [],
      discount: { kind: "amount", value: 0 },
      vat: "separate",
      memo: "메모만 수정",
      photos: [],
      reason: "메모 보완",
    },
  );
  expect(out.consultations[0].quote).toEqual(c.quote);
  expect(out.consultations[0].memo).toBe("메모만 수정");
});
it("keeps refund and reversal behavior after retention, and excludes point tenders from calendar cash", async () => {
  const s = await fixture(),
    c = s.consultations[0];
  c.status = "P";
  c.quote.total = 10000;
  c.historyDeletedAt = "2026-11-01T00:00:00Z";
  const base = {
    rev: 1,
    createdAt: now,
    updatedAt: now,
    patientId: c.patientId,
    consultationId: c.id,
    actorId: staff.id,
    method: "카드",
    date: "2026-12-11",
    memo: "",
  };
  s.ledger = [
    { ...base, id: "cash", kind: "receipt", amount: 7000 },
    { ...base, id: "points", kind: "receipt", tender: "points", amount: 1000 },
  ];
  const retained = retentionChanges(s, now, "상담").after;
  const out = await cmd(retained, admin, "ledger.create", {
    consultationId: c.id,
    kind: "refund",
    originalId: "cash",
    amount: 2000,
    date: "2026-12-11",
    method: "카드",
    memo: "환불",
  });
  expect(calendarBuckets(out, true).get("2026-12-11")?.cash).toBe(5000);
  const refund = out.ledger.at(-1)!;
  const corrected = await cmd(out, admin, "ledger.create", {
    consultationId: c.id,
    kind: "reversal",
    originalId: refund.id,
    amount: 2000,
    date: "2026-12-11",
    method: "카드",
    memo: "환불 정정",
  });
  expect(calendarBuckets(corrected, true).get("2026-12-11")?.cash).toBe(7000);
});
