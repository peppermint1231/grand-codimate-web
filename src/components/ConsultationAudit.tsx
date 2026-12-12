import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Info, ShieldCheck } from "lucide-react";
import {
  allowed,
  isAdministrator,
  type State,
  type User,
  type Event,
} from "../core/model";
import {
  canRestoreConsultation,
  recoveryDeadline,
} from "../core/consultationLifecycle";
import {
  auditDate,
  auditFieldLabel,
  auditKind,
  auditKindLabels,
  auditValue,
  type AuditKind,
} from "../core/consultationAuditView";
import { seoulToday } from "../core/appointments";
import { api } from "../lib/api";
import { useAppBack } from "../lib/navigation";
import type { ConsultationSend } from "./ConsultationHistoryTools";
import "./ConsultationAudit.css";

export function ConsultationAudit({
  state,
  user,
  send,
}: {
  state: State;
  user: User;
  send: ConsultationSend;
}) {
  const admin = isAdministrator(user),
    financial = allowed(user, "money.read");
  const [tab, setTab] = useState<"history" | "deleted">("history"),
    [entries, setEntries] = useState<Event[]>([]),
    [next, setNext] = useState<string | null>(null),
    [selected, setSelected] = useState(""),
    [detailOpen, setDetailOpen] = useState(false),
    [query, setQuery] = useState(""),
    [kind, setKind] = useState<AuditKind | "all">("all"),
    [from, setFrom] = useState(() => seoulToday(Date.now() - 30 * 86400000)),
    [to, setTo] = useState(seoulToday),
    [loading, setLoading] = useState(false),
    [restoring, setRestoring] = useState(false),
    [confirming, setConfirming] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [policy, setPolicy] = useState(false),
    [now, setNow] = useState(Date.now),
    [compact, setCompact] = useState(
      () => window.matchMedia("(max-width: 1100px)").matches,
    );
  const request = useRef(0),
    controller = useRef<AbortController | null>(null),
    inFlight = useRef(false),
    detailRef = useRef<HTMLElement>(null),
    confirmedTarget = useRef("");
  const back = () => {
    if (!inFlight.current) {
      setDetailOpen(false);
      setConfirming(false);
    }
  };
  useAppBack(admin && compact && detailOpen, back, 75);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 1100px)"),
      update = () => setCompact(media.matches);
    media.addEventListener("change", update);
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => {
      media.removeEventListener("change", update);
      window.clearInterval(timer);
    };
  }, []);
  const load = useCallback(
    async (before = "") => {
      if (!admin) return;
      controller.current?.abort();
      const current = ++request.current;
      const abort = new AbortController();
      controller.current = abort;
      setError("");
      setLoading(true);
      if (!before) {
        setEntries([]);
        setNext(null);
      }
      try {
        if (from && to && from > to)
          throw new Error(
            "시작일이 종료일보다 늦습니다. 조회 기간을 확인하세요.",
          );
        const d = await api<{ entries: Event[]; next: string | null }>(
          "/consultation-audit?" + new URLSearchParams({ before, from, to }),
          { signal: abort.signal },
        );
        if (request.current !== current) return;
        setEntries((previous) =>
          before
            ? [
                ...new Map(
                  [...previous, ...d.entries].map((e) => [e.id, e]),
                ).values(),
              ]
            : d.entries,
        );
        setNext(d.next);
      } catch (e) {
        if (!abort.signal.aborted && request.current === current)
          setError((e as Error).message);
      } finally {
        if (request.current === current) setLoading(false);
      }
    },
    [admin, user.id, from, to],
  );
  useEffect(() => {
    setSelected("");
    setDetailOpen(false);
    setConfirming(false);
    void load();
    return () => {
      ++request.current;
      controller.current?.abort();
    };
  }, [load]);
  useEffect(() => {
    if (compact && detailOpen)
      detailRef.current?.scrollIntoView({ block: "nearest" });
  }, [compact, detailOpen, selected]);
  const users = useMemo(
    () => new Map(state.users.map((u) => [u.id, u.name])),
    [state.users],
  );
  const patients = useMemo(
    () => new Map(state.patients.map((p) => [p.id, p])),
    [state.patients],
  );
  const consultations = useMemo(
    () => new Map(state.consultations.map((c) => [c.id, c])),
    [state.consultations],
  );
  const staff = (id?: string) => users.get(id || "") || "이전 직원";
  const name = (patientId?: string, consultationId?: string) =>
    patients.get(patientId || "")?.name ||
    consultations.get(consultationId || "")?.patient.name ||
    "환자 정보 없음";
  const matches = (...values: string[]) =>
    !query.trim() ||
    values
      .join(" ")
      .normalize("NFKC")
      .toLocaleLowerCase()
      .includes(query.trim().normalize("NFKC").toLocaleLowerCase());
  const fields = (e: Event) =>
    (e.consultationChange?.fields || []).filter(
      (f) => financial || !f.field.startsWith("quote"),
    );
  const history = entries.filter(
    (e) =>
      (kind === "all" || auditKind(e) === kind) &&
      matches(
        name(e.patientId, e.consultationId),
        staff(e.actorId),
        staff(consultations.get(e.consultationId || "")?.ownerId),
      ),
  );
  const deleted = state.consultations
    .filter((c) => c.historyDeletedAt && !c.historyPurgedAt)
    .sort((a, b) => b.historyDeletedAt!.localeCompare(a.historyDeletedAt!));
  const deletedMatches = deleted.filter((c) => {
    const day = seoulToday(Date.parse(c.historyDeletedAt!));
    return (
      (!from || day >= from) &&
      (!to || day <= to) &&
      (!from || !to || from <= to) &&
      matches(
        name(c.patientId, c.id),
        staff(c.ownerId),
        staff(c.historyDeletedBy),
      )
    );
  });
  const record =
    tab === "history"
      ? history.find((e) => e.id === selected) || history[0]
      : undefined;
  const selectedDeleted =
    deletedMatches.find((c) => c.id === selected) || deletedMatches[0];
  const consult =
    tab === "deleted"
      ? selectedDeleted
      : consultations.get(record?.consultationId || "");
  const person = consult ? patients.get(consult.patientId) : undefined;
  const patientReady = !!person && !person.archived && !person.mergedInto;
  const remaining = consult?.historyDeletedAt
    ? Math.max(0, Math.ceil((recoveryDeadline(consult) - now) / 86400000))
    : 0;
  const canRestore =
    !!consult && canRestoreConsultation(user, consult, now) && patientReady;
  useEffect(() => {
    setConfirming(false);
  }, [consult?.id, consult?.rev, tab]);
  const closeConfirmation = () => {
    setConfirming(false);
    setNotice("");
  };
  const restore = async () => {
    if (!consult || inFlight.current) return;
    inFlight.current = true;
    setRestoring(true);
    setError("");
    setNotice("");
    try {
      if (
        confirmedTarget.current !== `${consult.id}:${consult.rev}` ||
        !canRestoreConsultation(user, consult) ||
        !patientReady
      )
        throw new Error("복구 기한과 환자 상태를 다시 확인하세요.");
      if (
        !(await send(
          "consultation.historyRestore",
          {},
          consult.id,
          consult.rev,
        ))
      )
        throw new Error(
          "복구 완료를 확인하지 못했습니다. 동기화 상태를 확인한 뒤 다시 시도하세요.",
        );
      setNotice("상담을 복구했습니다. 상담이력에서 다시 확인할 수 있습니다.");
      setConfirming(false);
      setDetailOpen(false);
      setSelected("");
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      inFlight.current = false;
      setRestoring(false);
    }
  };
  if (!admin) return null;
  return (
    <section className="consultation-audit" aria-label="상담 변경·삭제 기록">
      <header className="ca-heading">
        <h2>상담 변경·삭제 기록</h2>
        <span>
          <ShieldCheck size={16} /> 관리자 전용
        </span>
      </header>
      <div className="ca-tabs" role="group" aria-label="기록 종류">
        <button
          aria-pressed={tab === "history"}
          disabled={restoring}
          onClick={() => {
            setTab("history");
            setSelected("");
            setDetailOpen(false);
            closeConfirmation();
          }}
        >
          변경 기록
        </button>
        <button
          aria-pressed={tab === "deleted"}
          disabled={restoring}
          onClick={() => {
            setTab("deleted");
            setSelected("");
            setDetailOpen(false);
            closeConfirmation();
          }}
        >
          삭제된 상담 <span>{deleted.length}</span>
        </button>
        <button
          className="ca-policy-button"
          aria-expanded={policy}
          onClick={() => setPolicy(!policy)}
        >
          <Info size={16} /> 보관 기준
        </button>
      </div>
      {policy && (
        <p className="ca-policy">
          삭제 상담은 삭제 시각부터 30일 이내에 관리자만 복구할 수 있습니다.
          이후 서버 본문·사진·의견을 정리하며 수납·환불·서명과 OneDrive 백업은
          보존합니다. 변경·삭제 기록은 기록일부터 달력 기준 3개월 동안
          보관합니다.
        </p>
      )}
      <div className="ca-filters">
        <input
          type="search"
          aria-label="환자·직원 검색"
          placeholder={
            tab === "history"
              ? "불러온 기록에서 환자·직원 검색"
              : "환자·직원 검색"
          }
          value={query}
          disabled={restoring}
          onChange={(e) => {
            setQuery(e.target.value);
            setDetailOpen(false);
            closeConfirmation();
          }}
        />
        {tab === "history" && (
          <select
            aria-label="변경 내용"
            value={kind}
            disabled={restoring}
            onChange={(e) => {
              setKind(e.target.value as typeof kind);
              setDetailOpen(false);
              closeConfirmation();
            }}
          >
            <option value="all">모든 변경</option>
            {Object.entries(auditKindLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        )}
        <div className="ca-range">
          <input
            type="date"
            aria-label="감사 기록 시작일"
            value={from}
            disabled={restoring}
            onChange={(e) => setFrom(e.target.value)}
          />
          <span>–</span>
          <input
            type="date"
            aria-label="감사 기록 종료일"
            value={to}
            disabled={restoring}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        <button disabled={restoring || loading} onClick={() => void load()}>
          새로고침
        </button>
      </div>
      <p className="ca-scope">
        {tab === "history"
          ? `불러온 ${entries.length}건에서 검색합니다. 이전 기록을 불러오면 검색 범위가 늘어납니다.`
          : "조회 기간은 삭제일 기준입니다."}
      </p>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="ca-notice">
          {notice}
        </p>
      )}
      <div
        className={`ca-split ${compact ? "is-compact" : ""} ${detailOpen ? "show-detail" : ""}`}
      >
        <section className="ca-list" aria-label="기록 목록">
          <div className="ca-list-title">
            <span>
              조회 결과{" "}
              {tab === "history" ? history.length : deletedMatches.length}건
            </span>
            <span>최근순</span>
          </div>
          <div className="ca-list-scroll">
            {tab === "history"
              ? history.map((e) => (
                  <button
                    key={e.id}
                    className="ca-entry"
                    disabled={restoring}
                    aria-pressed={record?.id === e.id}
                    onClick={() => {
                      setSelected(e.id);
                      setDetailOpen(true);
                      closeConfirmation();
                    }}
                  >
                    <span className="ca-entry-line">
                      <strong>{name(e.patientId, e.consultationId)}</strong>
                      <span className={`ca-badge ${auditKind(e)}`}>
                        {auditKindLabels[auditKind(e)]}
                      </span>
                    </span>
                    <span className="ca-entry-description">
                      {[
                        ...new Set(
                          fields(e).map((f) =>
                            auditFieldLabel(f.field.split(".")[0]),
                          ),
                        ),
                      ].join(" · ") || e.text}
                    </span>
                    <small>
                      {auditDate(e.createdAt)} · {staff(e.actorId)}
                    </small>
                  </button>
                ))
              : deletedMatches.map((c) => {
                  const days = Math.max(
                    0,
                    Math.ceil((recoveryDeadline(c) - now) / 86400000),
                  );
                  return (
                    <button
                      key={c.id}
                      className="ca-entry"
                      disabled={restoring}
                      aria-pressed={selectedDeleted?.id === c.id}
                      onClick={() => {
                        setSelected(c.id);
                        setDetailOpen(true);
                        closeConfirmation();
                      }}
                    >
                      <span className="ca-entry-line">
                        <strong>{name(c.patientId, c.id)}</strong>
                        <span
                          className={`ca-badge ${days <= 2 ? "delete" : "restore"}`}
                        >
                          {days ? `복구 ${days}일 남음` : "복구 기한 만료"}
                        </span>
                      </span>
                      <span className="ca-entry-description">
                        상담자 {staff(c.ownerId)}
                      </span>
                      <small>
                        {auditDate(c.historyDeletedAt!)} ·{" "}
                        {staff(c.historyDeletedBy)}
                      </small>
                    </button>
                  );
                })}
            {!(tab === "history" ? history.length : deletedMatches.length) && (
              <p className="ca-empty">
                {loading && tab === "history"
                  ? "기록을 불러오고 있습니다."
                  : "조건에 맞는 기록이 없습니다."}
              </p>
            )}
          </div>
          {tab === "history" && (
            <footer className="ca-list-footer">
              <button
                disabled={loading || restoring || !next}
                onClick={() => void load(next!)}
              >
                {loading
                  ? "불러오는 중…"
                  : next
                    ? "이전 기록 50건 불러오기"
                    : "이 기간의 마지막 기록입니다"}
              </button>
            </footer>
          )}
        </section>
        <section
          className="ca-detail"
          aria-label="선택한 기록 상세"
          ref={detailRef}
        >
          {compact && (
            <button className="ca-back" onClick={back} disabled={restoring}>
              <ArrowLeft size={17} /> 목록으로
            </button>
          )}
          {(tab === "history" ? record : consult) ? (
            <>
              <div className="ca-detail-title">
                <span>
                  {tab === "deleted"
                    ? "삭제된 상담"
                    : auditKindLabels[auditKind(record!)]}
                </span>
                <span
                  className={`ca-badge ${tab === "deleted" ? "delete" : auditKind(record!)}`}
                >
                  {tab === "deleted"
                    ? "상담 삭제"
                    : auditKindLabels[auditKind(record!)]}
                </span>
              </div>
              <div className="ca-person">
                <h3>
                  {tab === "deleted"
                    ? name(consult!.patientId, consult!.id)
                    : name(record!.patientId, record!.consultationId)}
                </h3>
                <p>
                  {consult
                    ? `${consult.category} 상담 · 상담자 ${staff(consult.ownerId)}`
                    : "현재 상담 정보가 없습니다."}
                </p>
              </div>
              <dl className="ca-meta">
                <div>
                  <dt>{tab === "deleted" ? "삭제한 직원" : "변경한 직원"}</dt>
                  <dd>
                    {staff(
                      tab === "deleted"
                        ? consult!.historyDeletedBy
                        : record!.actorId,
                    )}
                  </dd>
                </div>
                <div>
                  <dt>{tab === "deleted" ? "삭제일시" : "변경일시"}</dt>
                  <dd>
                    {auditDate(
                      tab === "deleted"
                        ? consult!.historyDeletedAt!
                        : record!.createdAt,
                    )}
                  </dd>
                </div>
                {consult && (
                  <div>
                    <dt>현재 상담일시</dt>
                    <dd>{auditDate(consult.createdAt)}</dd>
                  </div>
                )}
              </dl>
              {tab === "deleted" ? (
                <>
                  <div
                    className={`ca-deadline ${remaining <= 2 ? "urgent" : ""}`}
                  >
                    <strong>
                      {remaining
                        ? `복구 기한 ${remaining}일 남음`
                        : "복구 기한이 지났습니다"}
                    </strong>
                    <span>
                      {auditDate(
                        new Date(recoveryDeadline(consult!)).toISOString(),
                      )}
                      {remaining ? "까지 복구 가능" : " · 서버 자료 정리 대기"}
                    </span>
                  </div>
                  <p className="ca-explanation">
                    복구하면 이 상담이 상담이력에 다시 표시됩니다.
                    수납·환불·서명 기록은 삭제 과정에서도 보존됩니다.
                  </p>
                  {!patientReady && remaining > 0 && (
                    <p className="ca-notice">
                      환자 정보를 먼저 복원해야 이 상담을 복구할 수 있습니다.
                    </p>
                  )}
                  {!confirming ? (
                    <div className="ca-actions">
                      <button
                        className="primary"
                        disabled={!canRestore || restoring}
                        onClick={() => {
                          setNow(Date.now());
                          confirmedTarget.current = `${consult!.id}:${consult!.rev}`;
                          setConfirming(true);
                        }}
                      >
                        이 상담 복구
                      </button>
                    </div>
                  ) : (
                    <div
                      className="ca-confirm"
                      role="group"
                      aria-label="상담 복구 확인"
                    >
                      <strong>
                        {name(consult!.patientId, consult!.id)}님의 상담을
                        복구할까요?
                      </strong>
                      <p>선택한 상담만 복구하며 처리 내역을 기록합니다.</p>
                      <div className="ca-actions">
                        <button
                          disabled={restoring}
                          onClick={() => setConfirming(false)}
                        >
                          취소
                        </button>
                        <button
                          className="primary"
                          disabled={restoring || !canRestore}
                          onClick={() => void restore()}
                        >
                          {restoring ? "복구 중…" : "복구하기"}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="ca-reason">
                    <span>변경 사유</span>
                    <p>
                      {record!.consultationChange?.reason || "별도 입력 없음"}
                    </p>
                  </div>
                  <div className="ca-change-title">
                    <strong>변경 전·후</strong>
                    <span>{fields(record!).length}개 항목</span>
                  </div>
                  {fields(record!).map((f) => (
                    <div className="ca-change" key={f.field}>
                      <h4>{auditFieldLabel(f.field)}</h4>
                      <div className="ca-diff">
                        <div>
                          <span>변경 전</span>
                          <p>{auditValue(f.field, f.before, state.users)}</p>
                        </div>
                        <div className="ca-after">
                          <span>변경 후</span>
                          <p>{auditValue(f.field, f.after, state.users)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                  {!fields(record!).length && (
                    <p className="ca-explanation">
                      표시할 상세 변경값이 없습니다. 처리 사실은 위 기록에서
                      확인하세요.
                    </p>
                  )}
                  {auditKind(record!) === "time" && (
                    <p className="ca-scope">
                      실제 수납·환불일은 변경되지 않았습니다.
                    </p>
                  )}
                </>
              )}
            </>
          ) : (
            <p className="ca-empty">확인할 기록을 선택하세요.</p>
          )}
        </section>
      </div>
    </section>
  );
}
