import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { emptyState, emptyQuote, type User } from "../src/core/model";
import { applyCommand } from "../src/core/domain";
import { diffStateChanges, visibleChanges } from "../src/core/stateChanges";
const user: User = {
  id: "staff",
  username: "staff",
  name: "가상 직원",
  jobTitle: "상담실장",
  role: "coordinator",
  permissionLevel: "standard",
  active: true,
  permissions: { "stats.read": true, "money.read": true },
};
let state = emptyState();
state.users = [user];
const base = {
  rev: 1,
  createdAt: "2026-12-09T01:00:00Z",
  updatedAt: "2026-12-09T01:00:00Z",
};
state.patients = [
  {
    ...base,
    id: "patient",
    name: "빈상담시험",
    sex: "U",
    dob: "",
    phone: "",
    address: "",
    ownerId: user.id,
  },
];
state.consultations = [
  {
    ...base,
    id: "empty",
    patientId: "patient",
    patient: state.patients[0],
    ownerId: user.id,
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
  },
  {
    ...base,
    id: "completed",
    patientId: "patient",
    patient: state.patients[0],
    ownerId: user.id,
    category: "미용",
    status: "F",
    cancelled: false,
    catalogVersion: "",
    quote: emptyQuote(),
    memo: "기존 메모",
    photos: [],
    appointment: "",
    attendance: "미정",
    documents: [],
  },
];
const browser = await chromium.launch({ args: ["--no-sandbox"] });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  page.on("dialog", (dialog) => dialog.accept());
  const commands: string[] = [];
  const errors: string[] = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log("Page error:", e.message);
  });
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    let json: any = {
        ok: true,
        configured: true,
        mode: "local-development",
        version: "0.18.41",
      },
      status = 200;
    if (path === "/api/guide-progress") json = { lessons: {} };
    else if (path === "/api/state") json = { state, user, pending: 0 };
    else if (path === "/api/opinions") json = { opinions: [] };
    else if (path === "/api/calendar/closures") json = { dates: [] };
    else if (path === "/api/patients/search") {
      status = 503;
      json = { error: "fixture" };
    } else if (path === "/api/commands") {
      const cmd = route.request().postDataJSON();
      commands.push(cmd.type);
      try {
        const next = await applyCommand(
          state,
          user,
          cmd,
          "2026-12-11T03:00:00Z",
        );
        json = {
          ok: true,
          changes: visibleChanges(diffStateChanges(state, next), user),
        };
        state = next;
      } catch (e) {
        status = 400;
        json = { error: (e as Error).message };
      }
    }
    await route.fulfill({ status, json });
  });
  await page.goto("http://127.0.0.1:5198");
  await expect(page.locator(".app-shell")).toBeVisible({ timeout: 15000 });
  const nav = async (label: string) => {
    if (await page.locator(".clinic-home").isVisible()) {
      await page
        .locator(".clinic-home")
        .getByRole("button", { name: new RegExp("^" + label) })
        .click();
      return;
    }
    const button = page.locator(`.sidebar button[aria-label="${label}"]`);
    if (!(await button.isVisible()))
      await page
        .getByRole("button", { name: "메뉴 펼치기", exact: true })
        .click();
    await button.click();
  };
  await nav("캘린더");
  await page.getByLabel("기준 날짜").fill("2026-12-09");
  await page.locator(".wc-record.F").click();
  await page.getByRole("button", { name: "상담 수정", exact: true }).click();
  await expect(page.locator(".consultation-header")).toBeVisible();
  await expect(
    page.getByLabel("상담 수정 사유", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "보류·변경 저장", exact: true }),
  ).toBeEnabled();
  await page
    .getByRole("button", { name: "환자 상세로 돌아가기", exact: true })
    .click();
  await expect(page.getByRole("region", { name: "업무 캘린더" })).toBeVisible();
  await expect(page.getByLabel("기준 날짜")).toHaveValue("2026-12-09");
  await page.getByRole("button", { name: "닫기", exact: true }).click();
  await nav("상담이력");
  await page
    .locator(".history-row")
    .filter({ hasText: "보류" })
    .first()
    .click();
  await page.getByRole("button", { name: "그냥 닫기", exact: true }).click();
  await expect(page.locator(".consultation-header")).toHaveCount(0);
  assert(commands.includes("consultation.discardEmpty"));
  assert.equal(state.consultations.length, 1);
  assert.equal(state.patients.length, 1);
  await nav("설정");
  await page.getByRole("button", { name: "내 계정", exact: true }).click();
  await expect(page.getByLabel("내 직원증")).toContainText("상담실장");
  assert.deepEqual(errors, []);
  console.log(
    "Actual App: calendar edit/back, owner finalized editing, empty close and member card passed",
  );
} finally {
  await browser.close();
}
