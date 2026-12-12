import { jobRoleLabels, type User } from "../core/model";
import { BrandMark } from "./BrandMark";
import "./MemberCard.css";
export function MemberCard({ user }: { user: User }) {
  return (
    <section className="member-card" aria-label="내 직원증">
      <div className="member-brand">
        <BrandMark size={32} />
        <span>
          GRAND CLINIC<small>함께 만드는 더 나은 진료</small>
        </span>
        <span className="member-seal">TEAM MEMBER</span>
      </div>
      <div className="member-person">
        <div className="member-initial" aria-hidden="true">
          {user.name.slice(0, 1)}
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
  );
}
