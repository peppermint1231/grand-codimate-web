import { expect, it } from "vitest";
import { threeCatalogs } from "./fixtures/catalogs";
import { syncRecommendationLinks } from "../src/core/recommendationLinks";
import { folderError, productFolderPaths } from "../src/core/catalogFolders";
import { patientMatches } from "../src/core/patientDiscovery";
it("links only the matching subset, shares edits, preserves user folders and is idempotent", () => {
  const c = threeCatalogs()[0];
  c.folderTree = [
    { id: "lift", name: "주름·탄력·리프팅", parentId: "" },
    { id: "pores", name: "모공·피부결", parentId: "" },
    { id: "source", name: "레이저리프팅", parentId: "lift" },
  ];
  const p = {
    ...c.products[0],
    name: "슈링크",
    description: "",
    composition: "",
    options: [],
    publicVisible: true,
    folderId: "source",
  };
  c.products = [
    {
      ...p,
      id: "combo",
      name: "슈링크 모공 콤보",
      description: "탄력·모공 개선",
    },
    { ...p, id: "plain" },
  ];
  const result = syncRecommendationLinks(c);
  expect(folderError(result.catalog)).toBeUndefined();
  expect(result.catalog.products).toHaveLength(2);
  expect(
    productFolderPaths(result.catalog, result.catalog.products[0]).some(
      (path) => path[0].id === "pores",
    ),
  ).toBe(true);
  expect(
    productFolderPaths(result.catalog, result.catalog.products[1]).some(
      (path) => path[0].id === "pores",
    ),
  ).toBe(false);
  expect(result.catalog.folderTree?.find((f) => f.id === "source")).toEqual(
    c.folderTree[2],
  );
  expect(syncRecommendationLinks(result.catalog).catalog).toEqual(
    result.catalog,
  );
  expect(
    patientMatches(
      result.catalog.products[0],
      productFolderPaths(result.catalog, result.catalog.products[0]),
    ),
  ).toEqual(
    patientMatches(c.products[0], productFolderPaths(c, c.products[0])),
  );
  // References point to one source folder, so a price change isn't copied.
  result.catalog.products[0].description = "수정된 설명";
  expect(result.catalog.products.filter((p) => p.id === "combo")).toHaveLength(
    1,
  );
  expect(
    result.catalog.folderTree?.some(
      (f) => f.linkTo === result.catalog.products[0].folderId,
    ),
  ).toBe(true);
});

it.each(["manual", "rec-group-old"])(
  "preserves %s folders and links when a new subset has the same normalized label",
  (existingId) => {
    const c = threeCatalogs()[0];
    c.folderTree = [
      { id: "lift", name: "주름·탄력·리프팅", parentId: "" },
      { id: "pores", name: "모공·피부결", parentId: "" },
      { id: "source", name: "레이저리프팅", parentId: "lift" },
      { id: existingId, name: "  ABC 모공 콤보  ", parentId: "source" },
      { id: "numbered", name: "abc 모공 콤보 (2)", parentId: "source" },
      { id: "user-link", name: "링크", parentId: "pores", linkTo: existingId },
    ];
    const p = {
      ...c.products[0],
      description: "",
      composition: "",
      category: "",
      folderId: "source",
    };
    c.products = [
      { ...p, id: "new", name: "abc 모공 콤보" },
      { ...p, id: "plain", name: "슈링크" },
      { ...p, id: "old", name: "직접 정리한 상품", folderId: existingId },
    ];
    const before = structuredClone(c);
    const result = syncRecommendationLinks(c).catalog;
    const subset = result.folderTree!.find(
      (f) => f.id === result.products[0].folderId,
    )!;
    expect(subset.name).toBe("abc 모공 콤보 (3)");
    expect(subset.parentId).toBe("source");
    expect(folderError(result)).toBeUndefined();
    for (const f of before.folderTree!.filter((f) => !f.linkTo))
      expect(result.folderTree).toContainEqual(f);
    expect(result.folderTree!.find((f) => f.id === "user-link")?.linkTo).toBe(
      existingId,
    );
    expect(result.products.find((p) => p.id === "old")).toEqual(
      before.products[2],
    );
    expect(result.products.map(({ folderId, ...p }) => p)).toEqual(
      before.products.map(({ folderId, ...p }) => p),
    );
    expect(syncRecommendationLinks(result).catalog).toEqual(result);
    expect(c).toEqual(before);
  },
);

it("distinguishes truncated subset labels without merging different recommendation memberships", () => {
  const c = threeCatalogs()[0];
  c.folderTree = [
    { id: "lift", name: "주름·탄력·리프팅", parentId: "" },
    { id: "source", name: "시술", parentId: "lift" },
  ];
  const p = {
    ...c.products[0],
    folderId: "source",
    description: "",
    composition: "",
    category: "",
  };
  const prefix = "시술".repeat(23);
  c.products = [
    { ...p, id: "pores", name: prefix + " 모공" },
    { ...p, id: "pigment", name: prefix + " 색소" },
    { ...p, id: "plain", name: "슈링크" },
  ];
  const result = syncRecommendationLinks(c).catalog;
  expect(folderError(result)).toBeUndefined();
  const sources = result.products
    .slice(0, 2)
    .map((p) => result.folderTree!.find((f) => f.id === p.folderId)!);
  expect(sources[0].id).not.toBe(sources[1].id);
  expect(sources[0].name).not.toBe(sources[1].name);
  expect(sources.every((f) => f.name.length <= 60)).toBe(true);
  expect(
    productFolderPaths(result, result.products[0]).some((path) =>
      /기미|색소/.test(path[0].name),
    ),
  ).toBe(false);
  expect(syncRecommendationLinks(result).catalog).toEqual(result);
});
