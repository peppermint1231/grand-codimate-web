import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import {
  emptyState,
  emptyQuote,
  type Consultation,
  type User,
} from "../src/core/model";
const user: User = {
  id: "staff",
  username: "calendar-test",
  name: "가상 직원",
  jobTitle: "상담실장",
  role: "coordinator",
  permissionLevel: "standard",
  active: true,
  permissions: { "stats.read": true, "money.read": true },
};
const state = emptyState();
state.users = [user];
for (let d = 6; d <= 12; d++)
  for (let n = 0; n < 12; n++) {
    const at = `2026-12-${String(d).padStart(2, "0")}T${String(n + 8).padStart(2, "0")}:00:00+09:00`;
    const c: Consultation = {
      id: `c-${d}-${n}`,
      rev: 1,
      createdAt: at,
      updatedAt: at,
      patientId: `p-${d}-${n}`,
      patient: {
        name: `가상환자 ${n + 1}`,
        sex: "U",
        dob: "",
        phone: "",
        address: "",
      },
      ownerId: user.id,
      category: "미용",
      status: n % 3 === 0 ? "P" : n % 3 === 1 ? "H" : "F",
      cancelled: false,
      catalogVersion: "",
      quote: { ...emptyQuote(), total: 30000 },
      memo: "시안 검증용 가상 상담 메모",
      photos: [],
      documents: [],
      appointment: "",
      attendance: "미정",
    };
    state.consultations.push(c);
  }
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const results = [];
await mkdir("artifacts/calendar", { recursive: true });
try {
  for (const width of [1440, 768, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 1000 } });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript("window.__name = fn => fn");
    await page.route("**/api/**", (r) =>
      r.fulfill({
        json: {
          dates: ["2026-12-10"],
          products: [],
          categories: [],
          patientConcerns: [],
          inquiries: [],
          appointments: [],
          entries: [],
          next: null,
        },
      }),
    );
    await page.goto("http://127.0.0.1:5198/discover");
    await page.evaluate(
      async ({ state, user }) => {
        const { default: React } = await import(
          String("/node_modules/.vite/deps/react.js")
        );
        const dom: any = await import(
          String("/node_modules/.vite/deps/react-dom_client.js")
        );
        const { WorkCalendar } = await import(
          String("/src/components/WorkCalendar.tsx")
        );
        document.getElementById("root")!.style.display = "none";
        const el = document.createElement("main");
        el.id = "test-root";
        el.style.padding = "16px";
        document.body.appendChild(el);
        const root = dom.default.createRoot(el);
        (window as any).fixture = { React, root, state, user };
        root.render(
          React.createElement(WorkCalendar, {
            state,
            user,
            send: async (...args: unknown[]) => {
              (window as any).sent = args;
              return false;
            },
            open: (c: Consultation) => {
              (window as any).opened = c.id;
            },
          }),
        );
      },
      { state, user },
    );
    await page.getByLabel("기준 날짜").fill("2026-12-09");
    await expect(page.locator(".wc-week>section")).toHaveCount(7);
    const list = page.getByLabel("2026-12-09 상담 목록");
    await expect(list.locator(".wc-record")).toHaveCount(12);
    assert(await list.evaluate((el) => el.scrollHeight > el.clientHeight));
    await list.evaluate((el) => {
      el.scrollTop = 180;
    });
    await list.locator(".wc-record").nth(4).click();
    await expect(page.getByRole("dialog", { name: "상담 상세" })).toBeVisible();
    await expect(page.getByRole("dialog")).toContainText("상담자: 가상 직원");
    await page
      .getByRole("button", { name: "날짜·시간 변경", exact: true })
      .click();
    await page.locator('input[name="date"]').fill("2026-12-08T10:30");
    await page.getByRole("button", { name: "변경 저장", exact: true }).click();
    assert(!(await page.evaluate(() => (window as any).sent)));
    const reason = page.locator('textarea[name="reason"]');
    await expect(reason).toHaveValue("");
    await page
      .getByRole("button", { name: "시간 입력 오류", exact: true })
      .click();
    await expect(reason).toHaveValue("시간 입력 오류");
    await reason.fill("시간 입력 오류\n실제 시작 시각 확인");
    await page
      .getByRole("button", { name: "실제 상담일시로 정정", exact: true })
      .click();
    await expect(reason).toHaveValue(
      "실제 상담일시로 정정\n실제 시작 시각 확인",
    );
    await page.getByRole("button", { name: "변경 저장", exact: true }).click();
    assert.equal(
      (await page.evaluate(() => (window as any).sent))[0],
      "consultation.reschedule",
    );
    assert.equal(
      (await page.evaluate(() => (window as any).sent))[1].reason,
      "실제 상담일시로 정정\n실제 시작 시각 확인",
    );
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "닫기", exact: true }).click();
    assert((await list.evaluate((el) => el.scrollTop)) > 0);
    const failure = page.locator(".wc-record.F").first();
    assert.equal(
      await failure.evaluate((el) => getComputedStyle(el).backgroundColor),
      "rgb(252, 233, 229)",
    );
    if (width === 1440)
      await page.screenshot({
        path: "artifacts/calendar/week.png",
        fullPage: true,
      });
    await page.getByRole("button", { name: "일간", exact: true }).click();
    await expect(page.locator(".wc-day>section")).toHaveCount(2);
    await expect(page.locator(".wc-day .wc-record")).toHaveCount(12);
    await page.getByRole("button", { name: "실패", exact: true }).click();
    await expect(page.locator(".wc-day .wc-record")).toHaveCount(4);
    await page.getByRole("button", { name: "월간", exact: true }).click();
    await expect(page.locator(".wc-month>button")).toHaveCount(31);
    await expect(page.locator(".wc-month")).toContainText("기독탄신일");
    await page.getByRole("button", { name: "연간", exact: true }).click();
    await expect(page.locator(".wc-year>button")).toHaveCount(12);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.evaluate(async () => {
      const { React, root, user } = (window as any).fixture;
      const { MemberCard } = await import(
        String("/src/components/MemberCard.tsx")
      );
      root.render(React.createElement(MemberCard, { user }));
    });
    await expect(page.getByLabel("내 직원증")).toContainText("상담실장");
    await expect(page.getByLabel("내 직원증")).not.toContainText("권한");
    if (width === 1440)
      await page.screenshot({ path: "artifacts/calendar/account.png" });
    await page.evaluate(async () => {
      const { React, root } = (window as any).fixture;
      const { ConsultationExit } = await import(
        String("/src/components/ConsultationExit.tsx")
      );
      root.render(
        React.createElement(ConsultationExit, {
          enabled: true,
          pending: true,
          canSucceed: false,
          finish: async () => false,
          discard: async () => {
            (window as any).discarded = true;
            return true;
          },
        }),
      );
    });
    await page.waitForTimeout(100);
    await page.evaluate(() =>
      window.dispatchEvent(
        new CustomEvent("codimate:before-consult-leave", {
          cancelable: true,
          detail: () => {
            (window as any).navigated = true;
          },
        }),
      ),
    );
    await page.getByRole("button", { name: "그냥 닫기", exact: true }).click();
    assert(
      await page.evaluate(
        () => (window as any).discarded && (window as any).navigated,
      ),
    );
    await page.evaluate(async () => {
      const { React, root, state, user } = (window as any).fixture;
      const { WorkCalendar } = await import(
        String("/src/components/WorkCalendar.tsx")
      );
      root.render(
        React.createElement(WorkCalendar, {
          state,
          user: { ...user, permissions: { "stats.read": false } },
          send: async () => true,
          open: () => {},
        }),
      );
    });
    await expect(page.locator("#test-root")).toContainText("통계 열람 권한");
    await expect(page.locator(".wc-record")).toHaveCount(0);
    assert.deepEqual(errors, []);
    results.push({ width, passed: true });
    await page.close();
  }
  await writeFile(
    "artifacts/calendar/verification.json",
    JSON.stringify(results, null, 2),
  );
  console.log(results);
} finally {
  await browser.close();
}
