import { useRef, useState } from "react";
import {
  canManageConsultation,
  consultationTimeInput,
} from "../core/consultationLifecycle";
import type { Consultation, User } from "../core/model";
export type ConsultationSend = (
  type: string,
  payload: Record<string, unknown>,
  id?: string,
  rev?: number,
) => Promise<boolean>;
const timeChangeReasons = [
  "날짜 입력 오류",
  "시간 입력 오류",
  "실제 상담일시로 정정",
  "이전 상담 기록 입력",
];
export function ConsultationHistoryTools({
  consult,
  user,
  send,
  disabled = false,
  deleted,
}: {
  consult: Consultation;
  user: User;
  send: ConsultationSend;
  disabled?: boolean;
  deleted: () => void;
}) {
  const [editing, setEditing] = useState(false),
    [busy, setBusy] = useState(false),
    [reason, setReason] = useState(""),
    [error, setError] = useState("");
  const reasonInput = useRef<HTMLTextAreaElement>(null);
  if (!canManageConsultation(user, consult)) return null;
  const run = async (task: () => Promise<boolean>) => {
    setBusy(true);
    setError("");
    try {
      if (await task()) setEditing(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="consultation-history-tools">
      <div className="button-row">
        <button
          type="button"
          disabled={disabled || busy}
          onClick={() => {
            if (!editing) setReason("");
            setEditing(!editing);
          }}
        >
          날짜·시간 변경
        </button>
        <button
          type="button"
          className="danger"
          disabled={disabled || busy}
          onClick={() => {
            if (
              window.confirm(
                "상담이력을 삭제할까요? 30일 동안 관리자만 복구할 수 있습니다. 이후 서버의 상담 본문·사진은 자동 영구삭제됩니다. 수납·환불·서명과 OneDrive 백업은 보존됩니다.",
              )
            )
              void run(async () => {
                const ok = await send("consultation.historyDelete", {
                  items: [{ id: consult.id, rev: consult.rev }],
                });
                if (ok) deleted();
                return ok;
              });
          }}
        >
          상담 삭제
        </button>
      </div>
      {editing && (
        <form
          className="card"
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            void run(() =>
              send(
                "consultation.reschedule",
                { date: d.get("date"), reason: d.get("reason") },
                consult.id,
                consult.rev,
              ),
            );
          }}
        >
          <label className="field">
            상담 날짜·시간 (한국 시간)
            <input
              type="datetime-local"
              name="date"
              required
              disabled={busy || disabled}
              defaultValue={consultationTimeInput(consult.createdAt)}
            />
          </label>
          <div
            className="consultation-reason-presets"
            role="group"
            aria-label="자주 쓰는 변경 사유"
          >
            {timeChangeReasons.map((preset) => (
              <button
                type="button"
                key={preset}
                disabled={busy || disabled}
                aria-pressed={
                  reason === preset || reason.startsWith(preset + "\n")
                }
                onClick={() => {
                  const previous = timeChangeReasons.find(
                    (p) => reason === p || reason.startsWith(p + "\n"),
                  );
                  const detail = previous
                    ? reason.slice(previous.length).trimStart()
                    : reason.trim();
                  const next = preset + (detail ? "\n" + detail : "");
                  if (next.length > 2000) {
                    setError("변경 사유는 2,000자 이내로 입력하세요.");
                    return;
                  }
                  setError("");
                  setReason(next);
                  reasonInput.current?.focus();
                }}
              >
                {preset}
              </button>
            ))}
          </div>
          <label className="field">
            변경 사유
            <textarea
              ref={reasonInput}
              name="reason"
              required
              maxLength={2000}
              disabled={busy || disabled}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="위에서 선택하거나 사유를 직접 입력하세요. 필요한 설명을 덧붙일 수 있습니다."
            />
          </label>
          <p className="small">
            상담 실적의 날짜가 변경됩니다. 수납·환불일은 유지되며 관리자가 변경
            내역을 확인합니다.
          </p>
          <div className="button-row">
            <button className="primary" disabled={busy || disabled}>
              변경 저장
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setEditing(false)}
            >
              취소
            </button>
          </div>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
