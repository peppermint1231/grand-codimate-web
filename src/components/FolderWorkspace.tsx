import { CatalogDeleteConfirm } from "./CatalogDeleteConfirm";
import { catalogCommand } from "../lib/catalogShortcuts";
import {
  websiteFolderPresence,
  websitePresenceStyles,
} from "../core/websitePresence";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  GripVertical,
  Plus,
  Copy,
  Trash2,
  Pencil,
  Save,
  X,
  Link2,
} from "lucide-react";
import type { Catalog } from "../core/model";
import {
  folderArrowTarget,
  catalogNodes,
  displayFolderNodes,
  sourceFolderId,
  addFolderLink,
  dependentLinks,
  inFolder,
  folderPath,
  folderError,
  renameFolder,
  addFolder,
  deleteFolder,
  transferFolder,
  FolderCollision,
  folderImpact,
  moveProducts,
  type CollisionPolicy,
} from "../core/catalogFolders";
const colorPresets = [
  { name: "기본 그린", value: "#155e59" },
  { name: "블루", value: "#315d87" },
  { name: "퍼플", value: "#76528b" },
  { name: "로즈", value: "#a04d61" },
  { name: "앰버", value: "#936017" },
];
export function FolderWorkspace({
  catalog,
  heading = "고민별 폴더",
  categorySwitch,
  selected,
  onSelect,
  editing,
  canEdit,
  start,
  cancel,
  save,
  onChange,
  selectedIds,
  onSelection,
  editActions,
  work,
}: {
  catalog: Catalog;
  heading?: string;
  categorySwitch?: React.ReactNode;
  selected: string;
  onSelect: (id: string) => void;
  editing: boolean;
  canEdit: boolean;
  start: () => void;
  cancel: () => void;
  save: () => Promise<unknown>;
  onChange: (c: Catalog) => void;
  selectedIds: string[];
  onSelection: (ids: string[]) => void;
  editActions?: React.ReactNode;
  work: (f: () => Promise<unknown>) => unknown;
}) {
  const nodes = displayFolderNodes(catalog);
  const selectedNode = nodes.find((f) => f.id === selected);
  const clipboard = useRef<{
    id: string;
    cut: boolean;
    catalogId: string;
  } | null>(null);
  const [clipboardHint, setClipboardHint] = useState("");
  useEffect(() => {
    clipboard.current = null;
    setClipboardHint("");
  }, [catalog.id, editing]);
  const goOriginal = (id: string) => {
    const original = sourceFolderId(catalog, id);
    onSelect(original);
    setExpanded((x) => [
      ...x,
      ...folderPath(catalog, original).map((f) => f.id),
    ]);
    requestAnimationFrame(() => {
      const button = document.querySelector<HTMLElement>(
        `[data-folder-target="${original}"]`,
      );
      button?.scrollIntoView({ block: "nearest" });
      button?.focus({ preventScroll: true });
    });
  };
  const [expanded, setExpanded] = useState<string[]>([]),
    [renaming, setRenaming] = useState(""),
    [name, setName] = useState(""),
    [color, setColor] = useState("#155e59"),
    [destination, setDestination] = useState("");
  useEffect(() => {
    const ancestors = folderPath(catalog, selected)
      .slice(0, -1)
      .map((f) => f.id);
    setExpanded((previous) => {
      const missing = ancestors.filter((id) => !previous.includes(id));
      return missing.length ? [...previous, ...missing] : previous;
    });
  }, [catalog, selected]);
  const [collision, setCollision] = useState<{
    id: string;
    parentId: string;
    copy: boolean;
    beforeId?: string;
    afterId?: string;
    targetId: string;
  }>();
  const [deleting, setDeleting] = useState(""),
    [drop, setDrop] = useState<{ id: string; position: string }>();
  const drag = useRef<
    { id: string; x: number; y: number; moved: boolean } | undefined
  >(undefined);
  const apply = (next: Catalog) => {
    const error = folderError(next);
    if (error) throw new Error(error);
    onChange(next);
    if (selected && !displayFolderNodes(next).some((f) => f.id === selected))
      onSelect("");
    if (renaming && !catalogNodes(next).some((f) => f.id === renaming))
      setRenaming("");
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>(`[data-folder-target="${renaming}"]`)
        ?.focus(),
    );
  };
  const rename = () => {
    apply(renameFolder(catalog, renaming, name, color));
    setRenaming("");
  };
  const transfer = (
    id: string,
    parentId: string,
    copy = false,
    beforeId?: string,
    afterId?: string,
    policy?: CollisionPolicy,
  ) => {
    try {
      apply(
        transferFolder(catalog, id, parentId, {
          copy,
          beforeId,
          afterId,
          policy,
        }),
      );
      setCollision(undefined);
      setExpanded((x) => [
        ...x,
        ...folderPath(catalog, parentId).map((f) => f.id),
      ]);
      if (!copy)
        requestAnimationFrame(() => {
          const button = document.querySelector<HTMLElement>(
            `[data-folder-target="${id}"]`,
          );
          button?.focus({ preventScroll: true });
          button?.scrollIntoView({ block: "nearest" });
        });
    } catch (e) {
      if (e instanceof FolderCollision)
        setCollision({
          id,
          parentId,
          copy,
          beforeId,
          afterId,
          targetId: e.targetId,
        });
      else throw e;
    }
  };
  const targetAt = (x: number, y: number) => {
    const el = document
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>("[data-tree-id]");
    if (!el) return;
    const id = el.dataset.treeId!,
      rect = el.getBoundingClientRect(),
      fraction = (y - rect.top) / rect.height;
    return {
      id,
      position: !id
        ? "inside"
        : fraction < 0.25
          ? "before"
          : fraction > 0.75
            ? "after"
            : "inside",
    };
  };
  const render = (parentId: string, depth = 0): React.ReactNode =>
    nodes
      .filter((f) => f.parentId === parentId)
      .map((f) => {
        const children = nodes.some((x) => x.parentId === f.id),
          open = expanded.includes(f.id);
        return (
          <div key={f.id}>
            <div
              className={
                "folder-tree-row folder-depth-" +
                Math.min(depth, 3) +
                " " +
                (selected === f.id ? "selected " : "") +
                (drop?.id === f.id ? "drop-" + drop.position : "")
              }
              style={{ paddingLeft: depth * 14 }}
              data-tree-id={f.id}
              data-depth={depth}
            >
              <button
                className="folder-expander"
                aria-label={f.name + (open ? " 접기" : " 펼치기")}
                disabled={!children}
                aria-expanded={children ? open : undefined}
                onClick={() =>
                  setExpanded(
                    open
                      ? expanded.filter((id) => id !== f.id)
                      : [...expanded, f.id],
                  )
                }
              >
                <ChevronRight
                  size={14}
                  style={{ transform: open ? "rotate(90deg)" : undefined }}
                />
              </button>
              {editing && !f.virtual && (
                <button
                  className="catalog-move-handle"
                  aria-label={f.name + " 폴더 이동"}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    drag.current = {
                      id: f.id,
                      x: e.clientX,
                      y: e.clientY,
                      moved: false,
                    };
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    const d = drag.current;
                    if (!d) return;
                    d.moved ||=
                      Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7;
                    if (d.moved) {
                      setDrop(targetAt(e.clientX, e.clientY));
                      const pane = e.currentTarget.closest(".catalog-folders");
                      if (pane) {
                        const b = pane.getBoundingClientRect();
                        if (e.clientY > b.bottom - 40) pane.scrollTop += 12;
                        else if (e.clientY < b.top + 40) pane.scrollTop -= 12;
                      }
                    }
                  }}
                  onPointerCancel={() => {
                    drag.current = undefined;
                    setDrop(undefined);
                  }}
                  onPointerUp={(e) => {
                    const d = drag.current,
                      t = targetAt(e.clientX, e.clientY);
                    drag.current = undefined;
                    setDrop(undefined);
                    if (!d?.moved || !t || t.id === d.id) return;
                    work(async () => {
                      const parent =
                        t.position === "inside"
                          ? t.id
                          : nodes.find((f) => f.id === t.id)!.parentId;
                      transfer(
                        d.id,
                        parent,
                        false,
                        t.position === "before"
                          ? nodes.find((f) => f.id === t.id)?.virtual
                            ? sourceFolderId(catalog, t.id)
                            : t.id
                          : undefined,
                        t.position === "after"
                          ? nodes.find((f) => f.id === t.id)?.virtual
                            ? sourceFolderId(catalog, t.id)
                            : t.id
                          : undefined,
                      );
                    });
                  }}
                >
                  <GripVertical size={15} />
                </button>
              )}
              {renaming === f.id && editing ? (
                <div className="folder-inline-edit">
                  <input
                    autoFocus
                    onFocus={(e) =>
                      e.currentTarget.scrollIntoView({
                        block: "center",
                        behavior: "smooth",
                      })
                    }
                    aria-label="폴더 이름"
                    value={name}
                    style={{ color }}
                    maxLength={60}
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.nativeEvent.isComposing) return;
                      if (e.key === "Enter") {
                        e.preventDefault();
                        work(async () => rename());
                      }
                      if (e.key === "Escape") setRenaming("");
                    }}
                  />
                  <div
                    className="folder-color-presets"
                    role="group"
                    aria-label="텍스트 색상 프리셋"
                  >
                    {colorPresets.map((preset) => (
                      <button
                        key={preset.value}
                        type="button"
                        title={preset.name}
                        aria-label={preset.name}
                        aria-pressed={color === preset.value}
                        style={{ backgroundColor: preset.value }}
                        onClick={() => setColor(preset.value)}
                      />
                    ))}
                  </div>
                  <label className="folder-custom-color">
                    직접 선택
                    <input
                      type="color"
                      aria-label="폴더 색상"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                    />
                  </label>
                  <button
                    aria-label="폴더 이름 적용"
                    onClick={() => work(async () => rename())}
                  >
                    적용
                  </button>
                  <button
                    aria-label="이름 변경 취소"
                    onClick={() => setRenaming("")}
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <button
                  className="folder-node"
                  data-folder-target={f.id}
                  onClick={() => {
                    onSelect(f.id);
                    setExpanded((x) => [...x, f.id]);
                  }}
                  onDoubleClick={() => {
                    if (editing && !f.linkTo && !f.virtual) {
                      setRenaming(f.id);
                      setName(f.name);
                      setColor(f.color || "#155e59");
                    }
                  }}
                >
                  <span
                    title={websiteFolderPresence(catalog, f.id)?.label}
                    style={{
                      color: f.parentId
                        ? websiteFolderPresence(catalog, f.id)?.color ||
                          f.color ||
                          "#155e59"
                        : f.color || "#155e59",
                    }}
                  >
                    {f.name}
                  </span>
                  <small>
                    {
                      catalog.products.filter((p) => inFolder(catalog, p, f.id))
                        .length
                    }
                  </small>
                </button>
              )}
              {(f.linkTo || f.virtual) && (
                <button
                  {...(selected === f.id
                    ? catalogCommand("folderOriginal")
                    : {})}
                  className="folder-link-icon"
                  title="원본 폴더로 이동"
                  aria-label={f.name + " 원본 폴더로 이동"}
                  onClick={() => goOriginal(f.id)}
                >
                  <Link2 size={16} />
                </button>
              )}
            </div>
            {open && render(f.id, depth + 1)}
          </div>
        );
      });
  const createFolder = () =>
    work(async () => {
      let label = "새 폴더",
        i = 2;
      while (nodes.some((f) => f.parentId === selected && f.name === label))
        label = "새 폴더 " + i++;
      const result = addFolder(catalog, selected, label);
      apply(result.catalog);
      setExpanded((x) => [
        ...x,
        ...folderPath(result.catalog, result.id).map((f) => f.id),
      ]);
      onSelect(result.id);
      setRenaming(result.id);
      setName(label);
      setColor("#155e59");
    });
  const targetName = nodes.find((f) => f.id === selected)?.name || "최상위";
  return (
    <aside
      className="card catalog-folders"
      aria-label={heading + " 목록"}
      data-catalog-scope="folders"
      onKeyDown={(e) => {
        const target = e.target as HTMLElement;
        if (
          editing &&
          e.key === "Escape" &&
          !e.altKey &&
          !e.nativeEvent.isComposing
        ) {
          if (collision || deleting) {
            e.preventDefault();
            setCollision(undefined);
            setDeleting("");
            return;
          }
        }
        if (
          !editing ||
          renaming ||
          collision ||
          deleting ||
          e.isDefaultPrevented() ||
          e.nativeEvent.isComposing ||
          e.repeat ||
          document.querySelector(
            "[data-catalog-shortcuts-dialog], [data-catalog-history-dialog], [data-catalog-product-editor]",
          ) ||
          target.closest(
            'input, textarea, select, [contenteditable]:not([contenteditable="false"])',
          )
        )
          return;
        const mod = e.ctrlKey || e.metaKey,
          key = e.code.startsWith("Key")
            ? e.code.slice(3).toLowerCase()
            : e.key.toLowerCase();
        if (
          mod &&
          !e.altKey &&
          !e.shiftKey &&
          (key === "c" || key === "x") &&
          selected &&
          !selectedNode?.virtual
        ) {
          e.preventDefault();
          clipboard.current = {
            id: selected,
            cut: key === "x",
            catalogId: catalog.id,
          };
          setClipboardHint(
            `${selectedNode?.name} · ${key === "x" ? "잘라내기" : "복사"} 준비. 대상 폴더를 선택하고 붙여넣으세요.`,
          );
        } else if (
          mod &&
          !e.shiftKey &&
          key === "v" &&
          clipboard.current?.catalogId === catalog.id
        ) {
          e.preventDefault();
          const clip = clipboard.current;
          work(async () => {
            if (e.altKey) {
              const result = addFolderLink(catalog, clip.id, selected);
              apply(result.catalog);
            } else transfer(clip.id, selected, !clip.cut);
            setExpanded((x) => [...x, selected]);
            if (clip.cut) {
              clipboard.current = null;
              setClipboardHint("");
            }
          });
        } else if (
          key === "f2" &&
          !mod &&
          !e.altKey &&
          !e.shiftKey &&
          selected &&
          !selectedNode?.virtual &&
          !selectedNode?.linkTo
        ) {
          e.preventDefault();
          setRenaming(selected);
          setName(selectedNode!.name);
          setColor(selectedNode!.color || "#155e59");
        } else if (
          key === "delete" &&
          !mod &&
          !e.altKey &&
          !e.shiftKey &&
          selected &&
          !selectedNode?.virtual
        ) {
          e.preventDefault();
          setDeleting(selected);
        }
      }}
    >
      <div className="folder-list-heading">
        <h3>{heading}</h3>
        {canEdit && !editing && (
          <button onClick={start}>
            <Pencil size={15} />
            폴더 목록 수정
          </button>
        )}
      </div>
      {categorySwitch}
      {catalog.book === "이벤트" && (
        <div
          className="website-presence-legend"
          aria-label="홈페이지 게시 상태 색상 안내"
        >
          <small>하위 폴더 색상 · 마지막 홈페이지 갱신 기준</small>
          {Object.values(websitePresenceStyles).map((status) => (
            <span key={status.label} style={{ color: status.color }}>
              ● {status.label}
            </span>
          ))}
          <small>
            이벤트 기간 종료와 게시 여부는 별개입니다. 대분류의 지정 색상은
            유지합니다.
          </small>
        </div>
      )}
      <div className="catalog-fold-controls" aria-label="폴더 펼침 설정">
        <button
          {...catalogCommand("collapse")}
          type="button"
          onClick={() => setExpanded([])}
        >
          모두 접기
        </button>
        <button
          type="button"
          {...catalogCommand("expand")}
          onClick={() => setExpanded(nodes.map((f) => f.id))}
        >
          모두 펼치기
        </button>
      </div>
      {editing && (
        <div className="folder-edit-toolbar">
          <div className="button-row folder-primary-actions">
            <button
              {...catalogCommand("folderNew")}
              disabled={
                !!renaming ||
                !!collision ||
                !!deleting ||
                (!!selected && folderPath(catalog, selected).length >= 4)
              }
              onClick={createFolder}
            >
              <Plus size={15} />
              폴더 생성
            </button>
            <button
              className="primary"
              disabled={!!renaming || !!collision || !!deleting}
              onClick={() => work(save)}
            >
              <Save size={15} />
              폴더 저장
            </button>
            <button
              {...catalogCommand("folderCancel")}
              onClick={() => {
                if (
                  window.confirm("폴더 수정 내용을 저장하지 않고 취소할까요?")
                ) {
                  setRenaming("");
                  setCollision(undefined);
                  setDeleting("");
                  cancel();
                }
              }}
            >
              취소
            </button>
          </div>
          <fieldset
            className="catalog-edit-fieldset"
            disabled={!!renaming || !!collision || !!deleting}
          >
            {editActions}
          </fieldset>
          <details className="folder-edit-help">
            <summary>폴더 편집 도움말</summary>
            <p className="small">
              이름은 두 번 누르면 수정됩니다. 손잡이를 폴더의 위·아래로 끌면
              순서 변경, 가운데로 끌면 폴더 안으로 이동합니다. 선택한 폴더
              아래에 새 폴더를 만들며, ‘전체 상품 · 최상위 위치’를 누르면
              최상위에 만듭니다. 폴더 저장을 누르면 추천기에도 반영됩니다.
            </p>
          </details>
        </div>
      )}
      <button
        className={
          "folder-root-target " + (drop?.id === "" ? "drop-inside" : "")
        }
        {...catalogCommand("folderRoot")}
        data-tree-id=""
        onClick={() => onSelect("")}
      >
        전체 상품 · {catalog.products.length}
        {editing ? " / 최상위 위치" : ""}
      </button>
      {render("")}
      {(selectedNode?.linkTo || selectedNode?.virtual) && (
        <p className="folder-link-note">
          원본과 항목을 공유합니다. 상품을 추가·이동·수정하면 모든 링크에
          반영됩니다. 이름·색상·하위 폴더 이동은 링크 아이콘으로 원본에 이동해
          수정하세요.
        </p>
      )}
      {editing && (
        <div className="folder-actions">
          <p className="small">선택: {targetName} · 하위 폴더 3단계까지</p>
          {clipboardHint && (
            <p className="small" role="status">
              {clipboardHint}
            </p>
          )}
          <div className="button-row">
            <button
              disabled={!!selected && folderPath(catalog, selected).length >= 4}
              onClick={createFolder}
            >
              <Plus size={15} />
              폴더 생성
            </button>
            <button
              disabled={
                !selected || !!selectedNode?.linkTo || !!selectedNode?.virtual
              }
              onClick={() => {
                const f = nodes.find((f) => f.id === selected)!;
                setRenaming(f.id);
                setName(f.name);
                setColor(f.color || "#155e59");
              }}
            >
              이름·색상
            </button>
            <button
              disabled={!selected || !!selectedNode?.virtual}
              onClick={() => setDeleting(selected)}
            >
              <Trash2 size={15} />
              삭제
            </button>
          </div>
          <div
            className="button-row folder-arrow-actions"
            role="group"
            aria-label="폴더 순서·단계 이동"
          >
            {(
              [
                ["up", "folderUp", ArrowUp],
                ["down", "folderDown", ArrowDown],
                ["out", "folderOut", ArrowLeft],
                ["in", "folderIn", ArrowRight],
              ] as const
            ).map(([direction, command, Icon]) => {
              const target = folderArrowTarget(catalog, selected, direction);
              return (
                <button
                  key={direction}
                  {...catalogCommand(command)}
                  aria-label={catalogCommand(command).title}
                  disabled={!target}
                  onClick={() =>
                    work(async () => {
                      if (target)
                        transfer(
                          selected,
                          target.parentId,
                          false,
                          "beforeId" in target ? target.beforeId : undefined,
                          "afterId" in target ? target.afterId : undefined,
                        );
                    })
                  }
                >
                  <Icon size={16} />
                </button>
              );
            })}
          </div>
          <p className="small">
            복사한 상품은 비활성·추천기 숨김 상태로 생성됩니다.
          </p>
          <label className="field">
            <span>이동·복사·링크할 위치</span>
            <select
              aria-label="이동할 폴더"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            >
              <option value="">최상위</option>
              {nodes.map((f) => (
                <option key={f.id} value={f.id}>
                  {folderPath(catalog, f.id)
                    .map((x) => x.name)
                    .join(" / ")}
                </option>
              ))}
            </select>
          </label>
          <div className="button-row">
            <button
              disabled={!selected || !!selectedNode?.virtual}
              {...catalogCommand("folderMove")}
              onClick={() => work(async () => transfer(selected, destination))}
            >
              폴더 이동
            </button>
            <button
              {...catalogCommand("folderCopy")}
              disabled={!selected || !!selectedNode?.virtual}
              onClick={() =>
                work(async () => transfer(selected, destination, true))
              }
            >
              <Copy size={15} />
              폴더 복사
            </button>
            <button
              {...catalogCommand("folderLink")}
              disabled={!selected}
              onClick={() =>
                work(async () => {
                  const result = addFolderLink(catalog, selected, destination);
                  apply(result.catalog);
                  setExpanded((x) => [
                    ...x,
                    ...folderPath(result.catalog, result.id).map((f) => f.id),
                  ]);
                })
              }
            >
              <Link2 size={15} />
              폴더 링크
            </button>
            <button
              {...catalogCommand("moveProducts")}
              disabled={!destination || !selectedIds.length}
              onClick={() =>
                work(async () => {
                  apply(moveProducts(catalog, selectedIds, destination));
                  onSelection([]);
                })
              }
            >
              선택 {selectedIds.length}개 상품 이동
            </button>
          </div>
        </div>
      )}
      {collision && (
        <div
          className="folder-decision"
          role="dialog"
          aria-label="중복 폴더 처리"
        >
          <h4>같은 이름의 폴더가 있습니다</h4>
          <p>
            대상 폴더에 폴더 {folderImpact(catalog, collision.targetId).folders}
            개, 상품 {folderImpact(catalog, collision.targetId).products}개가
            있습니다.
          </p>
          {!!dependentLinks(catalog, collision.targetId).length && (
            <p>
              덮어쓰면 대상 원본에 연결된 링크{" "}
              {dependentLinks(catalog, collision.targetId).length}개도
              제거됩니다. 합치기는 원본 연결을 유지합니다.
            </p>
          )}
          <p>
            합치기는 양쪽 하위 항목을 보존합니다. 덮어쓰기는 대상 폴더의 하위
            항목과 상품을 삭제하고 옮겨온 내용으로 교체합니다.
          </p>
          <div className="button-row">
            <button
              onClick={() =>
                work(async () =>
                  transfer(
                    collision.id,
                    collision.parentId,
                    collision.copy,
                    collision.beforeId,
                    collision.afterId,
                    "merge",
                  ),
                )
              }
            >
              하위항목 합치기
            </button>
            <button
              onClick={() =>
                work(async () =>
                  transfer(
                    collision.id,
                    collision.parentId,
                    collision.copy,
                    collision.beforeId,
                    collision.afterId,
                    "replace",
                  ),
                )
              }
            >
              대상 덮어쓰기
            </button>
            <button onClick={() => setCollision(undefined)}>취소</button>
          </div>
        </div>
      )}
      {deleting && (
        <CatalogDeleteConfirm
          title="폴더 삭제 확인"
          confirmLabel={
            nodes.find((f) => f.id === deleting)?.linkTo
              ? "링크만 삭제"
              : "하위항목 포함 삭제"
          }
          onCancel={() => setDeleting("")}
          onConfirm={() =>
            work(async () => {
              apply(deleteFolder(catalog, deleting));
              setDeleting("");
              onSelect("");
            })
          }
        >
          <h4>
            {nodes.find((f) => f.id === deleting)?.linkTo
              ? "폴더 링크만 삭제합니다"
              : "하위 항목도 함께 삭제됩니다"}
          </h4>
          {nodes.find((f) => f.id === deleting)?.linkTo ? (
            <p>원본 폴더와 상품, 다른 위치의 링크는 그대로 유지됩니다.</p>
          ) : (
            <p>
              이 원본을 참조하는 다른 위치의 링크{" "}
              {dependentLinks(catalog, deleting).length}개도 함께 제거됩니다.
            </p>
          )}
          <p>
            {nodes.find((f) => f.id === deleting)?.name}: 폴더{" "}
            {folderImpact(catalog, deleting).folders}개와 상품{" "}
            {folderImpact(catalog, deleting).products}개가 삭제됩니다. 보존할
            항목은 먼저 다른 폴더로 옮기세요. 저장 전까지 실제 단가표는 바뀌지
            않습니다.
          </p>
        </CatalogDeleteConfirm>
      )}
    </aside>
  );
}
