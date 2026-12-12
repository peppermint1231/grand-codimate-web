import {
  auditDeadline,
  recoveryDeadline,
} from "../src/core/consultationLifecycle";
import {
  applyPatientPurge,
  noDeletionScope,
  type PatientPurgePlan,
} from "../src/core/patientDeletion";
import { patientFolder } from "../src/core/storagePaths";
import type { State } from "../src/core/model";
export function retentionChanges(before: State, now: string, root: string) {
  const consultations = before.consultations.filter(
    (c) => !c.historyPurgedAt && recoveryDeadline(c) <= Date.parse(now),
  );
  const plan: PatientPurgePlan = {
    retentionAt: now,
    patientIds: [],
    consultationIds: consultations.map((c) => c.id),
    scope: { ...noDeletionScope, photos: true },
    protectedMediaIds: before.consultations.flatMap((c) => [
      ...(consultations.includes(c) ? [] : c.photos.map((p) => p.mediaId)),
      ...c.documents,
    ]),
    documentMediaIds: before.consultations.flatMap((c) => c.documents),
    snapshots: consultations.flatMap((c) => {
      const patient = before.patients.find((p) => p.id === c.patientId);
      return patient
        ? [
            {
              path: `${patientFolder(patient, c.category, root)}/상담_${c.id}.json`,
              consultationId: c.id,
            },
          ]
        : [];
    }),
    inquiryIds: [],
  };
  const after = structuredClone(before);
  applyPatientPurge(after, plan, now);
  if (consultations.length)
    after.events.push({
      id: crypto.randomUUID(),
      rev: 1,
      createdAt: now,
      updatedAt: now,
      actorId: "system-retention",
      kind: "consultation.retention",
      text: `복구 기한 30일 경과 · 상담 본문 ${consultations.length}건 영구삭제 · 수납·서명 보존`,
      operationId: "retention",
    });
  return {
    after,
    plan,
    expiredEvents: before.events.filter(
      (e) => auditDeadline(e.createdAt) <= Date.parse(now),
    ).length,
  };
}
