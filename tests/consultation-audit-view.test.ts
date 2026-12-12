import { describe, it, expect } from "vitest";
import {
  auditDate,
  auditFieldLabel,
  auditKind,
  auditValue,
} from "../src/core/consultationAuditView";
import type { Event, User } from "../src/core/model";
const users = [{ id: "staff-id", name: "가상 직원" }] as User[];
describe("readable consultation audit values", () => {
  it("labels nested changed fields and formats amounts", () => {
    expect(auditFieldLabel("quote.lines.0.price")).toBe(
      "견적 · 시술 · 1번 · 판매 단가",
    );
    expect(auditValue("quote.lines.0.price", 123000, users)).toBe("123,000원");
    expect(auditValue("quote.lines.0.quantity", 2, users)).toBe("2");
  });
  it("uses Korea time including midnight rollover", () => {
    expect(auditDate("2026-12-11T15:20:00Z")).toContain("2026. 12. 12.");
    expect(auditDate("2026-12-11T15:20:00Z")).toContain("00:20");
  });
  it("resolves staff and result labels without exposing staff IDs", () => {
    expect(auditValue("ownerId", "staff-id", users)).toBe("가상 직원");
    expect(auditValue("ownerId", "removed-staff", users)).toBe("이전 직원");
    expect(auditValue("status", "P", users)).toBe("성공");
    expect(auditValue("cancelled", false, users)).toBe("취소 안 됨");
  });
  it("renders added objects without internal IDs or image payloads", () => {
    const value = auditValue(
      "quote.lines.0",
      {
        id: "secret-id",
        productId: "product-id",
        name: "가상 시술",
        price: 55000,
        thumbnail: "data:image/jpeg;base64,secret",
      },
      users,
    );
    expect(value).toContain("이름: 가상 시술");
    expect(value).toContain("판매 단가: 55,000원");
    expect(value).not.toMatch(/secret|product-id|data:image/);
    expect(auditValue("documents", ["document-id"], users)).toBe("1개");
    expect(auditValue("memo", undefined, users)).toBe("없음");
  });
  it("classifies audit events", () => {
    for (const [kind, result] of [
      ["consultation.historyDelete", "delete"],
      ["consultation.historyRestore", "restore"],
      ["consultation.reschedule", "time"],
      ["consultation.update", "edit"],
    ])
      expect(auditKind({ kind } as Event)).toBe(result);
  });
});
