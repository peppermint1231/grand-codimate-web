import { NumberInput } from "./NumberInput";
import { useMemo, useState } from "react";
import type { Catalog, CatalogFolder, Product, Option } from "../core/model";
import {
  addFolder,
  catalogNodes,
  folderPath,
  sourceFolderId,
} from "../core/catalogFolders";
import { PackageBuilder, blankPackage } from "./PackageBuilder";
import {
  packageOption,
  packagePlanSchema,
  type PackagePlan,
} from "../core/packageBuilder";
import { money } from "../core/model";
const option = (): Option => ({
  id: crypto.randomUUID(),
  label: "1회",
  price: null,
  tax: "exclusive",
  priceKind: "clinic",
  unit: "회",
  review: true,
  issues: [],
  sources: [],
});
export function ProductWizard({
  catalog,
  catalogs,
  initialFolder,
  onCreate,
  onCancel,
  onAddBlock,
}: {
  catalog: Catalog;
  catalogs: Catalog[];
  initialFolder: string;
  onCreate: (p: Product, folders: CatalogFolder[]) => void;
  onCancel: () => void;
  onAddBlock: (p: Product) => void;
}) {
  const [step, setStep] = useState(0),
    [name, setName] = useState(""),
    [kind, setKind] = useState("single"),
    [description, setDescription] = useState(""),
    [folder, setFolder] = useState(() => {
      try {
        return sourceFolderId(catalog, initialFolder);
      } catch {
        return (
          catalogNodes(catalog).find((f) => !f.parentId && !f.linkTo)?.id || ""
        );
      }
    });
  const [newFolders, setNewFolders] = useState<CatalogFolder[]>([]);
  const [addingFolder, setAddingFolder] = useState(false);
  const [folderName, setFolderName] = useState("");
  const folderCatalog = useMemo(
    () => ({
      ...catalog,
      folderTree: [...catalogNodes(catalog), ...newFolders],
    }),
    [catalog, newFolders],
  );
  const nodes = folderCatalog.folderTree.filter((f) => !f.linkTo);
  const path = folderPath(folderCatalog, folder);
  const folderLabel = path.map((f) => f.name).join(" › ");
  const chooseFolder = (id: string) => {
    setFolder(id);
    setError("");
  };
  const createFolder = () => {
    try {
      const result = addFolder(folderCatalog, folder, folderName);
      setNewFolders([
        ...newFolders,
        result.catalog.folderTree!.find((f) => f.id === result.id)!,
      ]);
      chooseFolder(result.id);
      setFolderName("");
      setAddingFolder(false);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const [options, setOptions] = useState<Option[]>([option()]),
    [plan, setPlan] = useState<PackagePlan>(blankPackage),
    [error, setError] = useState(""),
    [publicVisible, setPublicVisible] = useState(false);
  const resolve = () =>
    kind === "package"
      ? [
          packageOption(plan, {
            ...options[0],
            label: `${plan.sessions}회 패키지`,
          }),
        ]
      : options;
  const next = () => {
    setError("");
    if (step === 0 && addingFolder) {
      setError("새 폴더를 만들고 선택하거나 폴더 만들기를 취소해주세요.");
      return;
    }
    if (step === 0 && (!name.trim() || !path.length)) {
      setError("상품명과 저장할 폴더를 입력해주세요.");
      return;
    }
    if (step === 1) {
      if (kind === "package") {
        const r = packagePlanSchema.safeParse(plan);
        if (!r.success) {
          setError(r.error.issues.map((i) => i.message).join(" / "));
          return;
        }
      } else if (
        options.some(
          (o) =>
            !o.label.trim() ||
            o.price === null ||
            !Number.isSafeInteger(o.price) ||
            o.price < 0 ||
            o.price > 1e9 ||
            o.tax === "unknown",
        )
      ) {
        setError("모든 옵션의 이름·가격·부가세를 입력해주세요.");
        return;
      }
    }
    setStep(step + 1);
  };
  const create = () => {
    try {
      const now = new Date().toISOString();
      onCreate(
        {
          id: crypto.randomUUID(),
          rev: 1,
          createdAt: now,
          updatedAt: now,
          name: name.trim(),
          description,
          composition: "",
          category: folderPath(folderCatalog, folder)
            .map((f) => f.name)
            .join(" / "),
          folderId: sourceFolderId(folderCatalog, folder),
          active: false,
          productType: kind as Product["productType"],
          publicVisible: kind === "block" ? false : publicVisible,
          sources: [],
          options: resolve(),
          ...(kind === "membership"
            ? { offering: { kind: "membership", items: [], terms: "" } }
            : {}),
        },
        newFolders,
      );
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <div className="product-wizard">
      <ol className="wizard-steps">
        {["상품 기본 정보", "옵션·구성 설정", "확인 후 추가"].map((s, i) => (
          <li key={s} aria-current={step === i ? "step" : undefined}>
            STEP {i + 1}
            <strong>{s}</strong>
          </li>
        ))}
      </ol>
      {step === 0 && (
        <>
          <h3>어떤 상품을 만드시나요?</h3>
          <label className="field">
            상품명
            <input
              autoFocus
              value={name}
              maxLength={200}
              placeholder="예: 피부결 관리 5회 패키지"
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="field">
            상품 타입
            <select
              aria-label="상품 타입"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              <option value="single">일반 상품 · 시술/부위/횟수별 옵션</option>
              <option value="package">
                패키지 · 개별 시술을 회차별로 조합
              </option>
              <option value="membership">멤버십 · 등급별 판매 옵션</option>
              <option value="block">블록 · 패키지를 구성하는 개별 시술</option>
            </select>
          </label>
          <fieldset className="wizard-folders">
            <legend>저장할 폴더</legend>
            <label className="field">
              상위 분류
              <select
                aria-label="상위 분류"
                value={path[0]?.id || ""}
                onChange={(e) => chooseFolder(e.target.value)}
              >
                <option value="" disabled>
                  상위 분류 선택
                </option>
                {nodes
                  .filter((f) => !f.parentId)
                  .map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
              </select>
            </label>
            {path.slice(0, 3).map((parent, index) => {
              const children = nodes.filter((f) => f.parentId === parent.id);
              return (
                <label className="field" key={parent.id}>
                  하위 폴더 {index + 1}
                  <select
                    aria-label={`하위 폴더 ${index + 1}`}
                    value={path[index + 1]?.id || ""}
                    onChange={(e) => chooseFolder(e.target.value || parent.id)}
                  >
                    <option value="">
                      {children.length
                        ? "현재 폴더에 바로 추가"
                        : "하위 폴더 없음 · 현재 폴더에 추가"}
                    </option>
                    {children.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </label>
              );
            })}
            <p className="wizard-folder-path" role="status">
              추가 위치: {folderLabel || "상위 분류를 선택하세요"}
            </p>
            <p>
              왼쪽 폴더 목록에도 별도 이름으로 표시하려면 하위 폴더를 선택하거나
              새로 만드세요.
            </p>
            {addingFolder ? (
              <div className="wizard-new-folder">
                <p>생성 위치: {folderLabel || "최상위"}</p>
                <label className="field">
                  새 폴더 이름
                  <input
                    autoFocus
                    value={folderName}
                    maxLength={60}
                    placeholder="예: CO2레이저"
                    onChange={(e) => setFolderName(e.target.value)}
                  />
                </label>
                <div className="button-row">
                  <button type="button" onClick={createFolder}>
                    폴더 만들고 선택
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingFolder(false);
                      setFolderName("");
                      setError("");
                    }}
                  >
                    폴더 만들기 취소
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={
                  path.length >= 4 || folderCatalog.folderTree.length >= 500
                }
                onClick={() => {
                  setAddingFolder(true);
                  setError("");
                }}
              >
                {folder ? "새 하위 폴더 만들기" : "새 상위 분류 만들기"}
              </button>
            )}
            {path.length >= 4 && (
              <p>상위 분류 아래에는 하위 폴더를 3단계까지 만들 수 있습니다.</p>
            )}
            {folderCatalog.folderTree.length >= 500 && (
              <p>폴더는 500개까지 만들 수 있습니다.</p>
            )}
            {!!newFolders.length && (
              <p>
                새 폴더 {newFolders.length}개는 상품과 함께 추가됩니다. 상품
                작성을 취소하면 새 폴더도 취소됩니다.
              </p>
            )}
          </fieldset>
          <label className="field">
            환자에게 보여줄 상품 설명
            <textarea
              value={description}
              maxLength={10000}
              rows={3}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="어떤 고민에 맞는지, 어떤 구성인지 쉽게 설명해주세요."
            />
          </label>
        </>
      )}
      {step === 1 && (
        <>
          <h3>
            {kind === "package"
              ? "패키지를 구성해주세요"
              : "선택 가능한 옵션과 가격을 입력해주세요"}
          </h3>
          {kind === "package" ? (
            <PackageBuilder
              catalogs={catalogs}
              blockCatalog={catalog}
              onAddBlock={onAddBlock}
              value={plan}
              onChange={setPlan}
            />
          ) : (
            <>
              <p>
                옵션 하나가 장바구니에 담는 한 단위입니다. 예: 1회 / 5회, 얼굴 /
                목, GOLD / PLATINUM.
              </p>
              {options.map((o, i) => (
                <div className="wizard-option" key={o.id}>
                  <label className="field">
                    옵션 {i + 1} 이름
                    <input
                      value={o.label}
                      onChange={(e) =>
                        setOptions(
                          options.map((x) =>
                            x.id === o.id ? { ...x, label: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </label>
                  <div className="form-grid">
                    <label className="field">
                      판매 가격 (원)
                      <NumberInput
                        type="number"
                        min="0"
                        value={o.price ?? ""}
                        onChange={(e) =>
                          setOptions(
                            options.map((x) =>
                              x.id === o.id
                                ? {
                                    ...x,
                                    price:
                                      e.target.value === ""
                                        ? null
                                        : Number(e.target.value),
                                  }
                                : x,
                            ),
                          )
                        }
                      />
                    </label>
                    <label className="field">
                      부가세
                      <select
                        value={o.tax}
                        onChange={(e) =>
                          setOptions(
                            options.map((x) =>
                              x.id === o.id
                                ? { ...x, tax: e.target.value as Option["tax"] }
                                : x,
                            ),
                          )
                        }
                      >
                        <option value="exclusive">별도</option>
                        <option value="inclusive">포함</option>
                        <option value="exempt">면세</option>
                      </select>
                    </label>
                  </div>
                  <label className="field">
                    단위
                    <input
                      value={o.unit}
                      maxLength={30}
                      placeholder="회 / 개 / cc"
                      onChange={(e) =>
                        setOptions(
                          options.map((x) =>
                            x.id === o.id ? { ...x, unit: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </label>
                  <button
                    type="button"
                    disabled={options.length === 1}
                    onClick={() =>
                      setOptions(options.filter((x) => x.id !== o.id))
                    }
                  >
                    이 옵션 삭제
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setOptions([...options, { ...option(), label: "" }])
                }
              >
                옵션 추가
              </button>
            </>
          )}
        </>
      )}
      {step === 2 && (
        <>
          <h3>{name}</h3>
          <p className="wizard-folder-path">추가 위치: {folderLabel}</p>
          <p style={{ whiteSpace: "pre-line" }}>{description}</p>
          {resolve().map((o) => (
            <div className="wizard-option" key={o.id}>
              <strong>
                {o.label} · {money(o.price || 0)} (
                {o.tax === "exclusive"
                  ? "부가세 별도"
                  : o.tax === "exempt"
                    ? "면세"
                    : "부가세 포함"}
                )
              </strong>
              {o.regularPrice !== undefined && (
                <p>
                  블록 합계 {money(o.regularPrice || 0)} → 판매가{" "}
                  {money(o.price || 0)}
                </p>
              )}
              {o.packageComposition && <pre>{o.packageComposition}</pre>}
            </div>
          ))}
          {kind !== "block" && (
            <label className="check">
              <input
                type="checkbox"
                checked={publicVisible}
                onChange={(e) => setPublicVisible(e.target.checked)}
              />
              맞춤 시술 찾기에 표시
            </label>
          )}
          <p>
            비활성 상품으로 편집 중 단가표에 추가됩니다. 내용을 확인하고 판매
            활성화한 뒤 ‘저장하고 적용’을 눌러주세요.
          </p>
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="wizard-actions">
        <button type="button" onClick={onCancel}>
          취소
        </button>
        {step > 0 && (
          <button
            type="button"
            onClick={() => {
              setError("");
              setStep(step - 1);
            }}
          >
            이전
          </button>
        )}
        {step < 2 ? (
          <button type="button" className="primary" onClick={next}>
            다음 단계
          </button>
        ) : (
          <button type="button" className="primary" onClick={create}>
            상품 추가 완료
          </button>
        )}
      </div>
    </div>
  );
}
