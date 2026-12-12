import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { emptyState, emptyQuote } from "../src/core/model";
const now = Date.now(),
  stamp = (days = 0) => new Date(now - days * 86400000).toISOString();
const base = { rev: 1, createdAt: stamp(2), updatedAt: stamp() };
const user = {
  id: "admin",
  username: "admin",
  name: "가상 관리자",
  role: "doctor",
  permissionLevel: "admin",
  active: true,
  permissions: {},
};
const state = emptyState();
state.users = [user as any];
state.patients = ["정상환자", "기한만료", "환자복원필요"].map(
  (name, i) =>
    ({
      ...base,
      id: "p" + i,
      name,
      sex: "U",
      dob: "",
      phone: "",
      address: "",
      ownerId: "admin",
      archived: i === 2,
    }) as any,
);
state.consultations = state.patients.map(
  (patient, i) =>
    ({
      ...base,
      id: "c" + i,
      patientId: patient.id,
      patient,
      ownerId: "admin",
      category: "미용",
      status: "H",
      cancelled: false,
      catalogVersion: "",
      quote: emptyQuote(),
      memo: "",
      photos: [],
      appointment: "",
      attendance: "미정",
      documents: [],
      historyDeletedAt: stamp(i === 1 ? 30.1 : 2 + i),
      historyDeletedBy: "admin",
    }) as any,
);
const event = (id: string, kind = "consultation.reschedule") => ({
  ...base,
  id,
  actorId: "admin",
  patientId: "p0",
  consultationId: "c0",
  kind,
  text: "날짜 변경",
  consultationChange: {
    reason: "입력 오류 정정",
    fields: [
      { field: "createdAt", before: stamp(3), after: stamp(2) },
      { field: "quote.total", before: 100000, after: 150000 },
    ],
  },
});
const browser = await chromium.launch({ args: ["--no-sandbox"] });
await mkdir("artifacts/audit-01844", { recursive: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript("window.__name = fn => fn");
  let calls = 0,
    failAppend = false;
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/api/consultation-audit") {
      calls++;
      if (url.searchParams.get("before") && failAppend) {
        await route.fulfill({ status: 503, json: { error: "다시 시도" } });
        return;
      }
      await route.fulfill({
        json: url.searchParams.get("before")
          ? {
              entries: [event("e2", "consultation.historyRestore")],
              next: null,
            }
          : { entries: [event("e1")], next: "100" },
      });
      return;
    }
    await route.fulfill({
      json: { products: [], categories: [], patientConcerns: [], dates: [] },
    });
  });
  await page.goto("http://127.0.0.1:5198/discover");
  await page.evaluate(
    async ({ state, user }) => {
      const { default: React } = await import(
        String("/node_modules/.vite/deps/react.js")
      );
      const dom: any = await import(
        String("/node_modules/.vite/deps/react-dom_client.js")
      );
      const { ConsultationAudit } = await import(
        String("/src/components/ConsultationAudit.tsx")
      );
      document.getElementById("root")!.style.display = "none";
      const el = document.createElement("main");
      el.id = "audit-test";
      el.style.cssText = "max-width:1180px;margin:auto;padding:20px";
      document.body.appendChild(el);
      const w = window as any;
      w.fixture = { state, user };
      w.commands = [];
      w.result = false;
      const root = dom.default.createRoot(el);
      w.render = () =>
        root.render(
          React.createElement(ConsultationAudit, {
            ...w.fixture,
            send: async (...args: any[]) => {
              w.commands.push(args);
              await new Promise((r) => setTimeout(r, 100));
              if (w.result) {
                w.fixture = {
                  ...w.fixture,
                  state: {
                    ...w.fixture.state,
                    consultations: w.fixture.state.consultations.map(
                      (c: any) =>
                        c.id === args[2]
                          ? { ...c, historyDeletedAt: undefined }
                          : c,
                    ),
                  },
                };
                w.render();
              }
              return w.result;
            },
          }),
        );
      w.render();
    },
    { state, user },
  );
  const rows = page.locator(".ca-entry");
  await expect(rows).toHaveCount(1);
  await expect(page.locator(".ca-reason")).toContainText(
    "입력 오류 정정",
  );
  await expect(page.locator(".ca-after")).toContainText(
    ["", "150,000원"],
  );
  failAppend = true;
  await page.getByRole("button", { name: "이전 기록 50건 불러오기" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(rows).toHaveCount(1);
  failAppend = false;
  await page.getByRole("button", { name: "이전 기록 50건 불러오기" }).click();
  await expect(rows).toHaveCount(2);
  await page.getByLabel("변경 내용", { exact: true }).selectOption("restore");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("상담 복구");
  await page.getByLabel("변경 내용", { exact: true }).selectOption("all");
  await page.getByLabel("환자·직원 검색").fill("없는이름");
  await expect(rows).toHaveCount(0);
  await page.getByLabel("환자·직원 검색").fill("가상 관리자");
  await expect(rows).toHaveCount(2);
  await page.getByLabel("환자·직원 검색").fill("");
  await page
    .locator("#audit-test")
    .screenshot({ path: "artifacts/audit-01844/desktop.png" });
  await page.getByRole("button", { name: /삭제된 상담/ }).click();
  await page
    .getByLabel("감사 기록 시작일")
    .fill(new Date(now - 32 * 86400000).toISOString().slice(0, 10));
  await expect(rows).toHaveCount(3);
  await rows.filter({ hasText: "기한만료" }).click();
  await expect(
    page.getByRole("button", { name: "이 상담 복구" }),
  ).toBeDisabled();
  await rows.filter({ hasText: "환자복원필요" }).click();
  await expect(page.getByText("환자 정보를 먼저 복원해야")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "이 상담 복구" }),
  ).toBeDisabled();
  await rows.filter({ hasText: "정상환자" }).click();
  await page.getByRole("button", { name: "이 상담 복구" }).click();
  await page.getByRole("button", { name: "취소", exact: true }).click();
  assert.equal(await page.evaluate(() => (window as any).commands.length), 0);
  await page.getByRole("button", { name: "이 상담 복구" }).click();
  await page.getByRole("button", { name: "복구하기", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText(
    "복구 완료를 확인하지 못했습니다",
  );
  await expect(rows).toHaveCount(3);
  await page.evaluate(() => {
    (window as any).result = true;
  });
  await page.getByRole("button", { name: "복구하기", exact: true }).dblclick();
  await expect(rows).toHaveCount(2);
  assert.equal(await page.evaluate(() => (window as any).commands.length), 2);
  await page.getByRole("button", { name: "변경 기록", exact: true }).click();
  await expect(rows).toHaveCount(1);
  for (const width of [768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator(".ca-detail")).toBeHidden();
    await rows.first().click();
    await expect(page.locator(".ca-detail")).toBeVisible();
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    if (width === 390)
      await page
        .locator("#audit-test")
        .screenshot({ path: "artifacts/audit-01844/mobile.png" });
    await page.getByRole("button", { name: "목록으로" }).click();
    await expect(rows.first()).toBeVisible();
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.evaluate(() => {
    const w = window as any;
    w.fixture.user = {
      ...w.fixture.user,
      permissions: { "money.read": false },
    };
    w.render();
  });
  await expect(page.locator(".ca-change")).toHaveCount(1);
  await expect(page.locator(".ca-detail")).not.toContainText("150,000원");
  const before = calls;
  await page.getByLabel("감사 기록 시작일").fill("2099-01-01");
  await expect(page.getByRole("alert")).toContainText("시작일이 종료일보다");
  assert.equal(calls, before);
  await page.evaluate(() => {
    const w = window as any;
    w.fixture.user = { ...w.fixture.user, permissionLevel: "standard" };
    w.render();
  });
  await expect(page.locator(".consultation-audit")).toHaveCount(0);
  assert.equal(calls, before);
  assert.deepEqual(errors, []);
  console.log(
    "PASS: pagination/retry, search/type/date filters, restore confirmation/failure/success/double submission, expiry/patient prerequisites, responsive 768/390/320, money and administrator permissions",
  );
} finally {
  await browser.close();
}
