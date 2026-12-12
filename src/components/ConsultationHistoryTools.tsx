import { useState } from "react";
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
    [error, setError] = useState("");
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
          onClick={() => setEditing(!editing)}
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
              defaultValue={consultationTimeInput(consult.createdAt)}
            />
          </label>
          <label className="field">
            변경 사유
            <textarea name="reason" required maxLength={2000} />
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
