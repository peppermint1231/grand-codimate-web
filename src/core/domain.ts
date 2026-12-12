import {
  isEmptyConsultation,
  canManageConsultation,
  canRestoreConsultation,
  consultationAudit,
  parseConsultationTime,
} from "./consultationLifecycle";
import {
  deletionItemsSchema,
  deletionScopeSchema,
  normalizedDeletionScope,
  applyPatientPurge,
} from "./patientDeletion";
import { discoverySettingsSchema } from "./discoverySettings";
import { patientIdentityKey } from "./patientIdentity";
import { importedRevenue } from "./patientHistory";
import {
  patientImportSchema,
  patientEnrichmentSchema,
  addressRegionSchema,
} from "./patientImport";
import { regionFromAddress } from "./addressRegion";
import { packagePlanSchema } from "./packageBuilder";
import { parsePackageSchedule, optionSessionCount } from "./packageSchedule";
import { gradeBenefitsSchema, reconcileGradeBenefits } from "./gradeBenefits";
import {
  pointAllocations,
  refundPointCredits,
  expirePoints,
} from "./pointLedger";
import {
  activeMoneyRows,
  pointBalance,
  reconcileVip,
  vipAccount,
  vipPolicy,
} from "./vipPoints";
import { patientConsentBody, patientChecksFor } from "./consentPatientCopy";
import {
  catalogApplyGuard,
  catalogApplyGuardSchema,
  sameCatalogContent,
} from "./catalogApply";
import { productReviewIssues } from "./catalogProducts";
import { insuranceInfoSchema } from "./insuranceCatalog";
import { supplementDetailedConsentBody } from "./consentDetailedPrecautions";
import { supplementConsentChecks } from "./consentPrecautions";
import {
  treatmentConsentDrafts,
  CONSENT_DRAFT_REVISION,
  consentPublishIssues,
} from "./treatmentConsents";
import type { Opinion } from "./model";
import {
  offeringSchema,
  offeringErrors,
  productComposition,
} from "./offerings";
import {
  QUOTE_CONSENT_TEXT,
  QUOTE_CONSENT_VERSION,
  quoteContentHash,
  validQuoteConsent,
} from "./quoteConsent";
import { hasOpinionAnswer } from "./opinions";
import {
  catalogRegularPrice,
  catalogDiscount,
  linePrices,
  quoteLinePrices,
  discountValue,
} from "./quotePrices";
import {
  mergeHomepageCatalog,
  homepageSyncOptionsSchema,
  activateHomepageCatalog,
  independentBeautyCatalog,
  websitePagesSchema,
  websiteListingSchema,
  workingCatalog,
} from "./websiteCatalog";
import {
  eventAvailability,
  safeEventImage,
  MAX_WEBSITE_POSTERS,
  EVENT_ORIGIN,
  EVENT_LIST_URL,
} from "./eventCatalog";
import { isAdministrator, canUseExecutiveFeatures } from "./model";
import { catalogChanges } from "./catalogHistory";
import { folderError, productFolderPaths } from "./catalogFolders";
import { safeName } from "./storagePaths";
import { z } from "zod";
import {
  allowed,
  productCategory,
  emptyQuote,
  latestCatalog,
  latestCatalogs,
  catalogBook,
  catalogBooks,
  type State,
  type User,
  type Command,
  type Permission,
  type Quote,
  type Discount,
  type Line,
  type Patient,
  type Consultation,
  type Catalog,
  type Ledger,
  type Photo,
} from "./model";
export class DomainError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function ensure(ok: unknown, msg: string, status = 400): asserts ok {
  if (!ok) throw new DomainError(msg, status);
}
const amount = z.number().int().min(0).max(1_000_000_000);
const discountSchema = z.object({
  kind: z.enum(["amount", "percent"]),
  value: z.number().min(0).max(1_000_000_000),
});
const patientSchema = z.object({
  intakeKind: z.enum(["beauty", "medical"]).optional(),
  addressRegion: addressRegionSchema.optional(),
  acquisitionSource: z.string().trim().max(80).optional(),
  name: z.string().trim().min(1).max(80),
  sex: z.enum(["M", "F", "U"]),
  dob: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine(
      (v) =>
        !Number.isNaN(Date.parse(v)) &&
        new Date(v).toISOString().slice(0, 10) === v &&
        v <= new Date().toISOString().slice(0, 10),
      "생년월일을 확인하세요",
    ),
  phone: z
    .string()
    .transform((x) => x.replace(/\D/g, ""))
    .refine((x) => /^\d{9,11}$/.test(x), "전화번호를 확인하세요"),
  address: z.string().trim().min(1).max(160),
});
function discountOf(base: number, d: Discount) {
  ensure(Number.isFinite(d.value) && d.value >= 0, "할인을 확인하세요");
  ensure(
    d.kind !== "percent" || d.value <= 100,
    "할인은 100% 이하로 입력하세요",
  );
  const v = discountValue(base, d);
  ensure(v <= base, "할인이 금액보다 큽니다");
  return v;
}
export function calculate(
  lines: Line[],
  discount: Discount,
  vat: "included" | "separate",
  reason = "",
): Quote {
  const bases = lines.map((l) => {
    ensure(
      ["exclusive", "inclusive", "exempt"].includes(l.tax),
      `${l.name}: 부가세 기준을 확인하세요`,
    );
    ensure(
      Number.isFinite(l.quantity) && l.quantity > 0 && l.quantity <= 1000,
      "수량을 확인하세요",
    );
    ensure(
      !l.requiresCustomPrice || l.customPrice !== undefined,
      `${l.name}: 상담 가격을 입력하세요`,
    );
    amount.parse(l.price);
    if (l.regularPrice !== undefined) {
      amount.parse(l.regularPrice);
      ensure(l.regularPrice >= l.price, "정가는 판매가 이상이어야 합니다");
    }
    if (l.customPrice !== undefined) amount.parse(l.customPrice);
    const b = linePrices(l).sale;
    return b - discountOf(b, l.discount);
  });
  const subtotal = lines.reduce((s, l) => s + linePrices(l).regular, 0),
    net = bases.reduce((a, b) => a + b, 0),
    global = discountOf(net, discount);
  const prices = quoteLinePrices(lines, discount);
  let supply = 0,
    vatAmount = 0;
  lines.forEach((l, i) => {
    const value = prices[i].discounted;
    if (l.tax === "exempt") supply += value;
    else if (l.tax === "inclusive" || vat === "included") {
      const tax = Math.round(value / 11);
      supply += value - tax;
      vatAmount += tax;
    } else {
      supply += value;
      vatAmount += Math.round(value * 0.1);
    }
  });
  return {
    lines,
    discount,
    vat,
    reason,
    subtotal,
    discountTotal: subtotal - net + global,
    supply,
    vatAmount,
    total: supply + vatAmount,
  };
}
export function renewalQuote(
  source: Consultation,
  catalog: Catalog | Catalog[] | undefined,
  id: string,
): Quote {
  ensure(
    source.kind !== "interim" && source.quote.lines.length > 0,
    "시술 견적이 있는 기존 상담을 선택하세요",
  );
  const lines = source.quote.lines.map((old, index) => {
    const catalogs = Array.isArray(catalog)
      ? catalog
      : catalog
        ? [catalog]
        : [];
    const matches = catalogs.filter(
      (c) =>
        (!old.book || catalogBook(c) === old.book) &&
        c.products.some((p) => p.id === old.productId && p.active),
    );
    const matchedCatalog = matches.length === 1 ? matches[0] : undefined;
    const product = matchedCatalog?.products.find(
      (x) => x.id === old.productId && x.active,
    );
    const option = product?.options.find(
      (x) =>
        x.id === old.optionId &&
        x.price !== null &&
        x.priceKind !== "quote" &&
        x.tax !== "unknown",
    );
    if (
      !product ||
      !option ||
      eventAvailability(product.webEvent) !== "current"
    )
      return {
        ...old,
        id: `${id}-${index}`,
        catalogVersion: old.catalogVersion || source.catalogVersion,
        price: old.customPrice ?? old.price,
        customPrice: undefined,
        requiresCustomPrice: undefined,
        renewalNotice:
          "현재 판매 단가를 찾을 수 없어 이전 상담의 단가·부가세를 적용했습니다. 장바구니에서 확인하거나 변경하세요.",
        discount: { kind: "amount" as const, value: 0 },
      };
    return {
      ...old,
      customPrice: undefined,
      requiresCustomPrice: undefined,
      renewalNotice: undefined,
      id: `${id}-${index}`,
      catalogVersion: matchedCatalog!.version,
      book: catalogBook(matchedCatalog!),
      name: product.name,
      label: option.label,
      price: option.price!,
      regularPrice: catalogRegularPrice(product, option),
      tax: option.tax,
      unit: option.unit,
      description: product.description,
      composition: productComposition(product, option),
      discount: { kind: "amount" as const, value: 0 },
    };
  });
  return calculate(lines, { kind: "amount", value: 0 }, source.quote.vat);
}
export const activeLedger = activeMoneyRows;

export function ledgerAvailable(
  s: State,
  consultationId: string,
  kind: "receipt" | "refund",
  originalId = "",
) {
  const c = s.consultations.find((x) => x.id === consultationId);
  if (!c || c.status !== "P") return 0;
  const rows = activeLedger(s).filter(
    (x) => x.consultationId === consultationId,
  );
  if (kind === "refund") {
    const original = rows.find(
      (x) => x.id === originalId && x.kind === "receipt",
    );
    return original
      ? Math.max(
          0,
          original.amount -
            rows
              .filter((x) => x.kind === "refund" && x.originalId === originalId)
              .reduce((n, x) => n + x.amount, 0),
        )
      : 0;
  }
  return c.cancelled
    ? 0
    : Math.max(
        0,
        c.quote.total -
          rows.reduce(
            (n, x) => n + (x.kind === "receipt" ? x.amount : -x.amount),
            0,
          ),
      );
}
export function metrics(s: State, patientId: string) {
  const opening = importedRevenue(s.patients.find((p) => p.id === patientId));
  const entries = activeLedger(s).filter((l) => l.patientId === patientId);
  const receipts = entries
      .filter((l) => l.kind === "receipt" && l.tender !== "points")
      .reduce((a, l) => a + l.amount, 0),
    refunds = entries
      .filter((l) => l.kind === "refund" && l.tender !== "points")
      .reduce((a, l) => a + l.amount, 0);
  const contracts = s.consultations.filter(
    (c) => c.patientId === patientId && c.status === "P" && !c.cancelled,
  );
  const contract = contracts.reduce((a, c) => a + c.quote.total, 0);
  const outstanding = contracts.reduce((sum, c) => {
    const net = entries
      .filter((l) => l.consultationId === c.id)
      .reduce((a, l) => a + (l.kind === "receipt" ? l.amount : -l.amount), 0);
    return sum + Math.max(0, c.quote.total - net);
  }, 0);
  return {
    contract: contract + opening,
    receipts,
    refunds,
    revenue: opening + receipts - refunds,
    outstanding,
  };
}
export function gradeFor(s: State, p: Patient) {
  const grades = s.policies[0]?.grades || [];
  const membership = vipAccount(s, p.id);
  const vip = membership
    ? grades.find((g) => g.name.toUpperCase() === "VIP") || {
        id: "vip",
        name: "VIP",
        color: "#145d55",
        minimum: vipPolicy(s).minimumRevenue,
      }
    : undefined;
  const override =
    p.gradeOverride && grades.find((g) => g.id === p.gradeOverride!.gradeId);
  if (override && (!vip || override.minimum >= vip.minimum))
    return { ...override, manual: true };
  const r = metrics(s, p.id).revenue;
  const g = [...grades]
    .sort((a, b) => b.minimum - a.minimum)
    .find((g) => r >= g.minimum);
  if (vip && (!g || g.minimum <= vip.minimum)) return { ...vip, manual: false };
  return g
    ? { ...g, manual: false }
    : {
        id: "none",
        name: "미분류",
        color: "#84918b",
        minimum: 0,
        manual: false,
      };
}
export function duplicates(
  s: State,
  p: { name: string; dob: string; phone: string },
) {
  const key = patientIdentityKey(p);
  return s.patients.filter(
    (x) =>
      !x.registrationPending &&
      !x.mergedInto &&
      !x.archived &&
      !!key &&
      patientIdentityKey(x) === key,
  );
}
export function patientFor(s: State, id: string) {
  let p = s.patients.find((p) => p.id === id);
  const seen = new Set<string>();
  while (p?.mergedInto && !seen.has(p.id)) {
    seen.add(p.id);
    p = s.patients.find((x) => x.id === p!.mergedInto);
  }
  return p;
}
export function consentContent(c: Consultation) {
  return JSON.stringify({
    patient: c.patient,
    category: c.category,
    quote: c.quote,
    memo: c.memo,
    photos: c.photos,
  });
}
export async function sha(value: string) {
  return [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  ]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}
