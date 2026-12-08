import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { emptyState, latestCatalog } from "../src/core/model";
import { threeCatalogs, catalogAdmin } from "../tests/fixtures/catalogs";
import { applyCommand } from "../src/core/domain";
import { diffStateChanges } from "../src/core/stateChanges";
import pkg from "../package.json";

const browser = await chromium.launch({ args: ["--no-sandbox"] });
const results = [];
await mkdir("artifacts/product-folders", { recursive: true });
try {
  for (const viewport of [
    { width: 1440, height: 1000 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
  ]) {
    let state = emptyState();
    state.users = [catalogAdmin];
    state.catalogs = threeCatalogs();
    const beauty = state.catalogs[0];
    beauty.folderTree = [
      { id: "pigment", parentId: "", name: "점·잡티·기미" },
      { id: "laser", parentId: "pigment", name: "기존 레이저" },
      { id: "detail", parentId: "laser", name: "기존 세부 시술" },
      { id: "leaf", parentId: "detail", name: "기존 마지막 폴더" },
      { id: "lifting", parentId: "", name: "리프팅" },
      {
        id: "alias",
        parentId: "lifting",
        name: "레이저 링크",
        linkTo: "laser",
      },
    ];
    beauty.products[0].folderId = "laser";
    const before = structuredClone(state);
    const commands: string[] = [],
      errors: string[] = [];
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(30000);
    console.log("start", viewport.width);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("dialog", (dialog) => dialog.accept());
    await page.route("**/api/**", async (route) => {
      const req = route.request(),
        path = new URL(req.url()).pathname;
      let status = 200,
        json: any = { ok: true };
      if (path === "/api/health")
        json = {
          ok: true,
          configured: true,
          needsSetup: false,
          mode: "local-development",
          version: pkg.version,
        };
      else if (path === "/api/state")
        json = { state, user: catalogAdmin, pending: 0 };
      else if (path === "/api/guide-progress") json = { lessons: {} };
      else if (path === "/api/opinions") json = { opinions: [] };
      else if (path === "/api/patients/search")
        json = { rows: [], total: 0, page: 0, pages: 0 };
      else if (path === "/api/catalog-history") json = { revisions: [] };
      else if (path.startsWith("/api/catalogs/"))
        json = {
          catalog: state.catalogs.find(
            (c) => c.id === decodeURIComponent(path.split("/").at(-1)!),
          ),
        };
      else if (path === "/api/commands") {
        try {
          const command = req.postDataJSON();
          const after = await applyCommand(state, catalogAdmin, command);
          commands.push(command.type);
          json = { ok: true, changes: diffStateChanges(state, after) };
          state = after;
        } catch (e: any) {
          status = e.status || 400;
          json = { error: e.message };
        }
      }
      await route.fulfill({ status, json });
    });
    await page.goto(process.env.APP_URL || "http://127.0.0.1:5198");
    await page.getByRole("button", { name: /^단가표 관리/ }).click();
    await page.getByRole("button", { name: "미용 SSOT", exact: true }).click();
    await page
      .getByRole("button", { name: "단가표 수정", exact: true })
      .click();
    const wizard = page.locator(".product-wizard");
    const add = () =>
      page
        .getByRole("button", { name: "상품 추가", exact: true })
        .first()
        .click();
    console.log("open wizard", viewport.width);
    await add();
    await wizard
      .getByLabel("상위 분류", { exact: true })
      .selectOption("pigment");
    await wizard
      .getByLabel("하위 폴더 1", { exact: true })
      .selectOption("laser");
    await wizard
      .getByLabel("하위 폴더 2", { exact: true })
      .selectOption("detail");
    await wizard
      .getByLabel("하위 폴더 3", { exact: true })
      .selectOption("leaf");
    await expect(wizard.getByRole("status")).toContainText(
      "점·잡티·기미 › 기존 레이저 › 기존 세부 시술 › 기존 마지막 폴더",
    );
    await expect(
      wizard.getByRole("button", { name: "새 하위 폴더 만들기", exact: true }),
    ).toBeDisabled();
    await wizard
      .getByLabel("상위 분류", { exact: true })
      .selectOption("pigment");
    await wizard
      .getByRole("button", { name: "새 하위 폴더 만들기", exact: true })
      .click();
    await wizard
      .getByLabel("새 폴더 이름", { exact: true })
      .fill("취소할 폴더");
    await wizard
      .getByRole("button", { name: "폴더 만들고 선택", exact: true })
      .click();
    await wizard.getByRole("button", { name: "취소", exact: true }).click();
    assert.deepEqual(state, before);
    await add();
    await expect(
      wizard.getByRole("option", { name: "취소할 폴더", exact: true }),
    ).toHaveCount(0);
    await wizard.getByLabel("상품명", { exact: true }).fill("CO2레이저");
    await wizard
      .getByLabel("상위 분류", { exact: true })
      .selectOption("pigment");
    await wizard
      .getByRole("button", { name: "새 하위 폴더 만들기", exact: true })
      .click();
    for (const [name, error] of [
      ["기존 레이저", "같은 위치에 같은 이름"],
      ["잘못/이름", "경로 구분자"],
    ]) {
      await wizard.getByLabel("새 폴더 이름", { exact: true }).fill(name);
      await wizard
        .getByRole("button", { name: "폴더 만들고 선택", exact: true })
        .click();
      await expect(wizard.getByRole("alert")).toContainText(error);
    }
    await wizard.getByLabel("새 폴더 이름", { exact: true }).fill("CO2레이저");
    await wizard
      .getByRole("button", { name: "폴더 만들고 선택", exact: true })
      .click();
    await expect(wizard.getByRole("status")).toContainText(
      "점·잡티·기미 › CO2레이저",
    );
    await page.screenshot({
      path: `artifacts/product-folders/create-${viewport.width}.png`,
    });
    await wizard
      .getByRole("button", { name: "다음 단계", exact: true })
      .click();
    await wizard.getByLabel("판매 가격 (원)", { exact: true }).fill("50000");
    await wizard
      .getByRole("button", { name: "다음 단계", exact: true })
      .click();
    await expect(wizard).toContainText("추가 위치: 점·잡티·기미 › CO2레이저");
    await wizard
      .getByRole("button", { name: "상품 추가 완료", exact: true })
      .click();
    await expect(wizard).toHaveCount(0);
    // The detail editor opens for the new product; close it to inspect the selected folder.
    const editor = page.locator("[data-catalog-product-editor]");
    if (await editor.count())
      await page
        .getByRole("dialog", { name: "상품·옵션 편집", exact: true })
        .getByRole("button", { name: "닫기", exact: true })
        .click();
    console.log("product added", viewport.width);
    const selected = page.locator(".folder-tree-row.selected");
    await expect(selected).toContainText("CO2레이저");
    await expect(selected).toBeVisible();
    await expect(
      page.getByRole("region", { name: "상품 목록", exact: true }),
    ).toContainText("CO2레이저");
    // A second product can use an existing third-level folder without creating one.
    await add();
    await wizard
      .getByLabel("상품명", { exact: true })
      .fill("기존 폴더에 추가한 상품");
    await wizard
      .getByLabel("상위 분류", { exact: true })
      .selectOption("pigment");
    await wizard
      .getByLabel("하위 폴더 1", { exact: true })
      .selectOption("laser");
    await wizard
      .getByLabel("하위 폴더 2", { exact: true })
      .selectOption("detail");
    await wizard
      .getByLabel("하위 폴더 3", { exact: true })
      .selectOption("leaf");
    await wizard
      .getByRole("button", { name: "다음 단계", exact: true })
      .click();
    await wizard.getByLabel("판매 가격 (원)", { exact: true }).fill("60000");
    await wizard
      .getByRole("button", { name: "다음 단계", exact: true })
      .click();
    await wizard
      .getByRole("button", { name: "상품 추가 완료", exact: true })
      .click();
    await page
      .getByRole("dialog", { name: "상품·옵션 편집", exact: true })
      .getByRole("button", { name: "닫기", exact: true })
      .click();
    await expect(selected).toContainText("기존 마지막 폴더");
    await expect(selected).toBeVisible();
    assert.equal(commands.length, 0);
    await page
      .getByRole("button", { name: "저장하고 적용", exact: true })
      .first()
      .click();
    await expect.poll(() => commands.includes("catalog.apply")).toBe(true);
    const saved = latestCatalog(state, "미용")!;
    const product = saved.products.find((p) => p.name === "CO2레이저")!;
    assert(product);
    assert.equal(
      saved.products.find((p) => p.name === "기존 폴더에 추가한 상품")
        ?.folderId,
      "leaf",
    );
    assert.equal(product.active, false);
    assert.equal(
      saved.folderTree!.find((f) => f.id === product.folderId)?.name,
      "CO2레이저",
    );
    assert.equal(
      saved.folderTree!.find((f) => f.id === product.folderId)?.parentId,
      "pigment",
    );
    assert.deepEqual(
      state.catalogs.slice(0, before.catalogs.length),
      before.catalogs,
    );
    assert.deepEqual(state.consultations, before.consultations);
    await page.reload();
    await page.getByRole("button", { name: /^단가표 관리/ }).click();
    await page.getByRole("button", { name: "미용 SSOT", exact: true }).click();
    await page.locator('[data-folder-target="pigment"]').click();
    await expect(
      page.getByRole("region", { name: "상품 목록", exact: true }),
    ).toContainText("CO2레이저");
    assert.deepEqual(errors, []);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    results.push({
      viewport,
      nestedSelection: true,
      cancelAtomic: true,
      duplicateAndInvalidNamesRejected: true,
      folderAndProductSavedTogether: true,
      visibleAfterReload: true,
      errors,
    });
    await writeFile(
      "artifacts/product-folders/browser.json",
      JSON.stringify(results, null, 2),
    );
    console.log(JSON.stringify(results.at(-1)));
    await page.close();
  }
} finally {
  await browser.close();
}
