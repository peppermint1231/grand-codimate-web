import { useEffect, useState } from "react";
import {
  isAdministrator,
  type State,
  type User,
  type Event,
} from "../core/model";
import {
  canRestoreConsultation,
  recoveryDeadline,
} from "../core/consultationLifecycle";
import { api } from "../lib/api";
import type { ConsultationSend } from "./ConsultationHistoryTools";
const labels: Record<string, string> = {
  createdAt: "상담일시",
  memo: "메모",
  quote: "견적",
  photos: "사진·주석",
  documents: "문서",
  ownerId: "담당자",
  status: "결과",
  cancelled: "취소 여부",
  historyDeletedAt: "삭제시각",
  appointment: "예약",
  attendance: "방문 상태",
};
export function ConsultationAudit({
  state,
  user,
  send,
}: {
  state: State;
  user: User;
  send: ConsultationSend;
}) {
  const [entries, setEntries] = useState<Event[]>([]),
    [next, setNext] = useState<string | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [from, setFrom] = useState(""),
    [to, setTo] = useState("");
  const load = async (before = "") => {
    setBusy(true);
    setError("");
    try {
      const d = await api(
        "/consultation-audit?" + new URLSearchParams({ before, from, to }),
      );
      setEntries(d.entries);
      setNext(d.next);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    if (isAdministrator(user)) void load();
  }, []);
  if (!isAdministrator(user)) return null;
  const deleted = state.consultations
    .filter((c) => c.historyDeletedAt && !c.historyPurgedAt)
    .sort((a, b) => b.historyDeletedAt!.localeCompare(a.historyDeletedAt!));
  return (
    <section className="card">
      <h3>상담 변경·삭제 기록</h3>
      <p className="small">
        상담 삭제 후 30일 동안 복구할 수 있습니다. 이후 서버 본문·사진은 자동
        정리하며 수납·환불·서명과 OneDrive 백업은 보존합니다. 감사 기록은
        기록일부터 3개월 후 서버에서 정리합니다.
      </p>
      <details>
        <summary>삭제된 상담 · {deleted.length}건</summary>
        <div style={{ maxHeight: 340, overflowY: "auto" }}>
          {deleted.map((c) => (
            <div className="list-row" key={c.id}>
              <span>
                <b>
                  {state.patients.find((p) => p.id === c.patientId)?.name ||
                    c.patient.name}
                </b>
                <small>
                  {new Date(c.createdAt).toLocaleString("ko-KR", {
                    timeZone: "Asia/Seoul",
                  })}{" "}
                  · 상담자{" "}
                  {state.users.find((u) => u.id === c.ownerId)?.name ||
                    "이전 직원"}
                </small>
                <small>
                  삭제:{" "}
                  {new Date(c.historyDeletedAt!).toLocaleString("ko-KR", {
                    timeZone: "Asia/Seoul",
                  })}{" "}
                  ·{" "}
                  {state.users.find((u) => u.id === c.historyDeletedBy)?.name ||
                    "이전 직원"}
                </small>
                <small>
                  복구 기한:{" "}
                  {new Date(recoveryDeadline(c)).toLocaleString("ko-KR", {
                    timeZone: "Asia/Seoul",
                  })}{" "}
                  ·{" "}
                  {Math.max(
                    0,
                    Math.ceil((recoveryDeadline(c) - Date.now()) / 86400000),
                  )}
                  일 남음
                </small>
              </span>
              <button
                disabled={busy || !canRestoreConsultation(user, c)}
                onClick={async () => {
                  if (!window.confirm("이 상담이력을 복구할까요?")) return;
                  setBusy(true);
                  setError("");
                  try {
                    if (
                      await send("consultation.historyRestore", {}, c.id, c.rev)
                    )
                      await load();
                  } catch (e) {
                    setError((e as Error).message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {canRestoreConsultation(user, c)
                  ? "상담 복구"
                  : "기한 만료 · 정리 대기"}
              </button>
            </div>
          ))}
        </div>
      </details>
      <form
        className="button-row"
        onSubmit={(e) => {
          e.preventDefault();
          void load();
        }}
      >
        <label>
          시작일
          <input
            aria-label="감사 기록 시작일"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label>
          종료일
          <input
            aria-label="감사 기록 종료일"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <button disabled={busy}>기록 조회</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <div style={{ maxHeight: 480, overflowY: "auto" }}>
        {entries.map((e) => (
          <details key={e.id}>
            <summary>
              {new Date(e.createdAt).toLocaleString("ko-KR", {
                timeZone: "Asia/Seoul",
              })}{" "}
              ·{" "}
              {state.users.find((u) => u.id === e.actorId)?.name || "이전 직원"}{" "}
              · {e.text}
            </summary>
            <p>
              환자:{" "}
              {state.patients.find((p) => p.id === e.patientId)?.name ||
                "삭제된 환자"}{" "}
              · 상담 번호: {e.consultationId}
            </p>
            {e.consultationChange && (
              <>
                <p>사유: {e.consultationChange.reason || "별도 입력 없음"}</p>
                {e.consultationChange.fields.map((f) => (
                  <div key={f.field}>
                    <b>{labels[f.field] || f.field}</b>
                    <pre
                      style={{
                        whiteSpace: "pre-wrap",
                        overflowWrap: "anywhere",
                      }}
                    >
                      이전:{" "}
                      {typeof f.before === "string"
                        ? f.before
                        : JSON.stringify(f.before)}
                      {"\n"}이후:{" "}
                      {typeof f.after === "string"
                        ? f.after
                        : JSON.stringify(f.after)}
                    </pre>
                  </div>
                ))}
              </>
            )}
          </details>
        ))}
      </div>
      {!entries.length && !busy && <p>해당 기간의 변경 기록이 없습니다.</p>}
      <button disabled={busy || !next} onClick={() => void load(next!)}>
        이전 기록 50개
      </button>
    </section>
  );
}