const photoSchema = z.object({
  id: z.string().min(1),
  name: z.string().max(200),
  mediaId: z.string().min(1),
  selected: z.boolean(),
  rotation: z.number().finite().min(-360).max(360),
  capturedAt: z.string().datetime().optional(),
  thumbnail: z
    .string()
    .max(60000)
    .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/)
    .optional(),
  sourceConsultationId: z.string().optional(),
  sourcePhotoId: z.string().optional(),
  representative: z.boolean().optional(),
  viewportCrop: z
    .object({
      x: z.number().min(0).max(1),
      y: z.number().min(0).max(1),
      width: z.number().positive().max(1),
      height: z.number().positive().max(1),
    })
    .refine(
      (b) => b.x + b.width <= 1.000001 && b.y + b.height <= 1.000001,
      "자르기 영역을 확인하세요",
    )
    .optional(),
  crop: z
    .object({
      x: z.number().min(0).max(1),
      y: z.number().min(0).max(1),
      width: z.number().positive().max(1),
      height: z.number().positive().max(1),
    })
    .optional(),
  annotations: z
    .array(
      z.object({
        id: z.string(),
        tool: z.enum([
          "pen",
          "arrow",
          "rect",
          "ellipse",
          "text",
          "mosaic",
          "stamp",
        ]),
        points: z
          .array(
            z.object({
              x: z.number().min(0).max(1),
              y: z.number().min(0).max(1),
            }),
          )
          .max(10000),
        color: z.string().regex(/^#[a-fA-F0-9]{6}$/),
        width: z.number().min(1).max(30),
        text: z.string().max(500).optional(),
        authorId: z.string(),
        dashed: z.boolean().optional(),
        opacity: z.number().min(0).max(1).optional(),
        font: z
          .enum(["sans", "serif", "mono", "gaegu", "jua", "pen"])
          .optional(),
        fontSize: z.number().min(6).max(500).optional(),
        box: z
          .object({
            width: z.number().positive().max(1),
            height: z.number().positive().max(1),
          })
          .optional(),
      }),
    )
    .max(1000),
});
export function validateCatalog(c: Catalog, posting = false) {
  ensure(
    c &&
      c.schemaVersion === 1 &&
      Array.isArray(c.products) &&
      Array.isArray(c.references),
    "단가표 형식을 확인하세요",
  );
  ensure(!c.book || catalogBooks.includes(c.book), "단가표 구분을 확인하세요");
  if (c.websiteImport)
    ensure(
      catalogBook(c) !== "보험" &&
        c.websiteImport.sourceUrl === EVENT_LIST_URL &&
        !Number.isNaN(Date.parse(c.websiteImport.checkedAt)) &&
        Number.isInteger(c.websiteImport.pageCount) &&
        c.websiteImport.pageCount > 0 &&
        Number.isInteger(c.websiteImport.offerCount) &&
        c.websiteImport.offerCount > 0,
      "홈페이지 갱신 정보를 확인하세요",
    );
  if (c.eventImport)
    ensure(
      catalogBook(c) === "이벤트" &&
        c.eventImport.sourceUrl === EVENT_LIST_URL &&
        !Number.isNaN(Date.parse(c.eventImport.checkedAt)) &&
        Number.isInteger(c.eventImport.eventCount) &&
        Number.isInteger(c.eventImport.offerCount),
      "이벤트 갱신 정보를 확인하세요",
    );
  const error = folderError(c);
  ensure(!error, error || "폴더를 확인하세요");
  const ids = new Set<string>();
  for (const p of c.products) {
    if (p.insurance) insuranceInfoSchema.parse(p.insurance);
    if (p.offering) {
      const errors = offeringErrors(p.offering);
      ensure(!errors.length, `${p.name}: ${errors.join(" / ")}`);
      p.offering = offeringSchema.parse(p.offering);
    }
    ensure(
      !p.careCategory || ["미용", "보험"].includes(p.careCategory),
      "상담 구분을 확인하세요",
    );
    ensure(
      typeof p.id === "string" &&
        p.id &&
        typeof p.name === "string" &&
        p.name.trim() &&
        typeof p.category === "string" &&
        p.category.trim() &&
        !ids.has(p.id),
      "상품 ID·이름·분류가 없거나 중복되었습니다",
    );
    ids.add(p.id);
    ensure(
      typeof p.description === "string" &&
        typeof p.composition === "string" &&
        Array.isArray(p.sources) &&
        typeof p.active === "boolean" &&
        (p.publicVisible === undefined || typeof p.publicVisible === "boolean"),
      "상품 설명·구성·출처·사용 여부를 확인하세요",
    );
    if (p.websiteListings)
      z.array(websiteListingSchema).max(1000).parse(p.websiteListings);
    if (p.webEvent) {
      const e = p.webEvent;
      ensure(
        e.offerName === undefined || typeof e.offerName === "string",
        "상품 원문 이름을 확인하세요",
      );
      ensure(
        e.offerDescription === undefined ||
          typeof e.offerDescription === "string",
        "상품 원문 설명을 확인하세요",
      );
      ensure(
        e.provider === "grand4" &&
          /^\d{1,10}$/.test(e.eventId) &&
          /^\d{1,10}$/.test(e.offerId),
        "이벤트 원본 ID를 확인하세요",
      );
      ensure(
        typeof e.url === "string" &&
          e.url.startsWith(EVENT_ORIGIN + "/clinicPrice/clinicView.php?"),
        "이벤트 출처 주소를 확인하세요",
      );
      ensure(
        Array.isArray(e.posterUrls) &&
          e.posterUrls.length <= MAX_WEBSITE_POSTERS &&
          e.posterUrls.every(
            (u) => typeof u === "string" && safeEventImage(u) === u,
          ),
        "이벤트 포스터 링크를 확인하세요",
      );
      for (const value of [e.regularPrice, e.salePrice])
        if (value !== null) amount.parse(value);
      if (e.discountRate !== null)
        z.number().min(0).max(100).parse(e.discountRate);
      for (const date of [e.startsOn, e.endsOn])
        if (date !== undefined)
          ensure(
            /^20\d{2}-\d{2}-\d{2}$/.test(date) &&
              !Number.isNaN(Date.parse(date)) &&
              new Date(date).toISOString().slice(0, 10) === date,
            "이벤트 날짜를 확인하세요",
          );
      ensure(
        !e.startsOn || !e.endsOn || e.startsOn <= e.endsOn,
        "이벤트 기간을 확인하세요",
      );
      ensure(
        typeof e.eventName === "string" &&
          (e.categoryName === undefined || typeof e.categoryName === "string"),
        "홈페이지 배너·분류 정보를 확인하세요",
      );
      ensure(
        typeof e.period === "string" &&
          typeof e.eventName === "string" &&
          typeof e.priceText === "string" &&
          typeof e.sourceSignature === "string" &&
          typeof e.checkedAt === "string" &&
          !Number.isNaN(Date.parse(e.checkedAt)),
        "이벤트 원문 정보를 확인하세요",
      );
    }
    if (p.productType !== undefined)
      z.enum(["single", "package", "membership", "block"]).parse(p.productType);
    if (p.packageBySession !== undefined) z.boolean().parse(p.packageBySession);
    if (p.packageAllowGaps !== undefined) z.boolean().parse(p.packageAllowGaps);
    if (p.descriptionOrigin !== undefined)
      z.literal("generated").parse(p.descriptionOrigin);
    if (p.packageScheduleReview !== undefined)
      z.string().max(500).parse(p.packageScheduleReview);
    const schedule = p.packageBySession
      ? parsePackageSchedule(p.composition, !!p.packageAllowGaps)
      : undefined;
    if (p.packageBySession)
      ensure(
        schedule,
        `${p.name}: 구성은 1주차·1회차·1개월차부터 순서대로 입력하세요. 간격 진료는 주차 건너뛰기를 허용해야 합니다.`,
      );
    ensure(Array.isArray(p.options), "옵션이 필요합니다");
    for (const o of p.options) {
      if (o.packagePlan) {
        const checked = packagePlanSchema.safeParse(o.packagePlan);
        ensure(
          checked.success,
          `${p.name} · ${o.label}: ${checked.success ? "" : checked.error.issues.map((i) => i.message).join(" / ")}`,
        );
      }
      if (o.packageSessionCount !== undefined)
        z.number().int().min(1).max(1000).parse(o.packageSessionCount);
      if (o.packageComposition !== undefined)
        z.string().max(30000).parse(o.packageComposition);
      if (
        o.packageComposition?.trim() &&
        /^\s*\d+\s*(주차|회차|개월차)/m.test(o.packageComposition)
      ) {
        const ownSchedule = parsePackageSchedule(
          o.packageComposition,
          !!p.packageAllowGaps,
        );
        ensure(
          ownSchedule,
          `${p.name} · ${o.label}: 옵션별 구성의 회차 순서를 확인하세요.`,
        );
        const count = optionSessionCount(o);
        ensure(
          !count || count === ownSchedule!.rows.length,
          `${p.name} · ${o.label}: 방문 횟수와 옵션별 구성의 회차 수가 다릅니다.`,
        );
      }
      if (p.packageBySession && !o.packageComposition?.trim()) {
        const count = optionSessionCount(o);
        ensure(
          count && count <= schedule!.rows.length,
          `${p.name} · ${o.label}: 옵션 회차 수 또는 공통 회차별 구성을 확인하세요.`,
        );
      }
      if (o.offering) {
        const errors = offeringErrors(o.offering);
        ensure(!errors.length, `${p.name} · ${o.label}: ${errors.join(" / ")}`);
        o.offering = offeringSchema.parse(o.offering);
      }
      ensure(
        Array.isArray(o.sources) &&
          Array.isArray(o.issues) &&
          typeof o.review === "boolean" &&
          typeof o.unit === "string",
        "옵션 검토·출처·단위를 확인하세요",
      );
      ensure(
        o.id && o.label && !ids.has(o.id),
        "옵션 ID·이름이 중복되거나 없습니다",
      );
      ids.add(o.id);
      if (o.healthInsuranceAmount !== undefined)
        amount.parse(o.healthInsuranceAmount);
      ensure(
        ["regular", "clinic", "event", "quote"].includes(o.priceKind),
        "가격 방식을 확인하세요",
      );
      if (o.price !== null) amount.parse(o.price);
      if (o.regularPrice !== undefined && o.regularPrice !== null)
        amount.parse(o.regularPrice);
      ensure(
        ["exclusive", "inclusive", "exempt", "unknown"].includes(o.tax),
        "부가세 기준을 확인하세요",
      );
      if (posting && p.active)
        ensure(
          (o.price !== null || o.priceKind === "quote") && o.tax !== "unknown",
          "판매 중 상품의 확인 필요 가격·부가세를 해결하세요",
        );
    }
  }
}
export async function applyCommand(
  input: State,
  user: User,
  cmd: Command,
  now = new Date().toISOString(),
): Promise<State> {
  ensure(user.active, "사용 중지된 계정입니다", 403);
  ensure(/^[\w-]{8,100}$/.test(cmd.id), "작업 ID가 필요합니다");
  ensure(
    !cmd.entityId || /^[\w-]{1,100}$/.test(cmd.entityId),
    "자료 ID 형식을 확인하세요",
  );
  ensure(
    cmd.payload &&
      typeof cmd.payload === "object" &&
      !Array.isArray(cmd.payload),
    "변경 내용을 확인하세요",
  );
  const p = cmd.payload;
  if (
    cmd.type.startsWith("catalog.") &&
    (p.catalog as Catalog | undefined)?.workspaceOnly
  )
    throw new DomainError("단가표 편집 원본을 다시 불러온 뒤 저장하세요", 409);
  const id = cmd.entityId || cmd.id;
  // Historical catalogues and revision snapshots are immutable. Copy only the
  // catalogue this command can modify instead of duplicating the entire history.
  const s: State = {
    ...structuredClone({ ...input, catalogs: [], catalogRevisions: [] }),
    catalogs: input.catalogs.map((catalog) =>
      cmd.type.startsWith("catalog.") && catalog.id === id
        ? structuredClone(catalog)
        : catalog,
    ),
    catalogRevisions: [...(input.catalogRevisions || [])],
    quoteConsents: structuredClone(input.quoteConsents || []),
    benefitAccounts: structuredClone(input.benefitAccounts || []),
    vipAccounts: structuredClone(input.vipAccounts || []),
    pointEntries: structuredClone(input.pointEntries || []),
  };
  expirePoints(s, now, cmd.id);
  let patientId: string | undefined;
  let text = cmd.type;
  const need = (v: Permission) =>
    ensure(allowed(user, v), "이 작업의 권한이 없습니다", 403);
  const admin = () =>
    ensure(isAdministrator(user), "관리자만 변경할 수 있습니다", 403);
  const executive = () =>
    ensure(
      canUseExecutiveFeatures(user),
      "관리자·임원만 변경할 수 있습니다",
      403,
    );
  const find = <T extends { id: string; rev: number }>(list: T[]) => {
    const x = list.find((x) => x.id === id);
    ensure(x, "자료를 찾을 수 없습니다", 404);
    ensure(
      cmd.baseRev === x.rev,
      "다른 기기에서 수정되었습니다. 최신 자료와 내 변경을 비교하세요.",
      409,
    );
    return x;
  };
  const base = { id, rev: 1, createdAt: now, updatedAt: now };
  const touch = (x: { rev: number; updatedAt: string }) => {
    x.rev++;
    x.updatedAt = now;
  };
  const consultation = () => {
    const c = find(s.consultations);
    ensure(
      !c.historyDeletedAt || cmd.type === "consultation.historyRestore",
      "삭제된 상담은 변경할 수 없습니다",
      409,
    );
    patientId = c.patientId;
    return c;
  };
  const edit = (c: Consultation) =>
    ensure(
      canManageConsultation(user, c),
      "이 상담을 수정할 권한이 없습니다",
      403,
    );
  const recordCatalog = (
    before: Catalog | undefined,
    after: Catalog,
    action: string,
    suffix = "",
  ) => {
    if (
      before &&
      !s.catalogRevisions.some(
        (r) => r.catalogId === before.id && r.snapshot.rev === before.rev,
      )
    )
      s.catalogRevisions.push({
        ...base,
        id: cmd.id + suffix + "-before",
        catalogId: before.id,
        book: catalogBook(before),
        actorId: before.authorId || user.id,
        action: "변경 전",
        changes: ["수정 전 단가표"],
        snapshot: structuredClone(before),
      });
    s.catalogRevisions.push({
      ...base,
      id: cmd.id + suffix,
      catalogId: after.id,
      book: catalogBook(after),
      actorId: user.id,
      action,
      changes: catalogChanges(before, after),
      snapshot: structuredClone(after),
    });
  };
  switch (cmd.type) {
    case "patient.import.enrich": {
      admin();
      const rows = patientEnrichmentSchema.parse(p).rows;
      ensure(
        new Set(rows.map((r) => r.id)).size === rows.length,
        "가져오기 ID가 중복됩니다",
      );
      const identityName = (name: string) =>
        name.normalize("NFKC").replace(/\s/g, "").toLowerCase();
      const identityPhone = (phone: string) =>
        phone.normalize("NFKC").replace(/\D/g, "");
      for (const { expectedRev, ...row } of rows) {
        const patient = patientFor(s, row.id);
        ensure(
          patient && !patient.archived && !patient.mergedInto,
          "정보를 합칠 기존 환자가 없습니다",
          409,
        );
        ensure(
          patient.rev === expectedRev,
          "환자정보가 다른 기기에서 수정되었습니다. 최신 정보로 다시 합치세요",
          409,
        );
        ensure(
          identityName(patient.name) === identityName(row.name) &&
            identityPhone(patient.phone) === identityPhone(row.phone),
          "이름과 전화번호가 일치하는 환자만 정보를 합칠 수 있습니다",
          409,
        );
        ensure(
          !patient.external ||
            patient.external.fileHash === row.external.fileHash,
          "다른 원본의 이관 정보입니다. 원본을 확인하세요",
          409,
        );
        Object.assign(patient, row, {
          addressRegion: row.addressRegion || regionFromAddress(row.address),
        });
        touch(patient);
      }
      reconcileVip(s, now, cmd.id);
      text = `베가스 환자 ${rows.length}명 정보 통합 (이름·전화번호 일치)`;
      break;
    }
    case "patient.import": {
      admin();
      const imported = patientImportSchema.parse(p).rows;
      ensure(
        new Set(imported.map((r) => r.id)).size === imported.length,
        "가져오기 ID가 중복됩니다",
      );
      for (const row of imported) {
        const existing = s.patients.find((x) => x.id === row.id);
        ensure(
          !existing,
          "이미 가져온 환자입니다. 기존 환자를 유지합니다",
          409,
        );
        s.patients.push({
          ...base,
          ...row,
          ownerId: "",
          storageName: safeName(`${row.number}${row.sex}${row.name}`),
        });
      }
      reconcileVip(s, now, cmd.id);
      text = `베가스 환자 ${imported.length}명 가져오기`;
      break;
    }
    case "patient.create": {
      const d = patientSchema.parse(p);
      const referredBy =
        z.string().max(100).optional().parse(p.referredByPatientId) ||
        undefined;
      if (referredBy) {
        ensure(referredBy !== id, "본인을 소개자로 선택할 수 없습니다");
        const referrer = s.patients.find(
          (x) => x.id === referredBy && !x.archived && !x.mergedInto,
        );
        ensure(referrer, "소개한 기존 환자를 다시 선택하세요");
        ensure(
          !s.patients.some(
            (x) =>
              !x.mergedInto &&
              x.name === d.name &&
              x.dob === d.dob &&
              x.phone === d.phone,
          ),
          "동일한 환자가 이미 등록되어 있어 신규 소개 혜택을 중복 연결할 수 없습니다",
        );
      }
      ensure(
        !s.patients.some((x) => x.id === id),
        "환자 ID가 이미 있습니다",
        409,
      );
      ensure(
        d.dob <= now.slice(0, 10) && !isNaN(Date.parse(d.dob)),
        "생년월일을 확인하세요",
      );
      const number = String(
        Math.max(0, ...s.patients.map((x) => Number(x.number) || 0)) + 1,
      ).padStart(6, "0");
      s.patients.push({
        ...base,
        ...d,
        addressRegion: d.addressRegion || regionFromAddress(d.address),
        number,
        storageName: safeName(`${number}${d.sex}${d.name}`),
        ownerId: user.id,
        ...(referredBy ? { referredByPatientId: referredBy } : {}),
      });
      patientId = id;
      text = "환자 등록";
      break;
    }
    case "patient.quickRegister": {
      const source = find(s.patients);
      ensure(
        source.registrationPending && !source.mergedInto,
        "등록 대기 중인 바로상담환자가 아닙니다",
        409,
      );
      const consultations = s.consultations.filter(
        (c) => c.patientId === source.id,
      );
      ensure(
        isAdministrator(user) ||
          source.ownerId === user.id ||
          consultations.some((c) => c.ownerId === user.id) ||
          allowed(user, "patient.edit"),
        "환자정보를 등록할 권한이 없습니다",
        403,
      );
      ensure(
        !consultations.some(
          (c) =>
            s.signatures.some((x) => x.consultationId === c.id) ||
            s.quoteConsents.some((x) => x.consultationId === c.id),
        ),
        "서명·출력 기록을 먼저 확인하세요",
        409,
      );
      let target = source;
      if (p.targetId) {
        const existing = s.patients.find((x) => x.id === p.targetId);
        ensure(
          existing &&
            !existing.registrationPending &&
            !existing.archived &&
            !existing.mergedInto,
          "연결할 등록 환자를 선택하세요",
        );
        ensure(
          existing.rev === p.targetRev,
          "기존 환자정보가 변경되었습니다. 다시 선택하세요",
          409,
        );
        target = existing;
        source.mergedInto = target.id;
        touch(target);
        for (const row of [...s.notes, ...s.ledger])
          if (row.patientId === source.id) {
            row.patientId = target.id;
            touch(row);
          }
        for (const event of s.events)
          if (event.patientId === source.id) event.patientId = target.id;
      } else {
        const d = patientSchema.parse(p);
        ensure(
          !duplicates(s, d).length,
          "이름과 전화번호가 같은 환자가 있습니다. 기존 환자 연결을 이용하세요",
          409,
        );
        const referredBy = z
          .string()
          .max(100)
          .optional()
          .parse(p.referredByPatientId);
        if (referredBy) {
          ensure(
            referredBy !== source.id &&
              s.patients.some(
                (x) =>
                  x.id === referredBy &&
                  !x.registrationPending &&
                  !x.archived &&
                  !x.mergedInto,
              ),
            "소개한 기존 환자를 다시 선택하세요",
          );
          source.referredByPatientId = referredBy;
        }
        Object.assign(source, d, {
          addressRegion: d.addressRegion || regionFromAddress(d.address),
          number: String(
            Math.max(0, ...s.patients.map((x) => Number(x.number) || 0)) + 1,
          ).padStart(6, "0"),
        });
      }
      source.registrationPending = false;
      touch(source);
      for (const c of consultations) {
        c.patientId = target.id;
        c.patient = {
          name: target.name,
          sex: target.sex,
          dob: target.dob,
          phone: target.phone,
          address: target.address,
        };
        touch(c);
      }
      patientId = target.id;
      text = p.targetId
        ? "바로상담 · 기존 환자 연결"
        : "바로상담 · 환자정보 등록 완료";
      break;
    }
    case "patient.update": {
      need("patient.edit");
      const x = find(s.patients);
      x.storageName ||= safeName(`${x.number || x.id}${x.sex}${x.name}`);
      ensure(!x.registrationPending, "바로상담 환자정보 등록을 이용하세요");
      const changed = patientSchema.parse(p);
      Object.assign(x, changed, {
        addressRegion:
          changed.addressRegion ||
          (changed.address === x.address ? x.addressRegion : undefined) ||
          regionFromAddress(changed.address),
      });
      touch(x);
      patientId = id;
      text = "환자정보 수정";
      break;
    }
    case "patient.archiveBatch": {
      executive();
      const items = deletionItemsSchema.parse(p.items);
      ensure(
        new Set(items.map((x) => x.id)).size === items.length,
        "동일 환자가 중복 선택됐습니다",
      );
      const patients = items.map((item) => {
        const patient = s.patients.find((x) => x.id === item.id);
        ensure(patient && !patient.mergedInto, "환자를 찾을 수 없습니다");
        ensure(
          patient.rev === item.rev,
          "다른 기기에서 환자정보가 변경되었습니다. 새로고침 후 다시 선택하세요.",
          409,
        );
        return patient;
      });
      for (const patient of patients) {
        patient.archived = true;
        touch(patient);
      }
      text = `환자 ${patients.length}명 삭제목록으로 이동 · 자료 보존`;
      break;
    }
    case "patient.purge": {
      admin();
      ensure(p.confirmation === "영구삭제", "영구삭제 확인 문구를 입력하세요");
      const items = deletionItemsSchema.parse(p.items),
        scope = normalizedDeletionScope(deletionScopeSchema.parse(p.scope));
      ensure(Object.values(scope).some(Boolean), "삭제할 자료를 선택하세요");
      ensure(
        new Set(items.map((x) => x.id)).size === items.length,
        "동일 환자가 중복 선택됐습니다",
      );
      for (const item of items) {
        const patient = s.patients.find((x) => x.id === item.id);
        ensure(patient && !patient.mergedInto, "환자를 찾을 수 없습니다");
        ensure(
          patient.rev === item.rev,
          "다른 기기에서 환자정보가 변경되었습니다. 새로고침 후 다시 선택하세요.",
          409,
        );
      }
      const patientIds = items.map((x) => x.id),
        consultationIds = s.consultations
          .filter((c) => patientIds.includes(c.patientId))
          .map((c) => c.id);
      applyPatientPurge(
        s,
        {
          patientIds,
          consultationIds,
          scope,
          protectedMediaIds: [],
          snapshots: [],
          inquiryIds: [],
        },
        now,
      );
      text = `관리자 영구삭제 · 환자 ${items.length}명 · ${Object.entries(scope)
        .filter(([, v]) => v)
        .map(([k]) => k)
        .join(", ")}`;
      break;
    }
    case "patient.archive": {
      executive();
      const x = find(s.patients);
      ensure(!x.mergedInto, "병합된 환자는 변경할 수 없습니다");
      ensure(typeof p.archived === "boolean", "삭제·복원 상태를 확인하세요");
      x.archived = p.archived;
      touch(x);
      patientId = id;
      text = p.archived ? "환자 목록에서 삭제 (기록 보존)" : "환자 목록 복원";
      break;
    }
    case "patient.merge": {
      executive();
      const from = find(s.patients),
        target = patientFor(s, String(p.targetId));
      ensure(
        target &&
          !target.mergedInto &&
          target.id !== from.id &&
          !from.mergedInto &&
          !from.archived &&
          !target.archived,
        "병합 대상이 올바르지 않습니다",
      );
      ensure(String(p.reason || "").trim(), "병합 사유를 입력하세요");
      ensure(
        p.targetRev === undefined || p.targetRev === target.rev,
        "병합 대상이 다른 기기에서 수정되었습니다. 다시 확인하세요.",
        409,
      );
      from.mergedInto = target.id;
      touch(from);
      touch(target);
      for (const list of [s.consultations, s.notes, s.ledger])
        for (const x of list)
          if (x.patientId === from.id) {
            x.patientId = target.id;
            touch(x);
          }
      for (const x of s.events)
        if (x.patientId === from.id) x.patientId = target.id;
      for (const x of s.pointEntries) {
        if (x.patientId === from.id) {
          x.patientId = target.id;
          touch(x);
        }
        if (x.sourcePatientId === from.id) {
          x.sourcePatientId = target.id;
          if (x.benefitKey?.startsWith("referral:"))
            x.benefitKey = "referral:" + target.id;
          touch(x);
        }
      }
      for (const x of s.patients)
        if (x.referredByPatientId === from.id) {
          x.referredByPatientId = x.id === target.id ? undefined : target.id;
          touch(x);
        }
      for (const a of s.benefitAccounts.filter(
        (a) => a.patientId === from.id,
      )) {
        a.patientId = target.id;
        touch(a);
      }
      for (const gradeId of new Set(
        s.benefitAccounts
          .filter((a) => a.patientId === target.id)
          .map((a) => a.gradeId),
      )) {
        const rows = s.benefitAccounts
          .filter(
            (a) =>
              a.patientId === target.id &&
              a.gradeId === gradeId &&
              !a.mergedInto,
          )
          .sort((a, b) => a.enrolledAt.localeCompare(b.enrolledAt));
        if (rows.length > 1) {
          rows[0].baselineReceiptIds = [
            ...new Set(rows.flatMap((a) => a.baselineReceiptIds)),
          ];
          touch(rows[0]);
          for (const other of rows.slice(1)) {
            other.mergedInto = rows[0].id;
            touch(other);
          }
        }
      }
      const accounts = s.vipAccounts
        .filter(
          (a) => !a.mergedInto && [from.id, target.id].includes(a.patientId),
        )
        .sort((a, b) => a.enrolledAt.localeCompare(b.enrolledAt));
      if (accounts.length) {
        accounts[0].patientId = target.id;
        accounts[0].baselineReceiptIds = [
          ...new Set(accounts.flatMap((a) => a.baselineReceiptIds)),
        ];
        touch(accounts[0]);
        for (const a of accounts.slice(1)) {
          a.mergedInto = accounts[0].id;
          touch(a);
        }
      }
      patientId = target.id;
      text = `환자 병합: ${String(p.reason)}`;
      break;
    }
    case "note.save": {
      need("note.edit");
      const x = s.notes.find((x) => x.id === id);
      ensure(
        x || cmd.baseRev === undefined,
        "메모가 삭제되었습니다. 이전 기기의 수정 내용을 다시 저장할 수 없습니다",
        409,
      );
      const d = z
        .object({
          patientId: z.string(),
          text: z.string().trim().min(1).max(10000),
          important: z.boolean(),
        })
        .parse(p);
      ensure(patientFor(s, d.patientId), "환자가 없습니다");
      if (x) {
        find(s.notes);
        ensure(
          x.authorId === user.id || isAdministrator(user),
          "작성자만 메모를 수정할 수 있습니다",
          403,
        );
        ensure(x.patientId === d.patientId, "환자 연결을 변경할 수 없습니다");
        x.versions = [
          ...(x.versions || []),
          {
            rev: x.rev,
            text: x.text,
            important: x.important,
            updatedAt: x.updatedAt,
            actorId: x.editedBy || x.authorId,
          },
        ];
        x.editedBy = user.id;
        Object.assign(x, d);
        touch(x);
      } else {
        s.notes.push({ ...base, ...d, authorId: user.id });
      }
      patientId = d.patientId;
      text = "환자 메모 저장";
      break;
    }
    case "consultation.quickCreate":
    case "consultation.create": {
      ensure(
        !s.consultations.some((x) => x.id === id),
        "상담 ID가 이미 있습니다",
        409,
      );
      const quick = cmd.type === "consultation.quickCreate";
      if (quick) {
        ensure(
          !s.patients.some((x) => x.id === `quick-${id}`),
          "이미 시작한 바로상담입니다",
          409,
        );
        s.patients.push({
          ...base,
          id: `quick-${id}`,
          registrationPending: true,
          name: `바로상담 ${new Date(now).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })} · ${id.slice(-4)}`,
          sex: "U",
          dob: "",
          phone: "",
          address: "",
          ownerId: user.id,
          storageName: `quick-${id}`,
        });
      }
      const patient = patientFor(
        s,
        quick ? `quick-${id}` : String(p.patientId),
      );
      ensure(patient && !patient.archived, "환자를 선택하세요");
      if (!quick) {
        ensure(
          !patient.registrationPending,
          "기존 바로상담을 열어 환자정보를 등록하세요",
        );
        patientSchema.parse(patient);
      }
      if (quick)
        ensure(
          !p.sourceConsultationId && (!p.kind || p.kind === "initial"),
          "바로상담은 새 상담으로 시작합니다",
        );
      const cat = latestCatalog(s);
      const category = z.enum(["미용", "보험"]).parse(p.category);
      const kind = z
        .enum(["initial", "interim", "renewal"])
        .parse(p.kind || "initial");
      const source = p.sourceConsultationId
        ? s.consultations.find((x) => x.id === p.sourceConsultationId)
        : undefined;
      if (p.sourceConsultationId || kind !== "initial")
        ensure(
          source &&
            source.patientId === patient.id &&
            source.category === category &&
            !source.cancelled &&
            !source.historyDeletedAt,
          "같은 환자·구분의 이전 상담을 선택하세요",
        );
      if (kind !== "initial") {
        ensure(
          source?.kind !== "interim",
          "시술 상담을 기준으로 중간·연장상담을 시작하세요",
        );
        if (p.sourceRev !== undefined)
          ensure(
            z.number().int().positive().parse(p.sourceRev) === source?.rev,
            "기준 상담이 변경되었습니다. 최신 내용을 확인하고 다시 시작하세요.",
            409,
          );
      }
      if (kind === "renewal")
        ensure(source?.status === "P", "성공 확정한 기존 상담을 선택하세요");
      const quote =
        kind === "renewal" && source
          ? renewalQuote(source, latestCatalogs(s), id)
          : emptyQuote();
      s.consultations.push({
        ...base,
        patientId: patient.id,
        ...(quick ? { quickStarted: true } : {}),
        patient: {
          name: patient.name,
          sex: patient.sex,
          dob: patient.dob,
          phone: patient.phone,
          address: patient.address,
        },
        ownerId: user.id,
        category,
        status: "H",
        cancelled: false,
        kind,
        sourceConsultationId: source?.id,
        sourceRev: source?.rev,
        photoColumns: source?.photoColumns || 2,
        photoLayout: source?.photoLayout || "auto",
        catalogVersion: cat?.version || "",
        catalogVersions: Object.fromEntries(
          latestCatalogs(s).map((c) => [catalogBook(c), c.version]),
        ),
        quote,
        memo: "",
        photos: source
          ? source.photos.map((ph, index) => ({
              ...structuredClone(ph),
              id: `${id}-history-${index}`,
              selected: false,
              capturedAt: ph.capturedAt || source.createdAt,
              sourceConsultationId: source.id,
              sourcePhotoId: ph.id,
            }))
          : [],
        appointment: "",
        attendance: "미정",
        documents: [],
      });
      patientId = patient.id;
      text =
        kind === "interim"
          ? "중간상담 시작"
          : kind === "renewal"
            ? "연장상담 시작 · 현재 단가 또는 이전 상담 단가 적용"
            : "보류 상담 시작";
      break;
    }
    case "consultation.owner": {
      const c = consultation();
      ensure(
        isAdministrator(user) || c.ownerId === user.id,
        "상담자 본인 또는 관리자만 상담자를 변경할 수 있습니다",
        403,
      );
      const owner = s.users.find((u) => u.id === p.ownerId && u.active);
      ensure(owner, "활성 직원 계정을 선택하세요");
      const reason = z.string().trim().min(1).max(1000).parse(p.reason);
      ensure(c.ownerId !== owner.id, "현재 상담자와 같습니다");
      const previous =
        s.users.find((u) => u.id === c.ownerId)?.name || "이전 직원";
      c.ownerId = owner.id;
      touch(c);
      text = `상담자 변경: ${previous} → ${owner.name} · ${reason}`;
      break;
    }
    case "consultation.annotate": {
      const c = consultation();
      ensure(
        user.role === "doctor" || isAdministrator(user),
        "의사 주석 권한이 필요합니다",
        403,
      );
      const incoming = z.array(photoSchema).parse(p.photos) as Photo[];
      ensure(
        incoming.length === c.photos.length,
        "사진 목록은 변경할 수 없습니다",
      );
      for (const photo of c.photos) {
        const changed = incoming.find((x) => x.id === photo.id);
        ensure(changed, "사진 목록은 변경할 수 없습니다");
        photo.annotations = [
          ...photo.annotations.filter((a) => a.authorId !== user.id),
          ...changed.annotations.filter((a) => a.authorId === user.id),
        ];
      }
      touch(c);
      text = "의사 주석 저장";
      break;
    }
    case "consultation.save": {
      const c = consultation();
      edit(c);
      const financialBefore = {
        quote: c.quote,
        priceReasonHistory: c.priceReasonHistory,
        catalogVersion: c.catalogVersion,
        catalogVersions: c.catalogVersions,
      };
      if (c.status !== "H")
        ensure(
          String(p.reason || "").trim(),
          "확정 상담 수정 사유를 입력하세요",
        );
      const catalog = s.catalogs.find(
        (x) =>
          x.status === "published" &&
          x.version === (p.catalogVersion || c.catalogVersion),
      );
      ensure(!p.catalogVersion || catalog, "게시된 단가표 버전을 확인하세요");
      if (c.kind === "interim")
        ensure(
          !((p.lines || []) as unknown[]).length,
          "중간상담에는 견적을 추가하지 않습니다",
        );
      const raw = z
        .array(
          z.object({
            id: z.string(),
            productId: z.string(),
            optionId: z.string(),
            catalogVersion: z.string().optional(),
            book: z.enum(catalogBooks).optional(),
            quantity: z.number().positive().max(1000),
            discount: discountSchema,
            customPrice: amount.optional(),
          }),
        )
        .parse(p.lines || []);
      ensure(
        new Set(raw.map((l) => l.id)).size === raw.length &&
          raw.every((l) => l.id.trim()),
        "견적 항목 ID가 없거나 중복되었습니다",
      );
      const catalogVersions = z
        .record(z.enum(catalogBooks), z.string())
        .optional()
        .parse(p.catalogVersions);
      if (catalogVersions)
        for (const [book, version] of Object.entries(catalogVersions)) {
          ensure(
            s.catalogs.some(
              (x) =>
                x.status === "published" &&
                catalogBook(x) === book &&
                x.version === version,
            ),
            "게시된 단가표 버전을 확인하세요",
          );
        }
      const lines: Line[] = raw.map((l) => {
        const version =
          l.catalogVersion ||
          (l.book && catalogVersions?.[l.book]) ||
          catalog?.version;
        const lineCatalog = s.catalogs.find(
          (x) => x.status === "published" && x.version === version,
        );
        const old = c.quote.lines.find(
          (x) =>
            x.id === l.id &&
            x.productId === l.productId &&
            x.optionId === l.optionId,
        );
        if (old && (old.catalogVersion || c.catalogVersion) === version) {
          ensure(
            !l.book ||
              l.book === old.book ||
              (!old.book && lineCatalog && catalogBook(lineCatalog) === l.book),
            "단가표 구분과 버전이 일치하지 않습니다",
          );
          return {
            ...old,
            quantity: l.quantity,
            discount: l.discount,
            customPrice: l.customPrice,
          };
        }
        ensure(
          !l.book || (lineCatalog && catalogBook(lineCatalog) === l.book),
          "단가표 구분과 버전이 일치하지 않습니다",
        );
        const product = lineCatalog?.products.find(
            (x) => x.id === l.productId && x.active,
          ),
          o = product?.options.find((x) => x.id === l.optionId);
        ensure(
          product &&
            o &&
            (o.price !== null || o.priceKind === "quote") &&
            o.tax !== "unknown",
          "검증·게시된 상품만 담을 수 있습니다",
        );
        ensure(
          eventAvailability(product.webEvent, now) === "current",
          "진행 중인 이벤트 상품만 새로 담을 수 있습니다",
        );
        return {
          ...l,
          catalogVersion: lineCatalog!.version,
          book: catalogBook(lineCatalog!),
          name: product.name,
          categorySnapshot:
            productFolderPaths(lineCatalog!, product)[0]?.[0]?.name ||
            product.category,
          description: product.description,
          composition: productComposition(product, o),
          label: o.label,
          unit: o.unit,
          price: o.priceKind === "quote" ? 0 : o.price!,
          requiresCustomPrice: o.priceKind === "quote" || undefined,
          regularPrice:
            o.priceKind === "quote"
              ? undefined
              : catalogRegularPrice(product, o),
          tax: o.tax,
        };
      });
      const quote = calculate(
        lines,
        discountSchema.parse(p.discount),
        z.enum(["separate", "included"]).parse(p.vat),
        String(p.reason || ""),
      );
      ensure(
        quote.discountTotal === catalogDiscount(quote.lines) ||
          quote.reason.trim(),
        "할인 사유를 입력하세요",
      );
      ensure(
        !lines.some((l) => l.customPrice !== undefined) || quote.reason.trim(),
        "임의 가격 책정 사유를 입력하세요",
      );
      c.priceReasonHistory = [
        ...new Set(
          [...(c.priceReasonHistory || []), c.quote.reason, quote.reason]
            .map((r) =>
              String(r || "")
                .trim()
                .replace(/\s+/g, " "),
            )
            .filter(Boolean),
        ),
      ];
      c.quote = quote;
      c.catalogVersion = String(p.catalogVersion || c.catalogVersion);
      if (catalogVersions) c.catalogVersions = catalogVersions;
      c.memo = z
        .string()
        .max(20000)
        .parse(p.memo || "");
      const photos = z
        .array(photoSchema)
        .max(50)
        .parse(p.photos || []) as Photo[];
      for (const ph of photos)
        for (const a of ph.annotations) {
          const original =
            c.photos.find((x) => x.id === ph.id) ||
            s.consultations
              .find(
                (x) =>
                  x.id === ph.sourceConsultationId &&
                  x.patientId === c.patientId &&
                  x.category === c.category,
              )
              ?.photos.find(
                (x) => x.id === ph.sourcePhotoId && x.mediaId === ph.mediaId,
              );
          const old = original?.annotations.find((x) => x.id === a.id);
          ensure(
            a.authorId === user.id ||
              isAdministrator(user) ||
              JSON.stringify(old) === JSON.stringify(a),
            "다른 작성자의 주석을 변경할 수 없습니다",
            403,
          );
        }
      if (!isAdministrator(user))
        for (const previous of c.photos) {
          for (const a of previous.annotations.filter(
            (a) => a.authorId !== user.id,
          ))
            ensure(
              photos
                .find((ph) => ph.id === previous.id)
                ?.annotations.some(
                  (next) => JSON.stringify(next) === JSON.stringify(a),
                ),
              "다른 작성자의 주석을 삭제할 수 없습니다",
              403,
            );
        }
      ensure(
        new Set(photos.map((x) => x.id)).size === photos.length,
        "사진 ID가 중복됩니다",
      );
      c.photos = photos;
      c.photoColumns = z
        .number()
        .int()
        .min(1)
        .max(4)
        .parse(p.photoColumns || c.photoColumns || 2);
      c.photoLayout = z
        .enum(["auto", "manual"])
        .parse(p.photoLayout ?? c.photoLayout ?? "auto");
      if (!allowed(user, "money.read")) Object.assign(c, financialBefore);
      c.documents = [];
      c.reason = String(p.reason || "");
      touch(c);
      text = "상담 내용 저장";
      break;
    }
    case "consultation.finalize": {
      const c = consultation();
      edit(c);
      ensure(
        c.status === "H" && !c.cancelled,
        "이미 확정되었거나 취소된 상담입니다",
        409,
      );
      const status = z.enum(["P", "F"]).parse(p.status);
      ensure(
        status !== "P" || c.kind === "interim" || c.quote.lines.length > 0,
        "성공 확정에는 견적이 필요합니다",
      );
      const docs = z.array(z.string()).parse(p.documents || []);
      for (const signature of s.signatures.filter(
        (x) => x.consultationId === c.id,
      )) {
        const template = s.consents.find((t) => t.id === signature.templateId);
        const newest = s.signatures
          .filter(
            (x) =>
              x.consultationId === c.id &&
              x.templateId === signature.templateId,
          )
          .at(-1);
        if (newest?.id === signature.id)
          ensure(
            template &&
              signature.contentHash ===
                (await sha(consentContent(c) + JSON.stringify(template))),
            "서명 후 상담 내용이 변경되었습니다. 다시 서명받으세요",
            409,
          );
      }
      c.documents = docs;
      c.status = status;
      if (c.kind !== "interim" && status === "P")
        c.packageProgress = { complete: false };
      if (c.kind === "renewal") {
        const source = s.consultations.find(
          (x) => x.id === c.sourceConsultationId,
        );
        ensure(
          source &&
            source.patientId === c.patientId &&
            source.category === c.category &&
            source.status === "P" &&
            source.kind !== "interim" &&
            !source.cancelled &&
            !source.historyDeletedAt,
          "기준 상담이 취소되었거나 연장할 수 없는 상태입니다. 기준 상담을 확인하세요.",
          409,
        );
        const expectedRev = p.sourceRev ?? c.sourceRev;
        if (expectedRev !== undefined)
          ensure(
            z.number().int().positive().parse(expectedRev) === source.rev,
            "기준 상담이 다른 기기에서 변경되었습니다. 새로고침 후 최신 상태를 확인하고 다시 확정하세요.",
            409,
          );
        source.packageProgress = { complete: true };
        touch(source);
      }
      touch(c);
      text =
        c.kind === "interim"
          ? status === "P"
            ? "중간상담 완료"
            : "중간상담 중단"
          : c.kind === "renewal"
            ? status === "P"
              ? "연장 확정 · 기존 패키지 완료"
              : "연장 안 함 · 기존 패키지 완료"
            : status === "P"
              ? "계약·예약 성공 확정"
              : "상담 실패 확정";
      break;
    }
    case "consultation.package": {
      need("followup.edit");
      const c = consultation();
      ensure(
        c.status === "P" && !c.cancelled && c.kind !== "interim",
        "성공 확정한 시술 상담에서 패키지를 관리하세요",
      );
      c.packageProgress = { complete: z.boolean().parse(p.complete) };
      touch(c);
      text = c.packageProgress.complete
        ? "패키지 완료로 전환"
        : "패키지 진행 중으로 전환";
      break;
    }
    case "consultation.historyDelete": {
      const targets = z
        .array(
          z.object({ id: z.string().min(1), rev: z.number().int().positive() }),
        )
        .min(1)
        .max(100)
        .parse(p.items);
      ensure(
        new Set(targets.map((x) => x.id)).size === targets.length,
        "중복 선택된 상담이 있습니다",
      );
      // Validate the entire batch before touching anything; never remove ledger or signed records.
      const consultations = targets.map((target) => {
        const c = s.consultations.find((x) => x.id === target.id);
        ensure(c, "상담을 찾을 수 없습니다", 404);
        ensure(
          c.rev === target.rev && !c.historyDeletedAt,
          "다른 기기에서 상담이 변경되었습니다. 새로고침 후 다시 선택하세요.",
          409,
        );
        ensure(
          canManageConsultation(user, c),
          "담당 상담자 또는 관리자만 삭제할 수 있습니다",
          403,
        );
        return c;
      });
      for (const c of consultations) {
        c.historyDeletedAt = now;
        c.historyDeletedBy = user.id;
        touch(c);
        s.events.push({
          ...base,
          id: cmd.id + "-" + c.id,
          patientId: c.patientId,
          consultationId: c.id,
          actorId: user.id,
          kind: cmd.type,
          text: "상담이력 삭제 · 30일 후 본문 자동 영구삭제 · 수납·환불·서명 보존",
          operationId: cmd.id,
        });
      }
      text = `상담이력 ${consultations.length}건 삭제 · 수납·환불·서명 기록 보존`;
      break;
    }
    case "consultation.discardEmpty": {
      const c = consultation();
      edit(c);
      ensure(
        isEmptyConsultation(c, s),
        "내용이 있거나 변경된 상담입니다. 상담 내용을 확인하세요",
        409,
      );
      s.consultations = s.consultations.filter((x) => x.id !== c.id);
      const patient = s.patients.find((p) => p.id === c.patientId);
      if (
        patient?.registrationPending &&
        !s.consultations.some((x) => x.patientId === patient.id) &&
        !s.notes.some((n) => n.patientId === patient.id) &&
        !s.ledger.some((l) => l.patientId === patient.id)
      )
        s.patients = s.patients.filter((p) => p.id !== patient.id);
      text = "내용 없는 새 상담 닫기 · 보류 상담을 남기지 않음";
      break;
    }
    case "consultation.historyRestore": {
      admin();
      const c = consultation();
      ensure(
        canRestoreConsultation(user, c, Date.parse(now)),
        "복구 기한(삭제 후 30일)이 지났거나 복구할 수 없는 상담입니다",
        409,
      );
      ensure(
        s.patients.some(
          (p) => p.id === c.patientId && !p.archived && !p.mergedInto,
        ),
        "환자를 먼저 복원하세요",
        409,
      );
      delete c.historyDeletedAt;
      delete c.historyDeletedBy;
      touch(c);
      text = "삭제된 상담이력 복구";
      break;
    }
    case "consultation.reschedule": {
      const c = consultation();
      edit(c);
      const reason = z
        .string()
        .trim()
        .min(1, "날짜·시간 변경 사유를 입력하세요")
        .max(2000)
        .parse(p.reason);
      const date = parseConsultationTime(z.string().parse(p.date));
      ensure(
        Date.parse(date) <= Date.parse(now),
        "미래 시각으로 상담이력을 변경할 수 없습니다",
      );
      ensure(c.createdAt !== date, "변경할 날짜·시간이 기존과 같습니다");
      c.createdAt = date;
      c.reason = reason;
      touch(c);
      text = "상담 날짜·시간 변경";
      break;
    }
    case "consultation.quickCancel":
    case "consultation.quickHide": {
      const c = consultation();
      ensure(c.quickStarted, "바로상담에서 시작한 상담만 처리할 수 있습니다");
      ensure(
        c.ownerId === user.id || isAdministrator(user),
        "담당 상담자 또는 관리자만 처리할 수 있습니다",
        403,
      );
      if (cmd.type === "consultation.quickCancel") {
        ensure(
          c.status === "H" && !c.cancelled,
          "진행·보류 중인 바로상담만 취소할 수 있습니다",
        );
        c.cancelled = true;
        c.reason = "바로상담 취소";
        text = "바로상담 취소 · 기록 유지 (환불 별도)";
      } else {
        ensure(
          !c.quickListHiddenAt,
          "이미 바로상담 목록에서 삭제했습니다",
          409,
        );
        c.quickListHiddenAt = now;
        text = "바로상담 목록에서 삭제 · 환자·상담·수납 기록 유지";
      }
      touch(c);
      break;
    }
    case "consultation.cancel": {
      admin();
      const c = consultation();
      ensure(String(p.reason || "").trim(), "취소 사유를 입력하세요");
      c.cancelled = true;
      c.reason = String(p.reason);
      touch(c);
      text = "계약 취소 (환불 별도)";
      break;
    }
    case "consultation.rewrite": {
      admin();
      const c = consultation();
      ensure(String(p.reason || "").trim(), "재작성 사유를 입력하세요");
      const clone = {
        ...structuredClone(c),
        ...base,
        id: cmd.id,
        status: "H" as const,
        cancelled: false,
        documents: [],
        reason: String(p.reason),
      };
      s.consultations.push(clone);
      text = "기존 상담을 참조한 재작성";
      break;
    }
    case "followup.save": {
      const c = consultation();
      need("followup.edit");
      ensure(
        c.ownerId === user.id ||
          isAdministrator(user) ||
          user.permissions["followup.edit"] === true,
        "담당 상담만 변경 가능합니다",
        403,
      );
      c.appointment = z
        .string()
        .max(40)
        .parse(p.appointment || "");
      c.attendance = z
        .enum(["미정", "예약", "방문", "노쇼"])
        .parse(p.attendance);
      touch(c);
      text = "예약·방문 상태 변경";
      break;
    }
    case "ledger.create": {
      const kind = z.enum(["receipt", "refund", "reversal"]).parse(p.kind);
      need(
        kind === "receipt"
          ? "receipt.create"
          : kind === "refund"
            ? "refund.create"
            : "ledger.correct",
      );
      const c = s.consultations.find((c) => c.id === p.consultationId);
      ensure(c, "상담을 선택하세요");
      ensure(
        isAdministrator(user) ||
          c.ownerId === user.id ||
          user.permissions["receipt.create"] === true,
        "담당 상담만 수납할 수 있습니다",
        403,
      );
      patientId = c.patientId;
      const d = z
        .object({
          amount: amount.refine((x) => x > 0),
          date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          method: z.string().min(1).max(40),
          memo: z.string().max(2000),
        })
        .parse(p);
      const active = activeLedger(s);
      const original = s.ledger.find((l) => l.id === p.originalId);
      if (kind === "receipt")
        ensure(
          c.status === "P" && !c.cancelled,
          "유효한 성공 상담에 수납을 등록하세요",
        );
      if (kind !== "receipt") {
        ensure(
          original &&
            original.consultationId === c.id &&
            active.some((x) => x.id === original.id),
          "연결할 원수납·환불이 없습니다",
        );
        if (kind === "refund") {
          ensure(original.kind === "receipt", "원수납을 선택하세요");
          const refunded = active
            .filter((x) => x.kind === "refund" && x.originalId === original.id)
            .reduce((a, x) => a + x.amount, 0);
          ensure(
            d.amount <= original.amount - refunded,
            "환불 가능한 금액을 초과했습니다",
          );
        } else {
          ensure(
            d.amount === original.amount,
            "정정 취소는 원금액과 같아야 합니다",
          );
          ensure(
            original.kind !== "receipt" ||
              !active.some(
                (x) => x.kind === "refund" && x.originalId === original.id,
              ),
            "연결된 환불을 먼저 정정하세요",
          );
          ensure(d.memo.trim(), "정정 사유를 입력하세요");
        }
      }
      if (p.fullAmount === true && kind !== "reversal")
        ensure(
          d.amount ===
            ledgerAvailable(s, c.id, kind, String(p.originalId || "")),
          "잔액이 변경되었습니다. 최신 잔액을 확인한 뒤 다시 기록하세요",
          409,
        );
      const usingPoints =
        kind === "receipt"
          ? p.method === "VIP 포인트"
          : original?.tender === "points";
      let pointEntryId: string | undefined;
      if (usingPoints) {
        need("money.read");
        const delta =
          kind === "receipt"
            ? -d.amount
            : kind === "refund"
              ? d.amount
              : original!.kind === "receipt"
                ? d.amount
                : -d.amount;
        if (delta < 0)
          ensure(
            pointBalance(s, c.patientId, now) >= -delta,
            "사용 가능한 VIP 포인트가 부족합니다. 최신 잔액을 확인하세요",
            409,
          );
        if (kind === "receipt")
          ensure(
            d.amount <= ledgerAvailable(s, c.id, "receipt"),
            "미수납 금액을 초과해 포인트를 사용할 수 없습니다",
          );
        pointEntryId = cmd.id + "-points";
        s.pointEntries.push({
          ...base,
          id: pointEntryId,
          patientId: c.patientId,
          amount: delta,
          ...(delta < 0
            ? { allocations: pointAllocations(s, c.patientId, -delta, now) }
            : kind === "refund" ||
                (kind === "reversal" && original?.kind === "receipt")
              ? {
                  creditParts: refundPointCredits(
                    s,
                    original?.pointEntryId,
                    d.amount,
                    active
                      .filter(
                        (x) =>
                          x.kind === "refund" && x.originalId === original!.id,
                      )
                      .reduce((n, x) => n + x.amount, 0),
                  ),
                }
              : {}),
          kind:
            kind === "receipt"
              ? "use"
              : kind === "refund"
                ? "return"
                : "correction",
          reason:
            kind === "receipt"
              ? "상담 수납에 포인트 사용"
              : kind === "refund"
                ? "포인트 수납 환불 · 포인트 반환"
                : "포인트 수납·환불 정정",
          actorId: user.id,
          consultationId: c.id,
          ledgerId: id,
        });
        d.method = "VIP 포인트";
      } else
        ensure(
          d.method !== "VIP 포인트",
          "현금 수납의 환불은 포인트로 변경할 수 없습니다",
        );
      s.ledger.push({
        ...base,
        ...d,
        ...(usingPoints ? { tender: "points" as const, pointEntryId } : {}),
        patientId: c.patientId,
        consultationId: c.id,
        kind,
        actorId: user.id,
        ...(kind !== "receipt" ? { originalId: original!.id } : {}),
      });
      text = {
        receipt: "수납 등록",
        refund: "환불 등록",
        reversal: "금액 기록 정정 취소",
      }[kind];
      break;
    }
    case "discovery.settings": {
      need("catalog.edit");
      const value = discoverySettingsSchema.parse(p.settings);
      const old = s.policies[0];
      if (old) {
        ensure(
          cmd.baseRev === old.rev,
          "추천기 설정이 변경되었습니다. 다시 확인하세요",
          409,
        );
        old.discovery = value;
        touch(old);
      } else
        s.policies.push({
          ...base,
          id: "grades",
          grades: [],
          discovery: value,
        });
      break;
    }
    case "vip.policy": {
      admin();
      const value = z
        .object({
          enabled: z.boolean(),
          minimumRevenue: amount.refine((x) => x > 0),
          welcome: amount,
          birthday: amount,
          annualThreshold: amount.refine((x) => x > 0),
          annualReward: amount,
          referralReward: amount,
          existingWelcome: z.literal(true),
          annualMonths: z.number().int().min(1).max(120).default(12),
          expiryMonths: z.number().int().min(0).max(120).default(0),
        })
        .parse(p.policy);
      const old = s.policies[0];
      if (old) {
        ensure(
          cmd.baseRev === old.rev,
          "VIP 설정이 변경되었습니다. 다시 확인하세요",
          409,
        );
        old.vip = { ...value, startedAt: old.vip?.startedAt || now };
        touch(old);
      } else
        s.policies.push({
          ...base,
          id: "grades",
          grades: [],
          vip: { ...value, startedAt: now },
        });
      const vipGrade = s.policies[0]?.grades.find(
        (g) => g.name.toUpperCase() === "VIP",
      );
      if (vipGrade) {
        ensure(
          !s.policies[0].grades.some(
            (g) => g.id !== vipGrade.id && g.minimum === value.minimumRevenue,
          ),
          "다른 등급의 기준금액과 겹칩니다",
        );
        vipGrade.minimum = value.minimumRevenue;
        if (vipGrade.benefits)
          vipGrade.benefits = { ...vipGrade.benefits, ...value };
      }
      text = "VIP 포인트 운영 설정 변경";
      break;
    }
    case "vip.reconcile": {
      admin();
      text = "VIP 자동 혜택 확인";
      break;
    }
    case "vip.card": {
      need("grade.edit");
      const account = find(s.vipAccounts);
      ensure(!account.mergedInto, "병합된 VIP 카드입니다");
      ensure(!account.cardIssuedAt, "이미 카드 발급을 기록했습니다", 409);
      account.cardIssuedAt = now;
      account.cardIssuedBy = user.id;
      touch(account);
      patientId = account.patientId;
      text = "VIP 인증 카드 발급 기록";
      break;
    }
    case "points.adjust": {
      need("ledger.correct");
      need("money.read");
      const patient = patientFor(s, String(p.patientId));
      ensure(
        patient && !patient.archived && !patient.mergedInto,
        "환자를 확인하세요",
      );
      const delta = z
        .number()
        .int()
        .min(-1_000_000_000)
        .max(1_000_000_000)
        .refine((x) => x !== 0)
        .parse(p.amount);
      const reason = z.string().trim().min(1).max(1000).parse(p.reason);
      ensure(
        p.expectedBalance === pointBalance(s, patient.id, now),
        "포인트 잔액이 변경되었습니다. 다시 확인하세요",
        409,
      );
      s.pointEntries.push({
        ...base,
        patientId: patient.id,
        amount: delta,
        ...(delta < 0
          ? { allocations: pointAllocations(s, patient.id, -delta, now) }
          : {}),
        kind: "adjustment",
        reason,
        actorId: user.id,
      });
      patientId = patient.id;
      text = "VIP 포인트 수동 조정: " + reason;
      break;
    }
    case "grade.policy": {
      admin();
      const grades = z
        .array(
          z.object({
            id: z.string(),
            name: z.string().min(1),
            color: z.string().regex(/^#[a-fA-F0-9]{6}$/),
            minimum: amount,
            benefits: gradeBenefitsSchema.optional(),
          }),
        )
        .parse(p.grades);
      ensure(
        new Set(grades.map((g) => g.id)).size === grades.length &&
          new Set(grades.map((g) => g.minimum)).size === grades.length,
        "등급 ID와 기준금액은 중복할 수 없습니다",
      );
      ensure(
        s.patients.every(
          (p) =>
            !p.gradeOverride ||
            grades.some((g) => g.id === p.gradeOverride!.gradeId),
        ),
        "고정 중인 등급을 먼저 해제하세요",
      );
      const old = s.policies[0];
      if (old)
        ensure(cmd.baseRev === old.rev, "등급 기준이 변경되었습니다", 409);
      s.policies = [
        { ...old, ...base, id: "grades", rev: (old?.rev || 0) + 1, grades },
      ];
      const vipGrade = grades.find(
        (g) => g.name.toUpperCase() === "VIP" && g.benefits,
      );
      if (vipGrade?.benefits)
        s.policies[0].vip = {
          ...s.policies[0].vip,
          ...vipGrade.benefits,
          startedAt: s.policies[0].vip?.startedAt || now,
          minimumRevenue: vipGrade.minimum,
          existingWelcome: true,
        };
      text = "환자 등급 기준·혜택 변경";
      break;
    }
    case "grade.override": {
      need("grade.edit");
      const x = find(s.patients);
      if (p.gradeId) {
        ensure(
          s.policies[0]?.grades.some((g) => g.id === p.gradeId),
          "등급을 확인하세요",
        );
        ensure(String(p.reason || "").trim(), "등급 지정 사유를 입력하세요");
        x.gradeOverride = {
          gradeId: String(p.gradeId),
          reason: String(p.reason),
          actorId: user.id,
        };
      } else delete x.gradeOverride;
      touch(x);
      patientId = x.id;
      text = p.gradeId ? "환자 등급 수동 고정" : "환자 등급 자동 산정 복귀";
      break;
    }
    case "catalog.beauty.detachWebsite": {
      need("catalog.edit");
      const source = find(s.catalogs);
      const published = latestCatalog(s, "미용");
      ensure(
        catalogBook(source) === "미용" &&
          workingCatalog(s, "미용")?.id === source.id &&
          (published?.id || "") === p.basePublishedId,
        "미용 단가표가 변경되었습니다. 최신 자료를 확인하세요",
        409,
      );
      const candidate = independentBeautyCatalog(source);
      if (p.publish === true) {
        ensure(published, "게시된 미용 단가표가 없습니다");
        const original = independentBeautyCatalog(published);
        ensure(
          JSON.stringify(candidate.products) ===
            JSON.stringify(original.products) &&
            JSON.stringify(candidate.folderTree) ===
              JSON.stringify(original.folderTree) &&
            JSON.stringify(candidate.folders) ===
              JSON.stringify(original.folders),
          "미게시 상품·분류 변경이 있습니다. 분리 초안을 검토한 뒤 게시하세요",
          409,
        );
      }
      Object.assign(candidate, base, {
        id: cmd.id + "-beauty",
        authorId: user.id,
        status: p.publish === true ? "published" : "draft",
        version:
          p.publish === true
            ? now + "-" + cmd.id
            : "미용 독립 구성 · " + now.slice(0, 10),
      });
      delete candidate.publishedAt;
      if (p.publish === true) candidate.publishedAt = now;
      ensure(
        !s.catalogs.some((c) => c.id === candidate.id),
        "이미 저장된 분리본입니다",
        409,
      );
      validateCatalog(candidate, p.publish === true);
      s.catalogs.push(candidate);
      recordCatalog(
        source,
        candidate,
        "미용 SSOT 독립 구성 · 홈페이지 자동 추가분 분리",
      );
      text = "미용 SSOT 홈페이지 연동 해제·기존 구성 복원";
      break;
    }
    case "catalog.website.import": {
      need("catalog.edit");
      throw new DomainError(
        "홈페이지 갱신 방식이 변경되었습니다. 앱을 업데이트한 뒤 홈페이지 SSOT에서 갱신하세요",
        409,
      );
    }
    case "catalog.homepage.import": {
      need("catalog.edit");
      ensure(p.complete === true, "홈페이지 전체 조회를 완료한 뒤 저장하세요");
      const pages = websitePagesSchema.parse(p.pages);
      const bases = z
        .object({
          beauty: z.object({
            id: z.string(),
            rev: z.number().int(),
            publishedId: z.string(),
          }),
          event: z.object({
            id: z.string(),
            rev: z.number().int(),
            publishedId: z.string(),
          }),
        })
        .parse(p.bases);
      const beauty = workingCatalog(s, "미용"),
        event = workingCatalog(s, "이벤트");
      for (const [book, source, guard] of [
        ["미용", beauty, bases.beauty],
        ["이벤트", event, bases.event],
      ] as const)
        ensure(
          (source?.id || "") === guard.id &&
            (source?.rev || 0) === guard.rev &&
            (latestCatalog(s, book)?.id || "") === guard.publishedId,
          `${book} 단가표가 변경되었습니다. 최신 자료로 다시 갱신하세요`,
          409,
        );
      ensure(beauty, "기준 미용 SSOT가 필요합니다");
      const result = mergeHomepageCatalog(beauty, event, pages, now);
      const options = homepageSyncOptionsSchema.parse(p.options || {});
      // Source refresh never silently activates new or changed products.
      const activation = activateHomepageCatalog(
        result.catalog,
        { ...options, activate: false },
        now,
      );
      const candidate = activation.catalog;
      Object.assign(candidate, base, {
        id: cmd.id + "-homepage",
        authorId: user.id,
      });
      ensure(
        !s.catalogs.some((c) => c.id === candidate.id),
        "이미 저장된 갱신입니다",
        409,
      );
      validateCatalog(candidate, options.publish);
      if (options.publish) {
        candidate.status = "published";
        candidate.version = now + "-" + cmd.id.slice(0, 8);
        candidate.publishedAt = now;
      }
      s.catalogs.push(candidate);
      recordCatalog(
        event,
        candidate,
        `홈페이지 완전 동기화 · 이전 상품 ${result.summary.missing}개 제외${activation ? ` · 활성 ${activation.activated}개 / 미완료 ${activation.skipped.length}개` : ""}${options.publish ? " · 게시" : ""}`,
        "-homepage",
      );
      text = options.publish
        ? "홈페이지 동기화·판매 상태 반영"
        : "홈페이지 SSOT 동기화 초안 저장";
      break;
    }
    case "catalog.events.import":
    case "catalog.save": {
      need("catalog.edit");
      const catalog = p.catalog as unknown as Catalog;
      validateCatalog(catalog);
      if (cmd.type === "catalog.events.import") {
        ensure(
          workingCatalog(s, "이벤트")?.websiteImport?.scope !== "all",
          "앱을 업데이트한 뒤 홈페이지 SSOT에서 전체 상품을 갱신하세요",
          409,
        );
        ensure(
          catalogBook(catalog) === "이벤트" && catalog.eventImport,
          "이벤트 갱신 자료를 확인하세요",
        );
        ensure(
          p.basePublishedId === (latestCatalog(s, "이벤트")?.id || ""),
          "다른 기기에서 이벤트 단가표를 게시했습니다. 다시 갱신하세요",
          409,
        );
        const source = s.catalogs.find((c) => c.id === p.baseCatalogId);
        ensure(
          p.baseCatalogId
            ? source &&
                source.rev === p.baseCatalogRev &&
                catalogBook(source) === "이벤트"
            : !s.catalogs.some((c) => catalogBook(c) === "이벤트"),
          "기준 단가표가 변경되었습니다. 다시 갱신하세요",
          409,
        );
        const newest = s.catalogs
          .filter((c) => catalogBook(c) === "이벤트")
          .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
          .at(-1);
        ensure(
          (newest?.id || "") === (p.baseCatalogId || ""),
          "최신 이벤트 단가표를 선택하고 다시 갱신하세요",
          409,
        );
        ensure(
          !s.catalogs.some((c) => c.id === id),
          "갱신 초안은 새 버전으로 저장해야 합니다",
          409,
        );
      }
      const old = s.catalogs.find((x) => x.id === id);
      if (old) {
        find(s.catalogs);
        ensure(old.status === "draft", "게시본은 변경할 수 없습니다");
        ensure(
          catalogBook(old) === catalogBook(catalog),
          "기존 단가표의 구분은 변경할 수 없습니다",
        );
        Object.assign(old, catalog, {
          id,
          rev: old.rev + 1,
          createdAt: old.createdAt,
          updatedAt: now,
          status: "draft",
          authorId: user.id,
        });
      } else {
        s.catalogs.push({
          ...catalog,
          ...base,
          status: "draft",
          authorId: user.id,
        });
      }
      recordCatalog(
        input.catalogs.find(
          (c) =>
            c.id ===
            (cmd.type === "catalog.events.import" ? p.baseCatalogId : id),
        ) || latestCatalog(input, catalogBook(catalog)),
        s.catalogs.find((c) => c.id === id)!,
        cmd.type === "catalog.events.import"
          ? "홈페이지 이벤트 갱신"
          : "초안 저장",
      );
      text =
        cmd.type === "catalog.events.import"
          ? "홈페이지 이벤트 갱신 초안 저장"
          : "단가표 초안 저장";
      break;
    }
    case "catalog.apply": {
      need("catalog.edit");
      const candidate = structuredClone(p.catalog as Catalog);
      validateCatalog(candidate);
      const guard = catalogApplyGuardSchema.parse(p.guard);
      const actualGuard = catalogApplyGuard(s, catalogBook(candidate));
      if (JSON.stringify(guard) !== JSON.stringify(actualGuard)) {
        const current = s.catalogs.find((c) => c.id === actualGuard.workingId);
        // The previous response may have been lost after commit. Confirm identical
        // content only; never replace genuinely different edits or a newer draft.
        if (
          actualGuard.publishedId !== guard.publishedId &&
          current?.status === "published" &&
          sameCatalogContent(current, candidate)
        )
          return s;
        throw new DomainError(
          "다른 기기에서 단가표가 변경되었습니다. 작성 내용은 유지됩니다. 최신 내용을 확인한 뒤 다시 저장하세요",
          409,
        );
      }
      const problems = candidate.products
        .filter((product) => product.active)
        .flatMap((product) => {
          const reasons = productReviewIssues(product);
          return reasons.length
            ? [`${product.name}: ${reasons.join(" · ")}`]
            : [];
        });
      ensure(
        !problems.length,
        `판매 활성 상품 ${problems.length}개의 입력을 확인하거나 비활성으로 변경하세요.\n${problems.slice(0, 10).join("\n")}`,
      );
      for (const product of candidate.products)
        if (product.active)
          for (const option of product.options) option.review = false;
      validateCatalog(candidate, true);
      ensure(
        !s.catalogs.some((c) => c.id === cmd.id),
        "이미 저장된 작업입니다",
        409,
      );
      const previous = s.catalogs.find((c) => c.id === guard.workingId);
      Object.assign(candidate, base, {
        id: cmd.id,
        authorId: user.id,
        status: "published",
        version: now + "-" + cmd.id.slice(0, 8),
        publishedAt: now,
      });
      s.catalogs.push(candidate);
      recordCatalog(previous, candidate, "메뉴 저장·상담 적용");
      text = "단가표 저장·상담 적용";
      break;
    }
    case "catalog.publish": {
      need("catalog.edit");
      const c = find(s.catalogs);
      ensure(c.status === "draft", "게시할 초안을 선택하세요");
      validateCatalog(c, true);
      c.status = "published";
      c.version = now + "-" + cmd.id.slice(0, 8);
      c.publishedAt = now;
      touch(c);
      recordCatalog(
        input.catalogs.find((x) => x.id === id),
        c,
        "게시",
      );
      text = "단가표 게시";
      break;
    }
    case "catalog.folders.commit":
    case "catalog.restore": {
      need("catalog.edit");
      const current = find(s.catalogs);
      const before = structuredClone(current);
      ensure(
        p.basePublishedId ===
          (latestCatalog(s, catalogBook(current))?.id || ""),
        "다른 기기에서 단가표를 게시했습니다. 최신 내용을 확인하세요",
        409,
      );
      ensure(
        current.status !== "published" ||
          latestCatalog(s, catalogBook(current))?.id === current.id,
        "최신 게시본에서 수정하세요",
        409,
      );
      let candidate: Catalog;
      if (cmd.type === "catalog.restore") {
        const revision = s.catalogRevisions.find((r) => r.id === p.revisionId);
        ensure(
          revision && revision.book === catalogBook(current),
          "복원할 단가표 이력을 확인하세요",
        );
        candidate = structuredClone(revision.snapshot);
      } else candidate = structuredClone(p.catalog as Catalog);
      ensure(
        catalogBook(candidate) === catalogBook(current),
        "같은 구분의 단가표만 적용할 수 있습니다",
      );
      const publish =
        cmd.type === "catalog.folders.commit" ||
        candidate.status === "published";
      validateCatalog(candidate, publish);
      ensure(
        !s.catalogs.some((c) => c.id === cmd.id),
        "저장 작업 ID가 이미 사용되었습니다",
        409,
      );
      candidate = {
        ...candidate,
        ...base,
        id: cmd.id,
        book: catalogBook(current),
        authorId: user.id,
        status: publish ? "published" : "draft",
        version: now + "-" + cmd.id.slice(0, 8),
        publishedAt: publish ? now : undefined,
      };
      s.catalogs.push(candidate);
      // An edited draft becomes an immutable archived draft; newer published version wins in the UI.
      recordCatalog(
        before,
        candidate,
        cmd.type === "catalog.restore"
          ? publish
            ? "이전 이력 복원"
            : "초안 이력 복원"
          : "폴더 수정 저장",
      );
      text =
        cmd.type === "catalog.restore"
          ? publish
            ? "단가표 이력 복원·게시"
            : "단가표 초안 이력 복원"
          : "폴더 수정·추천기 반영";
      break;
    }
    case "audit.export": {
      need("export");
      const format = z
        .enum([
          "consultation-pdf",
          "quote-jpg",
          "catalog-xlsx",
          "statistics-xlsx",
          "statistics-prompt",
          "catalog-csv",
        ])
        .parse(p.format);
      if (format === "quote-jpg") {
        need("money.read");
        const c = s.consultations.find((c) => c.id === p.consultationId);
        const consent = s.quoteConsents.find((x) => x.id === p.consentId);
        ensure(
          c && (await validQuoteConsent(c, consent)),
          "현재 견적의 유출방지 동의와 서명이 필요합니다",
          409,
        );
        patientId = c.patientId;
      }
      if (format === "consultation-pdf") need("money.read");
      if (format === "catalog-xlsx" || format === "catalog-csv")
        need("catalog.edit");
      if (format === "statistics-xlsx" || format === "statistics-prompt")
        need("stats.read");
      text = "자료 내보내기: " + format;
      break;
    }
    case "opinion.request": {
      const c = s.consultations.find((c) => c.id === p.consultationId);
      ensure(c && c.status === "H", "보류 상담을 선택하세요");
      const recipients = [
        ...new Set(
          z
            .array(z.string().min(1))
            .min(1)
            .max(50)
            .parse(p.toIds || [p.toId]),
        ),
      ];
      ensure(
        recipients.every((id) =>
          s.users.some(
            (u) =>
              u.id === id &&
              u.active &&
              (u.role === "doctor" || isAdministrator(u)),
          ),
        ),
        "활성 의사를 선택하세요",
      );
      const request = z.string().trim().min(1).max(5000).parse(p.request);
      recipients.forEach((toId, index) =>
        s.opinions.push({
          ...base,
          id: index ? `${id}-${index}` : id,
          consultationId: c.id,
          fromId: user.id,
          toId,
          request,
          answer: "",
        }),
      );
      patientId = c.patientId;
      text = "의사 의견 요청";
      break;
    }
    case "opinion.annotate": {
      const o = find(s.opinions);
      ensure(
        (o.toId === user.id && user.role === "doctor") || isAdministrator(user),
        "담당 의사만 주석을 저장할 수 있습니다",
        403,
      );
      const c = s.consultations.find((c) => c.id === o.consultationId);
      ensure(
        c && c.status === "H" && !c.cancelled,
        "보류 상담에만 의견 주석을 추가할 수 있습니다",
      );
      ensure(
        c.rev === p.consultationRev,
        "상담이 변경되었습니다. 사진을 다시 열어 주석을 확인하세요",
        409,
      );
      const photo = c.photos.find((ph) => ph.id === p.photoId);
      ensure(photo, "상담 사진을 찾을 수 없습니다", 404);
      const incoming = photoSchema.shape.annotations.parse(p.annotations);
      ensure(
        incoming.every((a) => a.id) &&
          new Set(incoming.map((a) => a.id)).size === incoming.length,
        "주석 ID가 없거나 중복되었습니다",
      );
      const originalAnnotations = photoSchema.shape.annotations.parse(
        photo.annotations,
      );
      for (const a of incoming.filter((a) => a.authorId !== user.id))
        ensure(
          originalAnnotations.some(
            (old) => JSON.stringify(old) === JSON.stringify(a),
          ),
          "다른 작성자의 주석은 변경할 수 없습니다",
          403,
        );
      const others = photo.annotations.filter((a) => a.authorId !== user.id);
      ensure(
        !incoming.some(
          (a) =>
            a.authorId === user.id && others.some((other) => other.id === a.id),
        ),
        "다른 작성자의 주석 ID를 사용할 수 없습니다",
        403,
      );
      photo.annotations = [
        ...others,
        ...incoming.filter((a) => a.authorId === user.id),
      ];
      touch(c);
      touch(o);
      patientId = c.patientId;
      text = "의견 요청 사진에 의사 주석 저장";
      break;
    }
    case "opinion.read": {
      const o = s.opinions.find((o) => o.id === id);
      ensure(o, "의견 요청을 찾을 수 없습니다", 404);
      const c = s.consultations.find((c) => c.id === o.consultationId);
      ensure(
        o.fromId === user.id || c?.ownerId === user.id,
        "요청자 또는 상담자만 본인의 답변 확인 상태를 변경할 수 있습니다",
        403,
      );
      ensure(
        hasOpinionAnswer(o) &&
          String(o.answerRevision ?? o.answeredAt ?? "legacy") === p.replyKey,
        "새 답변이 있습니다. 내용을 다시 확인하세요",
        409,
      );
      o.answerReadBy = { ...o.answerReadBy, [user.id]: String(p.replyKey) };
      // No content revision change: reading must not interrupt a doctor's draft.
      patientId = c?.patientId;
      text = "의사 답변 확인";
      break;
    }
    case "opinion.direct":
    case "opinion.answer": {
      const direct = cmd.type === "opinion.direct";
      if (direct)
        ensure(
          user.role === "doctor",
          "의사 계정만 직접 의견을 작성할 수 있습니다",
          403,
        );
      const existing = direct ? undefined : find(s.opinions);
      if (existing)
        ensure(
          existing.toId === user.id || isAdministrator(user),
          "담당 의사만 답변할 수 있습니다",
          403,
        );
      const c = s.consultations.find(
        (c) => c.id === (existing?.consultationId || p.consultationId),
      );
      ensure(
        c && !c.cancelled && (direct || existing?.direct || c.status === "H"),
        direct || existing?.direct
          ? "취소된 상담에는 의견을 추가할 수 없습니다"
          : "보류 상담에만 답변을 추가할 수 있습니다",
      );
      if (direct) {
        ensure(
          c.rev === p.consultationRev,
          "상담이 변경되었습니다. 최신 상담 사진을 확인해주세요",
          409,
        );
        ensure(
          !s.opinions.some((o) => o.id === id),
          "이미 저장한 의견입니다",
          409,
        );
      }
      const o: Opinion = existing || {
        ...base,
        direct: true,
        consultationId: c.id,
        fromId: c.ownerId,
        toId: user.id,
        request: "",
        answer: "",
      };
      const answer = z
        .string()
        .trim()
        .max(10000)
        .parse(p.answer ?? "");
      const incoming =
        p.answerPhotoComments === undefined
          ? o.answerPhotoComments || []
          : z
              .array(
                z.object({
                  photoId: z.string().min(1),
                  text: z.string().trim().min(1).max(10000),
                }),
              )
              .max(50)
              .parse(p.answerPhotoComments);
      ensure(
        new Set(incoming.map((x) => x.photoId)).size === incoming.length,
        "사진별 코멘트가 중복되었습니다",
      );
      const comments = incoming.map((comment) => {
        const photo = c.photos.find((ph) => ph.id === comment.photoId);
        const old = o.answerPhotoComments?.find(
          (x) => x.photoId === comment.photoId,
        );
        ensure(
          photo || old,
          "이 상담에 없는 사진입니다. 사진 목록을 다시 확인하세요",
          409,
        );
        return {
          photoId: comment.photoId,
          photoName: photo?.name || old!.photoName,
          text: comment.text,
        };
      });
      ensure(
        answer || comments.length,
        "전체 의견 또는 사진별 코멘트를 입력하세요",
      );
      o.answer = answer;
      o.answerPhotoComments = comments;
      o.answeredAt = now;
      o.answerRevision = (o.answerRevision || 0) + 1;
      if (direct) s.opinions.push(o);
      else touch(o);
      patientId = c.patientId;
      text = direct ? "의사 의견 직접 작성" : "의사 답변";
      break;
    }
    case "consent.installDrafts": {
      executive();
      const keys = z
        .array(z.string())
        .min(1)
        .max(treatmentConsentDrafts.length)
        .parse(p.keys);
      ensure(
        keys.every((key) => treatmentConsentDrafts.some((t) => t.key === key)),
        "초안 종류를 확인하세요",
      );
      let added = 0;
      let updated = 0;
      for (const key of new Set(keys)) {
        if (
          s.consents.some(
            (t) =>
              t.draftKey === key && t.draftRevision === CONSENT_DRAFT_REVISION,
          )
        )
          continue;
        const source = s.consents
          .filter((t) => t.draftKey === key)
          .sort(
            (a, b) =>
              b.version - a.version || b.updatedAt.localeCompare(a.updatedAt),
          )[0];
        const template = treatmentConsentDrafts.find((t) => t.key === key)!;
        const body = source
          ? patientConsentBody(supplementDetailedConsentBody(key, source.body))
          : template.body;
        const checks = source
          ? patientChecksFor(key, supplementConsentChecks(key, source.checks))
          : [...template.checks];
        // Only current hospital-library drafts are updated in place. Older drafts
        // remain history; published forms always receive a separate draft version.
        if (
          source?.status === "draft" &&
          ["2026-09-30.2", "2026-09-30.3", "2026-09-30.4"].includes(
            source.draftRevision || "",
          )
        ) {
          source.body = body;
          source.checks = checks;
          source.draftRevision = CONSENT_DRAFT_REVISION;
          delete source.reviewedBy;
          delete source.reviewedAt;
          touch(source);
          updated++;
          continue;
        }
        const templateId = source
          ? `treatment-consent-${key}-${CONSENT_DRAFT_REVISION.replace(/\W/g, "")}`
          : `treatment-consent-${key}`;
        ensure(
          !s.consents.some((t) => t.id === templateId),
          "동일한 양식 ID가 있습니다",
        );
        s.consents.push({
          ...base,
          id: templateId,
          name: source?.name || template.name + " 동의서",
          body,
          checks,
          productIds: [...(source?.productIds || [])],
          status: "draft",
          version: source ? source.version + 1 : 1,
          draftKey: key,
          draftRevision: CONSENT_DRAFT_REVISION,
          ...(source ? { sourceTemplateId: source.id } : {}),
        });
        added++;
      }
      text = `시술동의서 초안 ${added}종 등록·${updated}종 보완 (게시본·서명 유지)`;
      break;
    }
    case "consent.delete": {
      executive();
      const template = find(s.consents);
      ensure(p.confirmed === true, "영구삭제 확인이 필요합니다");
      ensure(
        !s.signatures.some((signature) => signature.templateId === template.id),
        "받은 서명이 있는 양식은 영구삭제할 수 없습니다",
        409,
      );
      s.consents = s.consents.filter((item) => item.id !== template.id);
      text = `동의서 양식 영구삭제: ${template.name} · v${template.version}`;
      break;
    }
    case "consent.save": {
      executive();
      const d = z
        .object({
          name: z.string().trim().min(1).max(200),
          body: z.string().trim().min(1).max(30000),
          checks: z.array(z.string().trim().min(1).max(1000)).max(100),
          productIds: z.array(z.string()),
          status: z.enum(["draft", "published"]),
        })
        .parse(p);
      if (d.status === "published") {
        const issues = consentPublishIssues(d);
        ensure(!issues.length, issues.join(" "));
        ensure(p.reviewConfirmed === true, "병원 검토 완료를 확인하세요");
      }
      const review =
        d.status === "published"
          ? { reviewedBy: user.id, reviewedAt: now }
          : {};
      const old = s.consents.find((x) => x.id === id);
      ensure(
        old || cmd.baseRev === undefined,
        "삭제되었거나 없는 양식입니다",
        404,
      );
      if (old) {
        find(s.consents);
        ensure(old.status === "draft", "게시된 양식은 복제해서 수정하세요");
        Object.assign(old, d, review);
        touch(old);
      } else {
        const sourceId = z.string().optional().parse(p.sourceTemplateId);
        const source = sourceId
          ? s.consents.find((t) => t.id === sourceId)
          : undefined;
        ensure(!sourceId || source, "복제할 원본 양식을 찾을 수 없습니다");
        s.consents.push({
          ...base,
          ...d,
          ...review,
          version: source ? source.version + 1 : 1,
          ...(source
            ? {
                sourceTemplateId: source.id,
                draftKey: source.draftKey,
                draftRevision: source.draftRevision,
              }
            : {}),
        });
      }
      text =
        d.status === "published"
          ? "동의서 병원 검토 완료·게시"
          : "동의서 초안 저장";
      break;
    }
    case "quote.consent": {
      need("export");
      need("money.read");
      const c = s.consultations.find((c) => c.id === p.consultationId);
      ensure(
        c && !c.cancelled && c.quote.lines.length,
        "저장된 견적을 선택하세요",
      );
      ensure(
        !s.quoteConsents.some((x) => x.id === id),
        "동의 기록이 이미 있습니다",
        409,
      );
      ensure(p.agreed === true, "유출방지 안내에 동의해주세요");
      ensure(
        !patientFor(s, c.patientId)?.registrationPending,
        "환자정보 등록 후 서명할 수 있습니다",
      );
      const contentHash = await quoteContentHash(c);
      ensure(
        contentHash === p.contentHash,
        "견적이 변경되었습니다. 확인 후 다시 서명하세요",
        409,
      );
      const image = z
        .string()
        .max(300000)
        .regex(/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/)
        .parse(p.image);
      ensure(image.length > 300, "직접 서명해주세요");
      const signer = z.string().trim().min(1).max(100).parse(p.signer);
      ensure(
        signer === c.patient.name.trim(),
        "환자 본인의 이름을 확인해주세요",
      );
      s.quoteConsents.push({
        ...base,
        consultationId: c.id,
        actorId: user.id,
        signer,
        image,
        contentHash,
        version: QUOTE_CONSENT_VERSION,
        text: QUOTE_CONSENT_TEXT,
      });
      patientId = c.patientId;
      text = "환자용 견적서 유출방지 동의·서명 저장";
      break;
    }
    case "signature.create": {
      ensure(
        !s.signatures.some((x) => x.id === id),
        "서명 ID가 이미 있습니다",
        409,
      );
      const c = s.consultations.find((c) => c.id === p.consultationId);
      ensure(c, "상담을 선택하세요");
      ensure(
        !patientFor(s, c.patientId)?.registrationPending,
        "환자정보 등록 후 서명할 수 있습니다",
      );
      edit(c);
      const t = s.consents.find(
        (t) => t.id === p.templateId && t.status === "published",
      );
      ensure(t, "병원 검토·게시된 양식을 선택하세요");
      const checks = z.array(z.string()).parse(p.checks);
      ensure(
        t.checks.every((x) => checks.includes(x)),
        "필수 확인 항목을 확인하세요",
      );
      const contentHash = await sha(consentContent(c) + JSON.stringify(t));
      ensure(
        contentHash === p.contentHash,
        "상담 내용이 변경되어 다시 서명해야 합니다",
        409,
      );
      const image = z
        .string()
        .max(300000)
        .regex(/^data:image\/png;base64,/)
        .parse(p.image);
      s.signatures.push({
        ...base,
        consultationId: c.id,
        templateId: t.id,
        templateVersion: t.version,
        templateBody: t.body,
        signer: z.string().min(1).parse(p.signer),
        relationship: String(p.relationship || "본인"),
        checks,
        image,
        contentHash,
        actorId: user.id,
      });
      patientId = c.patientId;
      text = "동의서 서명";
      break;
    }
    default:
      throw new DomainError("지원하지 않는 작업입니다");
  }
  if (
    [
      "patient.create",
      "patient.quickRegister",
      "patient.update",
      "patient.archive",
      "patient.merge",
      "ledger.create",
      "vip.policy",
      "vip.reconcile",
      "grade.policy",
      "grade.override",
    ].includes(cmd.type)
  )
    reconcileVip(s, now, cmd.id);
  if (
    [
      "patient.create",
      "patient.quickRegister",
      "patient.update",
      "patient.archive",
      "patient.merge",
      "ledger.create",
      "vip.policy",
      "vip.reconcile",
      "grade.policy",
      "grade.override",
    ].includes(cmd.type)
  )
    reconcileGradeBenefits(s, now, cmd.id);
  const auditBefore = input.consultations.find((c) => c.id === cmd.entityId);
  const auditAfter = s.consultations.find((c) => c.id === cmd.entityId);
  s.events.push({
    ...base,
    ...(auditBefore && auditAfter && cmd.type.startsWith("consultation.")
      ? {
          consultationId: auditAfter.id,
          consultationChange: consultationAudit(
            auditBefore,
            auditAfter,
            String(p.reason || ""),
          ),
        }
      : {}),
    id: cmd.id,
    patientId,
    actorId: user.id,
    kind: cmd.type,
    text,
    operationId: cmd.id,
  });
  for (const patient of s.patients.filter((p) => !p.mergedInto)) {
    const before = input.patients.find((p) => p.id === patient.id);
    const old = before ? gradeFor(input, before) : null,
      next = gradeFor(s, patient);
    if (old && (old.id !== next.id || old.manual !== next.manual))
      s.events.push({
        ...base,
        id: cmd.id + "-grade-" + patient.id,
        patientId: patient.id,
        actorId: user.id,
        kind: "grade.changed",
        text: `등급: ${old.name} → ${next.name}${next.manual ? " (관리자 지정)" : ""}`,
        operationId: cmd.id,
      });
  }
  return s;
}
