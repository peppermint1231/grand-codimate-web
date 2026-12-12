import {
  isAdministrator,
  type Consultation,
  type Event,
  type State,
  type User,
} from "./model";
import { validDay } from "./appointments";
export const HISTORY_RECOVERY_MS = 30 * 86400000;
export function recoveryDeadline(c: Consultation) {
  const at = Date.parse(c.historyDeletedAt || "");
  return Number.isFinite(at) ? at + HISTORY_RECOVERY_MS : NaN;
}
export function canManageConsultation(user: User, c: Consultation) {
  return (
    user.active &&
    !c.historyDeletedAt &&
    (isAdministrator(user) || c.ownerId === user.id)
  );
}
export function canRestoreConsultation(
  user: User,
  c: Consultation,
  now = Date.now(),
) {
  return (
    isAdministrator(user) &&
    !!c.historyDeletedAt &&
    !c.historyPurgedAt &&
    now < recoveryDeadline(c)
  );
}
// Calendar months, with month-end clamping, measured in Korea time.
export function auditDeadline(at: string) {
  const date = new Date(Date.parse(at) + 9 * 3600000);
  if (!Number.isFinite(date.getTime())) return NaN;
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + 3);
  const last = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  ).getUTCDate();
  date.setUTCDate(Math.min(day, last));
  return date.getTime() - 9 * 3600000;
}
export function consultationTimeInput(at: string) {
  return new Date(Date.parse(at) + 9 * 3600000).toISOString().slice(0, 16);
}
export function parseConsultationTime(value: string) {
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) ||
    !validDay(value.slice(0, 10)) ||
    Number(value.slice(11, 13)) > 23 ||
    Number(value.slice(14, 16)) > 59
  )
    throw new Error("상담 날짜와 시간을 확인하세요");
  return new Date(value + ":00+09:00").toISOString();
}
export function consultationAudit(
  before: Consultation,
  after: Consultation,
  reason: string,
): NonNullable<Event["consultationChange"]> {
  const fields = [
    "createdAt",
    "ownerId",
    "status",
    "cancelled",
    "memo",
    "quote",
    "photos",
    "documents",
    "appointment",
    "attendance",
    "historyDeletedAt",
  ] as const;
  const changes: NonNullable<Event["consultationChange"]>["fields"] = [];
  const clean = (value: unknown): unknown =>
    Array.isArray(value)
      ? value.map(clean)
      : value && typeof value === "object"
        ? Object.fromEntries(
            Object.entries(value)
              .filter(([k]) => k !== "thumbnail")
              .map(([k, v]) => [k, clean(v)]),
          )
        : value;
  const diff = (field: string, before: unknown, after: unknown) => {
    if (JSON.stringify(before) === JSON.stringify(after)) return;
    if (
      before &&
      after &&
      typeof before === "object" &&
      typeof after === "object"
    ) {
      const a = before as Record<string, unknown>,
        b = after as Record<string, unknown>;
      for (const key of new Set([...Object.keys(a), ...Object.keys(b)]))
        diff(field + "." + key, a[key], b[key]);
    } else
      changes.push({ field, before: before ?? null, after: after ?? null });
  };
  for (const field of fields)
    diff(field, clean(before[field]), clean(after[field]));
  return { reason, fields: changes };
}
/** Keep only the accounting link needed for refunds, balances and signed evidence. */
export function erasedConsultation(c: Consultation, at: string): Consultation {
  return {
    id: c.id,
    rev: c.rev,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    patientId: c.patientId,
    patient: { name: "삭제된 상담", sex: "U", dob: "", phone: "", address: "" },
    ownerId: c.ownerId,
    category: c.category,
    status: c.status,
    cancelled: c.cancelled,
    kind: c.kind,
    sourceConsultationId: c.sourceConsultationId,
    catalogVersion: c.catalogVersion,
    quote: { ...c.quote, lines: [], reason: "" },
    memo: "",
    photos: [],
    documents: c.documents,
    appointment: "",
    attendance: "미정",
    historyDeletedAt:
      c.historyDeletedAt ||
      new Date(Date.parse(at) - HISTORY_RECOVERY_MS).toISOString(),
    historyDeletedBy: c.historyDeletedBy,
    historyPurgedAt: at,
  };
}

export function isEmptyConsultation(c: Consultation, state: State) {
  return (
    c.rev === 1 &&
    c.status === "H" &&
    !c.cancelled &&
    !c.historyDeletedAt &&
    !c.intakeSource &&
    !c.sourceConsultationId &&
    !c.memo.trim() &&
    !c.quote.lines.length &&
    !c.quote.reason.trim() &&
    !c.quote.total &&
    !c.photos.length &&
    !c.documents.length &&
    !c.appointment &&
    c.attendance === "미정" &&
    ![
      ...state.ledger,
      ...state.signatures,
      ...state.quoteConsents,
      ...state.opinions,
    ].some((x) => x.consultationId === c.id)
  );
}
