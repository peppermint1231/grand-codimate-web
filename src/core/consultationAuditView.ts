import type { Event, State } from "./model";
export type AuditKind = "edit" | "time" | "delete" | "restore";
export const auditKindLabels: Record<AuditKind, string> = {
  edit: "내용 수정",
  time: "날짜·시간 변경",
  delete: "상담 삭제",
  restore: "상담 복구",
};
export function auditKind(e: Event): AuditKind {
  return e.kind === "consultation.historyDelete"
    ? "delete"
    : e.kind === "consultation.historyRestore"
      ? "restore"
      : e.kind === "consultation.reschedule"
        ? "time"
        : "edit";
}
export function auditDate(value: string) {
  if (!value) return "없음";
  return Number.isFinite(Date.parse(value))
    ? new Intl.DateTimeFormat("ko-KR", {
        timeZone: "Asia/Seoul",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).format(new Date(value))
    : value;
}
const labels: Record<string, string> = {
  createdAt: "상담일시",
  memo: "상담 메모",
  quote: "견적",
  lines: "시술",
  photos: "사진",
  annotations: "주석",
  documents: "문서",
  ownerId: "상담자",
  authorId: "작성자",
  status: "상담 결과",
  cancelled: "상담 취소",
  historyDeletedAt: "이력 삭제일시",
  appointment: "예약일시",
  attendance: "방문 상태",
  name: "이름",
  label: "옵션",
  unit: "단위",
  quantity: "수량",
  price: "판매 단가",
  regularPrice: "정상 단가",
  customPrice: "상담 단가",
  requiresCustomPrice: "상담 가격 입력 필요",
  tax: "세금 기준",
  discount: "할인",
  kind: "방식",
  value: "값",
  vat: "부가세 기준",
  reason: "사유",
  subtotal: "할인 전 금액",
  discountTotal: "할인 금액",
  supply: "공급가액",
  vatAmount: "부가세",
  total: "합계",
  selected: "선택",
  representative: "대표 사진",
  capturedAt: "촬영일시",
  rotation: "회전",
  crop: "자르기",
  viewportCrop: "화면 자르기",
  tool: "도구",
  text: "내용",
  points: "위치",
  x: "가로 위치",
  y: "세로 위치",
  width: "너비",
  height: "높이",
  color: "색상",
  opacity: "불투명도",
  dashed: "점선",
  font: "글꼴",
  fontSize: "글자 크기",
  box: "영역",
  book: "단가표",
  description: "설명",
  composition: "구성",
  renewalNotice: "연장 안내",
  categorySnapshot: "분류",
  id: "연결 정보",
  mediaId: "원본 연결",
  productId: "상품 연결",
  optionId: "옵션 연결",
  sourceConsultationId: "원본 상담 연결",
  sourcePhotoId: "원본 사진 연결",
  catalogVersion: "단가표 버전",
};
export function auditFieldLabel(field: string) {
  return field
    .split(".")
    .map((p) =>
      /^\d+$/.test(p) ? `${Number(p) + 1}번` : labels[p] || "추가 정보",
    )
    .join(" · ");
}
const moneyFields = new Set([
  "price",
  "regularPrice",
  "customPrice",
  "subtotal",
  "discountTotal",
  "supply",
  "vatAmount",
  "total",
]);
const hiddenKeys = new Set([
  "id",
  "mediaId",
  "productId",
  "optionId",
  "thumbnail",
  "sourceConsultationId",
  "sourcePhotoId",
]);
/** Text-only descriptions: do not expose raw JSON or turn stored URLs into image requests. */
export function auditValue(
  field: string,
  value: unknown,
  users: State["users"],
): string {
  const key = field.split(".").at(-1)!;
  if (value === null || value === undefined || value === "") return "없음";
  if (typeof value === "boolean")
    return key === "cancelled"
      ? value
        ? "취소됨"
        : "취소 안 됨"
      : value
        ? "예"
        : "아니요";
  if (typeof value === "number")
    return (
      new Intl.NumberFormat("ko-KR").format(value) +
      (moneyFields.has(key) ? "원" : key === "rotation" ? "°" : "")
    );
  if (typeof value === "string") {
    if (["ownerId", "authorId"].includes(key))
      return users.find((u) => u.id === value)?.name || "이전 직원";
    if (
      ["createdAt", "appointment", "capturedAt", "historyDeletedAt"].includes(
        key,
      )
    )
      return auditDate(value);
    if (key === "status")
      return (
        ({ P: "성공", H: "보류", F: "실패" } as Record<string, string>)[
          value
        ] || value
      );
    if (hiddenKeys.has(key)) return "연결됨";
    if (field.startsWith("documents")) return "문서 연결됨";
    const values: Record<string, Record<string, string>> = {
      tax: {
        inclusive: "부가세 포함",
        exclusive: "부가세 별도",
        exempt: "면세",
        unknown: "확인 필요",
      },
      vat: { included: "부가세 포함", separate: "부가세 별도" },
      kind: { percent: "정률 할인", amount: "정액 할인" },
      tool: {
        pen: "펜",
        arrow: "화살표",
        rect: "사각형",
        ellipse: "타원",
        text: "글자",
        mosaic: "모자이크",
        stamp: "도장",
      },
    };
    return values[key]?.[value] || value;
  }
  if (Array.isArray(value)) {
    if (!value.length) return "없음";
    if (["documents", "annotations", "points"].includes(key))
      return `${value.length}개`;
    return value
      .map((item, i) => `${i + 1}. ${auditValue(field + "." + i, item, users)}`)
      .join("\n");
  }
  if (typeof value === "object") {
    const entries = Object.entries(value).filter(([k]) => !hiddenKeys.has(k));
    return entries.length
      ? entries
          .map(
            ([k, v]) =>
              `${labels[k] || "추가 정보"}: ${auditValue(field + "." + k, v, users)}`,
          )
          .join("\n")
      : "연결 정보 변경";
  }
  return "내용 변경";
}
