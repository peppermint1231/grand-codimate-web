import { WorkCalendar } from "./components/WorkCalendar";
import { MemberCard } from "./components/MemberCard";
import { ConsultationAudit } from "./components/ConsultationAudit";
import { ConsultationHistoryTools } from "./components/ConsultationHistoryTools";
import {
  canManageConsultation,
  isEmptyConsultation,
} from "./core/consultationLifecycle";
import { CalendarDays } from "lucide-react";
import { ReleaseHistory } from "./components/ReleaseHistory";
import { BrandMark } from "./components/BrandMark";
import {
  PatientDeletionDialog,
  PatientDeletionProgress,
} from "./components/PatientDeletionDialog";
import {
  searchConsultations,
  consultationDay,
  emptyConsultationSearch,
} from "./core/consultationSearch";
import {
  readClipboardPhotos,
  clipboardPhotoFiles,
} from "./lib/clipboardPhotos";
import { FirstPasswordChange } from "./components/FirstPasswordChange";
import { CatalogExchange } from "./components/CatalogExchange";
import { NumberInput } from "./components/NumberInput";
import { HomeDashboard, type HistoryFilter } from "./components/HomeDashboard";
import { QuickPatientLink } from "./components/QuickPatientLink";
import { StartupLoading } from "./components/StartupLoading";
import { BirthDateInput } from "./components/BirthDateInput";
import { formatMobilePhone, formatBirthDate } from "./core/phone";
import { AddressRegionSettings } from "./components/AddressRegionSettings";
import { ReadProtectionStatus } from "./components/ReadProtectionStatus";
import { restoreConnection } from "./lib/restoreConnection";
import { UserGuide } from "./components/UserGuide";
import { useGuideProgress } from "./lib/guideProgress";
import { trainingMode, trainingRuntime } from "./training/environment";
import { guideLessons, guideStatus } from "./core/userGuide";
import {
  importedHistory,
  importedRevenue,
  patientRegisteredAt,
  patientLastConsultedAt,
} from "./core/patientHistory";
import { ProcedureSearch } from "./components/ProcedureSearch";
import { usePatientLookup } from "./hooks/usePatientLookup";
import { regionLabel } from "./core/addressRegion";
import {
  productType,
  productTypeLabels,
  type ProductType,
} from "./core/productType";
import { PackageBuilder } from "./components/PackageBuilder";
import { packageOption, type PackagePlan } from "./core/packageBuilder";
import { ProductWizard } from "./components/ProductWizard";
import {
  optionPackageComposition,
  optionSessionCount,
} from "./core/packageSchedule";
import { GradeSettings } from "./components/GradeSettings";
import { ConsultationOwner } from "./components/ConsultationOwner";
import { ReferralPicker } from "./components/ReferralPicker";
import { PatientPoints } from "./components/PatientPoints";
import { VipPolicySettings } from "./components/VipPolicySettings";
import { pointBalance, vipAccount } from "./core/vipPoints";
import { ConsentChecks } from "./components/ConsentChecks";
import { CatalogSaveRetry } from "./lib/catalogSaveRetry";
import { ConsentRecommendations } from "./components/ConsentRecommendations";
import {
  catalogCategoryView,
  type CatalogCategoryMode,
} from "./core/catalogCategoryView";
import { CatalogCategorySwitch } from "./components/CatalogCategorySwitch";
import { catalogApplyGuard, type CatalogApplyGuard } from "./core/catalogApply";
import {
  matchesCatalogProductFilter,
  type CatalogProductFilter,
} from "./core/catalogProducts";
import {
  InsuranceBadges,
  InsuranceClaimHint,
  InsuranceEditor,
} from "./components/InsuranceInfo";
import { insuranceDisclaimer } from "./core/insuranceCatalog";
import { useViewport } from "./lib/useViewport";
import {
  photoColumnCount,
  clampViewerHeight,
  viewerHeightBounds,
} from "./core/photoLayout";
import { TreatmentConsentManager } from "./components/TreatmentConsentManager";
import { QuoteReasonInput } from "./components/QuoteReasonInput";
import { DirectOpinion } from "./components/DirectOpinion";
import { RestoreJobPanel } from "./components/RestoreJobPanel";
import { IntakePatientImport } from "./components/IntakePatientImport";
import { AdministrationReview } from "./components/AdministrationReview";
import { OfferingEditor } from "./components/OfferingEditor";
import { productComposition, offeringSummary } from "./core/offerings";
import {
  patientIndex,
  searchPatients,
  type PatientSearchRow,
} from "./core/patientSearch";
import {
  saveGuestPhoto,
  loadGuestPhotos,
  markGuestLinked,
  clearSavedGuest,
  removeGuestPhotos,
  type GuestPhoto,
} from "./lib/guestPhotos";
import { QuoteTemplatePicker } from "./components/QuoteTemplatePicker";
import { documentTheme, quoteTemplates } from "./core/quoteTemplate";
import { Statistics } from "./components/Statistics";
import { LedgerForm } from "./components/LedgerForm";
import { preserveCommandPhotos, updatePending, vaultOwner } from "./lib/api";
import { mergeStateChanges } from "./core/stateChanges";
import { currentProgress, withProgress } from "./lib/operationProgress";
import { PatientQuote } from "./components/PatientQuote";
import { PatientTimeline } from "./components/PatientTimeline";
import { DisplaySettings } from "./components/DisplaySettings";
import { saveDocuments, type ExportDocument } from "./lib/saveDocuments";
import { catalogRegularPrice, catalogDiscount } from "./core/quotePrices";
import { QuoteLinePrice } from "./components/QuoteLinePrice";
import { PullToRefresh } from "./components/PullToRefresh";
import {
  catalogTime,
  catalogVersionLabel,
  refreshConsultationBook,
} from "./core/catalogStatus";
import { eventOptionPrices } from "./core/eventPrices";
import { unreadOpinionReply, hasOpinionAnswer } from "./core/opinions";
import { ConsultationOpinions } from "./components/ConsultationOpinions";
import { OpinionInbox } from "./components/OpinionInbox";
import { CatalogDeleteConfirm } from "./components/CatalogDeleteConfirm";
import {
  productReviewIssues,
  matchesCatalogSearch,
  deleteCatalogProducts,
  addCatalogProduct,
  type CatalogSearchScope,
} from "./core/catalogProducts";
import { workingCatalog } from "./core/websiteCatalog";
import {
  EventCatalogRefresh,
  EventSourceInfo,
  EventPrice,
  WebsiteSourceInfo,
} from "./components/EventCatalog";
import { eventAvailability } from "./core/eventCatalog";
import {
  isAdministrator,
  canUseExecutiveFeatures,
  jobRoles,
  jobRoleLabels,
  permissionLevels,
  permissionLevelLabels,
  permissionLevelOf,
  normalizeUser,
} from "./core/model";
import { AccountPermissions } from "./components/AccountPermissions";
import { catalogCommand, dispatchCatalogCommand } from "./lib/catalogShortcuts";
import { useCatalogUndo } from "./lib/useCatalogUndo";
import { CatalogEditActions } from "./components/CatalogEditActions";
import { DiscoveryDesk } from "./components/Discovery";
import { CatalogProductRows } from "./components/CatalogOrganizer";
import { FolderWorkspace } from "./components/FolderWorkspace";
import { CatalogHistory } from "./components/CatalogHistory";
import {
  inFolder,
  folderPath,
  productFolder,
  rootFolders,
  catalogNodes,
  displayFolderNodes,
  sourceFolderId,
  editableTree,
} from "./core/catalogFolders";
import { ConsultationExit } from "./components/ConsultationExit";
import { appBack, useAppBack, requestNavigation } from "./lib/navigation";
import { QuoteTotals } from "./components/QuoteTotals";
import { AddressSearch } from "./components/AddressSearch";
import {
  PhotoBoard,
  PhotoModal,
  HistoryPhotoPicker,
  ConsultationCover,
} from "./components/PhotoBoard";
import { consultationKind, packageActive, productCategory } from "./core/model";
import { native, takePhoto, printPage } from "./lib/native";
import { requestAndroidUpdate } from "./components/AndroidUpdateNotice";
import { needsServer, configureServer } from "./lib/api";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Camera,
  BookOpen,
  Users,
  ClipboardList,
  Settings,
  BarChart3,
  LogOut,
  Plus,
  Search,
  ArrowLeft,
  RefreshCw,
  Download,
  Check,
  Cloud,
  FileSpreadsheet,
  ChevronRight,
  HeartHandshake,
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
  Trash2,
} from "lucide-react";
import {
  emptyState,
  emptyQuote,
  latestCatalog,
  latestCatalogs,
  catalogBookDisplayOrder,
  catalogBookLabel,
  catalogBook,
  type CatalogBook,
  allowed,
  age,
  money,
  type State,
  type User,
  type Patient,
  type Consultation,
  type Command,
  type Catalog,
  type Product,
  type Photo,
} from "./core/model";
import {
  applyCommand,
  calculate,
  renewalQuote,
  metrics,
  ledgerAvailable,
  gradeFor,
  duplicates,
  activeLedger,
  consentContent,
  sha,
} from "./core/domain";
import {
  api,
  command,
  makeCommand,
  setToken,
  unlockVault,
  rememberLogin,
  restoreLogin,
  restoreCachedSession,
  forgetLogin,
  lockVault,
  vaultRead,
  vaultWrite,
  vaultEnabled,
  recoveryCommands,
  upload,
  stagePhoto,
  type CachedSession,
} from "./lib/api";
import { statisticsWorkbook, downloadWorkbook, download } from "./core/excel";
import { consultationPDF, quoteJPG, documentName } from "./lib/documents";
import {
  PhotoEditor,
  SignaturePad,
  annotatedBlob,
} from "./components/PhotoEditor";
const date = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
const sexLabel = (sex: string) =>
  sex === "M" ? "남성" : sex === "F" ? "여성" : "미상";
