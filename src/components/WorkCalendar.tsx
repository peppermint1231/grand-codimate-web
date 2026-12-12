import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  allowed,
  type Consultation,
  type State,
  type User,
} from "../core/model";
import { calendarDays, shiftCalendar } from "../core/consultationCalendar";
import {
  calendarBuckets,
  combineBuckets,
  type CalendarBucket,
} from "../core/workCalendar";
import { seoulToday, closureReason } from "../core/appointments";
import {
  canManageConsultation,
  consultationTimeInput,
} from "../core/consultationLifecycle";
import {
  ConsultationHistoryTools,
  type ConsultationSend,
} from "./ConsultationHistoryTools";
import { api } from "../lib/api";
import { useAppBack } from "../lib/navigation";
import "./WorkCalendar.css";
const money = (n: number) => new Intl.NumberFormat("ko-KR").format(n) + "원";
const clock = (c: Consultation) => consultationTimeInput(c.createdAt).slice(11);
const result = (c: Consultation) =>
  c.cancelled ? "취소" : { P: "성공", H: "보류", F: "실패" }[c.status];
export function WorkCalendar({
  state,
  user,
  send,
  open,
  active = true,
}: {
  state: State;
  user: User;
  send: ConsultationSend;
  open: (c: Consultation) => void;
  active?: boolean;
}) {
  const [view, setView] = useState<"day" | "week" | "month" | "year">("week"),
    [day, setDay] = useState(seoulToday),
    [revenue, setRevenue] = useState<"cash" | "contract">("cash"),
    [selected, setSelected] = useState(""),
    [filter, setFilter] = useState(""),
    [closures, setClosures] = useState<string[]>([]),
    [closureError, setClosureError] = useState("");
  const financial = allowed(user, "money.read"),
    permitted = allowed(user, "stats.read");
  const buckets = useMemo(
    () => calendarBuckets(state, financial),
    [state, financial],
  );
  useEffect(() => {
    if (!permitted) return;
    let current = true;
    api("/calendar/closures")
      .then((d) => {
        if (current) setClosures(d.dates);
      })
      .catch(() => {
        if (current) setClosureError("병원 휴진일을 불러오지 못했습니다.");
      });
    return () => {
      current = false;
    };
  }, [permitted]);
  useAppBack(active && !!selected, () => setSelected(""), 80);
  const detail = state.consultations.find(
    (c) => c.id === selected && !c.historyDeletedAt,
  );
  if (!permitted)
    return (
      <div className="card">캘린더를 보려면 통계 열람 권한이 필요합니다.</div>
    );
  const get = (d: string) =>
    buckets.get(d) || {
      day: d,
      consultations: [],
      success: 0,
      total: 0,
      held: 0,
      cash: 0,
      contract: 0,
    };
  const days = view === "year" ? [] : calendarDays(day, view);
  const months = Array.from(
    { length: 12 },
    (_, i) => `${day.slice(0, 4)}-${String(i + 1).padStart(2, "0")}`,
  );
  const yearMonth = (m: string) =>
    combineBuckets([...buckets.values()].filter((b) => b.day.startsWith(m)));
  const total = combineBuckets(
    view === "year" ? months.map(yearMonth) : days.filter(Boolean).map(get),
  );
  const max = Math.max(
    1,
    ...(view === "year"
      ? months.map(yearMonth)
      : days.filter(Boolean).map(get)
    ).map((b) => Math.abs(b[revenue])),
  );
  const heat = (b: CalendarBucket): CSSProperties => ({
    background:
      financial && b[revenue] > 0
        ? `rgba(28,114,98,${0.035 + (0.19 * b[revenue]) / max})`
        : undefined,
  });
  const summary = (b: CalendarBucket) => (
    <>
      <strong>
        {b.success}/{b.total}건{" "}
        <span>· {b.total ? Math.round((b.success / b.total) * 100) : 0}%</span>
      </strong>
      <small>
        보류 {b.held}건{financial && ` · ${money(b[revenue])}`}
      </small>
    </>
  );
  const holiday = (d: string) => {
    const label = closureReason(d, closures);
    return label.includes("업데이트") ? "공휴일 미확인" : label;
  };
  const cards = (rows: Consultation[]) =>
    rows
      .filter((c) => !filter || c.status === filter)
      .map((c) => (
        <button
          key={c.id}
          className={`wc-record ${c.cancelled ? "cancelled" : c.status}`}
          onClick={() => setSelected(c.id)}
        >
          <span>
            <b>
              {clock(c)} ·{" "}
              {state.patients.find((p) => p.id === c.patientId)?.name ||
                c.patient.name}
            </b>
            <em>{result(c)}</em>
          </span>
          <span>
            {c.quote.lines.map((l) => l.name).join(" · ") ||
              c.category + " 상담"}
          </span>
          <small>
            상담자{" "}
            {state.users.find((u) => u.id === c.ownerId)?.name || "이전 직원"}
            {financial && c.quote.total > 0 ? ` · ${money(c.quote.total)}` : ""}
          </small>
        </button>
      ));
  return (
    <section className="work-calendar" aria-label="업무 캘린더">
      <div className="wc-toolbar">
        <h1>캘린더</h1>
        <div className="button-row wc-dates">
          <button
            aria-label="이전 기간"
            onClick={() =>
              setDay(
                view === "year"
                  ? `${Number(day.slice(0, 4)) - 1}-01-01`
                  : shiftCalendar(day, view, -1),
              )
            }
          >
            이전
          </button>
          <input
            aria-label="기준 날짜"
            type="date"
            value={day}
            onChange={(e) => {
              if (e.target.value) setDay(e.target.value);
            }}
          />
          <button
            aria-label="다음 기간"
            onClick={() =>
              setDay(
                view === "year"
                  ? `${Number(day.slice(0, 4)) + 1}-01-01`
                  : shiftCalendar(day, view, 1),
              )
            }
          >
            다음
          </button>
          <button onClick={() => setDay(seoulToday())}>오늘</button>
        </div>
        {financial && (
          <label className="wc-revenue">
            매출 기준{" "}
            <select
              value={revenue}
              onChange={(e) =>
                setRevenue(e.target.value as "cash" | "contract")
              }
            >
              <option value="cash">순수납</option>
              <option value="contract">계약금액</option>
            </select>
          </label>
        )}
      </div>
      <div className="wc-summary">
        {summary(total)}
        <span className="wc-legend">
          성공 <i className="P" /> 보류 <i className="H" /> 실패{" "}
          <i className="F" />
        </span>
      </div>
      {closureError && <p role="status">{closureError}</p>}
      <div className="wc-controls">
        {(view === "day" || view === "week") && (
          <div
            className="button-row wc-filters"
            role="group"
            aria-label="상담 결과 필터"
          >
            {[
              ["", "전체"],
              ["P", "성공"],
              ["H", "보류"],
              ["F", "실패"],
            ].map(([v, label]) => (
              <button
                key={v}
                aria-pressed={filter === v}
                className={filter === v ? "active" : ""}
                onClick={() => setFilter(v)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <div
          className="button-row wc-views"
          role="group"
          aria-label="캘린더 보기"
        >
          {(
            [
              ["day", "일간"],
              ["week", "주간"],
              ["month", "월간"],
              ["year", "연간"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              aria-pressed={view === key}
              className={view === key ? "active" : ""}
              onClick={() => setView(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {view === "day" && (
        <>
          <h2 className="wc-date-heading">
            {day} <small>{holiday(day)}</small>
          </h2>
          <div className="wc-day">
            {[false, true].map((pm) => {
              const rows = get(day).consultations.filter(
                (c) => Number(clock(c).slice(0, 2)) >= 12 === pm,
              );
              return (
                <section key={String(pm)}>
                  <h3>
                    {pm ? "오후" : "오전"} · {rows.length}건
                  </h3>
                  <div
                    className="wc-scroll"
                    tabIndex={0}
                    aria-label={`${pm ? "오후" : "오전"} 상담 목록`}
                  >
                    {cards(rows)}
                    {!rows.length && (
                      <p className="wc-empty">상담이 없습니다.</p>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}
      {view === "week" && (
        <div className="wc-week">
          {days.map((d) => (
            <section key={d}>
              <button
                className="wc-day-heading"
                onClick={() => {
                  setDay(d);
                  setView("day");
                }}
              >
                <b>
                  {Number(d.slice(5, 7))}/{Number(d.slice(8))}{" "}
                  {"일월화수목금토"[new Date(d + "T12:00:00Z").getUTCDay()]}
                </b>
                <small className="wc-holiday">{holiday(d) || "\u00a0"}</small>
                {summary(get(d))}
              </button>
              <div
                className="wc-scroll"
                tabIndex={0}
                aria-label={`${d} 상담 목록`}
              >
                {cards(get(d).consultations)}
                {!get(d).consultations.length && (
                  <p className="wc-empty">상담 없음</p>
                )}
              </div>
            </section>
          ))}
        </div>
      )}
      {view === "month" && (
        <div className="wc-month">
          {[..."일월화수목금토"].map((w) => (
            <b className="wc-weekday" key={w}>
              {w}
            </b>
          ))}
          {days.map((d, i) =>
            d ? (
              <button
                key={d}
                style={heat(get(d))}
                className={d === seoulToday() ? "wc-today" : ""}
                onClick={() => {
                  setDay(d);
                  setView("day");
                }}
              >
                <b>{Number(d.slice(8))}</b>
                <small className="wc-holiday">{holiday(d) || "\u00a0"}</small>
                {summary(get(d))}
              </button>
            ) : (
              <div key={i} />
            ),
          )}
        </div>
      )}
      {view === "year" && (
        <div className="wc-year">
          {months.map((m) => (
            <button
              key={m}
              style={heat(yearMonth(m))}
              onClick={() => {
                setDay(m + "-01");
                setView("month");
              }}
            >
              <h2>{Number(m.slice(5))}월</h2>
              {summary(yearMonth(m))}
            </button>
          ))}
        </div>
      )}
      <p className="small">
        성공/전체는 보류를 포함하며 취소·삭제된 상담은 제외합니다. 상담
        실적·계약금액은 상담일, 순수납은 수납·환불일 기준입니다. 삭제된 상담의
        계약금액·수납은 보존합니다. 다음날 완료해도 상담일은 유지됩니다.
      </p>
      {active && detail && (
        <div className="overlay" onClick={() => setSelected("")}>
          <section
            className="modal wc-detail"
            role="dialog"
            aria-modal="true"
            aria-label="상담 상세"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="section-title">
              <h2>
                {state.patients.find((p) => p.id === detail.patientId)?.name ||
                  detail.patient.name}{" "}
                · {result(detail)}
              </h2>
              <button onClick={() => setSelected("")}>닫기</button>
            </div>
            <p>
              {consultationTimeInput(detail.createdAt).replace("T", " ")} ·{" "}
              {detail.category}
            </p>
            <p>
              상담자:{" "}
              {state.users.find((u) => u.id === detail.ownerId)?.name ||
                "이전 직원"}
            </p>
            <p>
              시술:{" "}
              {detail.quote.lines
                .map((l) => l.name + " " + l.label)
                .join(" · ") || "미입력"}
            </p>
            <p style={{ whiteSpace: "pre-wrap" }}>
              상담 메모: {detail.memo || "없음"}
            </p>
            <p>
              예약: {detail.appointment || "없음"} · {detail.attendance}
            </p>
            {financial && <p>계약금액: {money(detail.quote.total)}</p>}
            <button className="primary" onClick={() => open(detail)}>
              {canManageConsultation(user, detail) ? "상담 수정" : "상담 열기"}
            </button>
            <ConsultationHistoryTools
              consult={detail}
              user={user}
              send={send}
              deleted={() => setSelected("")}
            />
          </section>
        </div>
      )}
    </section>
  );
}
