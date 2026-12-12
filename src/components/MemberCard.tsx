import { useRef, useState } from "react";
import { jobRoleLabels, type User } from "../core/model";
import { BrandMark } from "./BrandMark";
import { prepareProfilePhoto } from "../lib/profilePhoto";
import "./MemberCard.css";
const seals = {
  doctor: "MEDICAL TEAM",
  coordinator: "CARE TEAM",
  esthetician: "SKIN CARE",
  desk: "FRONT DESK",
  admin: "GRAND TEAM",
};
export function MemberCard({
  user,
  savePhoto,
}: {
  user: User;
  savePhoto?: (photo: string) => Promise<void>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string | null>(null),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [error, setError] = useState("");
  const photo = draft ?? user.profilePhoto;
  const changed = draft !== null && draft !== (user.profilePhoto || "");
  return (
    <div className="member-profile">
      <section
        className="member-card"
        data-role={user.role}
        aria-label="내 직원증"
      >
        <div className="member-brand">
          <BrandMark size={32} />
          <span>
            GRAND CLINIC<small>함께 만드는 더 나은 진료</small>
          </span>
          <span className="member-seal">{seals[user.role]}</span>
        </div>
        <div className="member-person">
          <div className="member-initial">
            {photo ? (
              <img src={photo} alt={`${user.name} 프로필 사진`} />
            ) : (
              <span aria-hidden="true">{user.name.slice(0, 1)}</span>
            )}
          </div>
          <div>
            <h3>{user.name}</h3>
            <p>
              {user.jobTitle || "그랜드클리닉 구성원"} ·{" "}
              {jobRoleLabels[user.role]}
            </p>
          </div>
        </div>
        <div className="member-footer">
          <span>코디메이트 · 직원 계정</span>
          <span>{user.username}</span>
        </div>
      </section>
      {savePhoto && (
        <div className="member-photo-controls">
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-label="프로필 사진 파일"
            hidden
            disabled={busy}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              setBusy(true);
              setError("");
              setNotice("");
              try {
                setDraft(await prepareProfilePhoto(file));
              } catch (e) {
                setError(
                  e instanceof Error ? e.message : "사진을 읽지 못했습니다.",
                );
              } finally {
                setBusy(false);
              }
            }}
          />
          <div className="member-photo-actions">
            <button disabled={busy} onClick={() => input.current?.click()}>
              {photo ? "사진 변경" : "사진 등록"}
            </button>
            {photo && (
              <button
                disabled={busy}
                onClick={() => {
                  setDraft("");
                  setNotice("");
                  setError("");
                }}
              >
                사진 삭제
              </button>
            )}
            {changed && (
              <>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setError("");
                    setNotice("");
                    try {
                      await savePhoto(draft!);
                      setDraft(null);
                      setNotice(
                        draft
                          ? "프로필 사진을 저장했습니다."
                          : "프로필 사진을 삭제했습니다.",
                      );
                    } catch (e) {
                      setError(
                        e instanceof Error
                          ? e.message
                          : "사진을 저장하지 못했습니다.",
                      );
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {busy ? "저장 중…" : "사진 저장"}
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    setDraft(null);
                    setError("");
                    setNotice("");
                  }}
                >
                  취소
                </button>
              </>
            )}
          </div>
          <p className="small">
            {changed
              ? "미리보기를 확인하고 사진 저장을 눌러주세요."
              : "JPG·PNG·WebP · 얼굴이 중앙에 있는 사진을 선택하세요."}
          </p>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="small">
              {notice}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
