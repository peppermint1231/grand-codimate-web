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
  let photoWrites = 0;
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
        version: "0.18.43",
      },
      status = 200;
    if (path === "/api/guide-progress") json = { lessons: {} };
    else if (path === "/api/profile-photo") {
      const { photo } = route.request().postDataJSON();
      photoWrites++;
      user.profilePhoto = photo || undefined;
      state.users = state.users.map((u) =>
        u.id === user.id ? { ...u, profilePhoto: photo || undefined } : u,
      );
      json = { ok: true, photo };
    } else if (path === "/api/state") json = { state, user, pending: 0 };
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
  await expect(
    page
      .locator(".home-heading")
      .getByRole("button", { name: "캘린더", exact: true }),
  ).toBeVisible();
  await expect(
    page.locator(".home-menu-grid").getByRole("button", { name: /캘린더/ }),
  ).toHaveCount(1); // The recommendation menu retains its own calendar description.
  await expect(page.locator(".home-menu-grid button")).toHaveCount(6);
  await page.screenshot({ path: "artifacts/calendar/home-01843.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".home-calendar")).toBeVisible();
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.screenshot({ path: "artifacts/calendar/home-mobile-01843.png" });
  await page.setViewportSize({ width: 1440, height: 1000 });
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
  const exitDialog = page.getByRole("dialog", {
    name: "상담을 마치고 이동할까요?",
  });
  const blockedUnload = () =>
    page.evaluate(() => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    });
  assert.equal(await blockedUnload(), false);
  const commandCount = commands.length;
  await page
    .getByRole("button", { name: "환자 상세로 돌아가기", exact: true })
    .click();
  await expect(page.locator(".consultation-header")).toHaveCount(0);
  await expect(exitDialog).toHaveCount(0);
  assert.equal(commands.length, commandCount);
  const openHeld = async () => {
    await nav("상담이력");
    await page
      .locator(".history-row")
      .filter({ hasText: "보류" })
      .first()
      .click();
  };
  await openHeld();
  await page
    .getByRole("button", { name: "상담메모 열기", exact: true })
    .click();
  await page
    .getByLabel("상담 메모", { exact: true })
    .fill("저장하지 않은 변경");
  await page
    .getByRole("dialog", { name: "상담메모", exact: true })
    .getByRole("button", { name: "닫기", exact: true })
    .click();
  assert.equal(await blockedUnload(), true);
  await page
    .getByRole("button", { name: "환자 상세로 돌아가기", exact: true })
    .click();
  await expect(exitDialog).toBeVisible();
  await exitDialog
    .getByRole("button", { name: "계속 상담하기", exact: true })
    .click();
  await page
    .getByRole("button", { name: "상담메모 열기", exact: true })
    .click();
  await expect(page.getByLabel("상담 메모", { exact: true })).toHaveValue(
    "저장하지 않은 변경",
  );
  await page.getByLabel("상담 메모", { exact: true }).fill("");
  await page
    .getByRole("dialog", { name: "상담메모", exact: true })
    .getByRole("button", { name: "닫기", exact: true })
    .click();
  assert.equal(await blockedUnload(), false);
  await page
    .getByRole("button", { name: "코디메이트 홈", exact: true })
    .click();
  await expect(page.locator(".clinic-home")).toBeVisible();
  await expect(exitDialog).toHaveCount(0);
  assert.equal(commands.length, commandCount);
  await openHeld();
  await page.getByRole("button", { name: "그냥 닫기", exact: true }).click();
  await expect(page.locator(".consultation-header")).toHaveCount(0);
  assert(commands.includes("consultation.discardEmpty"));
  assert.equal(state.consultations.length, 1);
  assert.equal(state.patients.length, 1);
  await nav("설정");
  await page.getByRole("button", { name: "내 계정", exact: true }).click();
  await expect(page.getByLabel("내 직원증")).toContainText("상담실장");
  const file = page.getByLabel("프로필 사진 파일");
  await file.setInputFiles({
    name: "invalid.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from("<svg/>"),
  });
  await expect(page.getByRole("alert")).toContainText("JPG");
  await file.setInputFiles("tests/fixtures/profile-photo.jpg");
  await expect(page.getByAltText("가상 직원 프로필 사진")).toBeVisible();
  assert.equal(photoWrites, 0);
  await page
    .locator(".member-photo-actions")
    .getByRole("button", { name: "취소", exact: true })
    .click();
  await expect(page.getByAltText("가상 직원 프로필 사진")).toHaveCount(0);
  await file.setInputFiles("tests/fixtures/profile-photo.jpg");
  await page.getByRole("button", { name: "사진 저장", exact: true }).click();
  await expect(page.getByRole("status")).toContainText(
    "프로필 사진을 저장했습니다.",
  );
  assert.equal(photoWrites, 1);
  assert(user.profilePhoto?.startsWith("data:image/jpeg;base64,"));
  assert(
    Buffer.from(user.profilePhoto!.split(",")[1], "base64").length <= 32768,
  );
  await page.screenshot({ path: "artifacts/calendar/profile-01843.png" });
  await page.getByRole("button", { name: "사진 삭제", exact: true }).click();
  await page
    .locator(".member-photo-actions")
    .getByRole("button", { name: "취소", exact: true })
    .click();
  await expect(page.getByAltText("가상 직원 프로필 사진")).toBeVisible();
  assert.equal(photoWrites, 1);
  await page.getByRole("button", { name: "사진 삭제", exact: true }).click();
  await page.getByRole("button", { name: "사진 저장", exact: true }).click();
  await expect(page.getByRole("status")).toContainText(
    "프로필 사진을 삭제했습니다.",
  );
  await expect(page.getByAltText("가상 직원 프로필 사진")).toHaveCount(0);
  assert.equal(photoWrites, 2);
  assert.equal(user.profilePhoto, undefined);
  assert.deepEqual(errors, []);
  console.log(
    "Actual App: unchanged leave, dirty guard/revert, home calendar, photo preview/save/delete, edit/back and empty discard passed",
  );
} finally {
  await browser.close();
}