const status = (c: Consultation) =>
  c.cancelled
    ? "취소"
    : c.kind === "interim"
      ? { H: "보류", P: "완료", F: "중단" }[c.status]
      : { H: "보류", P: "성공", F: "실패" }[c.status];
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <HeartHandshake size={36} />
      <p>{children}</p>
    </div>
  );
}
function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  useAppBack(true, close, 80);
  return (
    <div className="overlay" onClick={close}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="section-title">
          <h2>{title}</h2>
          <button onClick={close}>닫기</button>
        </div>
        {children}
      </section>
    </div>
  );
}
export function App() {
  const [state, setState] = useState<State>(emptyState()),
    [user, setUser] = useState<User | null>(null),
    [page, setPage] = useState("home"),
    [patientId, setPatientId] = useState(""),
    [consultId, setConsultId] = useState(""),
    [tab, setTab] = useState("photo"),
    [health, setHealth] = useState<any>({}),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [pending, setPending] = useState<Command[]>([]),
    [modal, setModal] = useState(""),
    [guest, setGuest] = useState(false),
    [guestPhotos, setGuestPhotos] = useState<GuestPhoto[]>([]);
  useEffect(() => {
    if (!trainingMode) return;
    const move = (e: Event) => {
      const r = (e as CustomEvent).detail;
      setPage(r.page);
      setPatientId(r.patientId || "");
      setConsultId(r.consultId || "");
      setTab(r.tab || "photo");
      setModal("");
    };
    window.addEventListener("practice:route", move);
    return () => window.removeEventListener("practice:route", move);
  }, []);
  useEffect(() => {
    if (trainingMode)
      window.dispatchEvent(
        new CustomEvent("practice:location", {
          detail: { page, patientId, consultId, tab },
        }),
      );
  }, [page, patientId, consultId, tab]);
  useEffect(() => {
    if (trainingMode && user)
      window.dispatchEvent(new CustomEvent("practice:ready"));
  }, [user?.id]);
  const [historySearch, setHistorySearch] = useState(emptyConsultationSearch);
  const [historyPage, setHistoryPage] = useState(0);
  const [historySelection, setHistorySelection] = useState<string[]>([]);
  const [historySelecting, setHistorySelecting] = useState(false);
  const [calendarOrigin, setCalendarOrigin] = useState(false);
  useEffect(() => {
    if (page !== "calendar" && page !== "consult") setCalendarOrigin(false);
  }, [page]);
  const [historyDeleting, setHistoryDeleting] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>("all");
  useEffect(() => {
    setHistoryPage(0);
    setHistorySelection([]);
  }, [historySearch, historyFilter]);
  const [quickPatientId, setQuickPatientId] = useState("");
  const [quickRegistrationMode, setQuickRegistrationMode] = useState<
    "new" | "existing"
  >("new");
  const [quickQueuePage, setQuickQueuePage] = useState(1);
  const [opinionFocus, setOpinionFocus] = useState("");
  const guideLearning = useGuideProgress(
    user?.mustChangePassword ? "" : user?.id || "",
  );
  const guideUnread = guideLessons.filter(
    (lesson) => guideStatus(lesson, guideLearning.progress).unread,
  ).length;
  const [guidePractice, setGuidePractice] = useState("");
  const [catalogImport, setCatalogImport] = useState<Catalog>();
  const opinionPollGeneration = useRef(0);
  const unreadReplies = user
    ? state.opinions.filter((o) =>
        unreadOpinionReply(o, user.id, state.consultations),
      )
    : [];
  const openOpinion = (id = "") => {
    setOpinionFocus(id);
    setModal("opinions");
  };
  const [restoring, setRestoring] = useState(!needsServer);
  const [restoreError, setRestoreError] = useState("");
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const [connectionAttempt, setConnectionAttempt] = useState(1);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem("codimate-sidebar-collapsed") === "true",
  );
  useEffect(() => {
    if (page === "consult") setSidebarCollapsed(true);
  }, [page, consultId]);
  const [loginIds, setLoginIds] = useState<string[]>([]);
  const [loginName, setLoginName] = useState("");
  useEffect(() => {
    if (user || needsServer) return;
    let active = true;
    api("/login-ids")
      .then((d) => {
        if (active) setLoginIds(d.usernames);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user, health.needsSetup]);
  const routes = useRef<
    { page: string; patientId: string; consultId: string; tab: string }[]
  >([]);
  const route = useRef({ page, patientId, consultId, tab });
  const returning = useRef(false);
  useEffect(() => {
    const next = { page, patientId, consultId, tab };
    if (JSON.stringify(next) !== JSON.stringify(route.current)) {
      if (!returning.current) routes.current.push(route.current);
      route.current = next;
      returning.current = false;
    }
  }, [page, patientId, consultId, tab]);
  useAppBack(
    true,
    () => {
      if (modal) {
        setModal("");
        return;
      }
      if (guest) {
        setGuest(false);
        return;
      }
      requestNavigation(() => {
        const previous = routes.current.pop();
        if (previous) {
          returning.current = true;
          setPage(previous.page);
          setPatientId(previous.patientId);
          setConsultId(previous.consultId);
          setTab(previous.tab);
        } else {
          setNotice("첫 화면입니다.");
        }
      });
    },
    0,
  );
  useEffect(() => {
    let active = true;
    if (trainingMode) return;
    loadGuestPhotos()
      .then((photos) => {
        if (active) setGuestPhotos(photos);
        else photos.forEach((p) => URL.revokeObjectURL(p.url));
      })
      .catch(() =>
        setError("임시 사진을 복구하지 못했습니다. 기기 저장소를 확인하세요."),
      );
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!user || user.mustChangePassword) return;
    const targetId = page === "consult" ? consultId : patientId;
    if (!targetId) return;
    void api(
      "/access",
      {
        method: "POST",
        body: JSON.stringify({
          action: page === "consult" ? "consultation.view" : "patient.view",
          targetId,
        }),
      },
      { operation: null },
    ).catch(() => {});
  }, [user?.id, page, patientId, consultId]);
  useEffect(() => {
    if (page !== "consult" || native || trainingMode) return;
    if (!window.history.state?.codimateConsult)
      window.history.pushState({ codimateConsult: true }, "");
    const pop = () => {
      window.history.pushState({ codimateConsult: true }, "");
      appBack();
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, [page]);
  const restoreNeeded = useRef(true);
  const workInFlight = useRef(false);
  useEffect(() => {
    const beforeInstall = (event: Event) => {
      if (workInFlight.current || pending.length) event.preventDefault();
    };
    window.addEventListener("codimate:before-install", beforeInstall);
    return () =>
      window.removeEventListener("codimate:before-install", beforeInstall);
  }, [pending.length]);
  const work = async (fn: () => Promise<unknown>) => {
    if (workInFlight.current) return;
    workInFlight.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      return await withProgress("처리 중입니다", fn);
    } catch (e) {
      setError(e instanceof Error ? e.message : "처리하지 못했습니다");
    } finally {
      workInFlight.current = false;
      setBusy(false);
    }
  };
  const refresh = async (
    preserveConsult = false,
    selectedPatientId = patientId,
  ) => {
    currentProgress()?.update({
      title: "저장된 자료 확인 중입니다",
      detail: "최신 내용을 화면에 반영하고 있습니다.",
    });
    const d = await api(
      "/state?view=workspace" +
        (selectedPatientId
          ? "&patientId=" + encodeURIComponent(selectedPatientId)
          : ""),
    );
    if (vaultEnabled()) {
      const queued = (await vaultRead<Command[]>("pending")) || [];
      const cached = await vaultRead<CachedSession>("session");
      for (const id of new Set(
        queued
          .filter((c) => c.type === "consultation.save")
          .map((c) => c.entityId),
      )) {
        const local = cached?.state.consultations.find((c) => c.id === id);
        if (local)
          d.state.consultations = d.state.consultations.map(
            (c: Consultation) => (c.id === id ? local : c),
          );
      }
    }
    setUser(d.user);
    setState((previous) => {
      const open =
        preserveConsult && page === "consult"
          ? previous.consultations.find((c) => c.id === consultId)
          : undefined;
      return open
        ? {
            ...d.state,
            consultations: d.state.consultations.map((c: Consultation) =>
              c.id === open.id ? open : c,
            ),
          }
        : d.state;
    });
    setHealth((h: any) => ({ ...h, ...d }));
    if (vaultEnabled())
      await vaultWrite("session", {
        state: d.state,
        user: d.user,
        savedAt: Date.now(),
      });
    return d.state as State;
  };
  useEffect(() => {
    if (needsServer) return;
    api("/health")
      .then((d) => setHealth((h: any) => ({ ...h, ...d })))
      .catch(() => setError("서버에 연결할 수 없습니다."));
  }, []);
  useEffect(() => {
    if (!user || user.mustChangePassword) return;
    const t = setInterval(() => {
      if (
        document.visibilityState === "visible" &&
        navigator.onLine &&
        !pending.length &&
        !consultId
      )
        refresh().catch(() => {});
    }, 30000);
    return () => clearInterval(t);
  }, [user, pending.length, consultId]);
  useEffect(() => {
    if (!user || user.mustChangePassword || needsServer) return;
    let active = true,
      fetching = false;
    const poll = async () => {
      if (
        !active ||
        fetching ||
        document.visibilityState !== "visible" ||
        !navigator.onLine ||
        pending.length
      )
        return;
      fetching = true;
      const generation = opinionPollGeneration.current;
      try {
        const d = await api("/opinions");
        if (active && generation === opinionPollGeneration.current)
          setState((current) => ({ ...current, opinions: d.opinions }));
      } catch {
        /* Keep the last known notifications while offline. */
      } finally {
        fetching = false;
      }
    };
    void poll();
    const timer = setInterval(poll, 15000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [user?.id, pending.length]);
  const execute = async (c: Command) => {
    opinionPollGeneration.current++;
    if (vaultEnabled() && c.type !== "patient.purge") {
      const q = [
        ...((await vaultRead<Command[]>("pending")) || []).filter(
          (x) => x.id !== c.id,
        ),
        c,
      ];
      await vaultWrite("pending", q);
      setPending(q);
    }
    try {
      const result = await command(c);
      if (c.type === "consultation.save")
        await clearSavedGuest(
          c.entityId!,
          ((c.payload.photos || []) as Photo[]).map((p) => p.mediaId),
        ).catch(() => {});
      if (
        (c.type === "consultation.save" ||
          c.type === "consultation.quickCancel") &&
        vaultEnabled()
      )
        await vaultWrite("draft:" + c.entityId, null);
      if (vaultEnabled()) {
        const q = ((await vaultRead<Command[]>("pending")) || []).filter(
          (x) => x.id !== c.id,
        );
        await vaultWrite("pending", q);
        setPending(q);
      }
      opinionPollGeneration.current++;
      if (c.type === "opinion.read") {
        const d = await api("/opinions");
        setState((current) => ({ ...current, opinions: d.opinions }));
        return true;
      }
      if (Array.isArray(result.changes)) {
        setState((current) => mergeStateChanges(current, result.changes));
        if (vaultEnabled()) {
          const cached = await vaultRead<CachedSession>("session");
          if (cached)
            await vaultWrite("session", {
              ...cached,
              state: mergeStateChanges(cached.state, result.changes),
              savedAt: Date.now(),
            });
        }
      } else await refresh(c.type.startsWith("opinion."));
      setNotice(
        trainingMode
          ? "연습 자료에 반영했습니다."
          : c.type === "patient.purge"
            ? "선택 자료를 목록에서 제거했습니다. 연결 파일·백업 정리 상태를 확인하세요."
            : health.mode === "local-development"
              ? "개발 서버에 저장했습니다."
              : "OneDrive에 저장했습니다.",
      );
      return true;
    } catch (e: any) {
      if (c.type === "patient.purge") throw e;
      if (!e.status || e.status >= 500) {
        if (!vaultEnabled())
          throw new Error(
            c.type.startsWith("catalog.")
              ? "서버 저장 결과를 확인하지 못했습니다. 편집 내용은 이 화면에 유지됩니다. 같은 내용으로 저장을 다시 누르면 기존 작업부터 확인합니다. 기기 보관이 꺼져 있으므로 확인 전에는 화면을 닫거나 새로고침하지 마세요."
              : e.message +
                  " · 기기 보관을 설정하지 않아 대기열에 저장하지 못했습니다. 화면 내용을 유지하세요.",
          );
        const queue = [
          ...((await vaultRead<Command[]>("pending")) || pending).filter(
            (x) => x.id !== c.id,
          ),
          c,
        ];
        await vaultWrite("pending", queue);
        setPending(queue);
        if (
          [
            "patient.create",
            "consultation.create",
            "consultation.save",
            "note.save",
          ].includes(c.type)
        ) {
          try {
            const next = await applyCommand(state, user!, c);
            setState(next);
            const cached = await vaultRead<CachedSession>("session");
            if (cached) await vaultWrite("session", { ...cached, state: next });
          } catch {}
        }
        setNotice("기기에 저장됨 · 동기화 대기");
        return false;
      }
      if (vaultEnabled()) {
        const q = ((await vaultRead<Command[]>("pending")) || []).filter(
          (x) => x.id !== c.id,
        );
        await vaultWrite("conflict:" + c.id, c);
        await vaultWrite("pending", q);
        setPending(q);
      }
      throw e;
    }
  };
  const syncing = useRef<Promise<boolean> | null>(null);
  const [syncingNow, setSyncingNow] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;
  const drainPending = async () => {
    if (syncing.current) return syncing.current;
    if (!vaultEnabled() || !user || !navigator.onLine) return false;
    const owner = user.id;
    const run = async () => {
      setSyncingNow(true);
      try {
        while (vaultOwner() === owner) {
          const q = (await vaultRead<Command[]>("pending")) || [];
          const c = q[0];
          if (!c) return true;
          try {
            const result = await command(c, null);
            if (c.type === "consultation.save")
              await clearSavedGuest(
                c.entityId!,
                ((c.payload.photos || []) as Photo[]).map((p) => p.mediaId),
              ).catch(() => {});
            if (vaultOwner() !== owner) return false;
            const remaining = await updatePending((items) =>
              items.filter((x) => x.id !== c.id),
            );
            setPending(remaining);
            if (Array.isArray(result.changes)) {
              const changes = result.changes.filter(
                (change: any) =>
                  change.section !== "consultations" ||
                  !remaining.some((item) => item.entityId === change.id),
              );
              setState((current) => mergeStateChanges(current, changes));
              const cached = await vaultRead<CachedSession>("session");
              if (cached)
                await vaultWrite("session", {
                  ...cached,
                  state: mergeStateChanges(cached.state, changes),
                  savedAt: Date.now(),
                });
            }
          } catch (e: any) {
            if (vaultOwner() !== owner) return false;
            if (e.status && e.status < 500 && e.status !== 429) {
              const all = (await vaultRead<Command[]>("pending")) || [];
              const failed = all.filter(
                (x) =>
                  x.id === c.id || (c.entityId && x.entityId === c.entityId),
              );
              for (const item of failed)
                await vaultWrite("conflict:" + item.id, item);
              const ids = new Set(failed.map((x) => x.id));
              setPending(
                await updatePending((items) =>
                  items.filter((x) => !ids.has(x.id)),
                ),
              );
              setError(
                "자동 전송을 멈췄습니다: " +
                  e.message +
                  " · 내 변경은 ‘복구 자료’에 보존했습니다. 서버 자료와 비교하세요.",
              );
            } else setNotice("기기에 저장됨 · 연결 복구 후 자동 전송합니다.");
            return false;
          }
        }
        return false;
      } finally {
        setSyncingNow(false);
      }
    };
    const task = Promise.resolve(
      navigator.locks
        ? navigator.locks.request("codimate-sync-" + owner, run)
        : run(),
    );
    syncing.current = task;
    try {
      return await task;
    } finally {
      if (syncing.current === task) syncing.current = null;
    }
  };
  useEffect(() => {
    if (!user || user.mustChangePassword || !pending.length) return;
    const run = () => {
      if (!workInFlight.current && document.visibilityState === "visible")
        void drainPending();
    };
    const delay = setTimeout(run, 600),
      timer = setInterval(run, 15000);
    window.addEventListener("online", run);
    document.addEventListener("visibilitychange", run);
    return () => {
      clearTimeout(delay);
      clearInterval(timer);
      window.removeEventListener("online", run);
      document.removeEventListener("visibilitychange", run);
    };
  }, [user?.id, pending.length]);
  const [paymentTarget, setPaymentTarget] = useState<{
    patientId: string;
    consultationId: string;
  }>();
  const openPayment = (c: Consultation) => {
    setPaymentTarget({ patientId: c.patientId, consultationId: c.id });
    setPatientId(c.patientId);
    setConsultId("");
    setPage("patients");
  };
  const catalogSaveRetry = useRef(new CatalogSaveRetry());
  const send = (
    type: string,
    payload: Record<string, unknown>,
    entityId?: string,
    baseRev?: number,
  ) =>
    withProgress("저장 중입니다", async () => {
      const c = catalogSaveRetry.current.get(
        makeCommand(type, payload, entityId, baseRev),
        user!.id,
      );
      const current = stateRef.current;
      const target = current.consultations.find((x) => x.id === entityId);
      if (
        type === "consultation.save" &&
        target?.status === "H" &&
        vaultEnabled()
      ) {
        currentProgress()?.update({
          title: "기기에 저장 중입니다",
          detail: "사진과 상담 내용을 암호화하여 보관합니다.",
        });
        await preserveCommandPhotos(c);
        const next = await applyCommand(current, user!, c);
        const q = await updatePending((items) => [...items, c]);
        setPending(q);
        await vaultWrite("session", { state: next, user, savedAt: Date.now() });
        await vaultWrite("draft:" + entityId, null);
        stateRef.current = next;
        setState(next);
        setPending(q);
        setNotice(
          "기기에 저장했습니다 · 서버에 자동 전송합니다. 전송 전에는 다른 기기에 표시되지 않습니다.",
        );
        return true;
      }
      if (
        vaultEnabled() &&
        ((await vaultRead<Command[]>("pending")) || []).length
      ) {
        currentProgress()?.update({
          title: "상담 저장을 마친 뒤 계속합니다",
          detail: "기기에 보관한 변경 내용을 서버에 전송하고 있습니다.",
        });
        if (!(await drainPending()))
          throw new Error(
            "기기 저장 자료를 먼저 전송해야 합니다. 연결 상태와 복구 자료를 확인하세요.",
          );
      }
      try {
        const ok = await execute(c);
        if (ok) catalogSaveRetry.current.forget(c.id);
        return ok;
      } catch (error) {
        const status = (error as { status?: number }).status;
        if (status && status < 500) catalogSaveRetry.current.forget(c.id);
        throw error;
      }
    });
  const sync = () =>
    work(async () => {
      if (vaultEnabled() && !(await drainPending()))
        throw new Error(
          "아직 전송하지 못한 자료가 있습니다. 연결 상태와 복구 자료를 확인하세요.",
        );
      await api("/sync", { method: "POST" });
      await refresh(true);
      setNotice("동기화를 완료했습니다.");
    });
  const patient = state.patients.find((p) => p.id === patientId),
    consult = state.consultations.find((c) => c.id === consultId);
  const navigateWorkspace = (key: string) =>
    requestNavigation(() => {
      setPage(key);
      setPatientId("");
      setConsultId("");
      setHistoryFilter("all");
    });
  const openQuickRegistration = (id: string) => {
    const open = () => {
      setError("");
      setQuickPatientId(id);
      setQuickRegistrationMode("new");
      setModal("quick-register");
    };
    if (
      page === "consult" &&
      !window.dispatchEvent(
        new CustomEvent("codimate:before-patient-registration", {
          cancelable: true,
          detail: open,
        }),
      )
    )
      return;
    open();
  };
  const quickPatient = state.patients.find(
    (p) => p.id === quickPatientId && p.registrationPending && !p.mergedInto,
  );
  const pendingPatientIds = new Set(
    state.patients
      .filter((p) => p.registrationPending && !p.mergedInto)
      .map((p) => p.id),
  );
  const quickQueue = state.consultations
    .filter(
      (c) =>
        c.quickStarted &&
        !c.cancelled &&
        !c.quickListHiddenAt &&
        !c.historyDeletedAt &&
        pendingPatientIds.has(c.patientId),
    )
    .slice()
    .reverse();
  const historyConsultations = useMemo(
    () =>
      searchConsultations(
        state,
        historyFilter,
        historySearch,
        !!user && allowed(user, "money.read"),
      ),
    [state, historyFilter, historySearch, user],
  );
  const historyPageIndex = Math.min(
    historyPage,
    Math.max(0, Math.ceil(historyConsultations.length / 30) - 1),
  );
  const historyRows = historyConsultations.slice(
    historyPageIndex * 30,
    (historyPageIndex + 1) * 30,
  );
  const syncLabel = pending.length
    ? `기기 저장 · ${pending.length}건 ${syncingNow ? "전송 중" : "대기"}`
    : trainingMode
      ? "가상 자료 연습"
      : health.mode === "local-development"
        ? "개발 서버"
        : health.driveConnected
          ? "OneDrive 연결됨"
          : "OneDrive 연결 필요";
  const manageableHistory = historyConsultations.filter(
    (c) => !!user && canManageConsultation(user, c),
  );
  const selectedHistory = manageableHistory.filter((c) =>
    historySelection.includes(c.id),
  );
  const deleteHistory = () => {
    if (historyDeleting || !user || !selectedHistory.length) return;
    if (
      !window.confirm(
        `선택한 상담이력 ${selectedHistory.length}건을 삭제할까요? 상담이력과 바로상담 목록에서 제외됩니다. 30일 동안 관리자만 복구할 수 있고 이후 서버 본문·사진은 자동 영구삭제됩니다. 수납·환불·서명 및 OneDrive 백업은 보존됩니다. 계약 취소나 환불은 별도입니다.`,
      )
    )
      return;
    setHistoryDeleting(true);
    void work(async () => {
      try {
        if (
          await send("consultation.historyDelete", {
            items: selectedHistory.map((c) => ({ id: c.id, rev: c.rev })),
          })
        ) {
          setHistorySelection([]);
          setHistorySelecting(false);
          setNotice(
            "선택한 상담이력을 삭제했습니다. 수납·환불·서명 기록은 보존됩니다.",
          );
        }
      } finally {
        setHistoryDeleting(false);
      }
    });
  };
  const openConsultation = (c: Consultation) =>
    requestNavigation(() => {
      setConsultId(c.id);
      setPatientId(c.patientId);
      setPage("consult");
      setTab("consult");
    });
  const quickStart = (category: "미용" | "보험") =>
    work(async () => {
      const id = crypto.randomUUID();
      await send("consultation.quickCreate", { category }, id);
      setPage("consult");
      setPatientId(`quick-${id}`);
      setConsultId(id);
      setTab("consult");
      setNotice(
        "바로상담을 시작했습니다. 환자정보는 상담 후 등록할 수 있습니다.",
      );
    });
  const cancelQuick = (c: Consultation) => {
    if (
      !window.confirm(
        "바로상담을 취소할까요? 저장하지 않은 변경 내용은 버려지고 바로상담 목록에서 자동으로 제외됩니다. 저장된 상담이력과 수납 기록은 남으며, 환불은 별도로 처리해야 합니다.",
      )
    )
      return;
    void work(async () => {
      if (await send("consultation.quickCancel", {}, c.id, c.rev))
        setNotice(
          "바로상담을 취소하고 목록에서 제외했습니다. 저장된 기록은 상담이력에 남습니다.",
        );
    });
  };
  const registerQuick = (data: Record<string, unknown>) =>
    work(async () => {
      if (!quickPatient) return;
      await send(
        "patient.quickRegister",
        data,
        quickPatient.id,
        quickPatient.rev,
      );
      if (data.targetId && patientId === quickPatient.id)
        setPatientId(String(data.targetId));
      setModal("");
      setNotice("환자정보를 등록했습니다. 상담 기록은 그대로 연결됩니다.");
    });
  const newConsult = (
    p: Patient,
    kind: Consultation["kind"] = "initial",
    sourceConsultationId?: string,
    selectedCategory?: "미용" | "보험",
  ) =>
    work(async () => {
      const id = crypto.randomUUID();
      await send(
        "consultation.create",
        {
          patientId: p.id,
          kind,
          sourceConsultationId,
          sourceRev: sourceConsultationId
            ? state.consultations.find((c) => c.id === sourceConsultationId)
                ?.rev
            : undefined,
          category:
            selectedCategory ||
            (window.confirm(
              "미용 상담을 시작할까요? 취소를 누르면 보험 상담을 시작합니다.",
            )
              ? "미용"
              : "보험"),
        },
        id,
      );
      setPatientId(p.id);
      setConsultId(id);
      setPage("consult");
      setTab("photo");
      return true;
    });
  const logout = () => {
    if (
      pending.length &&
      !window.confirm(
        "기기 대기 자료가 있습니다. 로그아웃 후 같은 기기 보관 암호로 복구해야 합니다.",
      )
    )
      return;
    api("/logout", { method: "POST" }).catch(() => {});
    restoreNeeded.current = false;
    forgetLogin();
    lockVault();
    setUser(null);
    setState(emptyState());
    setPending([]);
    setConsultId("");
    setPatientId("");
    setPage("home");
    setTab("photo");
  };
  const openOffline = () => {
    const password = window.prompt(
      "이 기기에 설정한 기기 보관 암호 (계정 비밀번호와 별도)",
    );
    if (!password) return;
    work(async () => {
      const cached = await restoreCachedSession(password, loginName);
      restoreNeeded.current = false;
      setRestoreError("");
      setState({ ...emptyState(), ...cached.state });
      setUser(cached.user);
      setPending((await vaultRead<Command[]>("pending")) || []);
      setNotice(
        "오프라인 · 기기 보관 자료입니다. 저장 내용은 서버 전송 대기열에 보관됩니다.",
      );
    });
  };
  useEffect(() => {
    if (needsServer) return;
    let live = true,
      checking = false;
    let controller: AbortController | undefined;
    const restore = async () => {
      if (checking || !restoreNeeded.current) return;
      checking = true;
      if (live) {
        setRestoring(true);
        setRestoreError("");
      }
      controller = new AbortController();
      try {
        await restoreLogin();
        const d = await restoreConnection(
          (signal) =>
            api("/state?view=workspace", { signal }, { operation: null }),
          controller.signal,
          (attempt) => {
            if (live) setConnectionAttempt(attempt);
          },
        );
        if (live) {
          restoreNeeded.current = false;
          setUser(d.user);
          setState(d.state);
          setHealth((h: any) => ({ ...h, ...d }));
        }
      } catch (e: any) {
        if (live && e.status === 401) {
          restoreNeeded.current = false;
          forgetLogin();
        } else if (live) {
          setRestoreError(
            e instanceof Error
              ? e.message
              : "서버 연결을 확인하지 못했습니다. 다시 연결해주세요.",
          );
        }
      } finally {
        checking = false;
        if (live) setRestoring(false);
      }
    };
    void restore();
    const online = () => {
      void restore();
    };
    window.addEventListener("online", online);
    return () => {
      live = false;
      controller?.abort();
      window.removeEventListener("online", online);
    };
  }, [restoreAttempt]);
  if (restoring) return <StartupLoading reconnecting={connectionAttempt > 1} />;
  if (!user && restoreError && restoreNeeded.current)
    return (
      <div className="login-page">
        <section className="login-card">
          <h1>서버 연결을 기다리고 있습니다</h1>
          <p role="alert">{restoreError}</p>
          <p className="small">
            로그인 정보를 유지하고 있습니다. 연결이 복구되면 다시 접속할 수
            있습니다.
          </p>
          <button
            className="primary"
            onClick={() => setRestoreAttempt((n) => n + 1)}
          >
            다시 연결
          </button>
          <button disabled={busy} onClick={openOffline}>
            기기 보관 자료로 임시 사용
          </button>
          <p className="small">
            기기 암호화 보관을 설정했고, 마지막 온라인 저장이 12시간 이내인
            자료만 열 수 있습니다.
          </p>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </section>
      </div>
    );
  if (needsServer)
    return (
      <div className="login-page">
        <form
          className="login-card"
          onSubmit={(e) => {
            e.preventDefault();
            work(async () =>
              configureServer(
                String(new FormData(e.currentTarget).get("server")),
              ),
            );
          }}
        >
          <h1>병원 서버 연결</h1>
          <p>배포된 코디메이트 웹 주소를 입력하세요.</p>
          <input
            type="url"
            name="server"
            placeholder="https://codimate.example.workers.dev"
            required
          />
          <button className="primary">연결</button>
          {error && <p role="alert">{error}</p>}
        </form>
      </div>
    );
  if (user?.mustChangePassword)
    return (
      <FirstPasswordChange
        user={user}
        logout={() => void logout()}
        complete={async (result) => {
          setToken(result.token);
          await rememberLogin(result.token);
          setUser(result.user);
          setPage("home");
          await refresh(false, "");
          setNotice("비밀번호를 변경했습니다.");
        }}
      />
    );
  if (!user)
    return (
      <div className="login-page">
        <div className="login-brand">
          <span className="brand-icon">
            <BrandMark size={46} />
          </span>
          <b>코디메이트</b>
          <span>GRAND · CONSULTATION WORKSPACE</span>
        </div>
        <main className="welcome">
          <p className="eyebrow">상담에 집중하는 시간</p>
          <h1>
            사진 한 장에서,
            <br />
            <em>더 깊은 상담으로.</em>
          </h1>
          <p className="intro">
            환자의 이야기와 사진, 시술 계획을
            <br />
            하나의 공간에서 이어갑니다.
          </p>
          <div className="welcome-actions">
            <button className="primary" onClick={() => setGuest(true)}>
              <Camera /> 사진 촬영
            </button>
            <button onClick={() => setGuest(false)}>
              <Users /> 상담 로그인
            </button>
          </div>
          <span className="small">
            사진 촬영은 로그인 없이 이용할 수 있습니다.
          </span>
        </main>
        <section className="login-card">
          <p className="eyebrow">
            {guest
              ? "PHOTO STUDIO"
              : health.needsSetup
                ? "INITIAL SETUP"
                : "WELCOME BACK"}
          </p>
          <h2>
            {guest
              ? "상담 전 사진 준비"
              : health.needsSetup
                ? "첫 관리자 등록"
                : "상담실에 오신 것을 환영합니다"}
          </h2>
          {guest ? (
            <>
              <input
                aria-label="사진 촬영 또는 선택"
                type="file"
                accept="image/*"
                capture="environment"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  e.target.value = "";
                  work(async () => {
                    for (const file of files) {
                      const photo = await saveGuestPhoto(file);
                      setGuestPhotos((p) => [...p, photo]);
                    }
                  });
                }}
              />
              <div className="thumbnails">
                {guestPhotos.map((p, i) => (
                  <img key={i} src={p.url} alt={`촬영 ${i + 1}`} />
                ))}
              </div>
              <p className="small">
                로그인 후 환자 상담에 연결하세요. 사진은 이 기기에 암호화
                보관되어 앱을 다시 열어도 복구됩니다. 다른 공용 기기로 전달되지
                않습니다.
              </p>
              <button onClick={() => setGuest(false)}>로그인하고 연결</button>
              {!!guestPhotos.length && (
                <button
                  onClick={() => {
                    if (window.confirm("이 기기의 미연결 사진을 삭제할까요?"))
                      work(async () => {
                        await removeGuestPhotos(guestPhotos.map((p) => p.id));
                        guestPhotos.forEach((p) => URL.revokeObjectURL(p.url));
                        setGuestPhotos([]);
                      });
                  }}
                >
                  미연결 사진 삭제
                </button>
              )}
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                work(async () => {
                  if (health.needsSetup) {
                    await api("/setup", {
                      method: "POST",
                      body: JSON.stringify(Object.fromEntries(data)),
                    });
                    setHealth({ ...health, needsSetup: false });
                    setNotice("관리자 등록 완료. 로그인하세요.");
                    return;
                  }
                  const username = String(data.get("username")),
                    password = String(data.get("password"));
                  const d = await api("/login", {
                    method: "POST",
                    body: JSON.stringify({ username, password }),
                  });
                  restoreNeeded.current = false;
                  setToken(d.token);
                  await rememberLogin(d.token);
                  if (data.get("trusted")) {
                    await unlockVault(
                      d.user.id,
                      String(data.get("vaultPassword")),
                    );
                    const q = (await vaultRead<Command[]>("pending")) || [];
                    setPending(q);
                  }
                  setUser(d.user);
                  await refresh();
                });
              }}
            >
              {health.needsSetup && (
                <>
                  <Field label="초기 설정 키">
                    <input
                      name="key"
                      type="password"
                      required
                      autoComplete="off"
                    />
                  </Field>
                  <Field label="관리자 이름">
                    <input name="name" required />
                  </Field>
                  <Field label="직무 역할">
                    <select
                      name="role"
                      aria-label="직무 역할"
                      defaultValue=""
                      required
                    >
                      <option value="" disabled>
                        직무를 선택하세요
                      </option>
                      {jobRoles.map((role) => (
                        <option key={role} value={role}>
                          {jobRoleLabels[role]}
                        </option>
                      ))}
                    </select>
                  </Field>
                </>
              )}
              {!health.needsSetup && loginIds.length > 0 && (
                <Field label="등록된 아이디 선택">
                  <select
                    aria-label="등록된 아이디 선택"
                    value={loginIds.includes(loginName) ? loginName : ""}
                    onChange={(e) => setLoginName(e.target.value)}
                  >
                    <option value="">직접 입력</option>
                    {loginIds.map((id) => (
                      <option key={id} value={id}>
                        {id}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              <Field label="아이디">
                <input
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  name="username"
                  required
                  autoComplete="username"
                  placeholder="개인 계정 아이디"
                />
              </Field>
              <Field label="비밀번호">
                <input
                  name="password"
                  type="password"
                  required
                  minLength={health.needsSetup ? 12 : 1}
                  autoComplete={
                    health.needsSetup ? "new-password" : "current-password"
                  }
                  placeholder="비밀번호 입력"
                />
              </Field>
              {!health.needsSetup && (
                <details>
                  <summary>병원 기기에서 오프라인 보관 사용</summary>
                  <label className="check">
                    <input name="trusted" type="checkbox" /> 이 기기에 암호화
                    보관
                  </label>
                  <Field label="기기 보관 암호 (12자 이상)">
                    <input
                      name="vaultPassword"
                      type="password"
                      minLength={12}
                    />
                  </Field>
                  <p className="small">
                    계정 비밀번호와 별도로 설정하며, 잊으면 기기 대기 자료를
                    복구할 수 없습니다.
                  </p>
                  <button type="button" onClick={openOffline}>
                    오프라인 잠금 해제
                  </button>
                </details>
              )}
              <button className="primary full" disabled={busy}>
                {busy
                  ? "연결 중…"
                  : health.needsSetup
                    ? "관리자 등록"
                    : "로그인"}{" "}
                <ChevronRight size={18} />
              </button>
            </form>
          )}
          {error && (
            <div className="error" role="alert">
              {error}
            </div>
          )}
          {notice && <p className="notice">{notice}</p>}
          <p className="login-foot">
            {health.mode === "local-development"
              ? "개발 환경 · 실제 환자정보 입력 전 운영 연결 필요"
              : "병원 직원 전용 · 안전한 상담 기록"}
          </p>
        </section>
      </div>
    );
  return (
    <div
      className={
        "app-shell" +
        (sidebarCollapsed ? " sidebar-collapsed" : "") +
        (page === "home" ? " home-shell" : "")
      }
    >
      <PullToRefresh
        disabled={busy || pending.length > 0}
        onRefresh={() =>
          work(async () => {
            await refresh(true);
            setNotice("최신 자료를 불러왔습니다. 작성 중인 상담은 유지됩니다.");
            return true;
          })
        }
      />
      <aside className="sidebar" id="main-navigation">
        <div
          className="logo"
          role="button"
          tabIndex={0}
          aria-label="코디메이트 홈"
          onClick={() => navigateWorkspace("home")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              navigateWorkspace("home");
            }
          }}
        >
          <BrandMark size={34} />
          <div>
            코디메이트<small>GRAND CLINIC</small>
          </div>
        </div>
        <p className="nav-label">WORKSPACE</p>
        {[
          ["quick", "바로상담", HeartHandshake],
          ["patients", "환자목록", Users],
          ["consultations", "상담이력", ClipboardList],
          ["calendar", "캘린더", CalendarDays],
          ["stats", "통계", BarChart3],
          ["catalog", "단가표 관리", FileSpreadsheet],
          ["discovery", "맞춤 시술 찾기", HeartHandshake],
          ["settings", "설정", Settings],
          ["guide", "사용법", BookOpen],
        ].map(([key, label, Icon]: any) => (
          <button
            key={key}
            aria-label={label}
            title={label}
            className={"nav-item " + (page === key ? "active" : "")}
            onClick={() => {
              requestNavigation(() => {
                setHistoryFilter("all");
                setPage(key);
                setConsultId("");
                setPatientId("");
              });
            }}
          >
            <Icon size={20} />
            <span className="nav-text">
              {label}
              {key === "guide" && guideUnread > 0 && (
                <small className="guide-nav-badge">새 안내 {guideUnread}</small>
              )}
            </span>
            {key === "guide" && guideUnread > 0 && (
              <span
                className="guide-nav-dot"
                aria-label={`확인할 사용법 ${guideUnread}개`}
              />
            )}
            <span className="mobile-nav-text">
              {
                (
                  {
                    quick: "바로상담",
                    patients: "환자",
                    consultations: "상담이력",
                    calendar: "캘린더",
                    stats: "통계",
                    catalog: "단가표",
                    discovery: "시술찾기",
                    settings: "설정",
                    guide: "사용법",
                  } as Record<string, string>
                )[key]
              }
            </span>
          </button>
        ))}
        <div className="sidebar-bottom">
          <div className="avatar">{user.name.slice(0, 1)}</div>
          <div>
            <b>{user.name}</b>
            <small>
              {jobRoleLabels[user.role]} ·{" "}
              {permissionLevelLabels[permissionLevelOf(user)]}
            </small>
          </div>
          <button
            aria-label="로그아웃"
            onClick={() => requestNavigation(logout)}
          >
            <LogOut size={18} />
          </button>
        </div>
      </aside>
      <main className="workspace">
        <header className="topbar">
          <button
            className="home-brand"
            aria-label="코디메이트 홈"
            onClick={() => navigateWorkspace("home")}
          >
            <BrandMark size={28} />
            <span className="home-brand-name">코디메이트</span>
          </button>
          <button
            className="sidebar-toggle"
            aria-label={sidebarCollapsed ? "메뉴 펼치기" : "메뉴 접기"}
            aria-expanded={!sidebarCollapsed}
            aria-controls="main-navigation"
            onClick={() => {
              const next = !sidebarCollapsed;
              setSidebarCollapsed(next);
              localStorage.setItem("codimate-sidebar-collapsed", String(next));
            }}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen size={22} />
            ) : (
              <PanelLeftClose size={22} />
            )}
          </button>
          <div>
            <span className="small">GRAND 아름다운의원</span>
            <span className="today">
              {new Date().toLocaleDateString("ko-KR", {
                month: "long",
                day: "numeric",
                weekday: "long",
              })}
            </span>
          </div>
          <div className="top-actions">
            <div className="top-utility-actions">
              <DisplaySettings compact />
              <button aria-label="뒤로가기" title="뒤로가기" onClick={appBack}>
                <ArrowLeft size={19} />
              </button>
              <button
                aria-label="새로고침"
                title="새로고침"
                disabled={busy}
                onClick={() =>
                  work(async () => {
                    await refresh(true);
                    setNotice(
                      "최신 자료를 불러왔습니다. 작업 중인 상담은 유지됩니다.",
                    );
                  })
                }
              >
                <RefreshCw size={18} />
              </button>
            </div>
            <div className="update-controls">
              <button
                className="header-update"
                aria-label="업데이트"
                title="업데이트"
                onClick={() =>
                  work(async () => {
                    if (native) {
                      requestAndroidUpdate();
                      return;
                    }
                    const r = await api("/update");
                    if (!r) throw new Error("게시된 업데이트가 없습니다.");
                    if (
                      window.confirm(
                        `${r.version}\n${r.notes}\n업데이트 파일을 열까요?`,
                      )
                    ) {
                      window.open(r.url, "_blank", "noopener,noreferrer");
                    }
                  })
                }
              >
                <Download size={19} />
              </button>
              <ReleaseHistory />
            </div>

            <button
              className="header-opinions"
              aria-label="의견 요청 알림"
              title="의견 요청 알림"
              onClick={() => openOpinion()}
            >
              <Bell size={20} />
              {state.opinions.filter(
                (o) => o.toId === user.id && !hasOpinionAnswer(o),
              ).length +
                unreadReplies.length >
                0 && (
                <span className="header-opinion-count">
                  {state.opinions.filter(
                    (o) => o.toId === user.id && !hasOpinionAnswer(o),
                  ).length + unreadReplies.length}
                </span>
              )}
            </button>
          </div>
        </header>
        {unreadReplies.length > 0 && (
          <div className="opinion-notification" role="status">
            <Bell size={18} /> 새 의사 답변 {unreadReplies.length}건
            <button onClick={() => openOpinion(unreadReplies[0].id)}>
              답변 확인
            </button>
          </div>
        )}
        {error && (
          <div className="error floating" role="alert">
            {error}
            <button onClick={() => setError("")}>닫기</button>
          </div>
        )}
        {notice && (
          <div className="notice" onClick={() => setNotice("")}>
            {notice}
          </div>
        )}
        <div className="content">
          {page === "home" && (
            <HomeDashboard
              state={state}
              user={user}
              navigate={navigateWorkspace}
              history={(filter) => {
                setHistoryFilter(filter);
                setPage("consultations");
              }}
              opinions={() => openOpinion()}
              unread={unreadReplies.length}
            />
          )}
          {page === "quick" && (
            <>
              <Title
                title="바로상담"
                description="등록을 기다리지 않고 상담부터 시작하세요. 사진·메모·견적을 저장한 뒤 환자정보를 연결할 수 있습니다."
              />
              <div className="quick-start-options">
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => quickStart("미용")}
                >
                  미용 상담 시작
                </button>
                <button disabled={busy} onClick={() => quickStart("보험")}>
                  보험 상담 시작
                </button>
              </div>
              <div className="card">
                <h2>바로상담 목록 · 등록 대기 {quickQueue.length}건</h2>
                <p>
                  상담취소 또는 환자정보 등록이 완료되면 목록에서 자동으로
                  제외됩니다. 상담이력은 그대로 남습니다.
                </p>
                {!quickQueue.length && (
                  <Empty>바로상담 목록이 비어 있습니다.</Empty>
                )}
                {quickQueue
                  .slice(
                    (Math.min(
                      quickQueuePage,
                      Math.max(1, Math.ceil(quickQueue.length / 10)),
                    ) -
                      1) *
                      10,
                    Math.min(
                      quickQueuePage,
                      Math.max(1, Math.ceil(quickQueue.length / 10)),
                    ) * 10,
                  )
                  .map((c) => (
                    <div className="quick-pending-row" key={c.id}>
                      <div>
                        <b>{c.patient.name}</b>
                        <span className="badge">등록 대기</span>
                        <small>
                          {c.category} ·{" "}
                          {state.users.find((u) => u.id === c.ownerId)?.name ||
                            "상담자 미지정"}{" "}
                          · {status(c)}
                        </small>
                      </div>
                      <div className="quick-row-actions">
                        <button onClick={() => openConsultation(c)}>
                          상담 이어가기
                        </button>
                        <button
                          className="primary"
                          onClick={() => openQuickRegistration(c.patientId)}
                        >
                          환자정보 등록
                        </button>
                        {c.status === "H" &&
                          (c.ownerId === user.id || isAdministrator(user)) && (
                            <button
                              disabled={busy}
                              onClick={() => cancelQuick(c)}
                            >
                              상담취소
                            </button>
                          )}
                      </div>
                    </div>
                  ))}
                {quickQueue.length > 10 && (
                  <div className="toolbar">
                    <button
                      disabled={quickQueuePage <= 1}
                      onClick={() => setQuickQueuePage((p) => p - 1)}
                    >
                      이전
                    </button>
                    <span>
                      {Math.min(
                        quickQueuePage,
                        Math.ceil(quickQueue.length / 10),
                      )}{" "}
                      / {Math.ceil(quickQueue.length / 10)}
                    </span>
                    <button
                      disabled={
                        quickQueuePage >= Math.ceil(quickQueue.length / 10)
                      }
                      onClick={() => setQuickQueuePage((p) => p + 1)}
                    >
                      다음
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
          {page === "consult" &&
            consult &&
            !consult.cancelled &&
            pendingPatientIds.has(consult.patientId) && (
              <div className="quick-info-banner">
                <div>
                  <strong>바로상담환자 · 환자정보 등록 대기</strong>
                  <small>
                    사진·메모·견적을 저장할 수 있습니다. 서명·환자용 출력 전에는
                    환자정보를 등록하세요.
                  </small>
                </div>
                <button
                  onClick={() => openQuickRegistration(consult.patientId)}
                >
                  환자정보 등록
                </button>
              </div>
            )}

          {guidePractice && page !== "guide" && (
            <div className="guide-return">
              <span>사용법 따라 하기 · {guidePractice}</span>
              <div>
                <button
                  onClick={() => requestNavigation(() => setPage("guide"))}
                >
                  사용법으로 돌아가기
                </button>
                <button onClick={() => setGuidePractice("")}>안내 닫기</button>
              </div>
            </div>
          )}
          {page === "guide" && (
            <UserGuide
              user={user}
              state={state}
              learning={guideLearning}
              onOpen={(target, title) =>
                requestNavigation(() => {
                  setGuidePractice(title);
                  setPage(target);
                  setPatientId("");
                  setConsultId("");
                })
              }
            />
          )}
          {page === "patients" &&
            (patient ? (
              <PatientDetail
                key={patient.id}
                initialPaymentId={
                  paymentTarget?.patientId === patient.id
                    ? paymentTarget.consultationId
                    : undefined
                }
                patient={patient}
                state={state}
                user={user}
                back={() => setPatientId("")}
                start={(kind, source, category) =>
                  newConsult(patient, kind, source, category)
                }
                send={(...args: Parameters<typeof send>) =>
                  work(() => send(...args))
                }
                open={(c) => {
                  setConsultId(c.id);
                  setPage("consult");
                  setTab("consult");
                }}
              />
            ) : (
              <Patients
                state={state}
                user={user}
                select={(id) =>
                  work(async () => {
                    if (navigator.onLine) await refresh(false, id);
                    setPaymentTarget(undefined);
                    setPatientId(id);
                  })
                }
                create={() => setModal("patient")}
                send={(...args: Parameters<typeof send>) =>
                  work(() => send(...args))
                }
              />
            ))}
          {page === "consultations" && (
            <>
              <Title
                title="상담이력"
                description="함께 이어온 상담을 한눈에 확인하세요."
              />
              <div className="history-search-panel">
                <label className="field history-search-query">
                  환자 검색
                  <input
                    type="search"
                    placeholder="이름 · 연락처 · 생년월일 · 환자번호"
                    value={historySearch.query}
                    onChange={(e) =>
                      setHistorySearch({
                        ...historySearch,
                        query: e.target.value,
                      })
                    }
                  />
                </label>
                <button
                  onClick={() => {
                    setHistorySearch(emptyConsultationSearch);
                    setHistoryFilter("all");
                  }}
                >
                  검색·필터 초기화
                </button>
                <details className="history-extra-filters">
                  <summary>
                    상세 필터 · 상담자 / 분야 / 종류 / 기간{" "}
                    {Object.entries(historySearch).filter(
                      ([key, value]) => key !== "query" && value,
                    ).length > 0 &&
                      `(${Object.entries(historySearch).filter(([key, value]) => key !== "query" && value).length}개 적용)`}
                  </summary>
                  <div className="history-filter-fields">
                    <label className="field">
                      상담자
                      <select
                        aria-label="상담자"
                        value={historySearch.owner}
                        onChange={(e) =>
                          setHistorySearch({
                            ...historySearch,
                            owner: e.target.value,
                          })
                        }
                      >
                        <option value="">전체 상담자</option>
                        {Array.from(
                          new Set(state.consultations.map((c) => c.ownerId)),
                        ).map((id) => (
                          <option key={id} value={id}>
                            {state.users.find((u) => u.id === id)?.name ||
                              "이전 직원"}
                            {state.users.find((u) => u.id === id)?.active ===
                            false
                              ? " (비활성)"
                              : ""}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      상담 분야
                      <select
                        aria-label="상담 분야"
                        value={historySearch.category}
                        onChange={(e) =>
                          setHistorySearch({
                            ...historySearch,
                            category: e.target.value,
                          })
                        }
                      >
                        <option value="">전체 분야</option>
                        <option>미용</option>
                        <option>보험</option>
                      </select>
                    </label>
                    <label className="field">
                      상담 종류
                      <select
                        aria-label="상담 종류"
                        value={historySearch.kind}
                        onChange={(e) =>
                          setHistorySearch({
                            ...historySearch,
                            kind: e.target.value,
                          })
                        }
                      >
                        <option value="">전체 종류</option>
                        <option value="initial">첫 상담</option>
                        <option value="interim">중간상담</option>
                        <option value="renewal">연장상담</option>
                      </select>
                    </label>
                    <label className="field">
                      상담 시작일
                      <input
                        type="date"
                        value={historySearch.from}
                        max={historySearch.to || undefined}
                        onChange={(e) =>
                          setHistorySearch({
                            ...historySearch,
                            from: e.target.value,
                          })
                        }
                      />
                    </label>
                    <label className="field">
                      상담 종료일
                      <input
                        type="date"
                        value={historySearch.to}
                        min={historySearch.from || undefined}
                        onChange={(e) =>
                          setHistorySearch({
                            ...historySearch,
                            to: e.target.value,
                          })
                        }
                      />
                    </label>
                  </div>
                </details>
                {historySearch.from &&
                  historySearch.to &&
                  historySearch.from > historySearch.to && (
                    <p className="error" role="alert">
                      시작일을 종료일 이전으로 선택하세요.
                    </p>
                  )}
              </div>
              <div className="history-filters">
                {(
                  [
                    ["all", "전체"],
                    ["pending", "바로상담환자"],
                    ["held", "보류"],
                    ["success", "성공"],
                    ["failed", "실패"],
                    ["cancelled", "상담취소"],
                    ["today", "오늘 예약"],
                    ...(allowed(user, "money.read")
                      ? [["unpaid", "미수납"]]
                      : []),
                  ] as [HistoryFilter, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    className={historyFilter === key ? "active" : ""}
                    onClick={() => {
                      setHistoryFilter(key);
                      setHistorySelection([]);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {manageableHistory.length > 0 && (
                <div className="history-selection-bar">
                  <button
                    disabled={historyDeleting}
                    onClick={() => {
                      setHistorySelecting(!historySelecting);
                      setHistorySelection([]);
                    }}
                  >
                    {historySelecting ? "선택 취소" : "상담이력 선택"}
                  </button>
                  {historySelecting && (
                    <>
                      <button
                        disabled={historyDeleting || !manageableHistory.length}
                        onClick={() =>
                          setHistorySelection(
                            selectedHistory.length ===
                              Math.min(100, manageableHistory.length)
                              ? []
                              : manageableHistory
                                  .slice(0, 100)
                                  .map((c) => c.id),
                          )
                        }
                      >
                        {selectedHistory.length ===
                          Math.min(100, manageableHistory.length) &&
                        selectedHistory.length
                          ? "전체 선택 해제"
                          : "전체 선택"}
                      </button>
                      <span>
                        {selectedHistory.length}건 선택
                        {manageableHistory.length > 100
                          ? " · 검색 결과 중 최대 100건"
                          : ""}
                      </span>
                      <button
                        className="danger"
                        disabled={historyDeleting || !selectedHistory.length}
                        onClick={deleteHistory}
                      >
                        {historyDeleting
                          ? "삭제 중…"
                          : `선택한 상담 ${selectedHistory.length}건 삭제`}
                      </button>
                    </>
                  )}
                </div>
              )}
              <div className="patient-pagination" aria-label="상담이력 페이지">
                <span role="status">
                  검색 결과 {historyConsultations.length}건 ·{" "}
                  {historyPageIndex + 1}/
                  {Math.max(1, Math.ceil(historyConsultations.length / 30))}
                  페이지
                </span>
                <button
                  disabled={!historyPageIndex}
                  onClick={() => setHistoryPage(historyPageIndex - 1)}
                >
                  이전
                </button>
                <button
                  disabled={
                    (historyPageIndex + 1) * 30 >= historyConsultations.length
                  }
                  onClick={() => setHistoryPage(historyPageIndex + 1)}
                >
                  다음
                </button>
              </div>
              <div className="card">
                {historyConsultations.length ? (
                  historyRows.map((c) => (
                    <div
                      role="link"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.target === e.currentTarget && e.key === "Enter")
                          e.currentTarget.click();
                      }}
                      className="list-row history-row"
                      key={c.id}
                      onClick={() => {
                        setConsultId(c.id);
                        setPatientId(c.patientId);
                        setPage("consult");
                        setTab("consult");
                      }}
                    >
                      {canManageConsultation(user, c) && historySelecting && (
                        <label
                          className="history-select"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            aria-label={`${c.patient.name} ${consultationDay(c.createdAt)} 상담 선택`}
                            checked={selectedHistory.some((x) => x.id === c.id)}
                            disabled={
                              historyDeleting ||
                              (!historySelection.includes(c.id) &&
                                selectedHistory.length >= 100)
                            }
                            onChange={(e) =>
                              setHistorySelection((ids) =>
                                e.target.checked
                                  ? [...ids, c.id]
                                  : ids.filter((id) => id !== c.id),
                              )
                            }
                          />
                        </label>
                      )}
                      <span>
                        <b>{c.patient.name}</b>
                        {pendingPatientIds.has(c.patientId) && (
                          <span className="quick-patient-badge">
                            바로상담환자 · 등록 대기
                          </span>
                        )}
                        <small>
                          {consultationDay(c.createdAt)} · {c.category}
                        </small>
                      </span>
                      <ConsultationOwner
                        state={state}
                        consult={c}
                        user={user}
                        send={send}
                      />
                      <span className={"badge " + c.status}>{status(c)}</span>
                      <ConsultationPayment
                        state={state}
                        consult={c}
                        user={user}
                        onPay={() => openPayment(c)}
                      />
                      <ChevronRight />
                    </div>
                  ))
                ) : (
                  <Empty>검색·필터 조건에 해당하는 상담이 없습니다.</Empty>
                )}
              </div>
            </>
          )}
          <div hidden={page !== "calendar"}>
            <WorkCalendar
              state={state}
              user={user}
              send={send}
              active={page === "calendar"}
              open={(c) =>
                requestNavigation(() => {
                  setCalendarOrigin(true);
                  setConsultId(c.id);
                  setPatientId(c.patientId);
                  setTab("consult");
                  setPage("consult");
                })
              }
            />
          </div>
          {page === "consult" && consult && (
            <ConsultationView
              key={consult.id + "-" + consult.rev}
              consult={consult}
              cancelQuick={() => cancelQuick(consult)}
              state={state}
              user={user}
              tab={tab}
              setTab={setTab}
              send={send}
              work={work}
              back={() => {
                if (calendarOrigin) {
                  setPage("calendar");
                  setConsultId("");
                  setPatientId("");
                  return;
                }
                setPage(
                  pendingPatientIds.has(consult.patientId)
                    ? "quick"
                    : "patients",
                );
                setPatientId(
                  pendingPatientIds.has(consult.patientId)
                    ? ""
                    : consult.patientId,
                );
                setConsultId("");
              }}
              guestPhotos={guestPhotos}
              clearGuest={(ids) => {
                guestPhotos
                  .filter((p) => ids.includes(p.id))
                  .forEach((p) => URL.revokeObjectURL(p.url));
                setGuestPhotos((current) =>
                  current.filter((p) => !ids.includes(p.id)),
                );
              }}
            />
          )}
          {page === "discovery" && (
            <DiscoveryDesk
              state={state}
              user={user}
              send={send}
              publicUrl={health.publicUrl || location.origin + "/discover"}
              work={work}
              openConsult={async (patientId, consultationId) => {
                await refresh();
                setPatientId(patientId);
                setConsultId(consultationId);
                setPage("consult");
                setTab("consult");
              }}
            />
          )}
          {page === "catalog" && (
            <CatalogView
              state={state}
              user={user}
              send={send}
              work={work}
              initialCatalog={catalogImport}
              onImportConsumed={() => setCatalogImport(undefined)}
            />
          )}
          {page === "stats" &&
            (allowed(user, "stats.read") ? (
              <Statistics state={state} work={work} user={user} send={send} />
            ) : (
              <Empty>통계 열람 권한이 필요합니다.</Empty>
            ))}
          {page === "settings" && (
            <SettingsView
              initialTab={
                trainingMode && tab === "device" ? "device" : undefined
              }
              state={state}
              user={user}
              send={send}
              work={work}
              refresh={refresh}
              health={health}
              onPasswordChange={() => setModal("password-change")}
              onLogout={() => requestNavigation(logout)}
              onCatalogImport={(catalog) => {
                setCatalogImport(catalog);
                setPage("catalog");
              }}
              deviceStorage={
                <div className="card">
                  <h3>연결 상태 · 복구 자료</h3>
                  <p className="sync" role="status">
                    <Cloud size={16} />
                    {syncLabel}
                  </p>
                  <div className="button-row">
                    <button onClick={() => setModal("recovery")}>
                      복구 자료
                    </button>
                    {pending.length > 0 && (
                      <button onClick={sync}>
                        전송 재시도 ({pending.length}건)
                      </button>
                    )}
                  </div>
                  <h3>이 기기의 오프라인 보관</h3>
                  <p>
                    {vaultEnabled()
                      ? "암호화 기기 보관이 활성화되어 있습니다."
                      : "로그인 유지와 별도로, 기기 보관 암호로 초안·미전송 자료를 열 수 있습니다."}
                  </p>
                  {!vaultEnabled() && (
                    <button
                      onClick={() =>
                        work(async () => {
                          const pass =
                            window.prompt("기기 보관 암호 (12자 이상)");
                          if (!pass) return;
                          await unlockVault(user.id, pass);
                          setPending(
                            (await vaultRead<Command[]>("pending")) || [],
                          );
                          setNotice(
                            "기기 보관을 열었습니다. 미전송 자료가 있으면 재시도하세요.",
                          );
                        })
                      }
                    >
                      기기 보관 잠금 해제·설정
                    </button>
                  )}
                </div>
              }
            />
          )}
        </div>
      </main>
      {busy && <div className="busy-bar" />}
      {modal === "password-change" && (
        <Modal title="내 계정" close={() => setModal("")}>
          <FirstPasswordChange
            embedded
            user={user}
            logout={() => setModal("")}
            complete={async (result) => {
              setToken(result.token);
              await rememberLogin(result.token);
              setUser(result.user);
              setModal("");
              await refresh();
              setNotice(
                "비밀번호를 변경했습니다. 다른 기기에서는 새 비밀번호로 로그인하세요.",
              );
            }}
          />
        </Modal>
      )}
      {modal === "recovery" && (
        <Modal title="미전송·충돌 자료 보관함" close={() => setModal("")}>
          <RecoveryView pending={pending} state={state} />
        </Modal>
      )}
      {modal === "quick-register" && quickPatient && (
        <Modal title="바로상담 환자정보 등록" close={() => setModal("")}>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <p>
            <b>{quickPatient.name}</b>의 상담 사진·메모·견적을 그대로
            연결합니다.
          </p>
          <div className="history-filters">
            <button
              className={quickRegistrationMode === "new" ? "active" : ""}
              onClick={() => setQuickRegistrationMode("new")}
            >
              신규 환자로 등록
            </button>
            <button
              className={quickRegistrationMode === "existing" ? "active" : ""}
              onClick={() => setQuickRegistrationMode("existing")}
            >
              기존 환자에 연결
            </button>
          </div>
          {quickRegistrationMode === "existing" ? (
            <QuickPatientLink
              link={(p) => registerQuick({ targetId: p.id, targetRev: p.rev })}
            />
          ) : (
            <PatientForm
              state={state}
              patient={{ ...quickPatient, name: "" }}
              save={(data) => registerQuick(data)}
            />
          )}
        </Modal>
      )}
      {modal === "patient" && (
        <Modal title="새 환자 등록" close={() => setModal("")}>
          <PatientForm
            state={state}
            openExisting={(id) => {
              void work(async () => {
                await refresh(false, id);
                setModal("");
                setPatientId(id);
              });
            }}
            save={(data, intakeId) =>
              work(async () => {
                const id = intakeId || crypto.randomUUID();
                await send("patient.create", data, id);
                setModal("");
                setPatientId(id);
              })
            }
          />
        </Modal>
      )}
      {modal === "opinions" && (
        <Modal
          title="의견 요청·답변"
          close={() => {
            if (
              window.dispatchEvent(
                new Event("codimate:before-opinion-photo-leave", {
                  cancelable: true,
                }),
              )
            )
              setModal("");
          }}
        >
          <OpinionInbox
            focusId={opinionFocus}
            state={state}
            user={user}
            send={send}
            onOpen={(c) => {
              requestNavigation(() => {
                setModal("");
                setPatientId(c.patientId);
                setConsultId(c.id);
                setPage("consult");
                setTab("consult");
              });
            }}
          />
        </Modal>
      )}
    </div>
  );
}
function Title({
  title,
  description,
  action,
  badge,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <div className="page-title">
      <div>
        <p className="eyebrow">CODIMATE WORKSPACE</p>
        <h1>
          {title}
          {badge}
        </h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
function Patients({
  state,
  user,
  select,
  create,
  send,
}: {
  state: State;
  user: User;
  select: (id: string) => void;
  create: () => void;
  send: (
    type: string,
    payload: Record<string, unknown>,
    id?: string,
    rev?: number,
  ) => Promise<unknown>;
}) {
  const [search, setSearch] = useState(""),
    [grade, setGrade] = useState(""),
    [addressStatus, setAddressStatus] = useState(""),
    [sort, setSort] = useState("recent"),
    [unpaid, setUnpaid] = useState(false),
    [owner, setOwner] = useState(""),
    [consultStatus, setConsultStatus] = useState(""),
    [since, setSince] = useState("");
  const [deletingPatients, setDeletingPatients] = useState<Patient[] | null>(
    null,
  );
  const [selectedPatients, setSelectedPatients] = useState<Patient[]>([]);
  const [patientSelecting, setPatientSelecting] = useState(false);
  const [deletionRefresh, setDeletionRefresh] = useState(0);
  const [editing, setEditing] = useState<Patient | null>(null);
  const [duplicateId, setDuplicateId] = useState("");
  const [mergePair, setMergePair] = useState<{
    from: string;
    to: string;
  } | null>(null);
  const [archived, setArchived] = useState(false),
    [duplicateOnly, setDuplicateOnly] = useState(false);
  const [duplicatePool, setDuplicatePool] = useState<Patient[]>([]);
  const comparePatients = [
    ...new Map(
      [...state.patients, ...duplicatePool].map((p) => [p.id, p]),
    ).values(),
  ];
  const candidates = (p: Patient) =>
    duplicates({ ...state, patients: comparePatients }, p).filter(
      (x) => x.id !== p.id,
    );
  const duplicatePatient = comparePatients.find((p) => p.id === duplicateId);
  const archive = async (p: Patient) => {
    if (!p.archived) {
      setDeletingPatients([p]);
      return;
    }
    if (window.confirm(`${p.name} 환자를 목록에 복원할까요?`))
      await send("patient.archive", { archived: false }, p.id, p.rev);
  };
  const [listPage, setListPage] = useState(0),
    [remoteList, setRemoteList] = useState<ReturnType<
      typeof searchPatients
    > | null>(null),
    [listLoading, setListLoading] = useState(false),
    [listError, setListError] = useState("");
  useEffect(
    () => setListPage(0),
    [
      search,
      grade,
      addressStatus,
      sort,
      unpaid,
      owner,
      consultStatus,
      since,
      archived,
      duplicateOnly,
    ],
  );
  useEffect(() => {
    const controller = new AbortController();
    setListLoading(true);
    setListError("");
    setRemoteList(null);
    const timer = setTimeout(
      () =>
        api(
          "/patients/search?" +
            new URLSearchParams({
              search,
              grade,
              addressStatus,
              sort,
              unpaid: String(unpaid),
              owner,
              consultStatus,
              since,
              archived: String(archived),
              duplicateOnly: String(duplicateOnly),
              page: String(listPage),
            }),
          { signal: controller.signal },
        )
          .then(setRemoteList)
          .catch((e) => {
            if (e.name !== "AbortError")
              setListError(
                e.message ||
                  "서버 목록을 불러오지 못해 기기에 있는 자료를 표시합니다.",
              );
          })
          .finally(() => {
            if (!controller.signal.aborted) setListLoading(false);
          }),
      200,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    search,
    grade,
    addressStatus,
    sort,
    unpaid,
    owner,
    consultStatus,
    since,
    archived,
    duplicateOnly,
    listPage,
    state.patients,
    state.consultations,
    state.ledger,
  ]);
  const localIndex = useMemo(
    () => patientIndex(state),
    [state.patients, state.consultations, state.ledger, state.policies],
  );
  const listResult =
    remoteList ||
    searchPatients(
      localIndex,
      {
        search,
        grade,
        addressStatus,
        sort,
        unpaid,
        owner,
        consultStatus,
        since,
        archived,
        duplicateOnly,
        page: listPage,
      },
      allowed(user, "money.read"),
    );
  const ps = listResult.rows;
  useEffect(
    () => setSelectedPatients([]),
    [
      search,
      grade,
      addressStatus,
      sort,
      unpaid,
      owner,
      consultStatus,
      since,
      archived,
      duplicateOnly,
      listPage,
    ],
  );
  return (
    <>
      <Title
        title="환자목록"
        description="환자의 이야기와 상담 기록을 한곳에서 이어가세요."
        action={
          <button className="primary" onClick={create}>
            <Plus size={20} />새 환자 등록
          </button>
        }
      />
      {isAdministrator(user) && (
        <PatientDeletionProgress refresh={deletionRefresh} />
      )}
      {canUseExecutiveFeatures(user) && (
        <div className="history-selection-bar">
          <button
            onClick={() => {
              setPatientSelecting(!patientSelecting);
              setSelectedPatients([]);
            }}
          >
            {patientSelecting ? "환자 선택 취소" : "환자 선택"}
          </button>
          {patientSelecting && (
            <>
              <button
                disabled={listLoading || !ps.length}
                onClick={() =>
                  setSelectedPatients(
                    selectedPatients.length === ps.length
                      ? []
                      : ps.map((x) => x.p),
                  )
                }
              >
                {selectedPatients.length === ps.length && ps.length
                  ? "선택 해제"
                  : "현재 페이지 전체 선택"}
              </button>
              <span>{selectedPatients.length}명 선택 · 최대 30명</span>
              <button
                className="danger"
                disabled={!selectedPatients.length || listLoading}
                onClick={() => setDeletingPatients(selectedPatients)}
              >
                선택 환자 삭제
              </button>
            </>
          )}
        </div>
      )}
      <div className="summary-grid">
        <Summary
          label="전체 환자"
          value={`${listResult.allActiveTotal ?? state.patients.filter((p) => !p.mergedInto && !p.archived).length}명`}
          detail="함께하고 있는 환자"
        />
        <Summary
          label="보류 상담"
          value={`${state.consultations.filter((c) => c.status === "H").length}건`}
          detail="이어서 상담할 기록"
        />
        <Summary
          label="기여매출"
          value={
            allowed(user, "money.read")
              ? money(listResult.totalRevenue ?? 0)
              : "권한 필요"
          }
          detail="이관 총수납액 + 실수납 − 실제 환불"
        />
      </div>
      <div className="card">
        <div className="table-toolbar">
          <label className="check">
            <input
              type="checkbox"
              checked={duplicateOnly}
              onChange={(e) => setDuplicateOnly(e.target.checked)}
            />
            중복 의심만
          </label>
          {canUseExecutiveFeatures(user) && (
            <label className="check">
              <input
                type="checkbox"
                checked={archived}
                onChange={(e) => setArchived(e.target.checked)}
              />
              삭제된 환자
            </label>
          )}
          <div className="search">
            <Search size={19} />
            <input
              aria-label="환자 검색"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="이름, 전화번호, 생년월일로 검색"
            />
          </div>
          <select
            aria-label="등급 필터"
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
          >
            <option value="">모든 등급</option>
            {state.policies[0]?.grades.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
          <select
            aria-label="주소 확인 필터"
            value={addressStatus}
            onChange={(e) => setAddressStatus(e.target.value)}
          >
            <option value="">모든 주소</option>
            <option value="ready">동·읍·면 확인됨</option>
            <option value="unresolved">동·읍·면 확인 필요</option>
            <option value="missing">주소 미입력</option>
          </select>
          <select
            aria-label="정렬"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="recent">최근 상담순</option>
            <option value="name">이름순</option>
            <option value="revenue">기여매출순</option>
          </select>
          <select
            aria-label="담당 직원 필터"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
          >
            <option value="">모든 직원</option>
            {state.users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
          <select
            aria-label="상담 상태 필터"
            value={consultStatus}
            onChange={(e) => setConsultStatus(e.target.value)}
          >
            <option value="">모든 상태</option>
            <option value="H">보류</option>
            <option value="P">성공</option>
            <option value="F">실패</option>
          </select>
          <input
            aria-label="상담 시작일 필터"
            title="이 날짜 이후 상담한 환자"
            type="date"
            value={since}
            onChange={(e) => setSince(e.target.value)}
          />
          <label className="check">
            <input
              type="checkbox"
              checked={unpaid}
              onChange={(e) => setUnpaid(e.target.checked)}
            />
            미납
          </label>
        </div>
        <div className="patient-pagination" aria-label="환자 목록 페이지">
          <span role="status">
            {listLoading
              ? "목록 확인 중…"
              : `검색 ${listResult.total}명 · ${listResult.page + 1}/${Math.max(1, Math.ceil(listResult.total / 30))}페이지`}
          </span>
          <button
            disabled={listResult.page === 0 || listLoading}
            onClick={() => setListPage(listResult.page - 1)}
          >
            이전
          </button>
          <button
            disabled={
              (listResult.page + 1) * 30 >= listResult.total || listLoading
            }
            onClick={() => setListPage(listResult.page + 1)}
          >
            다음
          </button>
        </div>
        {listError && (
          <p className="small" role="status">
            {listError}
          </p>
        )}
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {patientSelecting && canUseExecutiveFeatures(user) && (
                  <th>선택</th>
                )}
                <th>환자</th>
                <th>연락처</th>
                <th>등록일</th>
                <th>최근 상담</th>
                <th>계약금액</th>
                <th>기여매출</th>
                <th>미수금</th>
                <th>등급</th>
                <th>관리</th>
              </tr>
            </thead>
            <tbody>
              {ps.map(({ p, m, g, cs, duplicates: duplicateCount }) => (
                <tr
                  key={p.id}
                  onClick={() => select(p.id)}
                  tabIndex={0}
                  onKeyDown={(e) =>
                    e.target === e.currentTarget &&
                    e.key === "Enter" &&
                    select(p.id)
                  }
                >
                  {patientSelecting && canUseExecutiveFeatures(user) && (
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={`${p.name} 환자 선택`}
                        checked={selectedPatients.some((x) => x.id === p.id)}
                        onChange={(e) =>
                          setSelectedPatients((rows) =>
                            e.target.checked
                              ? [...rows, p]
                              : rows.filter((x) => x.id !== p.id),
                          )
                        }
                      />
                    </td>
                  )}
                  <td>
                    <div className="person">
                      <span className="patient-avatar">{p.name[0]}</span>
                      <span>
                        <b>{p.name}</b>
                        {g.id !== "none" && (
                          <span
                            className={
                              "patient-grade-badge compact " +
                              (g.name.toUpperCase() === "VIP" ? "vip" : "")
                            }
                            style={
                              {
                                "--grade-color": g.color,
                              } as React.CSSProperties
                            }
                          >
                            {g.name.toUpperCase() === "VIP" && "★ "}
                            {g.name}
                          </span>
                        )}
                        <small>환자번호 {p.number || p.id}</small>
                        {!!duplicateCount && (
                          <button
                            className="duplicate-link"
                            onClick={async (e) => {
                              e.stopPropagation();
                              try {
                                const result = await api(
                                  "/patients/matches?id=" +
                                    encodeURIComponent(p.id),
                                );
                                setDuplicatePool([p, ...result.patients]);
                              } catch {
                                setDuplicatePool([p]);
                              }
                              setDuplicateId(p.id);
                              setMergePair(null);
                            }}
                          >
                            중복 의심 {duplicateCount}명 · 비교
                          </button>
                        )}
                        {(["미용", "보험"] as const).map(
                          (category) =>
                            cs.some(
                              (c) =>
                                c.category === category && packageActive(c),
                            ) && (
                              <span className="badge P" key={category}>
                                {category} 진행 중
                              </span>
                            ),
                        )}
                        <small>
                          {p.dob ? `${age(p.dob)}세` : "생년월일 미입력"} ·{" "}
                          {p.sex === "M"
                            ? "남성"
                            : p.sex === "F"
                              ? "여성"
                              : "미상"}{" "}
                          · 상담 {cs.length}건
                        </small>
                      </span>
                    </div>
                  </td>
                  <td>{p.phone}</td>
                  <td>{patientRegisteredAt(p).slice(0, 10)}</td>
                  <td>{patientLastConsultedAt(p, cs).slice(0, 10) || "—"}</td>
                  <td>
                    {allowed(user, "money.read") ? money(m.contract) : "—"}
                  </td>
                  <td className="emphasis">
                    {allowed(user, "money.read") ? money(m.revenue) : "—"}
                  </td>
                  <td>
                    {allowed(user, "money.read") ? money(m.outstanding) : "—"}
                  </td>
                  <td>
                    <span
                      className={
                        "patient-grade-badge " +
                        (g.name.toUpperCase() === "VIP"
                          ? "vip"
                          : g.id === "none"
                            ? "ungraded"
                            : "")
                      }
                      style={
                        { "--grade-color": g.color } as React.CSSProperties
                      }
                    >
                      {g.name.toUpperCase() === "VIP" && "★ "}
                      {g.name}
                    </span>
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <div className="button-row patient-actions">
                      {allowed(user, "patient.edit") && !p.archived && (
                        <button
                          aria-label={`${p.name} 환자 수정`}
                          onClick={() => setEditing(p)}
                        >
                          수정
                        </button>
                      )}
                      {canUseExecutiveFeatures(user) && (
                        <button
                          aria-label={`${p.name} 환자 ${p.archived ? "복원" : "삭제"}`}
                          onClick={() => void archive(p)}
                        >
                          {p.archived ? "복원" : "삭제"}
                        </button>
                      )}
                      {p.archived && isAdministrator(user) && (
                        <button
                          className="danger"
                          aria-label={`${p.name} 환자 영구삭제`}
                          onClick={() => setDeletingPatients([p])}
                        >
                          영구삭제
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!ps.length && (
          <Empty>
            등록된 환자가 없습니다. 새 환자를 등록해 상담을 시작하세요.
          </Empty>
        )}
      </div>
      {deletingPatients && (
        <PatientDeletionDialog
          patients={deletingPatients}
          user={user}
          send={send}
          close={() => setDeletingPatients(null)}
          done={() => {
            setDeletingPatients(null);
            setSelectedPatients([]);
            setDeletionRefresh((x) => x + 1);
          }}
        />
      )}
      {editing && (
        <Modal title="환자정보 수정" close={() => setEditing(null)}>
          <PatientForm
            state={state}
            patient={editing}
            save={async (d) => {
              if (await send("patient.update", d, editing.id, editing.rev))
                setEditing(null);
            }}
          />
        </Modal>
      )}
      {duplicatePatient && (
        <Modal
          title="중복 의심 환자 비교·병합"
          close={() => {
            setDuplicateId("");
            setMergePair(null);
          }}
        >
          <p>
            이름과 전화번호가 모두 같습니다. 환자 정보를 비교한 뒤 같은 환자일
            때만 병합하세요.
          </p>
          <div className="duplicate-summary">
            <b>현재 환자: {duplicatePatient.name}</b>
            <p>
              {duplicatePatient.number || duplicatePatient.id} ·{" "}
              {duplicatePatient.dob} · {duplicatePatient.phone}
            </p>
          </div>
          {candidates(duplicatePatient).map((candidate) => (
            <div className="duplicate-summary" key={candidate.id}>
              <b>{candidate.name}</b>
              <p>
                {candidate.number || candidate.id} · {candidate.dob} ·{" "}
                {candidate.phone}
              </p>
              <p>
                {candidate.address} · 상담{" "}
                {
                  state.consultations.filter(
                    (c) => c.patientId === candidate.id,
                  ).length
                }
                건
              </p>
              <div className="button-row">
                <button
                  onClick={() => {
                    setDuplicateId("");
                    select(candidate.id);
                  }}
                >
                  이 환자 기록 열기
                </button>
                {canUseExecutiveFeatures(user) && (
                  <>
                    <button
                      onClick={() =>
                        setMergePair({
                          from: duplicatePatient.id,
                          to: candidate.id,
                        })
                      }
                    >
                      이 환자를 남기고 병합
                    </button>
                    <button
                      onClick={() =>
                        setMergePair({
                          from: candidate.id,
                          to: duplicatePatient.id,
                        })
                      }
                    >
                      현재 환자를 남기고 병합
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
          {!candidates(duplicatePatient).length && (
            <p>현재 중복 의심 환자가 없습니다.</p>
          )}
          {!canUseExecutiveFeatures(user) && (
            <p>병합은 관리자·임원이 할 수 있습니다.</p>
          )}
          {mergePair && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const from = comparePatients.find(
                    (p) => p.id === mergePair.from,
                  )!,
                  to = comparePatients.find((p) => p.id === mergePair.to)!;
                const reason = new FormData(e.currentTarget).get("reason");
                if (
                  !window.confirm(
                    `${from.name} (${from.number || from.id})의 기록을 ${to.name} (${to.number || to.id})에게 연결합니다. 진행할까요?`,
                  )
                )
                  return;
                if (
                  await send(
                    "patient.merge",
                    { targetId: to.id, targetRev: to.rev, reason },
                    from.id,
                    from.rev,
                  )
                ) {
                  setDuplicateId("");
                  setMergePair(null);
                  select(to.id);
                }
              }}
            >
              <p>
                <strong>
                  남길 환자번호:{" "}
                  {comparePatients.find((p) => p.id === mergePair.to)?.number ||
                    mergePair.to}
                </strong>
              </p>
              <p>
                상담·수납·사진 연결을 보존합니다. 실제 중복 수납은 별도로
                정정하세요.
              </p>
              <Field label="병합 사유">
                <input name="reason" required />
              </Field>
              <button className="primary">병합 확정</button>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}
function Summary({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="summary">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}
function PatientForm({
  state,
  patient,
  save,
  openExisting,
}: {
  state: State;
  patient?: Patient;
  save: (data: Record<string, unknown>, intakeId?: string) => void;
  openExisting?: (id: string) => void;
}) {
  const [intakeId, setIntakeId] = useState<string>();
  const [referredBy, setReferredBy] = useState(
    patient?.referredByPatientId || "",
  );
  const [data, setData] = useState({
    name: patient?.name || "",
    sex: patient?.sex || "F",
    dob: formatBirthDate(patient?.dob || ""),
    phone: formatMobilePhone(patient?.phone || ""),
    address: patient?.address || "",
    acquisitionSource: patient?.acquisitionSource || "",
  });
  const remote = usePatientLookup(data.phone.replace(/\D/g, "") || data.name);
  const found = duplicates(
    {
      ...state,
      patients: [
        ...new Map(
          [...state.patients, ...remote].map((p) => [p.id, p]),
        ).values(),
      ],
    },
    data,
  ).filter((p) => p.id !== patient?.id);
  return (
    <>
      {!patient && (
        <IntakePatientImport
          onOpenExisting={openExisting}
          onSelect={(selection) => {
            setData({
              ...selection.fields,
              dob: formatBirthDate(selection.fields.dob || ""),
              phone: formatMobilePhone(selection.fields.phone || ""),
              acquisitionSource: selection.fields.acquisitionSource || "",
            });
            setIntakeId(selection.patientId);
          }}
        />
      )}
      {intakeId && (
        <p role="status">
          초진설문지 정보를 불러왔습니다. 내용을 확인하고 비어 있는 항목을
          보완한 뒤 저장하세요.
        </p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (
            found.length &&
            !window.confirm(
              "기존 환자 후보가 있습니다. 별도의 환자로 등록할까요?",
            )
          )
            return;
          save(
            {
              ...data,
              ...((!patient || patient.registrationPending) && referredBy
                ? { referredByPatientId: referredBy }
                : {}),
            },
            intakeId,
          );
        }}
      >
        <div className="form-grid">
          {[
            ["name", "이름"],
            ["dob", "생년월일"],
            ["phone", "전화번호"],
            ["address", "주소 (동까지)"],
          ].map(([k, label]) =>
            k === "dob" ? (
              <BirthDateInput
                key={k}
                value={data.dob}
                onChange={(dob) => setData({ ...data, dob })}
              />
            ) : (
              <Field key={k} label={label}>
                {k === "address" ? (
                  <AddressSearch
                    value={data.address}
                    onChange={(address) => setData({ ...data, address })}
                  />
                ) : (
                  <input
                    type={k === "phone" ? "tel" : "text"}
                    inputMode={k === "phone" ? "numeric" : undefined}
                    autoComplete={k === "phone" ? "tel" : undefined}
                    maxLength={k === "phone" ? 13 : undefined}
                    value={data[k as keyof typeof data]}
                    required
                    onChange={(e) =>
                      setData({
                        ...data,
                        [k]:
                          k === "phone"
                            ? formatMobilePhone(e.target.value)
                            : e.target.value,
                      })
                    }
                  />
                )}
              </Field>
            ),
          )}
          <Field label="유입경로 (선택)">
            <select
              value={data.acquisitionSource}
              onChange={(e) =>
                setData({ ...data, acquisitionSource: e.target.value })
              }
            >
              <option value="">미입력</option>
              {data.acquisitionSource &&
                ![
                  "검색",
                  "홈페이지",
                  "SNS",
                  "지인 소개",
                  "병원 인근",
                  "기존 환자",
                  "광고",
                  "기타",
                ].includes(data.acquisitionSource) && (
                  <option>{data.acquisitionSource}</option>
                )}
              {[
                "검색",
                "홈페이지",
                "SNS",
                "지인 소개",
                "병원 인근",
                "기존 환자",
                "광고",
                "기타",
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </Field>
          <Field label="성별">
            <select
              aria-label="성별"
              value={data.sex}
              onChange={(e) =>
                setData({ ...data, sex: e.target.value as Patient["sex"] })
              }
            >
              <option value="F">여성</option>
              <option value="M">남성</option>
              <option value="U">미상</option>
            </select>
          </Field>
        </div>
        {(!patient ||
          patient.registrationPending ||
          patient.referredByPatientId) && (
          <ReferralPicker
            state={state}
            value={referredBy}
            disabled={!!patient && !patient.registrationPending}
            onChange={(id) => {
              setReferredBy(id);
              if (id)
                setData((d) => ({ ...d, acquisitionSource: "친구 소개" }));
            }}
          />
        )}
        {found.length > 0 && (
          <div className="warning-panel">
            기존 환자 후보:{" "}
            {found.map((p) => `${p.name} (${p.dob}, ${p.phone})`).join(", ")}
            <p>동명이인·가족 연락처는 자동 병합하지 않습니다.</p>
          </div>
        )}
        <button className="primary">저장</button>
      </form>
    </>
  );
}
function PatientDetail({
  patient: p,
  state: s,
  user,
  back,
  start,
  send,
  open,
  initialPaymentId,
}: {
  patient: Patient;
  state: State;
  user: User;
  back: () => void;
  start: (
    kind?: Consultation["kind"],
    source?: string,
    category?: "미용" | "보험",
  ) => Promise<unknown>;
  send: (...args: any[]) => any;
  open: (c: Consultation) => void;
  initialPaymentId?: string;
}) {
  const [tab, setTab] = useState("history"),
    [edit, setEdit] = useState(false),
    [starting, setStarting] = useState<Consultation["kind"] | null>(null),
    [startCategory, setStartCategory] = useState<"미용" | "보험">("미용"),
    [sourceId, setSourceId] = useState("");
  const [paymentId, setPaymentId] = useState(initialPaymentId);
  useEffect(() => {
    if (initialPaymentId) {
      setTab("money");
      setPaymentId(initialPaymentId);
    }
  }, [initialPaymentId]);
  const m = metrics(s, p.id),
    g = gradeFor(s, p),
    cs = s.consultations.filter((c) => c.patientId === p.id);
  const visibleHistory = cs.filter((c) => !c.historyDeletedAt);
  const sources = visibleHistory.filter(
    (x) =>
      x.category === startCategory &&
      !x.cancelled &&
      x.kind !== "interim" &&
      (starting !== "renewal" || x.status === "P"),
  );
  const source = sources.find((x) => x.id === sourceId);
  let renewalPreview: ReturnType<typeof renewalQuote> | undefined;
  let renewalError = "";
  if (starting === "renewal" && source) {
    try {
      renewalPreview = renewalQuote(source, latestCatalogs(s), "preview");
    } catch (e) {
      renewalError = (e as Error).message;
    }
  }
  return (
    <>
      <button className="back" onClick={back}>
        <ArrowLeft size={18} />
        환자목록
      </button>
      <Title
        title={`${p.name} 님`}
        description={`${sexLabel(p.sex)} · ${p.dob ? `${age(p.dob)}세` : "생년월일 미입력"} · ${p.dob} · ${p.phone}`}
        action={
          <div className="button-row">
            <button
              className="primary"
              onClick={() => {
                setStarting("initial");
                setSourceId("");
              }}
            >
              <Plus size={18} />새 상담 시작
            </button>
            <button
              onClick={() => {
                setStarting("interim");
                setSourceId("");
              }}
            >
              중간상담
            </button>
            <button
              onClick={() => {
                setStarting("renewal");
                setSourceId("");
              }}
            >
              연장상담
            </button>
          </div>
        }
      />
      {starting && (
        <Modal
          title={
            starting === "interim"
              ? "중간상담 시작"
              : starting === "renewal"
                ? "연장상담 시작"
                : "새 상담 시작"
          }
          close={() => setStarting(null)}
        >
          <Field label="상담 구분">
            <select
              value={startCategory}
              onChange={(e) => {
                setStartCategory(e.target.value as "미용" | "보험");
                setSourceId("");
              }}
            >
              <option>미용</option>
              <option>보험</option>
            </select>
          </Field>
          {starting !== "initial" && (
            <>
              <Field label="이어갈 이전 상담">
                <select
                  value={sourceId}
                  onChange={(e) => setSourceId(e.target.value)}
                >
                  <option value="">이전 상담 선택</option>
                  {sources
                    .slice()
                    .reverse()
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.createdAt.slice(0, 10)} ·{" "}
                        {x.quote.lines
                          .map((l) => l.name + " " + l.label)
                          .join(", ") || "사진 상담"}{" "}
                        · {consultationKind(x)} · {status(x)}
                        {x.status === "P"
                          ? ` · ${packageActive(x) ? "진행 중" : "완료"}`
                          : ""}
                      </option>
                    ))}
                </select>
              </Field>
              {!sources.length && (
                <p className="small">
                  이 구분에 선택할 수 있는 이전 시술 상담이 없습니다.
                </p>
              )}
              {source && (
                <div
                  className="followup-preview"
                  aria-label="이전 상담 미리보기"
                >
                  <strong>
                    {source.createdAt.slice(0, 10)} · {consultationKind(source)}
                  </strong>
                  <p>
                    사진 {source.photos.length}장 · {source.photoColumns || 2}열
                    배치
                  </p>
                  <p>
                    기준 상담: {status(source)}
                    {source.status === "P"
                      ? ` · 패키지 ${packageActive(source) ? "진행 중" : "완료"}`
                      : ""}
                  </p>
                  {renewalPreview && (
                    <p>
                      이전 견적 {money(source.quote.total)} → 연장 견적{" "}
                      {money(renewalPreview.total)} · 할인 초기화
                    </p>
                  )}
                </div>
              )}
              {renewalPreview?.lines.some((l) => l.renewalNotice) && (
                <p className="warning-panel">
                  일부 상품은 이전 상담의 단가·부가세로 불러옵니다. 시작 후
                  장바구니에서 확인·변경할 수 있습니다.
                </p>
              )}
              {renewalError && (
                <p className="error" role="alert">
                  {renewalError}
                </p>
              )}
              <p className="small">
                이전 사진과 주석을 불러온 뒤 비교할 사진을 선택합니다.
                {starting === "renewal"
                  ? " 현재 판매 상품은 최신 단가, 찾을 수 없는 상품은 이전 상담 단가로 불러옵니다. 이전 할인은 자동 적용하지 않습니다."
                  : ""}
              </p>
            </>
          )}
          <button
            className="primary"
            disabled={starting !== "initial" && (!source || !!renewalError)}
            onClick={async () => {
              if (await start(starting, sourceId || undefined, startCategory))
                setStarting(null);
            }}
          >
            상담 시작
          </button>
        </Modal>
      )}
      <div className="card package-summary">
        <h3>패키지 진행 상태</h3>
        {cs.filter(
          (x) => x.status === "P" && !x.cancelled && x.kind !== "interim",
        ).length === 0 ? (
          <p className="small">성공 확정하면 진행 중으로 표시됩니다.</p>
        ) : (
          cs
            .filter(
              (x) => x.status === "P" && !x.cancelled && x.kind !== "interim",
            )
            .slice()
            .reverse()
            .map((x) => (
              <div className="list-row" key={x.id}>
                <span>
                  <b>
                    {x.category} ·{" "}
                    {x.quote.lines.map((l) => l.name).join(", ") || "시술 상담"}
                  </b>
                  <small>{x.createdAt.slice(0, 10)}</small>
                </span>
                <span className={"badge " + (packageActive(x) ? "P" : "")}>
                  {packageActive(x) ? "진행 중" : "완료"}
                </span>
                {allowed(user, "followup.edit") && (
                  <button
                    onClick={() =>
                      send(
                        "consultation.package",
                        { complete: packageActive(x) },
                        x.id,
                        x.rev,
                      )
                    }
                  >
                    {packageActive(x) ? "완료로 전환" : "진행 중으로 전환"}
                  </button>
                )}
              </div>
            ))
        )}
      </div>
      <div className="patient-banner">
        <span className="grade" style={{ color: g.color }}>
          {g.name} ·{" "}
          {vipAccount(s, p.id)
            ? "영구 VIP"
            : g.manual
              ? "관리자 지정"
              : "자동 산정"}
        </span>
        <span>
          {p.address || "주소 미입력"}
          <small>통계 지역: {regionLabel(p)}</small>
        </span>
        <small>환자번호 {p.number || p.id}</small>
        <small>
          등록일 {patientRegisteredAt(p).slice(0, 10)} · 최근 상담{" "}
          {patientLastConsultedAt(p, cs).slice(0, 10) || "—"}
        </small>
        {allowed(user, "patient.edit") && (
          <button onClick={() => setEdit(true)}>정보 수정</button>
        )}
      </div>
      {p.external && (
        <details className="card">
          <summary>베가스에서 가져온 참고정보</summary>
          <p className="small">
            {importedHistory(p)
              ? "총수납액은 기존 계약금액·기여매출에 포함됩니다. 최초일은 등록일, 최근일은 기존 최근 상담일에 반영합니다."
              : "기존 환자와 연결한 원본 참고정보입니다. 기존 계약금액·기여매출에 중복 합산하지 않습니다."}{" "}
            직원 실적·미수금에는 합산하지 않으며, VIP 연간 추가 적립은
            이관일부터의 새 수납을 기준으로 합니다.
          </p>
          <p>
            최초일 {p.external.firstVisit || "미기재"} · 최근일{" "}
            {p.external.lastVisit || "미기재"} · 총내원{" "}
            {p.external.visitCount ?? "미기재"}회
          </p>
          {allowed(user, "money.read") && (
            <p>
              베가스 총수납액{" "}
              {p.external.totalPaid === null
                ? "미기재"
                : money(p.external.totalPaid)}
            </p>
          )}
          {!!p.external.issues.length && (
            <p className="error">확인 필요: {p.external.issues.join(" · ")}</p>
          )}
        </details>
      )}
      {allowed(user, "money.read") && (
        <div className="summary-grid four">
          <Summary
            label="유효 계약금액"
            value={money(m.contract)}
            detail={
              importedRevenue(p)
                ? `이관 ${money(importedRevenue(p))} 포함 · 취소 계약 제외`
                : "취소 계약 제외"
            }
          />
          <Summary
            label="기여매출"
            value={money(m.revenue)}
            detail={`${importedRevenue(p) ? `이관 ${money(importedRevenue(p))} + ` : ""}수납 ${money(m.receipts)} − 환불 ${money(m.refunds)}`}
          />
          <Summary
            label="미수금"
            value={money(m.outstanding)}
            detail="상담별 잔액 합계"
          />
          <Summary
            label="상담 횟수"
            value={`${cs.length}건`}
            detail={`시술 성공 ${cs.filter((c) => c.status === "P" && !c.cancelled && c.kind !== "interim").length}건 · 중간 완료 ${cs.filter((c) => c.status === "P" && !c.cancelled && c.kind === "interim").length}건`}
          />
        </div>
      )}
      <div className="tabs">
        {[
          ["history", "상담·타임라인"],
          ["money", "수납·환불"],
          ["notes", "환자 메모"],
          ["grade", "등급·관리"],
          ...(allowed(user, "money.read")
            ? [
                [
                  "points",
                  `VIP·포인트 ${pointBalance(s, p.id).toLocaleString()}P`,
                ],
              ]
            : []),
        ].map(([k, l]) => (
          <button
            className={tab === k ? "active" : ""}
            key={k}
            onClick={() => setTab(k)}
          >
            {l}
          </button>
        ))}
      </div>
      {tab === "history" && (
        <div className="detail-grid">
          <div className="card">
            <h3>상담이력</h3>
            {visibleHistory.length ? (
              visibleHistory
                .slice()
                .reverse()
                .map((c) => (
                  <article className="consultation-history-entry" key={c.id}>
                    <div
                      className="list-row"
                      role="link"
                      tabIndex={0}
                      onClick={() => open(c)}
                      onKeyDown={(e) => {
                        if (e.target === e.currentTarget && e.key === "Enter")
                          open(c);
                      }}
                    >
                      <span>
                        <b>
                          {c.category} · {consultationKind(c)}
                        </b>
                        <small>{consultationDay(c.createdAt)}</small>
                      </span>
                      <div className="history-photo-owner">
                        <ConsultationCover photos={c.photos} />
                        <ConsultationOwner
                          state={s}
                          consult={c}
                          user={user}
                          send={send}
                        />
                      </div>
                      <span className={"badge " + c.status}>{status(c)}</span>
                      <ConsultationPayment
                        state={s}
                        consult={c}
                        user={user}
                        onPay={() => {
                          setPaymentId(c.id);
                          setTab("money");
                        }}
                      />
                      <ChevronRight size={18} />
                    </div>
                  </article>
                ))
            ) : (
              <Empty>아직 상담이 없습니다.</Empty>
            )}
          </div>
          <PatientTimeline key={p.id} state={s} patientId={p.id} />
        </div>
      )}
      {tab === "notes" && allowed(user, "note.read") && (
        <div className="detail-grid">
          <div className="card">
            <h3>환자 메모</h3>
            {s.notes
              .filter((n) => n.patientId === p.id)
              .map((n) => (
                <article className="note" key={n.id}>
                  <b>{n.important ? "★ 중요 메모" : "메모"}</b>
                  <p>{n.text}</p>
                  {!!n.versions?.length && (
                    <details>
                      <summary>이전 메모 {n.versions.length}개</summary>
                      <div className="note-version-list">
                        {n.versions
                          .slice()
                          .reverse()
                          .map((v) => (
                            <article key={v.rev}>
                              <b>
                                버전 {v.rev} {v.important ? "· 중요" : ""}
                              </b>
                              <small>
                                {new Date(v.updatedAt).toLocaleString("ko-KR")}{" "}
                                ·{" "}
                                {s.users.find((u) => u.id === v.actorId)
                                  ?.name || "이전 직원"}
                              </small>
                              <p>{v.text}</p>
                            </article>
                          ))}
                      </div>
                    </details>
                  )}
                  <small>
                    {s.users.find((u) => u.id === n.authorId)?.name} ·{" "}
                    {n.updatedAt.slice(0, 10)}
                  </small>
                  {(n.authorId === user.id || isAdministrator(user)) && (
                    <button
                      onClick={() => {
                        const text = window.prompt("메모 수정", n.text);
                        if (text)
                          send(
                            "note.save",
                            { patientId: p.id, text, important: n.important },
                            n.id,
                            n.rev,
                          );
                      }}
                    >
                      수정
                    </button>
                  )}
                </article>
              ))}
          </div>
          {allowed(user, "note.edit") && (
            <form
              className="card"
              onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                send("note.save", {
                  patientId: p.id,
                  text: d.get("text"),
                  important: !!d.get("important"),
                });
                e.currentTarget.reset();
              }}
            >
              <h3>메모 남기기</h3>
              <textarea
                name="text"
                required
                placeholder="상담 선호, 연락 요청 등 다음 상담에 필요한 내용을 남기세요."
              />
              <label className="check">
                <input type="checkbox" name="important" />
                중요 표시
              </label>
              <button className="primary">메모 저장</button>
            </form>
          )}
        </div>
      )}
      {tab === "points" && allowed(user, "money.read") && (
        <PatientPoints
          state={s}
          patient={p}
          user={user}
          send={send}
          openMoney={() => setTab("money")}
        />
      )}
      {tab === "money" && allowed(user, "money.read") && (
        <div className="detail-grid patient-money-grid">
          <div className="card">
            <h3>수납·환불 기록</h3>
            {s.ledger
              .filter((l) => l.patientId === p.id)
              .slice()
              .reverse()
              .map((l) => (
                <div className="list-row" key={l.id}>
                  <span>
                    <b>
                      {
                        {
                          receipt: "수납",
                          refund: "환불",
                          reversal: "정정 취소",
                        }[l.kind]
                      }{" "}
                      · {money(l.amount)}
                    </b>
                    <small>
                      {l.date} · {l.method} · {l.memo}
                    </small>
                  </span>
                  {l.kind !== "reversal" &&
                    allowed(user, "ledger.correct") &&
                    activeLedger(s).some((x) => x.id === l.id) && (
                      <button
                        onClick={() => {
                          const memo = window.prompt("정정 사유");
                          if (memo)
                            send("ledger.create", {
                              kind: "reversal",
                              consultationId: l.consultationId,
                              originalId: l.id,
                              amount: l.amount,
                              date: date(),
                              method: l.method,
                              memo,
                            });
                        }}
                      >
                        정정
                      </button>
                    )}
                </div>
              ))}
          </div>
          <LedgerForm
            state={s}
            patient={p}
            send={send}
            initialConsultationId={paymentId}
          />
        </div>
      )}
      {tab === "grade" && (
        <div className="card">
          <h3>환자 등급</h3>
          <p>
            누적 기여매출 {money(m.revenue)} · 현재 {g.name} (
            {g.manual ? "관리자 지정" : "자동 산정"})
          </p>
          {allowed(user, "grade.edit") && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                send(
                  "grade.override",
                  { gradeId: d.get("gradeId"), reason: d.get("reason") },
                  p.id,
                  p.rev,
                );
              }}
            >
              <Field label="등급">
                <select name="gradeId">
                  <option value="">자동 산정으로 복귀</option>
                  {s.policies[0]?.grades.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="지정 사유">
                <input name="reason" />
              </Field>
              <button className="primary">등급 적용</button>
            </form>
          )}
          {canUseExecutiveFeatures(user) && (
            <details>
              <summary>중복 환자 병합</summary>
              <p>
                이 환자의 상담·수납·이력을 선택한 환자에게 연결합니다. 실제 중복
                수납은 별도로 정정하세요.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const d = new FormData(e.currentTarget);
                  if (
                    window.confirm(
                      "환자정보와 이력을 확인했나요? 병합 이력이 남습니다.",
                    )
                  )
                    send(
                      "patient.merge",
                      {
                        targetId: d.get("targetId"),
                        targetRev: s.patients.find(
                          (x) => x.id === d.get("targetId"),
                        )?.rev,
                        reason: d.get("reason"),
                      },
                      p.id,
                      p.rev,
                    );
                }}
              >
                <select name="targetId">
                  {s.patients
                    .filter((x) => x.id !== p.id && !x.mergedInto)
                    .map((x) => (
                      <option value={x.id} key={x.id}>
                        {x.name} · {x.dob} · {x.phone}
                      </option>
                    ))}
                </select>
                <input name="reason" required placeholder="병합 사유" />
                <button>병합</button>
              </form>
            </details>
          )}
        </div>
      )}
      {edit && (
        <Modal title="환자정보 수정" close={() => setEdit(false)}>
          <PatientForm
            state={s}
            patient={p}
            save={(d) => {
              send("patient.update", d, p.id, p.rev);
              setEdit(false);
            }}
          />
        </Modal>
      )}
    </>
  );
}
function ConsultationPayment({
  state,
  consult,
  user,
  onPay,
}: {
  state: State;
  consult: Consultation;
  user: User;
  onPay?: () => void;
}) {
  if (!allowed(user, "money.read")) return <span>—</span>;
  const outstanding = ledgerAvailable(state, consult.id, "receipt");
  return (
    <span className="consultation-payment">
      <span>{money(consult.quote.total)}</span>
      {outstanding > 0 && (
        <button
          type="button"
          className="unpaid-badge"
          onClick={(e) => {
            e.stopPropagation();
            onPay?.();
          }}
        >
          미수납 {money(outstanding)} · 수납 확인
        </button>
      )}
    </span>
  );
}
function ConsultationView({
  consult: c,
  cancelQuick,
  state: s,
  user,
  tab,
  setTab,
  send,
  work,
  back,
  guestPhotos,
  clearGuest,
}: {
  consult: Consultation;
  cancelQuick: () => void;
  state: State;
  user: User;
  tab: string;
  setTab: (t: string) => void;
  send: (...args: any[]) => Promise<any>;
  work: (f: () => Promise<any>) => any;
  back: () => void;
  guestPhotos: GuestPhoto[];
  clearGuest: (ids: string[]) => void;
}) {
  const [quoteThemeId, setQuoteThemeId] = useState<string>(
    () => documentTheme().id,
  );
  const quoteTheme =
    quoteTemplates.find((t) => t.id === quoteThemeId) || quoteTemplates[0];
  const [draft, setDraft] = useState(() =>
      trainingMode ? trainingRuntime().draft?.(c.id) || c : c,
    ),
    [search, setSearch] = useState(""),
    [category, setCategory] = useState(""),
    [productLimit, setProductLimit] = useState(70),
    [historyOpen, setHistoryOpen] = useState(false),
    [adding, setAdding] = useState(false),
    [pasting, setPasting] = useState(false),
    [photoError, setPhotoError] = useState(""),
    [ratio, setRatio] = useState(50),
    [sig, setSig] = useState(""),
    [template, setTemplate] = useState(""),
    [consentQueue, setConsentQueue] = useState<string[]>([]),
    [checks, setChecks] = useState<string[]>([]),
    [signer, setSigner] = useState(c.patient.name);
  useEffect(() => {
    if (trainingMode)
      window.dispatchEvent(
        new CustomEvent("practice:draft", { detail: draft }),
      );
  }, [draft]);
  useEffect(() => {
    setDraft((d) => (d.rev === c.rev ? { ...d, updatedAt: c.updatedAt } : d));
  }, [c.updatedAt, c.rev]);
  const chooseConsents = (ids: string[]) => {
    if (
      (sig || checks.length) &&
      ids[0] !== template &&
      !window.confirm("작성 중인 동의서 체크·서명을 지우고 다른 양식을 열까요?")
    )
      return;
    setConsentQueue(ids);
    if (ids[0] !== template) {
      setTemplate(ids[0] || "");
      setChecks([]);
      setSig("");
    }
  };
  const [book, setBook] = useState<CatalogBook>("이벤트");
  const viewport = useViewport();
  const pickerRef = useRef<HTMLDivElement>(null);
  const [viewerHeight, setViewerHeight] = useState<number | null>(() => {
    const saved = Number(localStorage.getItem("codimate-viewer-height"));
    return saved >= viewerHeightBounds.min && saved <= viewerHeightBounds.max
      ? saved
      : null;
  });
  const resizeViewer = (height: number | null) => {
    const next = height === null ? null : clampViewerHeight(height);
    setViewerHeight(next);
    if (next === null) localStorage.removeItem("codimate-viewer-height");
    else localStorage.setItem("codimate-viewer-height", String(next));
  };
  const [cartOpen, setCartOpen] = useState(false);
  const [directOpinionOpen, setDirectOpinionOpen] = useState(false);
  useAppBack(directOpinionOpen, () => setDirectOpinionOpen(false), 85);
  const [exportFiles, setExportFiles] = useState<ExportDocument[]>([]);
  const [exportMessage, setExportMessage] = useState("");
  const exportContent = useMemo(
    () => JSON.stringify({ draft, theme: quoteThemeId }),
    [draft, quoteThemeId],
  );
  useEffect(() => {
    setExportFiles([]);
    setExportMessage("");
  }, [exportContent]);
  const saveExportFiles = async (files: ExportDocument[]) => {
    const result = await saveDocuments(files);
    setExportMessage(
      result === "saved"
        ? `${files.length}개 파일을 선택한 위치에 저장했습니다.`
        : result === "cancelled"
          ? "저장을 취소했습니다. 아래 버튼으로 다시 저장할 수 있습니다."
          : "다운로드를 요청했습니다. 브라우저 다운로드 목록을 확인해주세요.",
    );
  };
  const prepareExport = async (files: ExportDocument[]) => {
    setExportFiles(files);
    if (native || files.length === 1) await saveExportFiles(files);
    else
      setExportMessage(
        `견적서 ${files.length}장을 만들었습니다. 아래에서 페이지별로 저장해주세요.`,
      );
  };
  const [notePopup, setNotePopup] = useState<"memo" | "opinion" | null>(null);
  const [opinionRequest, setOpinionRequest] = useState("");
  const [opinionTo, setOpinionTo] = useState<string[]>([]);
  const [opinionFailed, setOpinionFailed] = useState(false);
  useAppBack(!!notePopup, () => setNotePopup(null), 85);

  useAppBack(cartOpen, () => setCartOpen(false), 85);

  const bookVersion =
    draft.catalogVersions?.[book] ||
    (book === "미용" ? draft.catalogVersion : undefined);
  const catalog = bookVersion
    ? s.catalogs.find(
        (x) =>
          x.status === "published" &&
          x.version === bookVersion &&
          catalogBook(x) === book,
      )
    : latestCatalog(s, book);
  const source = s.consultations.find((x) => x.id === c.sourceConsultationId);
  const newestBook = latestCatalog(s, book);
  const sourceInvalid =
    c.kind === "renewal" &&
    (!source ||
      source.cancelled ||
      source.status !== "P" ||
      source.kind === "interim" ||
      source.patientId !== c.patientId ||
      source.category !== c.category);
  const readonly = !canManageConsultation(user, c);
  const [revisionReason, setRevisionReason] = useState("");
  const [categoryMode, setCategoryMode] =
    useState<CatalogCategoryMode>("concern");
  const categoryCatalog = useMemo(
    () => catalog && catalogCategoryView(catalog, categoryMode),
    [catalog, categoryMode],
  );
  const categoryProducts = useMemo(
    () => new Map(categoryCatalog?.products.map((p) => [p.id, p])),
    [categoryCatalog],
  );
  const availableProducts = useMemo(
    () => (catalog?.products || []).filter((p) => p.active),
    [catalog],
  );
  const productSearchText = useMemo(
    () =>
      new Map(
        availableProducts.map((p) => [
          p.id,
          [
            p.name,
            p.category,
            categoryCatalog
              ? folderPath(
                  categoryCatalog,
                  categoryProducts.get(p.id)?.folderId,
                )
                  .map((f) => f.name)
                  .join(" ")
              : "",
            p.description,
            p.composition,
            ...p.options.map((o) => o.label),
          ]
            .join(" ")
            .normalize("NFKC")
            .toLocaleLowerCase(),
        ]),
      ),
    [availableProducts, categoryCatalog, categoryProducts],
  );
  const categoryFilteredProducts = useMemo(
    () =>
      availableProducts.filter(
        (p) =>
          !category ||
          (categoryCatalog &&
            inFolder(
              categoryCatalog,
              categoryProducts.get(p.id) || p,
              category,
            )),
      ),
    [availableProducts, category, categoryCatalog, categoryProducts],
  );
  const query = search.trim().normalize("NFKC").toLocaleLowerCase();
  const products = useMemo(
    () =>
      categoryFilteredProducts.filter((p) =>
        productSearchText.get(p.id)?.includes(query),
      ),
    [categoryFilteredProducts, productSearchText, query],
  );
  useEffect(() => {
    setProductLimit(70);
    pickerRef.current?.scrollTo({ top: 0 });
  }, [search, category, book]);
  let quote = draft.quote;
  let quoteError = "";
  try {
    quote = calculate(
      draft.quote.lines,
      draft.quote.discount,
      draft.quote.vat,
      draft.quote.reason,
    );
  } catch (e) {
    quoteError = (e as Error).message;
  }
  const dirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(c),
    [draft, c],
  );
  const validationError =
    quoteError ||
    ((quote.discountTotal > catalogDiscount(quote.lines) ||
      quote.lines.some((l) => l.customPrice !== undefined)) &&
    !draft.quote.reason.trim()
      ? "할인·임의 가격 책정 사유를 입력하세요."
      : "") ||
    (c.status !== "H" && dirty && !readonly && !revisionReason.trim()
      ? "확정 상담 수정 사유를 입력하세요."
      : "");
  const [draftReady, setDraftReady] = useState(false);
  const [localSaved, setLocalSaved] = useState(false);
  useEffect(() => {
    let active = true;
    vaultRead<Consultation>("draft:" + c.id)
      .then((saved) => {
        if (!active) return;
        if (
          saved &&
          !c.cancelled &&
          JSON.stringify(saved) !== JSON.stringify(c) &&
          window.confirm(
            saved.rev === c.rev
              ? "이 기기에 저장된 상담 초안을 이어서 작성할까요?"
              : "서버에 새 버전이 있습니다. 기기 초안을 열어 비교할까요? 저장 시 충돌 검사를 진행합니다.",
          )
        )
          setDraft(
            saved.rev === c.rev ? { ...saved, updatedAt: c.updatedAt } : saved,
          );
        setDraftReady(true);
      })
      .catch(() => setDraftReady(true));
    return () => {
      active = false;
    };
  }, [c.id, c.rev]);
  useEffect(() => {
    if (!draftReady || !vaultEnabled()) return;
    setLocalSaved(false);
    let active = true;
    vaultWrite("draft:" + c.id, draft)
      .then(() => {
        if (active) setLocalSaved(true);
      })
      .catch(() => {
        if (active) setLocalSaved(false);
      });
    return () => {
      active = false;
    };
  }, [draft, draftReady]);

  const updateQuote = (patch: Partial<typeof draft.quote>) =>
    setDraft({ ...draft, quote: { ...draft.quote, ...patch } });
  const save = () => {
    if (adding || pasting) throw new Error("사진 추가가 끝난 뒤 저장해주세요.");
    if (
      !window.dispatchEvent(
        new Event("codimate:before-consult-save", { cancelable: true }),
      )
    )
      throw new Error("편집기에서 ‘사진 편집 저장’을 먼저 눌러주세요.");
    if (validationError) throw new Error(validationError);
    return send(
      "consultation.save",
      {
        lines: draft.quote.lines,
        discount: draft.quote.discount,
        vat: draft.quote.vat,
        memo: draft.memo,
        photos: draft.photos,
        photoColumns: photoColumnCount(
          draft.photos.filter((p) => p.selected).length,
          viewport.portrait,
          draft.photoLayout === "manual" ? draft.photoColumns : undefined,
        ),
        photoLayout: draft.photoLayout || "auto",
        reason: c.status !== "H" ? revisionReason : draft.quote.reason,
        catalogVersion: draft.catalogVersion,
        catalogVersions: draft.catalogVersions,
      },
      c.id,
      draft.rev,
    );
  };
  useEffect(() => {
    const register = (event: Event) => {
      event.preventDefault();
      const open = (event as CustomEvent<() => void>).detail;
      void work(async () => {
        if (adding || pasting)
          throw new Error("사진 추가가 끝난 뒤 환자정보를 등록하세요.");
        if (
          !window.dispatchEvent(
            new Event("codimate:before-consult-save", { cancelable: true }),
          )
        )
          throw new Error("사진 편집을 저장한 뒤 환자정보를 등록하세요.");
        if (dirty && !(await save()))
          throw new Error(
            "상담 저장이 전송 대기 중입니다. 동기화 후 등록하세요.",
          );
        open();
      });
    };
    window.addEventListener("codimate:before-patient-registration", register);
    return () =>
      window.removeEventListener(
        "codimate:before-patient-registration",
        register,
      );
  }, [dirty, draft, adding, pasting]);
  const addPhotos = async (files: File[]) => {
    if (adding) return;
    if (draft.photos.length + files.length > 50) {
      setPhotoError("상담당 사진은 50장까지 추가할 수 있습니다.");
      return;
    }
    setAdding(true);
    setPhotoError("");
    try {
      for (const file of files) {
        const photo = await stagePhoto(file, c.id, user.id);
        const guest = guestPhotos.find((p) => p.file === file);
        if (guest) {
          await markGuestLinked(guest.id, c.id, photo.mediaId);
          clearGuest([guest.id]);
        }
        setDraft((current) => ({
          ...current,
          photos: [...current.photos, photo],
        }));
      }
    } catch (e) {
      setPhotoError(e instanceof Error ? e.message : "사진 추가 실패");
    } finally {
      setAdding(false);
    }
  };
  const historyPhotos = s.consultations
    .filter(
      (x) =>
        x.id !== c.id &&
        !x.historyDeletedAt &&
        x.patientId === c.patientId &&
        x.category === c.category,
    )
    .flatMap((x) =>
      x.photos.map((p) => ({
        ...p,
        capturedAt: p.capturedAt || x.createdAt,
        sourceConsultationId: x.id,
        sourcePhotoId: p.id,
      })),
    )
    .filter(
      (p, index, all) =>
        all.findIndex((x) => x.id === p.id) === index &&
        !draft.photos.some((x) => x.mediaId === p.mediaId),
    );
  const author = s.users.find((u) => u.id === c.ownerId) || user;
  const pdf = async (statusOverride?: "P" | "F") => {
    currentProgress()?.update({
      title: "PDF 문서를 만들고 있습니다",
      detail: "사진과 한글 글꼴을 문서에 포함하고 있습니다.",
    });
    if (quoteError) throw new Error(quoteError);
    const images = [];
    for (const p of draft.photos.filter((p) => p.selected)) {
      const b = await annotatedBlob(p);
      images.push({ bytes: await b.arrayBuffer(), type: b.type });
    }
    return consultationPDF(
      { ...draft, quote, status: statusOverride || draft.status },
      author,
      images,
      s.signatures.filter((x) => x.consultationId === c.id),
      s.opinions.filter((x) => x.consultationId === c.id),
    );
  };
  return (
    <>
      <ConsultationExit
        discard={
          !readonly &&
          !dirty &&
          draftReady &&
          !adding &&
          !pasting &&
          isEmptyConsultation(c, s)
            ? async () => {
                const ok = await send(
                  "consultation.discardEmpty",
                  {},
                  c.id,
                  c.rev,
                );
                if (ok && vaultEnabled())
                  await vaultWrite("draft:" + c.id, null);
                return ok;
              }
            : undefined
        }
        enabled={!readonly && !c.cancelled && (dirty || adding || pasting)}
        pending={c.status === "H"}
        canSucceed={
          !sourceInvalid && (c.kind === "interim" || quote.lines.length > 0)
        }
        finish={async (status) => {
          let done = false;
          await work(async () => {
            if (adding || pasting)
              throw new Error("사진 추가가 끝난 뒤 저장해주세요.");
            if (
              !window.dispatchEvent(
                new Event("codimate:before-consult-save", { cancelable: true }),
              )
            )
              throw new Error(
                "사진 편집기에서 ‘사진 편집 저장’을 먼저 눌러주세요.",
              );
            if (validationError) throw new Error(validationError);
            if (dirty && !(await save()))
              throw new Error(
                "상담 저장이 전송 대기 중입니다. 동기화 후 다시 시도해주세요.",
              );
            if (status) {
              if (
                !(await send(
                  "consultation.finalize",
                  {
                    status,
                    documents: [],
                    ...(c.kind === "renewal" ? { sourceRev: source?.rev } : {}),
                  },
                  c.id,
                  dirty ? draft.rev + 1 : draft.rev,
                ))
              )
                throw new Error(
                  "상담 완료 처리가 전송 대기 중입니다. 동기화 후 확인해주세요.",
                );
            }
            done = true;
          });
          return done;
        }}
      />
      {validationError && (
        <div className="error" role="alert">
          {validationError}
        </div>
      )}
      {localSaved && (
        <p className="small">
          기기 초안 저장됨 · 공유하려면 보류 저장을 눌러주세요
        </p>
      )}
      <header className="consultation-header">
        <button
          type="button"
          className="back"
          aria-label="환자 상세로 돌아가기"
          title="환자 상세"
          onClick={() => requestNavigation(back)}
        >
          <ArrowLeft size={18} />
        </button>
        <div className="consultation-heading-text">
          <h1>
            {c.patient.name} 님의 상담
            <span className={"badge " + c.status}>{status(c)}</span>
          </h1>
          <p>
            {consultationKind(c)} · {c.category} · {sexLabel(c.patient.sex)} ·{" "}
            {c.patient.dob ? `${age(c.patient.dob)}세` : "생년월일 미입력"} ·{" "}
            {consultationDay(c.createdAt)}
          </p>
          <ConsultationOwner
            state={s}
            consult={c}
            user={user}
            send={send}
            disabled={dirty}
          />
        </div>
        {!readonly && !dirty && isEmptyConsultation(c, s) && (
          <button
            disabled={adding || pasting || !draftReady}
            onClick={() =>
              work(async () => {
                if (await send("consultation.discardEmpty", {}, c.id, c.rev)) {
                  if (vaultEnabled()) await vaultWrite("draft:" + c.id, null);
                  back();
                }
              })
            }
          >
            그냥 닫기
          </button>
        )}
        {c.quickStarted && c.status === "H" && !c.cancelled && !readonly && (
          <button
            className="danger"
            disabled={adding || pasting}
            onClick={cancelQuick}
          >
            상담취소
          </button>
        )}
        <button
          className="primary consultation-save"
          disabled={readonly || !!validationError}
          onClick={() => work(save)}
        >
          <Check size={18} />
          보류·변경 저장
        </button>
      </header>
      {c.status !== "H" && !readonly && (
        <label className="field">
          상담 수정 사유
          <input
            value={revisionReason}
            maxLength={2000}
            onChange={(e) => setRevisionReason(e.target.value)}
            placeholder="확정된 상담을 수정할 때 사유를 입력하세요"
          />
        </label>
      )}
      <ConsultationHistoryTools
        consult={c}
        user={user}
        send={send}
        disabled={dirty || adding || pasting}
        deleted={back}
      />
      {c.sourceConsultationId && c.kind !== "initial" && (
        <div className="followup-preview" aria-label="기준 상담 정보">
          <strong>{consultationKind(c)}의 기준 상담</strong>
          {source ? (
            <p>
              {source.createdAt.slice(0, 10)} · {source.category} ·{" "}
              {consultationKind(source)} · {status(source)} · 패키지{" "}
              {packageActive(source) ? "진행 중" : "완료"}
            </p>
          ) : (
            <p>기준 상담을 찾을 수 없습니다.</p>
          )}
          <p>
            {c.kind === "interim"
              ? "중간상담을 완료해도 기존 패키지의 진행 상태는 유지됩니다."
              : "연장 확정 시 기존 패키지는 완료되고 새 상담이 진행 중이 됩니다. 연장 안 함은 기존 패키지만 완료합니다."}
          </p>
          {c.kind === "renewal" &&
            c.status === "H" &&
            source &&
            c.sourceRev !== undefined &&
            c.sourceRev !== source.rev && (
              <p className="small">
                상담 시작 후 기준 상담이 변경됐습니다. 현재 상태를 확인한 뒤
                확정하세요.
              </p>
            )}
          {sourceInvalid && (
            <p className="error" role="alert">
              기준 상담이 취소되었거나 연장할 수 없는 상태입니다.
            </p>
          )}
        </div>
      )}
      <div className="tabs consultation-tabs">
        {[
          ["photo", "01  사진"],
          ["consult", "02  상담"],
          ["quote", c.kind === "interim" ? "03  상담결과" : "03  견적서"],
        ].map(([t, l]) => (
          <button
            key={t}
            className={tab === t ? "active" : ""}
            onClick={() => setTab(t)}
          >
            {l}
          </button>
        ))}
        <div className="tab-spacer" />
        <select
          aria-label="화면 방향"
          onChange={async (e) => {
            const { Capacitor } = await import("@capacitor/core");
            if (Capacitor.isNativePlatform()) {
              const { ScreenOrientation } =
                await import("@capacitor/screen-orientation");
              if (e.target.value === "auto") await ScreenOrientation.unlock();
              else
                await ScreenOrientation.lock({
                  orientation: e.target.value as "portrait" | "landscape",
                });
            }
          }}
        >
          <option value="auto">자동회전</option>
          <option value="landscape">가로 고정</option>
          <option value="portrait">세로 고정</option>
        </select>
      </div>
      {(tab === "photo" || tab === "consult") && (
        <div
          className={
            "consult-layout " +
            (tab === "photo" || c.kind === "interim" ? "photo-only" : "")
          }
          style={
            {
              "--split": ratio + "%",
              "--photo-height": ratio + "vh",
            } as React.CSSProperties
          }
        >
          <div className="consultation-photo-column">
            <section
              onPaste={(event) => {
                if (
                  tab !== "photo" ||
                  readonly ||
                  adding ||
                  pasting ||
                  (event.target instanceof Element &&
                    event.target.closest(
                      "input,textarea,[contenteditable=true]",
                    ))
                )
                  return;
                const files = clipboardPhotoFiles(event.clipboardData);
                if (files.length) {
                  event.preventDefault();
                  void addPhotos(files);
                }
              }}
              className={
                "card photo-panel" +
                (tab === "consult" ? " consultation-viewer-panel" : "")
              }
              style={
                tab === "consult" && viewerHeight
                  ? { height: viewerHeight }
                  : undefined
              }
            >
              {tab === "photo" ? (
                <>
                  <div className="section-title photo-import-toolbar">
                    <h3>
                      상담 사진 <small>{draft.photos.length}장</small>
                    </h3>
                    {native && (
                      <button
                        disabled={readonly}
                        onClick={() =>
                          work(async () => addPhotos([await takePhoto()]))
                        }
                      >
                        <Camera size={18} />
                        카메라
                      </button>
                    )}
                    <button
                      disabled={readonly || adding || pasting}
                      onClick={async () => {
                        setPasting(true);
                        setPhotoError("");
                        try {
                          await addPhotos(await readClipboardPhotos());
                        } catch (e) {
                          setPhotoError(
                            e instanceof Error
                              ? e.message
                              : "클립보드 사진을 읽지 못했습니다.",
                          );
                        } finally {
                          setPasting(false);
                        }
                      }}
                    >
                      {pasting ? "사진 읽는 중…" : "클립보드 붙여넣기"}
                    </button>
                    <label className="button">
                      <Camera size={18} />
                      촬영·추가
                      <input
                        hidden
                        type="file"
                        accept="image/*"
                        capture="environment"
                        multiple
                        disabled={readonly}
                        onChange={(e) => {
                          void addPhotos(Array.from(e.target.files || []));
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                  {user.role === "doctor" && (
                    <button
                      onClick={() =>
                        work(() =>
                          send(
                            "consultation.annotate",
                            { photos: draft.photos },
                            c.id,
                            c.rev,
                          ),
                        )
                      }
                    >
                      내 주석 저장
                    </button>
                  )}
                  {guestPhotos.length > 0 && (
                    <button
                      onClick={() => addPhotos(guestPhotos.map((p) => p.file))}
                    >
                      로그인 전 촬영한 {guestPhotos.length}장 연결
                    </button>
                  )}
                  {adding && <p role="status">사진 미리보기 준비 중…</p>}
                  {photoError && (
                    <p className="error" role="alert">
                      {photoError}
                    </p>
                  )}
                  {!readonly && (
                    <button
                      disabled={!historyPhotos.length}
                      onClick={() => setHistoryOpen(true)}
                    >
                      이전 상담 사진 불러오기 ({historyPhotos.length})
                    </button>
                  )}
                  {historyOpen && (
                    <Modal
                      title="이전 상담 사진 · 주석 포함"
                      close={() => setHistoryOpen(false)}
                    >
                      <HistoryPhotoPicker
                        photos={historyPhotos}
                        onAdd={(photos) => {
                          if (draft.photos.length + photos.length > 50) {
                            setPhotoError(
                              "상담당 사진은 50장까지 추가할 수 있습니다.",
                            );
                            return;
                          }
                          setDraft((d) => ({
                            ...d,
                            photos: [
                              ...d.photos,
                              ...photos.map((p) => ({
                                ...p,
                                id: crypto.randomUUID(),
                                selected: true,
                                representative: false,
                              })),
                            ],
                          }));
                          setHistoryOpen(false);
                        }}
                      />
                    </Modal>
                  )}
                </>
              ) : null}
              <PhotoBoard
                viewer={tab === "consult"}
                onChoosePhotos={() => setTab("photo")}
                photos={draft.photos}
                columns={draft.photoColumns || 2}
                autoColumns={draft.photoLayout !== "manual"}
                onAutoColumns={() =>
                  setDraft((d) => ({ ...d, photoLayout: "auto" }))
                }
                userId={user.id}
                readonly={readonly}
                canAnnotate={!readonly || user.role === "doctor"}
                admin={isAdministrator(user)}
                onChange={(photos) => setDraft((d) => ({ ...d, photos }))}
                onColumns={(photoColumns) =>
                  setDraft((d) => ({
                    ...d,
                    photoColumns,
                    photoLayout: "manual",
                  }))
                }
              />
              {tab === "consult" && (
                <div
                  className="photo-viewer-resize"
                  role="separator"
                  tabIndex={0}
                  aria-label="상담 사진뷰어 높이 조절"
                  aria-orientation="horizontal"
                  aria-valuemin={viewerHeightBounds.min}
                  aria-valuemax={viewerHeightBounds.max}
                  aria-valuenow={viewerHeight ?? undefined}
                  onDoubleClick={() => resizeViewer(null)}
                  onKeyDown={(e) => {
                    if (
                      !["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)
                    )
                      return;
                    e.preventDefault();
                    const current =
                      e.currentTarget.parentElement!.getBoundingClientRect()
                        .height;
                    resizeViewer(
                      e.key === "Home"
                        ? viewerHeightBounds.min
                        : e.key === "End"
                          ? viewerHeightBounds.max
                          : current + (e.key === "ArrowUp" ? -40 : 40),
                    );
                  }}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    const el = e.currentTarget;
                    el.dataset.start = String(e.clientY);
                    el.dataset.height = String(
                      el.parentElement!.getBoundingClientRect().height,
                    );
                    el.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    const el = e.currentTarget;
                    if (el.hasPointerCapture(e.pointerId))
                      resizeViewer(
                        Number(el.dataset.height) +
                          e.clientY -
                          Number(el.dataset.start),
                      );
                  }}
                  onPointerUp={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId))
                      e.currentTarget.releasePointerCapture(e.pointerId);
                  }}
                >
                  <span>↕ 사진뷰어 높이 조절</span>
                  <button
                    type="button"
                    aria-label="상담 사진뷰어 높이 초기화"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => resizeViewer(null)}
                  >
                    초기화
                  </button>
                </div>
              )}
            </section>
            {tab === "consult" && (
              <ConsultationOpinions
                consultation={draft}
                state={s}
                user={user}
                send={send}
              />
            )}
          </div>
          {tab === "consult" && c.kind !== "interim" && (
            <div
              className="split-handle"
              role="separator"
              tabIndex={0}
              aria-label="사진과 시술 선택 분할선"
              aria-orientation={viewport.stacked ? "horizontal" : "vertical"}
              aria-valuenow={
                viewport.stacked
                  ? (viewerHeight ??
                    Math.min(
                      1000,
                      Math.max(360, Math.round(viewport.height * 0.62)),
                    ))
                  : ratio
              }
              aria-valuemin={viewport.stacked ? viewerHeightBounds.min : 25}
              aria-valuemax={viewport.stacked ? viewerHeightBounds.max : 75}
              onDoubleClick={() =>
                viewport.stacked ? resizeViewer(null) : setRatio(50)
              }
              onKeyDown={(e) => {
                if (
                  ![
                    "ArrowLeft",
                    "ArrowUp",
                    "ArrowRight",
                    "ArrowDown",
                    "Home",
                    "End",
                  ].includes(e.key)
                )
                  return;
                e.preventDefault();
                const negative = ["ArrowLeft", "ArrowUp"].includes(e.key);
                if (viewport.stacked) {
                  const panel = e.currentTarget.parentElement!.querySelector(
                    ".consultation-viewer-panel",
                  )!;
                  resizeViewer(
                    e.key === "Home"
                      ? viewerHeightBounds.min
                      : e.key === "End"
                        ? viewerHeightBounds.max
                        : panel.getBoundingClientRect().height +
                          (negative ? -40 : 40),
                  );
                } else
                  setRatio(
                    e.key === "Home"
                      ? 25
                      : e.key === "End"
                        ? 75
                        : Math.max(
                            25,
                            Math.min(75, ratio + (negative ? -5 : 5)),
                          ),
                  );
              }}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                const el = e.currentTarget,
                  parent = el.parentElement!;
                el.dataset.vertical = String(viewport.stacked);
                el.dataset.start = String(
                  viewport.stacked ? e.clientY : e.clientX,
                );
                el.dataset.ratio = String(ratio);
                el.dataset.height = String(
                  parent
                    .querySelector(".consultation-viewer-panel")!
                    .getBoundingClientRect().height,
                );
                el.dataset.extent = String(
                  parent.getBoundingClientRect().width,
                );
                el.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const el = e.currentTarget;
                if (!el.hasPointerCapture(e.pointerId)) return;
                if (el.dataset.vertical === "true")
                  resizeViewer(
                    Number(el.dataset.height) +
                      e.clientY -
                      Number(el.dataset.start),
                  );
                else
                  setRatio(
                    Math.round(
                      Math.max(
                        25,
                        Math.min(
                          75,
                          Number(el.dataset.ratio) +
                            ((e.clientX - Number(el.dataset.start)) * 100) /
                              Number(el.dataset.extent),
                        ),
                      ),
                    ),
                  );
              }}
              onPointerUp={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId))
                  e.currentTarget.releasePointerCapture(e.pointerId);
              }}
              onPointerCancel={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId))
                  e.currentTarget.releasePointerCapture(e.pointerId);
              }}
            >
              {viewport.stacked ? "↕ 사진 · 시술 선택 크기 조절" : "⋮"}
            </div>
          )}
          {tab === "consult" && c.kind !== "interim" && (
            <section className="catalog-panel">
              <div
                className="card procedure-picker"
                ref={pickerRef}
                role="region"
                aria-label="시술 선택 목록"
                tabIndex={0}
              >
                <div className="procedure-picker-controls">
                  <div className="procedure-picker-toolbar">
                    <div className="tabs" aria-label="상담 단가표 구분">
                      {catalogBookDisplayOrder.map((kind) => (
                        <button
                          type="button"
                          key={kind}
                          className={book === kind ? "active" : ""}
                          aria-pressed={book === kind}
                          onClick={() => {
                            setBook(kind);
                            setCategory("");
                          }}
                        >
                          {catalogBookLabel(kind)}
                        </button>
                      ))}
                    </div>
                    <div className="search">
                      <Search size={18} />
                      <ProcedureSearch value={search} onSearch={setSearch} />
                    </div>
                    <select
                      aria-label="시술 카테고리"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      <option value="">전체 분류</option>
                      {(categoryCatalog
                        ? displayFolderNodes(categoryCatalog)
                        : rootFolders
                      ).map((folder) => (
                        <option key={folder.id} value={folder.id}>
                          {categoryCatalog
                            ? folderPath(categoryCatalog, folder.id)
                                .map((x) => x.name)
                                .join(" / ")
                            : folder.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  {book === "이벤트" && (
                    <CatalogCategorySwitch
                      value={categoryMode}
                      onChange={(mode) => {
                        setCategoryMode(mode);
                        setCategory("");
                      }}
                    />
                  )}
                  <div className="procedure-picker-meta">
                    <span role="status">
                      검색 {products.length}개 ·{" "}
                      {Math.min(productLimit, products.length)}개 표시
                    </span>
                    <span>
                      단가표 {catalog?.publishedAt?.slice(0, 10) || "미게시"}
                    </span>
                  </div>
                </div>
                {newestBook && newestBook.version !== catalog?.version && (
                  <div className="catalog-product-save">
                    <small>
                      이 상담은 이전 {catalogBookLabel(book)} 단가표를 사용하고
                      있습니다.
                    </small>
                    <button
                      type="button"
                      disabled={
                        readonly ||
                        draft.quote.lines.some(
                          (line) => (line.book || "미용") === book,
                        )
                      }
                      onClick={() => {
                        setDraft(refreshConsultationBook(draft, newestBook));
                        setCategory("");
                        setSearch("");
                      }}
                    >
                      최신 {catalogBookLabel(book)} 단가표 불러오기
                    </button>
                    {draft.quote.lines.some(
                      (line) => (line.book || "미용") === book,
                    ) && (
                      <small>
                        장바구니의 {catalogBookLabel(book)} 상품을 먼저 제거하면
                        불러올 수 있습니다. 다른 단가표의 장바구니 상품은
                        유지됩니다.
                      </small>
                    )}
                  </div>
                )}
                {book === "보험" && (
                  <p className="small">{insuranceDisclaimer}</p>
                )}
                <div className="product-list">
                  {products.slice(0, productLimit).map((p) => (
                    <div className="product" key={p.id}>
                      <b>{p.name}</b>
                      <small>
                        {book === "이벤트" &&
                        categoryMode === "website" &&
                        categoryCatalog
                          ? folderPath(
                              categoryCatalog,
                              categoryProducts.get(p.id)?.folderId,
                            )
                              .map((f) => f.name)
                              .join(" / ")
                          : p.category}
                      </small>
                      <InsuranceBadges
                        info={p.insurance}
                        showUnknown={book === "보험"}
                      />
                      <EventSourceInfo
                        info={p.webEvent}
                        salePrice={p.options[0]?.price}
                        regularPrice={
                          p.options[0]
                            ? eventOptionPrices(p, p.options[0]).regularPrice
                            : undefined
                        }
                        compact
                      />
                      <details>
                        <summary>구성·설명</summary>
                        <p>{p.description}</p>
                        {p.packageBySession ||
                        p.options.some((o) => o.packageComposition) ? (
                          p.options.map((o) => (
                            <details key={o.id}>
                              <summary>{o.label} 패키지 구성</summary>
                              <p style={{ whiteSpace: "pre-line" }}>
                                {productComposition(p, o)}
                              </p>
                            </details>
                          ))
                        ) : (
                          <p>{productComposition(p)}</p>
                        )}
                        {p.insurance?.note && <p>{p.insurance.note}</p>}
                      </details>
                      {p.options.map((o) => (
                        <button
                          className="option-row"
                          disabled={
                            readonly ||
                            o.tax === "unknown" ||
                            (o.price === null && o.priceKind !== "quote") ||
                            eventAvailability(p.webEvent) !== "current"
                          }
                          key={o.id}
                          onClick={() => {
                            const line = {
                              id: crypto.randomUUID(),
                              productId: p.id,
                              optionId: o.id,
                              catalogVersion: catalog!.version,
                              book,
                              name: p.name,
                              description: p.description,
                              composition: productComposition(p, o),
                              label: o.label,
                              quantity: 1,
                              unit: o.unit,
                              price: o.priceKind === "quote" ? 0 : o.price!,
                              requiresCustomPrice:
                                o.priceKind === "quote" || undefined,
                              regularPrice:
                                o.priceKind === "quote"
                                  ? undefined
                                  : catalogRegularPrice(p, o),
                              tax: o.tax,
                              discount: { kind: "amount" as const, value: 0 },
                            };
                            setDraft({
                              ...draft,
                              catalogVersion:
                                draft.catalogVersion ||
                                latestCatalog(s)?.version ||
                                "",
                              catalogVersions: {
                                ...draft.catalogVersions,
                                [book]: catalog!.version,
                              },
                              quote: {
                                ...draft.quote,
                                lines: [...draft.quote.lines, line],
                              },
                            });
                            if (o.priceKind === "quote") setCartOpen(true);
                          }}
                        >
                          <span>
                            {o.label}
                            <InsuranceClaimHint option={o} />
                            {o.offering && (
                              <small style={{ whiteSpace: "pre-line" }}>
                                {offeringSummary(o.offering)}
                              </small>
                            )}
                            <small>
                              {o.unit} ·{" "}
                              {o.tax === "inclusive"
                                ? "VAT 포함"
                                : o.tax === "exempt"
                                  ? "면세"
                                  : o.tax === "unknown"
                                    ? "부가세 확인 필요"
                                    : "VAT 별도"}
                            </small>
                          </span>
                          <b>
                            {o.priceKind === "quote"
                              ? "상담 시 가격 입력"
                              : o.price === null
                                ? "가격 미확정"
                                : money(o.price)}
                          </b>
                          <Plus size={16} />
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
                {products.length > productLimit && (
                  <button onClick={() => setProductLimit((n) => n + 70)}>
                    시술 더 보기 ({products.length - productLimit}개 남음)
                  </button>
                )}
                {!products.length && (
                  <Empty>
                    {availableProducts.length
                      ? "검색 조건에 맞는 시술이 없습니다."
                      : !catalog
                        ? `${catalogBookLabel(book)} 단가표가 아직 게시되지 않았습니다. 단가표 관리에서 초안을 저장한 뒤 게시하세요.`
                        : catalog.products.length &&
                            !catalog.products.some((p) => p.active)
                          ? `${catalogBookLabel(book)} 게시본의 상품 ${catalog.products.length}개가 모두 판매 비활성입니다. 단가표 관리에서 메뉴 판매를 활성화하고 저장하고 적용하세요.`
                          : "게시된 판매상품이 없습니다. 관리자 단가표에서 메뉴 판매를 활성화하고 저장하세요."}
                  </Empty>
                )}
              </div>
            </section>
          )}
        </div>
      )}
      {tab === "consult" && (
        <>
          <div
            className="consult-floating-actions"
            role="group"
            aria-label="상담 작업"
          >
            <button
              type="button"
              className={draft.memo.trim() ? "has-memo" : undefined}
              title={
                draft.memo.trim()
                  ? "작성된 상담메모가 있습니다"
                  : "상담메모 작성"
              }
              aria-label="상담메모 열기"
              aria-haspopup="dialog"
              onClick={() => {
                setCartOpen(false);
                setNotePopup("memo");
              }}
            >
              메모{" "}
              {draft.memo.trim() && (
                <span
                  className="memo-indicator"
                  role="img"
                  aria-label="메모 있음"
                />
              )}
            </button>
            <button
              type="button"
              aria-label="의사 의견 요청 열기"
              aria-haspopup="dialog"
              onClick={() => {
                setCartOpen(false);
                setNotePopup("opinion");
              }}
            >
              의견 요청
            </button>
            {user.role === "doctor" && !c.cancelled && (
              <button
                type="button"
                aria-label="의사 의견 직접 작성"
                aria-haspopup="dialog"
                onClick={() => {
                  setCartOpen(false);
                  setNotePopup(null);
                  setDirectOpinionOpen(true);
                }}
              >
                의견 달기
              </button>
            )}
            {c.kind !== "interim" && (
              <button
                type="button"
                className="floating-cart"
                aria-label="장바구니 열기"
                aria-haspopup="dialog"
                aria-expanded={cartOpen}
                onClick={() => {
                  setNotePopup(null);
                  setCartOpen(true);
                }}
              >
                <span>장바구니 {draft.quote.lines.length}</span>
                <strong>
                  {quoteError ? "금액 확인 필요" : money(quote.total)}
                </strong>
              </button>
            )}
          </div>
          <span className="sr-only" role="status">
            장바구니 {draft.quote.lines.length}개 항목
          </span>
          {directOpinionOpen && (
            <PhotoModal
              label="의사 의견 직접 작성"
              className="overlay consultation-note-overlay"
              close={() => setDirectOpinionOpen(false)}
            >
              <div className="card">
                <div className="section-title">
                  <h2>의견 달기</h2>
                  <button onClick={() => setDirectOpinionOpen(false)}>
                    닫기
                  </button>
                </div>
                {dirty ? (
                  <>
                    <p>
                      현재 사진과 상담 변경을 먼저 저장해주세요. 저장 후 의견
                      달기를 다시 열어주세요.
                    </p>
                    <button onClick={() => work(save)}>상담 변경 저장</button>
                  </>
                ) : (
                  <DirectOpinion
                    consultation={c}
                    user={user}
                    send={send}
                    onSaved={() => setDirectOpinionOpen(false)}
                  />
                )}
              </div>
            </PhotoModal>
          )}
          {notePopup && (
            <PhotoModal
              label={notePopup === "memo" ? "상담메모" : "의사 의견 요청"}
              className="overlay consultation-note-overlay"
              close={() => setNotePopup(null)}
            >
              {notePopup === "memo" ? (
                <div className="card consultation-memo">
                  <div className="section-title">
                    <h2>상담메모</h2>
                    <button type="button" onClick={() => setNotePopup(null)}>
                      닫기
                    </button>
                  </div>
                  <Field label="상담 메모">
                    <textarea
                      aria-label="상담 메모"
                      disabled={readonly}
                      value={draft.memo}
                      onChange={(e) =>
                        setDraft({ ...draft, memo: e.target.value })
                      }
                    />
                  </Field>
                  {validationError && (
                    <p className="error" role="alert">
                      {validationError}
                    </p>
                  )}
                  <small>닫아도 작성 중인 메모는 유지됩니다.</small>
                  {!readonly && (
                    <div className="memo-save-actions">
                      <button
                        className="primary"
                        disabled={!dirty || !!validationError}
                        onClick={() => work(save)}
                      >
                        상담메모 저장
                      </button>
                      <small>
                        메모와 현재 사진·장바구니 변경사항을 함께 저장합니다.
                      </small>
                    </div>
                  )}
                  {c.kind !== "interim" &&
                    latestCatalogs(s).some(
                      (x) =>
                        x.version !==
                        (draft.catalogVersions?.[catalogBook(x)] ||
                          (catalogBook(x) === "미용"
                            ? draft.catalogVersion
                            : undefined)),
                    ) && (
                      <button
                        disabled={readonly}
                        onClick={() => {
                          if (
                            window.confirm(
                              "가격 갱신은 장바구니를 비운 뒤 최신 상품을 다시 선택합니다. 진행할까요?",
                            )
                          )
                            setDraft({
                              ...draft,
                              catalogVersion: latestCatalog(s)?.version || "",
                              catalogVersions: Object.fromEntries(
                                latestCatalogs(s).map((x) => [
                                  catalogBook(x),
                                  x.version,
                                ]),
                              ),
                              quote: emptyQuote(),
                            });
                        }}
                      >
                        최신 단가표 가져오기
                      </button>
                    )}
                </div>
              ) : (
                <form
                  className="card consultation-opinion-request"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setOpinionFailed(false);
                    void work(() =>
                      send("opinion.request", {
                        consultationId: c.id,
                        toIds: opinionTo,
                        request: opinionRequest,
                      }),
                    ).then((ok: unknown) => {
                      if (ok) {
                        setOpinionRequest("");
                        setNotePopup(null);
                      } else setOpinionFailed(true);
                    });
                  }}
                >
                  <div className="section-title">
                    <h2>의사 의견 요청</h2>
                    <button type="button" onClick={() => setNotePopup(null)}>
                      닫기
                    </button>
                  </div>
                  <fieldset className="opinion-recipient-list">
                    <legend>의견 요청 의사 · 여러 명 선택 가능</legend>
                    {s.users
                      .filter(
                        (u) =>
                          u.active &&
                          (u.role === "doctor" || isAdministrator(u)),
                      )
                      .map((u) => (
                        <label className="check" key={u.id}>
                          <input
                            type="checkbox"
                            checked={opinionTo.includes(u.id)}
                            onChange={(e) =>
                              setOpinionTo((ids) =>
                                e.target.checked
                                  ? [...ids, u.id]
                                  : ids.filter((id) => id !== u.id),
                              )
                            }
                          />
                          {u.name}
                        </label>
                      ))}
                  </fieldset>
                  <textarea
                    name="request"
                    value={opinionRequest}
                    onChange={(e) => setOpinionRequest(e.target.value)}
                    aria-label="의사 의견 요청 내용"
                    required
                    placeholder="확인받고 싶은 내용을 적어주세요."
                  />
                  {opinionFailed && (
                    <p className="error" role="alert">
                      요청을 보내지 못했습니다. 입력 내용은 유지됩니다. 연결
                      상태와 수신자를 확인해주세요.
                    </p>
                  )}
                  <small>
                    닫아도 작성 중인 요청은 유지됩니다. 보내기를 누르면 해당
                    상담에 연결됩니다.
                  </small>
                  <button className="primary" disabled={!opinionTo.length}>
                    {opinionTo.length}명에게 요청 보내기
                  </button>
                </form>
              )}
            </PhotoModal>
          )}
        </>
      )}
      {tab === "consult" && c.kind !== "interim" && (
        <>
          {cartOpen && (
            <PhotoModal
              label="상담 장바구니"
              className="overlay cart-dialog-overlay"
              close={() => setCartOpen(false)}
            >
              <div
                className="card consultation-cart"
                role="region"
                aria-label="상담 장바구니"
                tabIndex={0}
              >
                <div className="section-title">
                  <h2>
                    장바구니 <small>{draft.quote.lines.length}개 항목</small>
                  </h2>
                  <button type="button" onClick={() => setCartOpen(false)}>
                    닫기
                  </button>
                </div>
                {!draft.quote.lines.length && (
                  <Empty>
                    시술 선택에서 상품을 누르면 장바구니에 추가됩니다.
                  </Empty>
                )}
                {draft.quote.lines.map((l, i) => (
                  <div className="cart-line" key={l.id}>
                    <b>{l.name}</b>
                    {l.renewalNotice && (
                      <p className="warning-panel">{l.renewalNotice}</p>
                    )}
                    <small>
                      {catalogBookLabel(l.book)} · {l.label} ·{" "}
                      {l.tax === "inclusive"
                        ? "VAT 포함"
                        : l.tax === "exempt"
                          ? "면세"
                          : l.tax === "unknown"
                            ? "부가세 확인 필요"
                            : "VAT 별도"}
                    </small>
                    <QuoteLinePrice line={l} quote={quote} />
                    <div className="cart-custom-price">
                      <label className="check">
                        <input
                          type="checkbox"
                          aria-label={`${l.name} ${l.label} 임의 가격 사용`}
                          checked={
                            l.requiresCustomPrice || l.customPrice !== undefined
                          }
                          disabled={readonly || l.requiresCustomPrice}
                          onChange={(e) => {
                            const lines = [...draft.quote.lines];
                            lines[i] = {
                              ...l,
                              customPrice: e.target.checked
                                ? l.price
                                : undefined,
                            };
                            updateQuote({ lines });
                          }}
                        />
                        {l.requiresCustomPrice ? "상담 가격 입력" : "임의 가격"}
                      </label>
                      <label>
                        단가 (원 / {l.unit || "개"})
                        <NumberInput
                          type="number"
                          aria-label={`${l.name} ${l.label} 임의 단가`}
                          min={0}
                          max={1000000000}
                          step={1}
                          disabled={
                            readonly ||
                            (!l.requiresCustomPrice &&
                              l.customPrice === undefined)
                          }
                          value={
                            l.customPrice === undefined
                              ? l.requiresCustomPrice
                                ? ""
                                : l.price
                              : Number.isFinite(l.customPrice)
                                ? l.customPrice
                                : ""
                          }
                          onChange={(e) => {
                            const lines = [...draft.quote.lines];
                            lines[i] = {
                              ...l,
                              customPrice:
                                e.target.value === ""
                                  ? l.requiresCustomPrice
                                    ? undefined
                                    : NaN
                                  : Number(e.target.value),
                            };
                            updateQuote({ lines });
                          }}
                        />
                      </label>
                    </div>
                    <div className="inline-fields">
                      <Field label="수량">
                        <NumberInput
                          type="number"
                          aria-label={`${l.name} ${l.label} 수량`}
                          min={0.1}
                          max={1000}
                          step={0.1}
                          disabled={readonly}
                          value={l.quantity}
                          onChange={(e) => {
                            const lines = [...draft.quote.lines];
                            lines[i] = {
                              ...l,
                              quantity: Number(e.target.value),
                            };
                            updateQuote({ lines });
                          }}
                        />
                      </Field>
                      <Field label="추가 할인">
                        <NumberInput
                          type="number"
                          min={0}
                          max={
                            l.discount.kind === "percent"
                              ? 100
                              : Math.round(l.price * l.quantity)
                          }
                          aria-label={`${l.name} ${l.label} 할인`}
                          disabled={readonly}
                          value={l.discount.value}
                          onChange={(e) => {
                            const lines = [...draft.quote.lines];
                            lines[i] = {
                              ...l,
                              discount: {
                                ...l.discount,
                                value: Number(e.target.value),
                              },
                            };
                            updateQuote({ lines });
                          }}
                        />
                      </Field>
                      <select
                        aria-label={`${l.name} ${l.label} 할인 단위`}
                        value={l.discount.kind}
                        disabled={readonly}
                        onChange={(e) => {
                          const lines = [...draft.quote.lines];
                          lines[i] = {
                            ...l,
                            discount: {
                              ...l.discount,
                              kind: e.target.value as "amount" | "percent",
                            },
                          };
                          updateQuote({ lines });
                        }}
                      >
                        <option value="amount">원</option>
                        <option value="percent">%</option>
                      </select>
                      <button
                        disabled={readonly}
                        onClick={() =>
                          updateQuote({
                            lines: draft.quote.lines.filter(
                              (x) => x.id !== l.id,
                            ),
                          })
                        }
                      >
                        삭제
                      </button>
                    </div>
                  </div>
                ))}
                <div className="inline-fields">
                  <Field label="전체 할인">
                    <NumberInput
                      type="number"
                      min={0}
                      max={
                        draft.quote.discount.kind === "percent"
                          ? 100
                          : undefined
                      }
                      value={draft.quote.discount.value}
                      disabled={readonly}
                      onChange={(e) =>
                        updateQuote({
                          discount: {
                            ...draft.quote.discount,
                            value: Number(e.target.value),
                          },
                        })
                      }
                    />
                  </Field>
                  <select
                    aria-label="전체 할인 단위"
                    disabled={readonly}
                    value={draft.quote.discount.kind}
                    onChange={(e) =>
                      updateQuote({
                        discount: {
                          ...draft.quote.discount,
                          kind: e.target.value as "amount" | "percent",
                        },
                      })
                    }
                  >
                    <option value="amount">원</option>
                    <option value="percent">%</option>
                  </select>
                </div>
                <p className="small">
                  상품 단가(임의 가격 선택 시 입력 단가)에 항목별 할인을 적용한
                  뒤, 남은 금액에 전체 할인을 적용합니다.
                </p>
                <Field label="부가세 안내">
                  <select
                    disabled={readonly}
                    value={draft.quote.vat}
                    onChange={(e) =>
                      updateQuote({
                        vat: e.target.value as "separate" | "included",
                      })
                    }
                  >
                    <option value="separate">별도 추가 (포함 상품 제외)</option>
                    <option value="included">포함 금액으로 안내</option>
                  </select>
                </Field>
                <QuoteReasonInput
                  value={draft.quote.reason}
                  onChange={(reason) => updateQuote({ reason })}
                  disabled={readonly}
                  consultations={s.consultations}
                />
                <QuoteTotals quote={quote} error={quoteError} />
                {validationError && (
                  <p className="error" role="alert">
                    {validationError}
                  </p>
                )}
                <p className="small">
                  닫아도 작성 중인 변경은 유지됩니다. 상담 저장 시 사진·메모와
                  함께 저장됩니다.
                </p>
                <div className="button-row cart-dialog-actions">
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      setTab("quote");
                    }}
                  >
                    견적서 보기
                  </button>
                  {!readonly && (
                    <button
                      type="button"
                      className="primary"
                      disabled={!dirty || !!validationError}
                      onClick={() => work(save)}
                    >
                      상담 저장
                    </button>
                  )}
                </div>
              </div>
            </PhotoModal>
          )}
        </>
      )}
      {tab === "quote" && (
        <div className="detail-grid">
          <div
            className="card quote-paper"
            style={{
              borderTop: `6px solid ${quoteTheme.ink}`,
              background: quoteTheme.paper,
            }}
          >
            <QuoteTemplatePicker
              value={quoteThemeId}
              onChange={setQuoteThemeId}
            />
            <p className="eyebrow">GRAND CLINIC</p>
            <h2>
              {c.kind === "interim" ? "중간상담 결과" : "시술 상담 견적서"}
            </h2>
            <p>
              {c.patient.name} 님 · {c.category}
            </p>
            {quote.lines.map((l) => (
              <div className="list-row" key={l.id}>
                <span>
                  <b>{l.name}</b>
                  <small>
                    {l.label} × {l.quantity}
                  </small>
                </span>
                <QuoteLinePrice line={l} quote={quote} />
              </div>
            ))}
            <QuoteTotals quote={quote} error={quoteError} />
            <div className="button-row">
              <button
                disabled={
                  !!quoteError ||
                  !allowed(user, "export") ||
                  !allowed(user, "money.read")
                }
                onClick={() =>
                  work(async () => {
                    if (
                      !(await send("audit.export", {
                        format: "consultation-pdf",
                      }))
                    )
                      throw new Error(
                        "서버에 내보내기 기록을 저장하지 못했습니다. 연결 후 다시 시도해주세요.",
                      );
                    await prepareExport([
                      { blob: await pdf(), name: documentName(draft, author) },
                    ]);
                  })
                }
              >
                병원용 PDF
              </button>
              {!quoteError && (
                <PatientQuote
                  consultation={{ ...draft, quote }}
                  consents={s.quoteConsents || []}
                  user={user}
                  dirty={dirty}
                  save={save}
                  send={send}
                />
              )}
            </div>
            {exportFiles.length > 0 && (
              <section
                className="quote-export-files"
                aria-label="생성한 견적서 파일"
              >
                <p role="status">{exportMessage}</p>
                {native && exportFiles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => work(() => saveExportFiles(exportFiles))}
                  >
                    폴더를 선택해 모두 저장
                  </button>
                )}
                {exportFiles.map((file, i) => (
                  <button
                    type="button"
                    key={file.name}
                    onClick={() => work(() => saveExportFiles([file]))}
                  >
                    {file.blob.type === "application/pdf"
                      ? "PDF 다시 저장"
                      : `${i + 1}페이지 JPG 저장`}
                  </button>
                ))}
              </section>
            )}
            {c.status === "H" && dirty && !readonly && (
              <p className="small" role="status">
                변경 내용을 보류·변경 저장한 뒤 최종 견적을 확인하고 확정하세요.
              </p>
            )}
            {c.status === "H" && (
              <div className="button-row">
                <button
                  className="primary"
                  disabled={
                    readonly ||
                    dirty ||
                    sourceInvalid ||
                    !!validationError ||
                    (c.kind !== "interim" && !quote.lines.length)
                  }
                  onClick={() =>
                    work(async () => {
                      if (JSON.stringify(draft) !== JSON.stringify(c)) {
                        await save();
                        throw new Error(
                          "변경 내용을 저장했습니다. 최신 견적을 확인하고 다시 확정하세요.",
                        );
                      }
                      if (
                        !window.confirm(
                          c.kind === "interim"
                            ? "중간상담을 완료할까요? 기존 패키지 진행 상태는 유지됩니다."
                            : c.kind === "renewal"
                              ? "기존 패키지를 완료하고 이 연장상담을 진행 중으로 확정할까요?"
                              : "성공 확정 후 본인 또는 관리자가 사유를 남기고 수정할 수 있습니다. 확정할까요?",
                        )
                      )
                        return;
                      await send(
                        "consultation.finalize",
                        {
                          status: "P",
                          documents: [],
                          ...(c.kind === "renewal"
                            ? { sourceRev: source?.rev }
                            : {}),
                        },
                        c.id,
                        c.rev,
                      );
                    })
                  }
                >
                  {c.kind === "interim"
                    ? "중간상담 완료"
                    : c.kind === "renewal"
                      ? "연장 확정 · 진행 중 유지"
                      : "성공 확정 · 진행 중"}
                </button>
                <button
                  disabled={
                    readonly || dirty || sourceInvalid || !!validationError
                  }
                  onClick={() =>
                    work(async () => {
                      if (JSON.stringify(draft) !== JSON.stringify(c)) {
                        await save();
                        throw new Error("저장 후 다시 확정하세요.");
                      }
                      if (
                        !window.confirm(
                          c.kind === "renewal"
                            ? "연장하지 않고 기존 패키지를 완료로 표시할까요?"
                            : c.kind === "interim"
                              ? "중간상담을 중단할까요? 기존 패키지 진행 상태는 유지됩니다."
                              : "실패 확정 후 본인 또는 관리자가 사유를 남기고 수정할 수 있습니다.",
                        )
                      )
                        return;
                      await send(
                        "consultation.finalize",
                        {
                          status: "F",
                          documents: [],
                          ...(c.kind === "renewal"
                            ? { sourceRev: source?.rev }
                            : {}),
                        },
                        c.id,
                        c.rev,
                      );
                    })
                  }
                >
                  {c.kind === "renewal"
                    ? "연장 안 함 · 완료"
                    : c.kind === "interim"
                      ? "중간상담 중단"
                      : "실패 확정"}
                </button>
              </div>
            )}
            {isAdministrator(user) && c.status !== "H" && (
              <div className="button-row">
                <button
                  onClick={() => {
                    const reason = window.prompt("계약 취소 사유 (환불 별도)");
                    if (reason)
                      work(() =>
                        send("consultation.cancel", { reason }, c.id, c.rev),
                      );
                  }}
                >
                  계약 취소
                </button>
                <button
                  onClick={() => {
                    const reason = window.prompt("재작성 사유");
                    if (reason)
                      work(() =>
                        send("consultation.rewrite", { reason }, c.id, c.rev),
                      );
                  }}
                >
                  재작성
                </button>
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                work(() =>
                  send(
                    "followup.save",
                    {
                      appointment: d.get("appointment"),
                      attendance: d.get("attendance"),
                    },
                    c.id,
                    c.rev,
                  ),
                );
              }}
            >
              <h3>예약·방문</h3>
              <input
                name="appointment"
                type="datetime-local"
                defaultValue={c.appointment}
              />
              <select name="attendance" defaultValue={c.attendance}>
                {["미정", "예약", "방문", "노쇼"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
              <button>상태 저장</button>
            </form>
          </div>
          <div className="card treatment-consent-signing">
            <h3>시술동의서</h3>
            <ConsentRecommendations
              consents={s.consents}
              lines={draft.quote.lines}
              queue={consentQueue}
              current={template}
              choose={chooseConsents}
            />
            <select
              aria-label="전체 시술동의서 양식"
              value={template}
              onChange={(e) => {
                chooseConsents(e.target.value ? [e.target.value] : []);
              }}
            >
              <option value="">게시된 양식 선택</option>
              {s.consents
                .filter((t) => t.status === "published")
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} v{t.version}
                  </option>
                ))}
            </select>
            {template &&
              (() => {
                const t = s.consents.find((t) => t.id === template)!;
                return (
                  <>
                    <div className="consent-text">{t.body}</div>
                    <ConsentChecks
                      items={t.checks}
                      selected={checks}
                      onChange={setChecks}
                      disabled={readonly}
                    />
                    <Field label="서명자">
                      <input
                        value={signer}
                        onChange={(e) => setSigner(e.target.value)}
                      />
                    </Field>
                    <SignaturePad key={template} onChange={setSig} />
                    <button
                      className="primary"
                      disabled={
                        !sig ||
                        readonly ||
                        !t.checks.every((check) => checks.includes(check))
                      }
                      onClick={() =>
                        work(async () => {
                          if (JSON.stringify(draft) !== JSON.stringify(c))
                            throw new Error("상담 변경을 먼저 저장하세요.");
                          await send("signature.create", {
                            consultationId: c.id,
                            templateId: t.id,
                            signer,
                            relationship: "본인",
                            checks,
                            image: sig,
                            contentHash: await sha(
                              consentContent(c) + JSON.stringify(t),
                            ),
                          });
                          const next = consentQueue.filter(
                            (id) =>
                              id !== t.id &&
                              s.consents.some(
                                (item) =>
                                  item.id === id && item.status === "published",
                              ),
                          );
                          setConsentQueue(next);
                          setTemplate(next[0] || "");
                          setChecks([]);
                          setSig("");
                        })
                      }
                    >
                      서명 저장
                    </button>
                  </>
                );
              })()}
            {!s.consents.some((t) => t.status === "published") && (
              <Empty>병원 검토 후 게시된 동의서가 없습니다.</Empty>
            )}
            {s.signatures
              .filter((x) => x.consultationId === c.id)
              .map((x) => (
                <p key={x.id}>
                  서명 기록 ·{" "}
                  {s.consents.find((t) => t.id === x.templateId)?.name ||
                    "보관된 양식"}{" "}
                  v{x.templateVersion} · {x.signer} ·{" "}
                  {new Date(x.createdAt).toLocaleString("ko-KR", {
                    timeZone: "Asia/Seoul",
                  })}
                </p>
              ))}
          </div>
        </div>
      )}
    </>
  );
}
async function compressPhoto(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const factor = Math.min(1, 2500 / Math.max(img.width, img.height)),
      canvas = document.createElement("canvas");
    canvas.width = img.width * factor;
    canvas.height = img.height * factor;
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((r) =>
      canvas.toBlob((b) => r(b!), "image/jpeg", 0.92),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
function CatalogView({
  state,
  user,
  send,
  work,
  initialCatalog,
  onImportConsumed,
}: {
  initialCatalog?: Catalog;
  onImportConsumed?: () => void;
  state: State;
  user: User;
  send: (...args: any[]) => Promise<any>;
  work: (f: () => Promise<any>) => any;
}) {
  const [loadedCatalogs, setLoadedCatalogs] = useState<Record<string, Catalog>>(
    {},
  );
  const [catalogLoadError, setCatalogLoadError] = useState("");
  const s = {
    ...state,
    catalogs: state.catalogs.map((c) =>
      loadedCatalogs[c.id]?.rev === c.rev ? loadedCatalogs[c.id] : c,
    ),
  };
  const can = allowed(user, "catalog.edit");
  const productBases = useRef<Partial<Record<CatalogBook, CatalogApplyGuard>>>(
    initialCatalog
      ? {
          [catalogBook(initialCatalog)]: catalogApplyGuard(
            state,
            catalogBook(initialCatalog),
          ),
        }
      : {},
  );
  const [folderDraft, putFolderDraft] = useState<Catalog>();
  const [editPaused, setEditPaused] = useState(false);
  const folderBasePublished = useRef("");
  const [folderWidth, setFolderWidth] = useState(() => {
    const n = Number(localStorage.getItem("codimate-folder-width"));
    return n >= 220 && n <= 600 ? n : 300;
  });
  const splitRef = useRef<HTMLDivElement>(null);
  const resizeStart = useRef<{ x: number; width: number } | null>(null);
  const resizeFolder = (width: number) => {
    const max = Math.min(
      600,
      Math.max(220, (splitRef.current?.clientWidth || 900) - 360),
    );
    const next = Math.min(max, Math.max(220, width));
    setFolderWidth(next);
    localStorage.setItem("codimate-folder-width", String(next));
  };

  const [book, setBook] = useState<CatalogBook>(
    initialCatalog ? catalogBook(initialCatalog) : "이벤트",
  );
  const [categoryMode, setCategoryMode] =
    useState<CatalogCategoryMode>("concern");
  const [drafts, setDrafts] = useState<Partial<Record<CatalogBook, Catalog>>>(
    initialCatalog ? { [catalogBook(initialCatalog)]: initialCatalog } : {},
  );
  useEffect(() => {
    if (initialCatalog) onImportConsumed?.();
  }, []);
  const unsaved =
    !!folderDraft ||
    Object.values(drafts).some(
      (c) =>
        c &&
        c.status === "draft" &&
        JSON.stringify(c) !==
          JSON.stringify(s.catalogs.find((saved) => saved.id === c.id)),
    );
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (unsaved) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    const leave = (e: Event) => {
      if (
        unsaved &&
        !window.confirm(
          "저장하지 않은 단가표 변경이 있습니다. 저장하지 않고 이동할까요?",
        )
      )
        e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    window.addEventListener("codimate:before-photo-leave", leave);
    return () => {
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("codimate:before-photo-leave", leave);
    };
  }, [unsaved]);
  const draft = drafts[book];
  const putDraft = (value: Catalog | undefined) =>
    setDrafts((previous) => ({ ...previous, [book]: value }));
  const setDraft = (value: Catalog | undefined) => {
    if (value?.status === "draft" && !productBases.current[book])
      productBases.current[book] = catalogApplyGuard(s, book);
    if (!value) delete productBases.current[book];
    if (value) setEditPaused(false);
    if (value && value.id === current?.id && value.status === "draft")
      edits.record(value);
    else edits.reset();
    putDraft(value);
  };
  const setFolderDraft = (value: Catalog | undefined) => {
    if (value && folderDraft) edits.record(value);
    else edits.reset();
    putFolderDraft(value);
  };
  const [searchScope, setSearchScope] = useState<CatalogSearchScope>("all");
  const [search, setSearch] = useState(""),
    [category, setCategory] = useState(""),
    [selected, setSelected] = useState(""),
    [reviewFilter, setReviewFilter] = useState<CatalogProductFilter>("all");
  const [bulkIds, setBulkIds] = useState<string[]>([]),
    [paste, setPaste] = useState("");
  const [deletingProducts, setDeletingProducts] = useState<string[]>([]);
  const [creatingProduct, setCreatingProduct] = useState(false);
  const [typeFilter, setTypeFilter] = useState<"all" | ProductType>("all");
  const [editingPackage, setEditingPackage] = useState<{
    optionId: string;
    plan: PackagePlan;
  }>();
  const latest = latestCatalog(s, book);
  const current =
    folderDraft ||
    draft ||
    s.catalogs
      .filter(
        (c) =>
          c.status === "draft" &&
          catalogBook(c) === book &&
          (!latest || c.updatedAt > latest.updatedAt),
      )
      .at(-1) ||
    latest;
  useEffect(() => {
    if (!current?.workspaceOnly) return;
    let active = true;
    setCatalogLoadError("");
    api("/catalogs/" + encodeURIComponent(current.id))
      .then(({ catalog }) => {
        if (active) {
          setLoadedCatalogs((v) => ({ ...v, [catalog.id]: catalog }));
          if (draft?.id === catalog.id) setDraft(catalog);
        }
      })
      .catch((e) => {
        if (active) setCatalogLoadError(e.message);
      });
    return () => {
      active = false;
    };
  }, [current?.id, current?.rev, current?.workspaceOnly]);
  const categoryCatalog = current && catalogCategoryView(current, categoryMode);
  const categoryProducts = new Map(
    categoryCatalog?.products.map((p) => [p.id, p]),
  );
  const websiteView = book === "이벤트" && categoryMode === "website";
  const products =
    current?.products.filter(
      (p) =>
        (!category ||
          inFolder(
            categoryCatalog!,
            categoryProducts.get(p.id) || p,
            category,
          )) &&
        matchesCatalogSearch(
          categoryCatalog!,
          categoryProducts.get(p.id) || p,
          search,
          searchScope,
        ) &&
        matchesCatalogProductFilter(p, reviewFilter) &&
        (typeFilter === "all" || productType(p) === typeFilter),
    ) || [];
  const product = current?.products.find((p) => p.id === selected);
  const editable =
    !editPaused && !folderDraft && current?.status === "draft" && can;
  const edits = useCatalogUndo(
    `${book}:${folderDraft ? "folder" : "product"}:${current?.id}:${current?.rev}`,
    current,
    can && (!!folderDraft || !!editable),
    (restored) => {
      if (folderDraft) putFolderDraft(restored);
      else putDraft(restored);
      setBulkIds([]);
      if (
        category &&
        !displayFolderNodes(restored).some((f) => f.id === category)
      )
        setCategory("");
      if (selected && !restored.products.some((p) => p.id === selected))
        setSelected("");
    },
  );
  const change = (p: Product) => {
    const prior = current?.products.find((x) => x.id === p.id);
    if (p.active && prior && !prior.active) {
      const issues = productReviewIssues(p);
      if (issues.length) {
        window.alert(
          "판매 활성화 전에 입력을 확인하세요.\n" + issues.join("\n"),
        );
        return;
      }
      p = { ...p, options: p.options.map((o) => ({ ...o, review: false })) };
    }
    if (current)
      setDraft({
        ...current,
        products: current.products.map((x) => (x.id === p.id ? p : x)),
      });
  };
  const cancelProductEdit = () => {
    const changed =
      draft &&
      JSON.stringify(draft) !==
        JSON.stringify(s.catalogs.find((c) => c.id === draft.id));
    if (
      changed &&
      !window.confirm(
        `${catalogBookLabel(book)} 단가표의 저장하지 않은 변경을 버리고 편집을 취소할까요?`,
      )
    )
      return;
    edits.reset();
    delete productBases.current[book];
    putDraft(draft && s.catalogs.find((c) => c.id === draft.id));
    setEditPaused(true);
    setSelected("");
    setBulkIds([]);
  };
  const removeProducts = (ids: string[]) => {
    if (!editable || !current) return;
    const removing = current.products.filter((p) => ids.includes(p.id));
    if (!removing.length) return;
    setDeletingProducts(removing.map((p) => p.id));
  };
  const confirmRemoveProducts = () => {
    if (!editable || !current) return;
    setDraft(deleteCatalogProducts(current, deletingProducts));
    setBulkIds([]);
    if (deletingProducts.includes(selected)) setSelected("");
    setDeletingProducts([]);
  };
  const save = async () => {
    if (!current) throw new Error("단가표를 선택하세요");
    if (current.status !== "draft") return true;
    const ok = await send(
      "catalog.apply",
      {
        catalog: current,
        guard: productBases.current[book] || catalogApplyGuard(s, book),
      },
      crypto.randomUUID(),
    );
    if (ok) {
      setDraft(undefined);
      setSelected("");
      setBulkIds([]);
      setEditPaused(false);
    }
    return !!ok;
  };
  const beginProductEdit = () => {
    if (!current) return;
    if (current.status === "draft") {
      setEditPaused(false);
      return;
    }
    const now = new Date().toISOString();
    setDraft({
      ...structuredClone(current),
      id: crypto.randomUUID(),
      rev: 0,
      status: "draft",
      publishedAt: undefined,
      createdAt: now,
      updatedAt: now,
    });
  };
  const saveFolderChanges = async () => {
    if (!current || !folderDraft) return;

    if (
      await send(
        "catalog.folders.commit",
        {
          catalog: folderDraft,
          basePublishedId: folderBasePublished.current,
        },
        current.id,
        current.rev,
      )
    ) {
      setFolderDraft(undefined);
      setDraft(undefined);
      setBulkIds([]);
      setCategory("");
    }
  };
  useEffect(() => {
    if (!can || (!folderDraft && !editable)) return;
    window.addEventListener("keydown", dispatchCatalogCommand);
    return () => window.removeEventListener("keydown", dispatchCatalogCommand);
  }, [can, !!folderDraft, editable]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        !can ||
        (!folderDraft && !editable) ||
        e.defaultPrevented ||
        e.repeat ||
        e.shiftKey ||
        e.isComposing ||
        !(e.ctrlKey || e.metaKey) ||
        (e.code !== "KeyS" && e.key.toLowerCase() !== "s") ||
        e.altKey
      )
        return;
      e.preventDefault();
      if (
        document.querySelector(
          "[data-catalog-history-dialog], [data-catalog-shortcuts-dialog], [data-catalog-delete-dialog]",
        )
      )
        return;
      if (document.querySelector(".folder-inline-edit, .folder-decision")) {
        work(async () => {
          throw new Error(
            "폴더 이름 적용이나 확인 창의 선택을 마친 뒤 저장하세요",
          );
        });
        return;
      }
      const bulkDialog = document.querySelector("[data-catalog-bulk-editor]");
      if (bulkDialog) {
        bulkDialog
          .querySelector<HTMLButtonElement>(
            'button[data-catalog-command="publish"]:not(:disabled)',
          )
          ?.click();
        return;
      }
      if (folderDraft) work(saveFolderChanges);
      else if (editable)
        work(async () => {
          if (await save()) {
            setDraft(undefined);
            setSelected("");
          }
        });
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  if (current?.workspaceOnly)
    return (
      <div className="card" role="status">
        {catalogLoadError || "단가표 편집 원본을 불러오고 있습니다…"}
        {catalogLoadError && (
          <button
            onClick={() =>
              work(async () => {
                const { catalog } = await api(
                  "/catalogs/" + encodeURIComponent(current.id),
                );
                setLoadedCatalogs((v) => ({ ...v, [catalog.id]: catalog }));
                if (draft?.id === catalog.id) setDraft(catalog);
              })
            }
          >
            다시 불러오기
          </button>
        )}
      </div>
    );
  return (
    <div data-catalog-editor>
      <Title
        title="단가표 관리"
        description="메뉴 판매 활성·비활성을 관리합니다. 저장하면 상담에 바로 적용되며 이전 내용은 수정이력에서 복원할 수 있습니다."
      />
      <div className="tabs" aria-label="단가표 구분">
        {catalogBookDisplayOrder.map((kind) => (
          <button
            type="button"
            key={kind}
            className={book === kind ? "active" : ""}
            disabled={!!folderDraft}
            onClick={() => {
              setBook(kind);
              setEditPaused(false);
              setCategory("");
              setSelected("");
              setBulkIds([]);
            }}
          >
            {catalogBookLabel(kind)} SSOT
          </button>
        ))}
      </div>
      {book === "이벤트" && can && (
        <EventCatalogRefresh
          catalog={workingCatalog(s, "이벤트")}
          beauty={workingCatalog(s, "미용")}
          bases={{
            beauty: {
              id: workingCatalog(s, "미용")?.id || "",
              rev: workingCatalog(s, "미용")?.rev || 0,
              publishedId: latestCatalog(s, "미용")?.id || "",
            },
            event: {
              id: workingCatalog(s, "이벤트")?.id || "",
              rev: workingCatalog(s, "이벤트")?.rev || 0,
              publishedId: latestCatalog(s, "이벤트")?.id || "",
            },
          }}
          disabled={unsaved || !!folderDraft}
          onImport={async (pages, bases, options) => {
            if (
              await send(
                "catalog.homepage.import",
                { pages, bases, options, complete: true },
                crypto.randomUUID(),
              )
            ) {
              edits.reset();
              setDrafts({});
              productBases.current = {};
              setSelected("");
              setBulkIds([]);
              setCategory("");
              return true;
            }
            return false;
          }}
        />
      )}
      <details key={book} className="card catalog-advanced">
        <summary>
          추가 관리 <small>단가표 버전 · 새 메뉴 구성 · 수정 이력</small>
        </summary>
        <div className="card">
          <div className="table-toolbar">
            <select
              aria-label="단가표 버전"
              disabled={!!folderDraft}
              value={current?.id || ""}
              onChange={(e) => {
                setDraft(s.catalogs.find((c) => c.id === e.target.value));
                setSelected("");
                setBulkIds([]);
              }}
            >
              <option value="">단가표 선택</option>
              {s.catalogs
                .filter((c) => catalogBook(c) === book)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {catalogVersionLabel(c)}
                  </option>
                ))}
              {draft && !s.catalogs.some((c) => c.id === draft.id) && (
                <option value={draft.id}>저장 전 편집 내용</option>
              )}
            </select>
            {can && !folderDraft && (
              <button
                onClick={() => {
                  const now = new Date().toISOString();
                  setDraft({
                    id: crypto.randomUUID(),
                    rev: 0,
                    createdAt: now,
                    updatedAt: now,
                    schemaVersion: 1,
                    book,
                    version: `${catalogBookLabel(book)} 초안`,
                    status: "draft",
                    products: [],
                    folders: [],
                    references: [],
                  });
                }}
              >
                새 {catalogBookLabel(book)} 메뉴 구성
              </button>
            )}
            {current && can && !folderDraft && (
              <button
                onClick={() =>
                  setDraft({
                    ...structuredClone(current),
                    id: crypto.randomUUID(),
                    rev: 0,
                    status: "draft",
                    publishedAt: undefined,
                  })
                }
              >
                복사해서 수정
              </button>
            )}
          </div>
          {current && (
            <div className="catalog-summary">
              <span>{current.products.length}개 상품 후보</span>
              <span>
                {current.products.reduce(
                  (n, p) => n + productReviewIssues(p).length,
                  0,
                )}
                개 가격 확인 필요
              </span>
              <span>{current.references.length}개 원본 시트</span>
            </div>
          )}
        </div>
        {current && (
          <CatalogHistory
            state={s}
            catalog={current}
            disabled={unsaved}
            canEdit={can}
            work={work}
            restore={async (revisionId, base) => {
              if (
                await send(
                  "catalog.restore",
                  { revisionId, basePublishedId: latest?.id || "" },
                  base.id,
                  base.rev,
                )
              ) {
                setDraft(undefined);
                setCategory("");
                setSelected("");
                return true;
              }
              return false;
            }}
          />
        )}
      </details>
      <div
        className="catalog-admin catalog-resizable"
        ref={splitRef}
        style={{ "--folder-width": folderWidth + "px" } as React.CSSProperties}
      >
        {current && (
          <FolderWorkspace
            key={book + categoryMode}
            catalog={categoryCatalog!}
            heading={websiteView ? "홈페이지 폴더" : "고민별 폴더"}
            categorySwitch={
              book === "이벤트" ? (
                <CatalogCategorySwitch
                  value={categoryMode}
                  disabled={!!folderDraft}
                  onChange={(mode) => {
                    setCategoryMode(mode);
                    setCategory("");
                  }}
                />
              ) : undefined
            }
            selected={category}
            onSelect={setCategory}
            editing={!!folderDraft}
            canEdit={can && !websiteView}
            start={() => {
              if (unsaved) {
                work(async () => {
                  throw new Error(
                    "작성 중인 상품 변경을 저장하고 적용한 뒤 폴더를 수정하세요",
                  );
                });
                return;
              }
              folderBasePublished.current = latest?.id || "";
              setFolderDraft(editableTree(current));
              setBulkIds([]);
            }}
            cancel={() => {
              setFolderDraft(undefined);
              setBulkIds([]);
              setCategory("");
            }}
            save={saveFolderChanges}
            onChange={setFolderDraft}
            selectedIds={bulkIds}
            onSelection={setBulkIds}
            editActions={<CatalogEditActions actions={edits} />}
            work={work}
          />
        )}
        <div
          role="separator"
          aria-label="폴더 목록 너비 조절"
          aria-orientation="vertical"
          aria-valuemin={220}
          aria-valuemax={600}
          aria-valuenow={folderWidth}
          tabIndex={0}
          className="catalog-divider"
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              resizeFolder(folderWidth + (e.key === "ArrowLeft" ? -20 : 20));
            }
          }}
          onDoubleClick={() => resizeFolder(300)}
          onPointerDown={(e) => {
            resizeStart.current = { x: e.clientX, width: folderWidth };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (resizeStart.current)
              resizeFolder(
                resizeStart.current.width + e.clientX - resizeStart.current.x,
              );
          }}
          onPointerUp={() => {
            resizeStart.current = null;
          }}
          onPointerCancel={() => {
            resizeStart.current = null;
          }}
        >
          <span />
        </div>
        <div className="card" data-catalog-scope="products">
          {current && !folderDraft && (
            <div className="catalog-product-save">
              <div role="status" className="catalog-save-status">
                <strong>
                  {catalogBookLabel(book)} SSOT ·{" "}
                  {editable
                    ? "수정 중"
                    : current.status === "published"
                      ? current.id === latest?.id
                        ? "적용됨"
                        : "이전 기록"
                      : "저장·적용 필요"}
                </strong>
                <small>
                  메뉴 판매 활성{" "}
                  {current.products.filter((p) => p.active).length}개 · 비활성{" "}
                  {current.products.filter((p) => !p.active).length}개
                </small>
                <small>
                  {editable || current.status === "draft"
                    ? "저장하고 적용하면 상담의 메뉴 목록에 반영됩니다."
                    : `${catalogTime(current.publishedAt || current.updatedAt)} · ${current.id === latest?.id ? "저장 완료" : "현재 상담에 적용된 버전이 아닙니다"}`}
                </small>
              </div>
              {editable ? (
                <div className="button-row">
                  <button
                    type="button"
                    {...catalogCommand("productCancel")}
                    onClick={cancelProductEdit}
                  >
                    편집 취소
                  </button>
                  <button
                    type="button"
                    {...catalogCommand("productNew")}
                    disabled={!catalogNodes(current).length}
                    onClick={() => setCreatingProduct(true)}
                  >
                    상품 추가
                  </button>
                  <button
                    type="button"
                    className="primary"
                    {...catalogCommand("publish")}
                    onClick={() => work(save)}
                  >
                    저장하고 적용
                  </button>
                </div>
              ) : (
                can && (
                  <button type="button" onClick={beginProductEdit}>
                    단가표 수정
                  </button>
                )
              )}
            </div>
          )}
          {editable && <CatalogEditActions actions={edits} />}

          <div className="table-toolbar">
            <div className="search">
              <Search size={18} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="단가표 검색"
                placeholder={
                  searchScope === "folder"
                    ? "폴더명 검색"
                    : searchScope === "product"
                      ? "상품명 검색"
                      : "폴더명 또는 상품명 검색"
                }
              />
            </div>
            <select
              aria-label="검색 대상"
              value={searchScope}
              onChange={(e) =>
                setSearchScope(e.target.value as CatalogSearchScope)
              }
            >
              <option value="all">폴더명 + 상품명</option>
              <option value="folder">폴더명만</option>
              <option value="product">상품명만</option>
            </select>
            <select
              aria-label="상품 타입 필터"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as typeof typeFilter);
                setBulkIds([]);
              }}
            >
              <option value="all">모든 타입</option>
              {Object.entries(productTypeLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <select
              aria-label="상품 필터"
              value={reviewFilter}
              onChange={(e) => {
                setReviewFilter(e.target.value as CatalogProductFilter);
                setBulkIds([]);
              }}
            >
              <option value="all">전체 항목</option>
              <option value="active">판매 활성</option>
              <option value="inactive">판매 비활성</option>
              <option value="details">가격·구성·판매 조건</option>
              <option value="tax">부가세 미확정</option>
              <option value="missing">가격 미기재·범위</option>
            </select>
          </div>
          {search.trim() && category && (
            <p className="catalog-search-scope">
              선택한 폴더 안에서 검색 중{" "}
              <button type="button" onClick={() => setCategory("")}>
                전체 폴더에서 검색
              </button>
            </p>
          )}
          {editable && current && (
            <details className="bulk-edit">
              <summary>표 편집·선택 가격 조정·엑셀 붙여넣기</summary>
              <div className="button-row">
                <button onClick={() => setBulkIds(products.map((p) => p.id))}>
                  현재 목록 선택
                </button>
                <button onClick={() => setBulkIds([])}>선택 해제</button>
                <button
                  {...catalogCommand("price")}
                  disabled={!bulkIds.length}
                  onClick={() => {
                    const raw = window.prompt(
                      "선택 상품 옵션의 가격 조정률 (%) · 예: 5, -10",
                    );
                    if (raw === null) return;
                    const percent = Number(raw);
                    if (
                      !Number.isFinite(percent) ||
                      percent < -100 ||
                      percent > 1000
                    )
                      return;
                    setDraft({
                      ...current,
                      products: current.products.map((p) =>
                        bulkIds.includes(p.id)
                          ? {
                              ...p,
                              options: p.options.map((o) => ({
                                ...o,
                                price:
                                  o.price === null
                                    ? null
                                    : Math.round(o.price * (1 + percent / 100)),
                              })),
                            }
                          : p,
                      ),
                    });
                  }}
                >
                  선택 가격 일괄 조정
                </button>
                <button
                  {...catalogCommand("deactivate")}
                  disabled={!bulkIds.length}
                  onClick={() =>
                    setDraft({
                      ...current,
                      products: current.products.map((p) =>
                        bulkIds.includes(p.id) ? { ...p, active: false } : p,
                      ),
                    })
                  }
                >
                  선택 비활성화
                </button>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>선택</th>
                      <th>상품</th>
                      <th>첫 옵션 가격</th>
                      <th>판매</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <input
                            type="checkbox"
                            aria-label={p.name + " 선택"}
                            checked={bulkIds.includes(p.id)}
                            onChange={(e) =>
                              setBulkIds(
                                e.target.checked
                                  ? [...bulkIds, p.id]
                                  : bulkIds.filter((id) => id !== p.id),
                              )
                            }
                          />
                        </td>
                        <td>{p.name}</td>
                        <td>
                          <NumberInput
                            aria-label={p.name + " 가격"}
                            type="number"
                            min={0}
                            value={p.options[0]?.price ?? ""}
                            disabled={!p.options.length}
                            onChange={(e) =>
                              change({
                                ...p,
                                options: p.options.map((o, i) =>
                                  i
                                    ? o
                                    : {
                                        ...o,
                                        price:
                                          e.target.value === ""
                                            ? null
                                            : Number(e.target.value),
                                      },
                                ),
                              })
                            }
                          />
                        </td>
                        <td>
                          <input
                            aria-label={p.name + " 판매"}
                            type="checkbox"
                            checked={p.active}
                            onChange={(e) =>
                              change({ ...p, active: e.target.checked })
                            }
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>
                카테고리 / 상품명 / 옵션명 / 가격 / 부가세(별도·포함·면세) 열을
                엑셀에서 복사하세요. 비활성으로 추가되며 내용을 확인한 뒤 판매를
                켭니다.
              </p>
              <textarea
                value={paste}
                onChange={(e) => setPaste(e.target.value)}
                placeholder="탭으로 구분된 여러 행"
              />
              <button
                {...catalogCommand("pasteRows")}
                onClick={() =>
                  work(async () => {
                    const now = new Date().toISOString();
                    const rows = paste
                      .trim()
                      .split(/\r?\n/)
                      .filter(Boolean)
                      .map((row) => {
                        const [category, name, label, raw, tax] =
                          row.split("\t");
                        if (!category || !name || !label)
                          throw new Error("카테고리·상품·옵션 열을 확인하세요");
                        const price = raw?.trim()
                          ? Number(raw.replaceAll(",", ""))
                          : null;
                        if (
                          price !== null &&
                          (!Number.isSafeInteger(price) || price < 0)
                        )
                          throw new Error("가격을 확인하세요");
                        return {
                          id: crypto.randomUUID(),
                          rev: 1,
                          createdAt: now,
                          updatedAt: now,
                          category,
                          name,
                          description: "",
                          composition: "",
                          active: false,
                          sources: [],
                          options: [
                            {
                              id: crypto.randomUUID(),
                              label,
                              price,
                              tax:
                                tax === "포함"
                                  ? "inclusive"
                                  : tax === "면세"
                                    ? "exempt"
                                    : tax === "별도"
                                      ? "exclusive"
                                      : "unknown",
                              review: true,
                              issues: ["붙여넣기 자료 검토"],
                              sources: [],
                              priceKind: "clinic",
                              unit: "개",
                            },
                          ],
                        } as Product;
                      });
                    setDraft({
                      ...current,
                      products: [...current.products, ...rows],
                    });
                    setPaste("");
                  })
                }
              >
                후보 행 추가
              </button>
            </details>
          )}
          {!current ? (
            <Empty>
              ‘추가 관리’에서 새 메뉴를 구성하거나, 설정 → 단가표 자료 교환에서
              JSON을 가져오세요.
            </Empty>
          ) : (
            <CatalogProductRows
              key={book}
              catalog={current}
              groupingCatalog={categoryCatalog}
              allowMove={!websiteView}
              products={products}
              selectedFolder={category}
              editable={!!editable}
              folderEditing={!!folderDraft}
              selectedIds={bulkIds}
              onSelection={setBulkIds}
              onSave={save}
              onDelete={removeProducts}
              onChange={folderDraft ? setFolderDraft : setDraft}
              onEdit={(id) => {
                if (can && !folderDraft) setEditPaused(false);
                if (can && !folderDraft && current.status === "published") {
                  const now = new Date().toISOString();
                  setDraft({
                    ...structuredClone(current),
                    id: crypto.randomUUID(),
                    rev: 0,
                    status: "draft",
                    publishedAt: undefined,
                    createdAt: now,
                    updatedAt: now,
                  });
                }
                setSelected(id);
              }}
              work={work}
            />
          )}
          {current && editable && (
            <div className="button-row">
              <button
                disabled={!catalogNodes(current).length}
                onClick={() => setCreatingProduct(true)}
              >
                상품 추가
              </button>
              <button className="primary" onClick={() => work(save)}>
                저장하고 적용
              </button>
            </div>
          )}
        </div>
      </div>
      {creatingProduct && current && editable && (
        <Modal
          title="새 상품 만들기"
          close={() => {
            if (window.confirm("작성 중인 상품을 취소할까요?"))
              setCreatingProduct(false);
          }}
        >
          <ProductWizard
            catalog={current}
            catalogs={[
              ...latestCatalogs(s).filter((c) => catalogBook(c) !== book),
              current,
            ]}
            initialFolder={category}
            onAddBlock={(p) =>
              setDraft({ ...current, products: [...current.products, p] })
            }
            onCancel={() => {
              if (window.confirm("작성 중인 상품을 취소할까요?"))
                setCreatingProduct(false);
            }}
            onCreate={(p, folders) => {
              setDraft(addCatalogProduct(current, p, folders));
              setCategoryMode("concern");
              setCategory(p.folderId || "");
              setSearch("");
              setReviewFilter("all");
              setTypeFilter("all");
              setCreatingProduct(false);
              setSelected(p.id);
            }}
          />
        </Modal>
      )}
      {editingPackage && product && current && (
        <Modal
          title="패키지 블록 구성 편집"
          close={() => setEditingPackage(undefined)}
        >
          <PackageBuilder
            catalogs={[
              ...latestCatalogs(s).filter((c) => catalogBook(c) !== book),
              current,
            ]}
            value={editingPackage.plan}
            onAddBlock={(p) =>
              setDraft({ ...current, products: [...current.products, p] })
            }
            blockCatalog={current}
            onChange={(plan) => setEditingPackage({ ...editingPackage, plan })}
          />
          <button
            className="primary"
            onClick={() =>
              work(async () => {
                const updated = packageOption(
                  editingPackage.plan,
                  product.options.find(
                    (o) => o.id === editingPackage.optionId,
                  )!,
                );
                change({
                  ...product,
                  options: product.options.map((o) =>
                    o.id === updated.id ? updated : o,
                  ),
                });
                setEditingPackage(undefined);
              })
            }
          >
            구성·가격 적용
          </button>
        </Modal>
      )}
      {product && !editingPackage && (
        <Modal title="상품·옵션 편집" close={() => setSelected("")}>
          <div data-catalog-product-editor>
            {editable && <CatalogEditActions actions={edits} />}
            <p className="catalog-review-notice">
              {editable
                ? "가격·부가세와 원본 근거를 확인하세요. ‘저장하고 적용’을 누르면 메뉴 판매 상태와 수정 내용이 상담에 반영됩니다."
                : folderDraft
                  ? "폴더 편집 중에는 상품 상세를 조회할 수 있습니다. 폴더 편집을 저장하거나 취소한 뒤 상품을 검토하세요."
                  : "상품 상세 조회 화면입니다. 단가표 편집 권한이 있어야 수정할 수 있습니다."}
            </p>
            {editable && (
              <div className="catalog-review-save">
                <button
                  className="primary"
                  onClick={() =>
                    work(async () => {
                      if (await save()) {
                        setDraft(undefined);
                        setSelected("");
                      }
                    })
                  }
                >
                  저장하고 적용
                </button>
              </div>
            )}
            <WebsiteSourceInfo product={product} />
            <EventSourceInfo
              info={product.webEvent}
              salePrice={product.options[0]?.price}
              regularPrice={
                product.options[0]
                  ? eventOptionPrices(product, product.options[0]).regularPrice
                  : undefined
              }
            />
            <div className="form-grid catalog-product-basics">
              <Field label="상품명">
                <input
                  disabled={!editable}
                  value={product.name}
                  onChange={(e) => change({ ...product, name: e.target.value })}
                />
              </Field>
              <Field label="상품 타입">
                <select
                  disabled={!editable}
                  value={productType(product)}
                  onChange={(e) =>
                    change({
                      ...product,
                      productType: e.target.value as ProductType,
                      ...(e.target.value === "block"
                        ? { publicVisible: false }
                        : {}),
                    })
                  }
                >
                  {Object.entries(productTypeLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="소속 폴더">
                <select
                  disabled={!editable}
                  value={productFolder(current!, product)}
                  onChange={(e) =>
                    change({
                      ...product,
                      folderId: sourceFolderId(current!, e.target.value),
                    })
                  }
                >
                  {(current ? catalogNodes(current) : rootFolders).map((f) => (
                    <option key={f.id} value={f.id}>
                      {folderPath(current!, f.id)
                        .map((x) => x.name)
                        .join(" / ")}
                    </option>
                  ))}
                </select>
                <small>원본 분류: {product.category}</small>
              </Field>
            </div>
            {(book === "보험" || product.insurance) && (
              <InsuranceEditor
                product={product}
                disabled={!editable}
                onChange={change}
              />
            )}
            {product.descriptionOrigin === "generated" && (
              <p className="small">
                자동 작성한 설명입니다. 실제 시술 목적·구성을 확인하고 수정할 수
                있습니다.
              </p>
            )}
            {product.packageScheduleReview && (
              <p className="error">
                회차 구성 확인: {product.packageScheduleReview}
              </p>
            )}
            <Field label="설명">
              <textarea
                disabled={!editable}
                value={product.description}
                onChange={(e) =>
                  change({
                    ...product,
                    description: e.target.value,
                    descriptionOrigin: undefined,
                  })
                }
              />
              <small>
                맞춤 시술 찾기에서 환자에게 보이는 설명입니다. 미용·보험의 금액
                표기는 공개 화면에서 ‘맞춤 상담 후 안내’로 표시합니다.
              </small>
            </Field>
            <OfferingEditor
              offering={product.offering}
              disabled={!editable}
              onChange={(offering) => change({ ...product, offering })}
            />
            <label className="check">
              <input
                type="checkbox"
                disabled={!editable}
                checked={!!product.packageBySession}
                onChange={(e) =>
                  change({ ...product, packageBySession: e.target.checked })
                }
              />
              옵션 회차에 맞춰 패키지 구성 표시
            </label>
            {product.packageBySession && (
              <label className="check">
                <input
                  type="checkbox"
                  disabled={!editable}
                  checked={!!product.packageAllowGaps}
                  onChange={(e) =>
                    change({ ...product, packageAllowGaps: e.target.checked })
                  }
                />
                간격 진료 일정: 8·10·12주차처럼 주차 건너뛰기 허용
              </label>
            )}
            <Field label="패키지·회차별 구성">
              <textarea
                disabled={!editable}
                placeholder="1주차 시술 A + 관리 B\n2주차 시술 A + 관리 C"
                value={product.composition}
                onChange={(e) =>
                  change({ ...product, composition: e.target.value })
                }
              />
            </Field>
            <label className="check">
              <input
                type="checkbox"
                disabled={!editable}
                checked={product.active}
                onChange={(e) =>
                  change({ ...product, active: e.target.checked })
                }
              />
              메뉴 판매 활성
            </label>
            <Field label="미용·보험 구분">
              <select
                disabled={!editable}
                value={productCategory(product)}
                onChange={(e) =>
                  change({
                    ...product,
                    careCategory: e.target.value as "미용" | "보험",
                  })
                }
              >
                <option>미용</option>
                <option>보험</option>
              </select>
            </Field>
            {!product.options.length && (
              <p className="error" role="status">
                판매 활성화에는 옵션이 최소 1개 필요합니다. 아래 ‘옵션 추가’를
                눌러 기본 또는 GOLD·PLATINUM 같은 등급 이름, 판매 가격, 부가세를
                입력하세요. 멤버십 혜택 금액과 판매 가격은 별개입니다.
              </p>
            )}
            {product.options.map((o, i) => (
              <div
                className="option-edit"
                key={o.id}
                role="region"
                aria-label={`${o.label} 옵션`}
              >
                <div className="section-title">
                  <b>
                    옵션 {i + 1} · {o.label}
                  </b>
                  {editable && (
                    <button
                      type="button"
                      className="catalog-delete-button"
                      aria-label={`${o.label} 옵션 삭제`}
                      onClick={() => {
                        if (
                          !window.confirm(
                            `${o.label} 옵션을 삭제할까요?${product.options.length === 1 ? " 마지막 옵션을 삭제하면 상품이 비활성화됩니다." : ""} 기존 상담·견적 기록은 유지됩니다. 저장하고 적용을 눌러야 반영됩니다.`,
                          )
                        )
                          return;
                        const options = product.options.filter(
                          (x) => x.id !== o.id,
                        );
                        change({
                          ...product,
                          options,
                          active: options.length ? product.active : false,
                        });
                      }}
                    >
                      <Trash2 size={16} /> 옵션 삭제
                    </button>
                  )}
                </div>
                {o.packagePlan && editable && (
                  <button
                    className="package-edit-button"
                    onClick={() =>
                      setEditingPackage({
                        optionId: o.id,
                        plan: structuredClone(o.packagePlan!),
                      })
                    }
                  >
                    블록·회차·할인 구성 편집
                  </button>
                )}
                <Field label="옵션">
                  <input
                    disabled={!editable}
                    value={o.label}
                    onChange={(e) => {
                      const options = [...product.options];
                      options[i] = { ...o, label: e.target.value };
                      change({ ...product, options });
                    }}
                  />
                </Field>
                {o.priceKind !== "quote" &&
                  (book === "이벤트" ||
                    product.webEvent ||
                    o.priceKind === "event" ||
                    o.regularPrice !== undefined) && (
                    <Field label="정가 (원)">
                      <NumberInput
                        type="number"
                        min={0}
                        step={1}
                        disabled={!editable}
                        aria-label={`${o.label} 정가 (원)`}
                        value={eventOptionPrices(product, o).regularPrice ?? ""}
                        placeholder="정가 미확정"
                        onChange={(e) =>
                          change({
                            ...product,
                            options: product.options.map((x) =>
                              x.id === o.id
                                ? {
                                    ...x,
                                    regularPrice:
                                      e.target.value === ""
                                        ? null
                                        : Number(e.target.value),
                                  }
                                : x,
                            ),
                          })
                        }
                      />
                    </Field>
                  )}
                <Field
                  label={
                    product.insurance?.coverage === "covered"
                      ? "환자 본인부담금 (원)"
                      : book === "이벤트" ||
                          product.webEvent ||
                          o.priceKind === "event"
                        ? "판매가 (원)"
                        : "가격 (원)"
                  }
                >
                  <NumberInput
                    disabled={!editable || o.priceKind === "quote"}
                    placeholder={
                      o.priceKind === "quote"
                        ? "장바구니에서 입력"
                        : "가격 미확정"
                    }
                    type="number"
                    value={o.price ?? ""}
                    min={0}
                    onChange={(e) => {
                      const options = [...product.options];
                      options[i] = {
                        ...o,
                        price:
                          e.target.value === "" ? null : Number(e.target.value),
                      };
                      change({ ...product, options });
                    }}
                  />
                </Field>
                {o.priceKind !== "quote" &&
                  (book === "이벤트" ||
                    product.webEvent ||
                    o.priceKind === "event" ||
                    o.regularPrice !== undefined) && (
                    <div className="event-price-preview">
                      <EventPrice {...eventOptionPrices(product, o)} />
                      {eventOptionPrices(product, o).regularPrice !== null &&
                        o.price !== null &&
                        o.price >
                          eventOptionPrices(product, o).regularPrice! && (
                          <small>
                            판매가가 정가보다 높아 할인율을 표시하지 않습니다.
                          </small>
                        )}
                    </div>
                  )}
                {(product.insurance?.coverage === "covered" ||
                  o.healthInsuranceAmount !== undefined) && (
                  <Field label="공단 청구액 (원, 참고)">
                    <NumberInput
                      aria-label={`${o.label} 공단 청구액`}
                      type="number"
                      min={0}
                      step={1}
                      disabled={!editable}
                      value={o.healthInsuranceAmount ?? ""}
                      onChange={(e) =>
                        change({
                          ...product,
                          options: product.options.map((x) =>
                            x.id === o.id
                              ? {
                                  ...x,
                                  healthInsuranceAmount:
                                    e.target.value === ""
                                      ? undefined
                                      : Number(e.target.value),
                                }
                              : x,
                          ),
                        })
                      }
                    />
                    <small>환자 장바구니·견적 금액에 더하지 않습니다.</small>
                  </Field>
                )}
                <Field label="가격 방식">
                  <select
                    disabled={!editable}
                    value={o.priceKind}
                    onChange={(e) =>
                      change({
                        ...product,
                        options: product.options.map((x) =>
                          x.id === o.id
                            ? {
                                ...x,
                                priceKind: e.target.value as typeof o.priceKind,
                                ...(e.target.value === "quote"
                                  ? { price: null, regularPrice: undefined }
                                  : {}),
                              }
                            : x,
                        ),
                      })
                    }
                  >
                    <option value="regular">정가</option>
                    <option value="clinic">원내 적용가</option>
                    <option value="event">이벤트가</option>
                    <option value="quote">상담 시 가격 입력</option>
                  </select>
                </Field>
                {o.priceKind === "quote" && (
                  <p className="small">
                    장바구니에서 가격과 책정 사유를 입력합니다. 견적서에는
                    입력한 금액만 표시됩니다. 부가세는 별도로 지정하세요.
                  </p>
                )}
                <Field label="부가세">
                  <select
                    aria-label="부가세"
                    disabled={!editable}
                    value={o.tax}
                    onChange={(e) => {
                      const options = [...product.options];
                      options[i] = { ...o, tax: e.target.value as any };
                      change({ ...product, options });
                    }}
                  >
                    <option value="unknown">확인 필요</option>
                    <option value="exclusive">별도</option>
                    <option value="inclusive">포함</option>
                    <option value="exempt">면세</option>
                  </select>
                </Field>
                <Field label="이 옵션만의 구성 (선택)">
                  <textarea
                    disabled={!editable}
                    placeholder="공통 구성과 다를 때 입력하세요. 비워두면 공통 구성의 해당 회차까지 표시합니다."
                    value={o.packageComposition || ""}
                    onChange={(e) =>
                      change({
                        ...product,
                        options: product.options.map((x) =>
                          x.id === o.id
                            ? {
                                ...x,
                                packageComposition: e.target.value || undefined,
                              }
                            : x,
                        ),
                      })
                    }
                  />
                </Field>
                {(product.packageBySession || o.packageComposition) && (
                  <>
                    <Field label="패키지 방문 횟수">
                      <NumberInput
                        type="number"
                        min="1"
                        max="1000"
                        disabled={!editable}
                        value={
                          o.packageSessionCount ?? optionSessionCount(o) ?? ""
                        }
                        onChange={(e) =>
                          change({
                            ...product,
                            options: product.options.map((x) =>
                              x.id === o.id
                                ? {
                                    ...x,
                                    packageSessionCount: e.target.value
                                      ? Number(e.target.value)
                                      : undefined,
                                  }
                                : x,
                            ),
                          })
                        }
                      />
                    </Field>
                    <details>
                      <summary>
                        {optionSessionCount(o) || "선택"}회차 패키지 구성
                        미리보기
                      </summary>
                      <p style={{ whiteSpace: "pre-line" }}>
                        {optionPackageComposition(product, o) ||
                          "회차 수와 1회차부터의 공통 구성을 확인하세요."}
                      </p>
                    </details>
                  </>
                )}
                <OfferingEditor
                  offering={o.offering}
                  option
                  disabled={!editable}
                  onChange={(offering) =>
                    change({
                      ...product,
                      options: product.options.map((x) =>
                        x.id === o.id ? { ...x, offering } : x,
                      ),
                    })
                  }
                />
                <p className="small">
                  등급별 혜택은 옵션별 구성에 입력하세요. 옵션별 구성을 지정하면
                  상품의 공통 멤버십 구성 대신 사용됩니다. 회차별 구성 자동
                  표시를 켜면 공통 구성에서 해당 옵션의 회차까지만 안내합니다.
                </p>
                {!!o.issues.length && (
                  <p className="small">
                    원본 안내:{" "}
                    {o.issues
                      .filter((issue) => !/검토|항목별 확인/.test(issue))
                      .join(" · ")}
                  </p>
                )}
                <Field label="계산 단위">
                  <input
                    disabled={!editable}
                    value={o.unit}
                    onChange={(e) =>
                      change({
                        ...product,
                        options: product.options.map((x) =>
                          x.id === o.id ? { ...x, unit: e.target.value } : x,
                        ),
                      })
                    }
                  />
                </Field>
                {o.tax === "unknown" && (
                  <p className="error">
                    부가세 기준을 선택해야 판매용으로 게시할 수 있습니다.
                  </p>
                )}
                {!!o.sources.length && (
                  <details className="option-source">
                    <summary>이 옵션의 원본 가격·기준</summary>
                    {o.sources.map((source) => (
                      <p key={`${source.sheet}!${source.cell}`}>
                        <b>
                          {source.sheet}!{source.cell}
                        </b>
                        <br />
                        {source.text}
                      </p>
                    ))}
                  </details>
                )}
              </div>
            ))}
            {editable && (
              <div className="button-row">
                <button
                  {...catalogCommand("optionNew")}
                  onClick={() =>
                    change({
                      ...product,
                      options: [
                        ...product.options,
                        {
                          id: crypto.randomUUID(),
                          label: "새 옵션",
                          ...(product.offering?.kind === "membership"
                            ? {
                                offering: {
                                  ...structuredClone(product.offering),
                                  items: structuredClone(
                                    product.offering.items,
                                  ),
                                },
                              }
                            : {}),
                          price: null,
                          tax: "unknown",
                          review: true,
                          issues: ["가격 검토 필요"],
                          sources: [],
                          priceKind: "clinic",
                          unit: "개",
                        },
                      ],
                    })
                  }
                >
                  옵션 추가
                </button>
                <button
                  {...catalogCommand("productCopy")}
                  onClick={() => {
                    const copy = {
                      ...structuredClone(product),
                      id: crypto.randomUUID(),
                      name: product.name + " (복사)",
                      active: false,
                      options: product.options.map((o) => ({
                        ...o,
                        id: crypto.randomUUID(),
                      })),
                    };
                    setDraft({
                      ...current!,
                      products: [...current!.products, copy],
                    });
                    setSelected(copy.id);
                  }}
                >
                  상품 복제
                </button>
                <button
                  type="button"
                  className="catalog-delete-button"
                  {...catalogCommand("productDelete")}
                  onClick={() => removeProducts([product.id])}
                >
                  <Trash2 size={16} /> 상품 삭제
                </button>
                <button
                  {...catalogCommand("productKeep")}
                  className="primary"
                  onClick={() => setSelected("")}
                >
                  편집 내용 유지
                </button>
              </div>
            )}
            <details>
              <summary>원본 위치·내용</summary>
              {product.sources.map((source) => (
                <p key={`${source.sheet}!${source.cell}`}>
                  <b>
                    {source.sheet}!{source.cell}
                  </b>
                  <br />
                  {source.text}
                </p>
              ))}
            </details>
          </div>
        </Modal>
      )}
      {!!deletingProducts.length && current && (
        <CatalogDeleteConfirm
          title="상품 삭제 확인"
          onCancel={() => setDeletingProducts([])}
          onConfirm={confirmRemoveProducts}
        >
          <p>상품 {deletingProducts.length}개와 해당 옵션을 삭제할까요?</p>
          <ul>
            {current.products
              .filter((p) => deletingProducts.includes(p.id))
              .slice(0, 5)
              .map((p) => (
                <li key={p.id}>
                  {p.name} (옵션 {p.options.length}개)
                </li>
              ))}
          </ul>
          {deletingProducts.length > 5 && (
            <p>외 {deletingProducts.length - 5}개</p>
          )}
          <p>
            연결된 폴더에서도 함께 사라집니다. 삭제 후 초안을 저장하세요. 기존
            상담 기록은 유지됩니다.
          </p>
        </CatalogDeleteConfirm>
      )}
    </div>
  );
}
function SettingsView({
  initialTab,
  state: s,
  user,
  send,
  work,
  refresh,
  health,
  deviceStorage,
  onCatalogImport,
  onPasswordChange,
  onLogout,
}: {
  initialTab?: string;
  deviceStorage: React.ReactNode;
  onCatalogImport: (catalog: Catalog) => void;
  onPasswordChange: () => void;
  onLogout: () => void;
  state: State;
  user: User;
  send: (...args: any[]) => Promise<any>;
  work: (fn: () => Promise<any>) => any;
  refresh: () => Promise<any>;
  health: any;
}) {
  const [tab, setTab] = useState(
      initialTab ||
        (isAdministrator(user)
          ? "grade"
          : canUseExecutiveFeatures(user)
            ? "consent"
            : allowed(user, "catalog.edit")
              ? "exchange"
              : "device"),
    ),
    [account, setAccount] = useState<User | undefined>(),
    [accountNotice, setAccountNotice] = useState(""),
    [storageRoot, setStorageRoot] = useState(health.storageRoot || "상담"),
    [storageNotice, setStorageNotice] = useState("");
  useEffect(() => {
    setStorageRoot(health.storageRoot || "상담");
  }, [health.storageRoot]);
  const tabs = [
    ["account", "내 계정", true],
    ["grade", "환자 등급", isAdministrator(user)],
    ["users", "직원·권한", isAdministrator(user)],
    ["consent", "동의서 양식", canUseExecutiveFeatures(user)],
    ["exchange", "단가표 자료 교환", allowed(user, "catalog.edit")],
    [
      "connection",
      isAdministrator(user) ? "연결·복구" : "백업·복구",
      canUseExecutiveFeatures(user),
    ],
    ["device", "기기 보관", true],
    ["updates", "앱 업데이트", isAdministrator(user)],
    ["audit", "조회 기록·관리자 인계", isAdministrator(user)],
  ] as const;
  const visibleTabs = tabs.filter(([, , visible]) => visible);
  const activeTab = visibleTabs.some(([key]) => key === tab)
    ? tab
    : visibleTabs[0][0];
  return (
    <>
      <Title
        title="운영 설정"
        description="병원 운영 기준과 직원별 권한을 관리합니다."
      />
      <div className="tabs settings-tabs" aria-label="운영 설정 메뉴">
        {visibleTabs.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={activeTab === key ? "active" : ""}
            aria-pressed={activeTab === key}
          >
            {label}
          </button>
        ))}
      </div>
      {activeTab === "account" && (
        <div className="card">
          <MemberCard
            user={s.users.find((u) => u.id === user.id) || user}
            savePhoto={async (photo) => {
              await api("/profile-photo", {
                method: "POST",
                body: JSON.stringify({ photo }),
              });
              await refresh();
            }}
          />
          <div className="button-row">
            <button onClick={onPasswordChange}>비밀번호 변경</button>
            <button onClick={onLogout}>
              <LogOut size={17} /> 로그아웃
            </button>
          </div>
          <p className="small">
            현재 비밀번호 확인 후 12자 이상으로 변경합니다. 다른 기기의 로그인은
            해제됩니다.
          </p>
        </div>
      )}
      {activeTab === "device" && deviceStorage}
      {activeTab === "exchange" && allowed(user, "catalog.edit") && (
        <CatalogExchange
          state={s}
          user={user}
          send={send}
          onImport={onCatalogImport}
        />
      )}
      {activeTab === "audit" && isAdministrator(user) && (
        <>
          <ConsultationAudit state={s} user={user} send={send} />
          <AdministrationReview
            state={s}
            user={user}
            work={work}
            refresh={refresh}
          />
        </>
      )}
      {activeTab === "updates" && (
        <form
          className="card"
          onSubmit={(e) => {
            e.preventDefault();
            const d = Object.fromEntries(new FormData(e.currentTarget));
            work(() =>
              api("/update", {
                method: "POST",
                body: JSON.stringify({
                  ...d,
                  versionCode: Number(d.versionCode),
                }),
              }),
            );
          }}
        >
          <h3>APK 업데이트 게시</h3>
          <p>
            같은 서명 키로 만든 APK의 주소와 빌드 결과의 SHA-256을 등록합니다.
          </p>
          <div className="form-grid">
            {[
              ["version", "표시 버전"],
              ["versionCode", "버전 코드"],
              ["url", "APK HTTPS 주소"],
              ["sha256", "SHA-256"],
            ].map(([name, label]) => (
              <Field key={name} label={label}>
                <input
                  name={name}
                  required
                  type={
                    name === "versionCode"
                      ? "number"
                      : name === "url"
                        ? "url"
                        : "text"
                  }
                />
              </Field>
            ))}
          </div>
          <Field label="변경 내용">
            <textarea name="notes" required />
          </Field>
          <button className="primary">업데이트 게시</button>
        </form>
      )}
      {activeTab === "grade" && (
        <>
          <VipPolicySettings state={s} send={send} work={work} />
          <GradeSettings state={s} send={send} />
        </>
      )}
      {activeTab === "users" && (
        <div className="detail-grid employee-settings">
          <div className="card">
            <h3>직원 계정</h3>
            {accountNotice && <p role="status">{accountNotice}</p>}
            {s.users.map((u) => (
              <button
                className="list-row"
                key={u.id}
                onClick={() => setAccount(normalizeUser(u))}
              >
                <b>{u.name}</b>
                <span>
                  {u.username} · {jobRoleLabels[u.role]} ·{" "}
                  {permissionLevelLabels[permissionLevelOf(u)]} ·{" "}
                  {u.active ? "사용" : "중지"}
                </span>
              </button>
            ))}
            <button
              onClick={() =>
                setAccount({
                  id: "",
                  name: "",
                  username: "",
                  role: "coordinator",
                  permissionLevel: "standard",
                  active: true,
                  permissions: {},
                })
              }
            >
              계정 추가
            </button>
          </div>
          {account && (
            <form
              className="card"
              key={account.id}
              onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                work(async () => {
                  await api("/users", {
                    method: "POST",
                    body: JSON.stringify({
                      ...account,
                      name: d.get("name"),
                      jobTitle: d.get("jobTitle"),
                      username: d.get("username"),
                    }),
                  });
                  await refresh();
                  setAccountNotice(
                    account.id
                      ? "계정 정보를 저장했습니다."
                      : "계정을 만들었습니다. 초기 비밀번호는 아이디와 같으며 첫 로그인에서 변경합니다.",
                  );
                  setAccount(undefined);
                });
              }}
            >
              <Field label="이름">
                <input name="name" defaultValue={account.name} required />
              </Field>
              <Field label="직급 (직원증 표시)">
                <input
                  name="jobTitle"
                  defaultValue={account.jobTitle || ""}
                  maxLength={60}
                  placeholder="예: 실장, 팀장"
                />
              </Field>
              <Field label="아이디">
                <input
                  name="username"
                  defaultValue={account.username}
                  required
                />
              </Field>
              <p className="small">
                새 계정의 초기 비밀번호는 아이디와 같습니다. 첫 로그인 시 본인이
                12자 이상으로 변경합니다.
              </p>
              {account.id && (
                <button
                  type="button"
                  onClick={() => {
                    if (
                      !window.confirm(
                        `${account.name}님의 비밀번호를 아이디(${account.username})로 초기화할까요? 기존 로그인은 해제되고 다음 로그인에서 새 비밀번호를 설정합니다.`,
                      )
                    )
                      return;
                    void work(async () => {
                      await api("/users/reset-password", {
                        method: "POST",
                        body: JSON.stringify({ id: account.id }),
                      });
                      if (account.id === user.id) {
                        await forgetLogin();
                        location.reload();
                        return;
                      }
                      await refresh();
                      setAccountNotice(
                        "비밀번호를 아이디로 초기화했습니다. 다음 로그인에서 새 비밀번호를 설정해야 합니다.",
                      );
                      setAccount(undefined);
                    });
                  }}
                >
                  비밀번호 초기화
                </button>
              )}
              <Field label="역할">
                <select
                  aria-label="역할"
                  required
                  value={account.role === "admin" ? "" : account.role}
                  onChange={(e) =>
                    setAccount({ ...account, role: e.target.value as any })
                  }
                >
                  <option value="" disabled>
                    직무를 선택하세요
                  </option>
                  {jobRoles.map((role) => (
                    <option key={role} value={role}>
                      {jobRoleLabels[role]}
                    </option>
                  ))}
                </select>
              </Field>
              {account.role === "admin" && (
                <p className="permission-notice">
                  기존 관리자 계정에는 직무가 기록되어 있지 않습니다. 저장 전에
                  직무를 선택하세요. 관리자 권한등급은 유지됩니다.
                </p>
              )}
              <Field label="권한등급">
                <select
                  aria-label="권한등급"
                  value={permissionLevelOf(account)}
                  onChange={(e) =>
                    setAccount({
                      ...account,
                      permissionLevel: e.target
                        .value as User["permissionLevel"],
                    })
                  }
                >
                  {permissionLevels.map((level) => (
                    <option key={level} value={level}>
                      {permissionLevelLabels[level]}
                    </option>
                  ))}
                </select>
              </Field>
              <label className="check">
                <input
                  type="checkbox"
                  checked={account.active}
                  onChange={(e) =>
                    setAccount({ ...account, active: e.target.checked })
                  }
                />
                사용 계정
              </label>
              <AccountPermissions account={account} onChange={setAccount} />
              <button className="primary">계정 저장</button>
            </form>
          )}
        </div>
      )}
      {activeTab === "consent" && (
        <TreatmentConsentManager
          consents={s.consents}
          signatures={s.signatures}
          send={send}
          work={work}
        />
      )}
      {isAdministrator(user) && activeTab === "connection" && (
        <>
          <AddressRegionSettings />
          <ReadProtectionStatus />
        </>
      )}
      {activeTab === "connection" && (
        <div className="detail-grid">
          {isAdministrator(user) && (
            <form
              className="card"
              onSubmit={(event) => {
                event.preventDefault();
                setStorageNotice("");
                work(async () => {
                  const result = await api("/storage", {
                    method: "POST",
                    body: JSON.stringify({
                      rootFolder: storageRoot.trim(),
                      baseRoot: health.storageRoot || "상담",
                    }),
                  });
                  await refresh();
                  setStorageNotice(
                    `저장 폴더를 ${result.rootFolder}(으)로 변경했습니다.`,
                  );
                });
              }}
            >
              <h3>OneDrive 저장 폴더</h3>
              <p>현재 위치: 내 파일 / {health.storageRoot || "상담"}</p>
              <Field label="저장 폴더 이름">
                <input
                  value={storageRoot}
                  onChange={(e) => {
                    setStorageRoot(e.target.value);
                    setStorageNotice("");
                  }}
                  required
                  maxLength={80}
                  placeholder="코디메이트"
                />
              </Field>
              <button
                type="button"
                onClick={() => {
                  setStorageRoot("코디메이트");
                  setStorageNotice("");
                }}
              >
                코디메이트로 입력
              </button>
              <p>
                변경 후: {storageRoot.trim() || "폴더 이름"} / 미용 ·{" "}
                {storageRoot.trim() || "폴더 이름"} / 보험
              </p>
              <p className="small">
                기존 폴더의 이름을 변경합니다. 사진·상담 기록·단가표·복구 자료가
                함께 유지되며 병원 전체에 적용됩니다. 같은 이름의 폴더가 있으면
                다른 이름을 입력하세요.
              </p>
              <button
                className="primary"
                disabled={
                  storageRoot.trim() === (health.storageRoot || "상담") ||
                  !!health.restoreRequired ||
                  (health.mode !== "local-development" &&
                    !health.driveConnected)
                }
              >
                저장 폴더 변경
              </button>
              {storageNotice && <p role="status">{storageNotice}</p>}
            </form>
          )}
          <div className="card">
            {isAdministrator(user) && (
              <>
                <h3>OneDrive 연결</h3>
                <p>
                  {health.driveConnected
                    ? "병원 OneDrive가 연결되어 있습니다."
                    : "운영 데이터를 저장할 병원 계정을 연결하세요."}
                </p>
                <button
                  className="primary"
                  onClick={() =>
                    work(async () => {
                      const d = await api("/onedrive/connect");
                      window.location.assign(d.url);
                    })
                  }
                >
                  Microsoft 계정 연결
                </button>
                <p className="small">
                  연결 정보는 서버에서 관리하며 직원에게 전달하지 않습니다.
                </p>
              </>
            )}
            <h3>백업·복구</h3>
            <p className="small">
              내려받은 암호화 백업은 이후 서버에서 영구삭제해도 자동으로
              정리되지 않습니다. 삭제 정리 중에는 새 백업을 만들 수 없습니다.
              이전 백업·사진·PDF 사본은 별도로 확인하세요.
            </p>
            <button
              onClick={() =>
                work(async () => {
                  const result = await api("/backup", { method: "POST" });
                  download(
                    new Blob([result.encrypted], { type: "application/json" }),
                    "codimate-backup-" + date() + ".enc",
                  );
                })
              }
            >
              암호화 백업 내보내기
            </button>
            <h3>원본에서 복구</h3>
            {health.restoreRequired && (
              <p role="alert" className="error">
                기존 OneDrive 자료를 발견했습니다. 재구축을 완료하기 전에는 새
                자료를 저장할 수 없습니다.
              </p>
            )}
            <p>
              OneDrive에 완료된 기록을 다시 읽어 검색·집계 인덱스를
              재구축합니다.
            </p>
            <RestoreJobPanel />
          </div>
          <div className="card">
            <h3>암호화 기기 보관</h3>
            <p>
              {vaultEnabled()
                ? "이 기기에 암호화 보관이 활성화되어 있습니다."
                : "로그인 화면에서 병원 기기 보관과 암호를 설정할 수 있습니다."}
            </p>
            <p className="small">사용자 ID: {user.id}</p>
            <h3>운영 상태</h3>
            <p>
              {health.mode === "local-development"
                ? "개발 서버 · 실제 OneDrive 저장 아님"
                : "운영 연결 모드"}
            </p>
            <p>대기 작업 {health.pending || 0}건</p>
            <button
              onClick={() =>
                work(async () => {
                  await api("/sync", { method: "POST" });
                  await refresh();
                })
              }
            >
              서버 저장 재시도
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function RecoveryView({
  pending,
  state,
}: {
  pending: Command[];
  state: State;
}) {
  const [conflicts, setConflicts] = useState<Command[]>([]);
  useEffect(() => {
    recoveryCommands().then(setConflicts);
  }, []);
  return (
    <>
      <p>
        충돌하거나 권한 확인이 필요한 내 변경입니다. 서버 내용은 자동으로
        덮어쓰지 않습니다. 관리자는 해당 기록과 비교해 정정할 수 있습니다.
      </p>
      {[...pending, ...conflicts].map((c) => (
        <details key={c.id}>
          <summary>
            {c.type} · {c.entityId || c.id}
          </summary>
          <div className="detail-grid">
            <div>
              <h3>기기에 보존한 내 변경</h3>
              <pre className="recovery-json">
                {JSON.stringify(c.payload, null, 2)}
              </pre>
            </div>
            <div>
              <h3>현재 서버 자료</h3>
              <pre className="recovery-json">
                {JSON.stringify(
                  Object.values(state)
                    .flat()
                    .find((x: any) => x.id === c.entityId) || "현재 자료 없음",
                  null,
                  2,
                )}
              </pre>
            </div>
          </div>
        </details>
      ))}
      {!pending.length && !conflicts.length && (
        <Empty>복구 대기 자료가 없습니다.</Empty>
      )}
    </>
  );
}
