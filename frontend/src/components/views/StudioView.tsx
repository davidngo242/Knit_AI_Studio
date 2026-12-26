"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Icon from "../Icon";
import InfoTip from "../InfoTip";
import CheckReview, { type ReviewItem, type Tone } from "../CheckReview";
import CodePalette, { StitchLegend } from "../CodePalette";
import CommandsPanel from "../CommandsPanel";
import MotifPanel from "../MotifPanel";
import ParamField from "../ParamField";
import PieceSheet from "../PieceSheet";
import PieceRail, { sourceFor } from "../PieceRail";
import Pop from "../Pop";
import RulerLayer, { type Mark } from "../RulerLayer";
import RulerPanel from "../RulerPanel";
import StampSwatch from "../StampSwatch";
import ViewPicker, { type View } from "../ViewPicker";
import YarnBall from "../YarnBall";
import YarnDock from "../YarnDock";
import { go, hhmm, startNewWizard, useApp } from "../store";
import { useRise } from "../useRise";
import { planOfDoc, useCarriers, useServerCheck } from "../useServerCheck";
import { aiExplain, type Advice, errorText, getMeasured, listProjects, type RealMeasure, shapePieces, updateProject, type ShapePieceOut, type ProjectSummary, type ShapeReq } from "@/lib/api";
import { isSaved } from "@/lib/garment/kho";
import { AUTO_TUCK_LABEL, CODES, pieceOf, stitchNameT } from "@/lib/knit/constants";
import { appear, crossfade, glide, rise } from "@/lib/motion";
import { floodFill, lineCells } from "@/lib/knit/paint";
import { stitchSymbol } from "@/lib/knit/stitchSymbol";
import { autoTuck, colorName, computeGrid, fixTucks, hex2, isRibRow, retuck, yarnLabels } from "@/lib/knit/engine";
import { byHand, gone, handCells, overNote, say } from "@/lib/knit/handwork";
import { MOTIF_MIN, absorbEdits, eachCell, figureIn, fromBlock, groundOf, hitPlace, lift, moveInst, newMotifId, pickFigure, placements, resize, rowsOf, withAnchor } from "@/lib/knit/motif";
import { detectMotifs, plainHem } from "@/lib/knit/layout";
import { densityAsk, hemOnly, isSynced, kitId, openWorn, sendWorn, strayNote, wornKey, wornPart, type PartKey } from "@/lib/garment/link";
import { kitOf, kitQuery, kitTags, newKitId, newPiece, noKit, openPart, savedParts } from "@/lib/knit/kitSet";
import { historyShelf, type PieceHistory } from "@/lib/knit/pieceHistory";
import { claimProject } from "@/lib/knit/lock";
import { editReq, lostCells, noDensity, refit, withReal } from "@/lib/knit/pieceShape";
import { dense, densityOf, pinDiff, pinned } from "@/lib/knit/pins";
import { neckCut, neckGuide, thumbDataUrl } from "@/lib/knit/render";
import { paintTiles, soon } from "@/lib/knit/tiles";
import { woolAll, woolCell, woolDetail, woolRows, woolSheet, woolTo } from "@/lib/knit/wool";
import { rowColors } from "@/lib/knit/carriers";
import { defaultRatio, openDoc, saveDoc, settle } from "@/lib/knit/docio";
import { StaleError } from "@/lib/knit/keep";
import { type Area, type Lock, type Step, NO_LOCK, applyCommands, diffEdits, planCommands, toCanvas } from "@/lib/knit/commands";
import { type Box, type Pt, type Seg, cm1, figureBox, gapsOf, knitOf, lastReal, measure, pieceSpans, snapPoint, straighten } from "@/lib/knit/ruler";
import { shiftLines } from "@/lib/knit/lines";
import { tvi, useLang } from "@/lib/i18n";
import { checkGrid, rowNo, type Issue, type Level } from "@/lib/knit/checks";
import { belowNeck, neckCutsOf } from "@/lib/knit/neckCut";
import { mergeServer } from "@/lib/knit/serverIssues";
import { regionsOf, spotsOf } from "@/lib/knit/spots";
import { GuideHint, openGuide } from "@/components/Guide";
import Coach, { replayCoach } from "@/components/Coach";
import { shownTheme, useTheme } from "@/lib/theme";
import { BACK_STYLES, type BackStyle, type Doc, type Edit, type GaugeInfo, type GridResult, type PieceShape, type PlacedMotif, type Project } from "@/lib/knit/types";

const CELL = 8;
const LFW = 52;  // cột Cò, bằng cột thứ hai của .gridwrap
/* Thu phóng chỉ tác động lên lưới. z = số px cho một kim; 100% = 5 px. Các mức cố định để bấm −/+ ra số tròn. */
const Z100 = 5, ZMIN = 1, ZMAX = 24;
const ZLEVELS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 10, 12.5, 15, 20, 24];
const zpct = (z: number) => Math.round((z / Z100) * 100);
const zstep = (z: number, dir: 1 | -1) => dir > 0 ? ZLEVELS.find((l) => l > z + 0.01) ?? ZMAX : [...ZLEVELS].reverse().find((l) => l < z - 0.01) ?? ZMIN;
type Mode = "basic" | "expert";
type Tool = "move" | "pen" | "bucket" | "pick" | "hand" | "stamp" | "sel" | "ruler";
type Tab = "motif" | "quick" | "cfg" | "ai" | "cmd";
/* Studio theo 5 bước (bản vẽ 21/12, David: "không biết phải làm gì trước gì sau"): mỗi bước chỉ hiện bảng và công cụ cần cho bước đó. */
type SStep = 1 | 2 | 3 | 4 | 5;
/* Mỗi bước một việc, một bảng; `sub` là tên bảng. Chỉ bước Cách dệt ở Chuyên sâu có thêm bảng Lệnh. */
const SSTEPS: { n: SStep; t: string; sub: string; tabs: Tab[]; tools: Tool[]; xtools?: Tool[] }[] = [
  { n: 1, t: "Họa tiết", sub: "Màu và nét vẽ", tabs: ["quick"], tools: ["pen", "bucket", "pick", "hand", "ruler", "stamp"] },
  { n: 2, t: "Bố trí", sub: "Thêm vào vải", tabs: ["motif"], tools: ["move", "hand", "ruler", "stamp"] },
  { n: 3, t: "Cách dệt", sub: "Phiếu dệt", tabs: ["cfg", "cmd"], tools: ["hand", "ruler", "pick"], xtools: ["pen", "bucket", "sel"] },
  { n: 4, t: "Kiểm tra", sub: "Kết quả kiểm", tabs: ["ai"], tools: ["hand", "ruler"], xtools: ["pick"] },
  { n: 5, t: "Xuất xưởng", sub: "Kiểm lần cuối và tải gói cho xưởng", tabs: [], tools: [] },
];
const tabsOf = (n: SStep, md: Mode): Tab[] => SSTEPS[n - 1].tabs.filter((x) => md === "expert" || x !== "cmd");
const toolsOf = (n: SStep, md: Mode): Tool[] => { const st = SSTEPS[n - 1]; return md === "expert" && st.xtools ? [...st.tools, ...st.xtools] : st.tools; };
const TN: Record<Tool, string> = { move: "Chọn hoa văn", pen: "Bút chấm", bucket: "Tô vùng", pick: "Hút màu/mũi", hand: "Kéo khung nhìn", stamp: "Mẫu con", sel: "Chọn vùng", ruler: "Thước đo" };
/* tên ngắn dưới biểu tượng công cụ */
const TS: Record<Tool, string> = { move: "Chọn", pen: "Vẽ", bucket: "Tô", pick: "Lấy màu", hand: "Kéo", stamp: "Mẫu", sel: "Vùng", ruler: "Thước" };
/* Màu len hay dùng khi thêm một sợi mới */
const YARNS = ["#f2ead9", "#d8c3a0", "#a06a43", "#6f7f5a", "#2f5d4c", "#26406b", "#7ea3bf", "#a3243b", "#d98c8c", "#e0a63a", "#8d8b88", "#1f1d1c"];
const yarnName = (hex: string) => colorName(hex2(hex));
/** Bảng bên mở sẵn khi việc chính của bước nằm trong bảng; bước vẽ thì nhường chỗ cho vải. */
const panelOpen = (n: SStep, md: Mode) => md === "expert" || n > 1;
type Snap = Pick<Doc, "P" | "set" | "edits" | "sedits">;
/* k: e = màu, s = mũi, b = cả hai (n màu + ns mũi), snap = lệnh đổi kích thước (lưu trạng thái trước/sau) */
interface Hist { k: "e" | "s" | "b" | "snap"; n: number; ns?: number; prev?: Snap; next?: Snap }
interface Redo { k: "e" | "s" | "b" | "snap"; items: Edit[]; sitems?: Edit[]; prev?: Snap; next?: Snap }

function css(n: string) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || "#888"; }

/* Mẫu con: trả về danh sách ô [hàng, kim, giá trị]; 's' = lớp mũi, 'e' = lớp màu */
const STAMPS: Record<string, [string, "s" | "e", (P: Project, r: number, c: number, k: number, paint: number) => Edit[]]> = {
  rib1: ["Bo 1×1", "s", (P, r) => { const o: Edit[] = []; for (let dr = 0; dr < 2; dr++) for (let x = 0; x < P.W; x++) o.push([r - dr, x, x % 2 ? 2 : 1]); return o; }],
  rib2: ["Bo 2×2", "s", (P, r) => { const o: Edit[] = []; for (let dr = 0; dr < 2; dr++) for (let x = 0; x < P.W; x++) o.push([r - dr, x, x % 4 < 2 ? 1 : 2]); return o; }],
  cable: ["Vặn thừng 6×8", "s", (P, r, c) => { const o: Edit[] = []; for (let dr = 0; dr < 8; dr++) for (let dc = -1; dc < 7; dc++) o.push([r - dr, c + dc, dc < 0 || dc > 5 ? 2 : dr === 3 ? (dc < 3 ? 20 : 30) : 1]); return o; }],
  diamond: ["Jacquard thoi", "e", (P, r, c, k) => { const o: Edit[] = []; for (let dr = -4; dr <= 4; dr++) { const w = 4 - Math.abs(dr); for (let dc = -w; dc <= w; dc++) o.push([r + dr, c + dc, Math.abs(dc) + Math.abs(dr) < 2 ? Math.min(2, k - 1) : Math.min(1, k - 1)]); } return o; }],
  stripe: ["Sọc 2 hàng", "e", (P, r, c, k, paint) => { const o: Edit[] = []; for (let dr = 0; dr < 2; dr++) for (let x = 0; x < P.W; x++) o.push([r - dr, x, paint]); return o; }],
};

/* Khóa ổn định theo đối tượng mẫu: mở mẫu khác thì Studio khởi tạo lại (xóa lịch sử hoàn tác). */
const KEYS = new WeakMap<Project, number>();
let keySeq = 0;
function keyOf(P: Project) { let k = KEYS.get(P); if (k === undefined) { k = ++keySeq; KEYS.set(P, k); } return k; }

/* Bước đang đứng và bước xa nhất của từng mẫu: sang Xuất xưởng rồi quay lại thì không khóa lại từ đầu. */
const STEP_MEM = new Map<number, [SStep, SStep]>();
/* Chuyển mảnh thì giữ chế độ và kiểu xem đang dùng. */
const LOOK_MEM = new Map<number, [Mode, View]>();
/* Chuyển mảnh rồi quay lại vẫn hoàn tác được: PIECE_HIST cất theo mảnh, BACK chuyển cho Studio vừa dựng lại. */
const PIECE_HIST = historyShelf<Hist, Redo>();
const BACK = new Map<number, PieceHistory<Hist, Redo>>();
/* Mảnh vừa dựng, người dùng chưa đụng tới: rời đi thì không cần lưu, mở lại dựng được y vậy. */
const FRESH = new WeakSet<Project>();
/* Rời Studio rồi quay lại: lưới, kết quả kiểm và vải đã vẽ dùng lại, không tính lại từ đầu. */
type Wool = { key: string; mask: boolean[][]; g: GridResult; sheet: ReturnType<typeof woolSheet> };
let leftWool: (Wool & { cv: HTMLCanvasElement }) | null = null;
const GRIDS = new WeakMap<Project, { of: unknown[]; g: GridResult }>();
const CHECKS = new WeakMap<GridResult, { of: unknown[]; items: Issue[] }>();
const alike = (a: unknown[], b: unknown[]) => a.every((v, i) => v === b[i]);
function gridOf(P: Project, set: Doc["set"], edits: Edit[], sedits: Edit[]): GridResult {
  const of = [set, edits, sedits], had = GRIDS.get(P);
  if (had && alike(of, had.of)) return had.g;
  const g = computeGrid(P, set, edits, sedits);
  GRIDS.set(P, { of, g });
  return g;
}
function checksOf(...a: Parameters<typeof checkGrid>): Issue[] {
  const had = CHECKS.get(a[1]);
  if (had && alike(a, had.of)) return had.items;
  const items = checkGrid(...a);
  CHECKS.set(a[1], { of: a, items });
  return items;
}

function Empty() {
  const app = useApp();
  const { t } = useLang();
  return (
    <section className="view studio-view">
      <div className="empty"><span className="ring"><Icon n="pen" /></span><h1 tabIndex={-1} style={{ fontSize: 19 }}>{t("Chưa mở mẫu nào")}</h1>
        <p>{t("Studio cần một mẫu để sửa. Mở mẫu từ thư viện hoặc tạo mẫu mới.")}</p>
        <div className="row" style={{ justifyContent: "center" }}><a className="btn" href="#thu-vien">{t("Mở từ thư viện")}</a><button className="btn primary" onClick={() => startNewWizard(app, t)}>{t("Tạo mẫu mới")}</button></div></div>
    </section>
  );
}

export default function StudioView() {
  const app = useApp();
  if (!app.doc) return <Empty />;
  return <Studio key={keyOf(app.doc.P)} />;
}

/** Tâm nút kéo ở góc khung chọn (px màn hình). Khung nhỏ thì đẩy nút ra ngoài để giữa khung còn chỗ kéo dời. */
function knob(m: PlacedMotif, sx: number, sy: number, z: number, rowH: number): [number, number] {
  const px = m.w * z < 48 ? 9 : 0, py = m.h * rowH < 48 ? 9 : 0;
  return [(sx < 0 ? m.c : m.c + m.w) * z + sx * px, (sy < 0 ? m.r : m.r + m.h) * rowH + sy * py];
}

function Studio() {
  const app = useApp();
  const { t, lang } = useLang();
  const { shown: themeShown } = useTheme();
  const doc = app.doc!;
  // G: mật độ và ngưỡng của mẫu, để đổi cm ra mũi. now: hồ sơ máy hiện tại, để kiểm lỗi và làm mức mặc định.
  const P = doc.P, W = P.W, H = P.H, now = app.gauges[P.gauge], G = useMemo(() => pinned(now, P.pins), [now, P.pins]);
  const measured = P.shape?.parts.find((p) => p.id === P.shape!.part)?.reqs[P.shape.size].density;  // số đo riêng ở màn Tính dáng thắng số ghi theo mẫu
  const fabric = useMemo(() => dense(G, measured), [G, measured]), older = pinDiff(fabric, now, t);
  const [cbg, setCbgS] = useState<"grey" | "dark">(() => { try { const v = localStorage.getItem("knitai.canvasBg"); return v ? (v === "dark" ? "dark" : "grey") : shownTheme() === "dark" ? "dark" : "grey"; } catch { return "grey"; } });
  const setCbg = (v: "grey" | "dark") => { setCbgS(v); try { localStorage.setItem("knitai.canvasBg", v); } catch { /* bỏ qua: không lưu được thì chỉ mất ghi nhớ */ } };
  const [keysOpen, setKeysOpen] = useState(false);
  const [mode, setModeS] = useState<Mode>(() => LOOK_MEM.get(keyOf(P))?.[0] ?? "basic");
  const [view, setView] = useState<View>(() => LOOK_MEM.get(keyOf(P))?.[1] ?? "wool");
  const [tool, setTool] = useState<Tool>(() => SSTEPS[(STEP_MEM.get(keyOf(P))?.[0] ?? 1) - 1].tools[0]);
  const [stamp, setStamp] = useState<string | null>(null);
  const [z, setZ] = useState(5);
  const [paint, setPaint] = useState(Math.min(1, P.pal.length - 1));
  const [pen, setPen] = useState(1);
  const [newYarn, setNewYarn] = useState("#b3262e");
  const [codeGroup, setCodeGroup] = useState<string>("handy");
  const stepKey = keyOf(P);
  const [sstep, setSstepS] = useState<SStep>(() => STEP_MEM.get(stepKey)?.[0] ?? 1);
  const [smax, setSmax] = useState<SStep>(() => STEP_MEM.get(stepKey)?.[1] ?? 1);
  useEffect(() => { STEP_MEM.set(stepKey, [sstep, smax]); }, [stepKey, sstep, smax]);
  const [tab, setTab] = useState<Tab>(SSTEPS[sstep - 1].tabs[0]);
  /* Đặt hoặc chọn một họa tiết thì sang bước Bố trí, nơi có công cụ kéo họa tiết. */
  const toMove = () => {
    if (!toolsOf(sstep, mode).includes("move")) { setSmax((m) => (m < 2 ? 2 : m)); setSstepS(2); setTab("motif"); }
    setTool("move");
  };
  const [rclosed, setRclosed] = useState(() => !panelOpen(sstep, mode));
  const side = useRef<HTMLElement>(null), shut = useRef(rclosed);
  useLayoutEffect(() => { if (shut.current === rclosed) return; shut.current = rclosed; if (!rclosed && side.current) rise(side.current, 28); }, [rclosed]);
  useRise(side, tool === "ruler" ? "ruler" : tab, ":scope > :not(.rclose, .rtabs)");
  /** Vừa chọn một hoa văn: mở bảng sửa (màn hẹp thì bảng đè lên vải nên để người dùng tự mở). */
  const showEdit = () => { if (window.innerWidth > 900 && rclosed) { hold(); setRclosed(false); } };
  /** Màn hẹp: bảng che vải, nên vừa chọn thứ để đặt thì cất bảng cho thấy vải. */
  const seeCloth = () => { if (window.innerWidth <= 900) setRclosed(true); };
  const dropEdit = () => { if (!rclosed && !panelOpen(sstep, mode)) { hold(); setRclosed(true); } };
  const [drag, setDrag] = useState(false); // đang kéo một mẫu con: vùng thả sáng lên, bảng Thêm tự ẩn
  /* Bước Kiểm tra: mục đang mở (undefined = mở sẵn mục đầu cần xem, null = người dùng đã đóng) và vùng đang xem của mục đó. */
  const [openKey, setOpenKey] = useState<string | null | undefined>(undefined);
  const [regAt, setRegAt] = useState(0);
  const [hover, setHover] = useState<[number, number] | null>(null);
  const [hit, setHit] = useState(0); // số lần vừa lấy màu: đổi thì cuộn len nảy lên
  const drawWith = useRef<Tool>("pen"); // lấy màu xong thì quay về Vẽ hoặc Tô đang dùng dở
  // Thông báo lưu kèm ngôn ngữ lúc báo: đổi Việt/Anh thì câu cũ tự ẩn thay vì hiện sai ngôn ngữ (AG-101)
  const [said, setSaid] = useState({ lang, text: "" });
  const setStatus = (text: string) => setSaid({ lang, text });
  const status = said.lang === lang ? said.text : "";
  const [advice, setAdvice] = useState<{ key: string; a: Advice | null; err?: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [lock, setLock] = useState<Lock>(NO_LOCK);
  const [selA, setSelA] = useState<Area | null>(null);
  const [baseArea, setBaseArea] = useState<Area | null>(null);

  /* Hoa văn đang chọn; ghost = bản đang kéo, chưa ghi vào mẫu. band = khung quét để nhấc hình đã vẽ. */
  const [moSel, setMoSel] = useState<string | null>(null);
  const [ghost, setGhost] = useState<PlacedMotif | null>(null);
  const [band, setBand] = useState<Area | null>(null);
  const moDrag = useRef<{ k: "move" | "size" | "band"; at: [number, number]; from: PlacedMotif | null; sx: number; sy: number; inst?: number } | null>(null);

  /* Thước: không kéo gì thì hiện rộng, cao cả mảnh; bấm hoa văn thì đo hoa văn; kéo thì đo hai điểm. */
  const ruling = tool === "ruler";
  const [seg, setSeg] = useState<Seg | null>(null);
  const [figure, setFigure] = useState<Box | null>(null);
  const segDrag = useRef<{ from: Pt; x: number; y: number; moved: boolean } | null>(null);
  const beforeRuler = useRef<Tool | null>(null);
  const [reals, setReals] = useState<RealMeasure[] | null>(null);
  const [realState, setRealState] = useState<RealMeasure["state"]>("washed");
  const [byReal, setByReal] = useState(false);
  useEffect(() => {
    if (!ruling || !app.online || reals) return;
    let alive = true;
    getMeasured().then((l) => { if (alive) setReals(l); }).catch((e) => { if (alive) app.toast(errorText(e, t, t("Không tải được số đo thật"))); });
    return () => { alive = false; };
    // chỉ tải khi mở thước
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ruling, app.online]);

  const cv = useRef<HTMLCanvasElement>(null), ov = useRef<HTMLCanvasElement>(null), sc = useRef<HTMLDivElement>(null);
  const rc = useRef<HTMLCanvasElement>(null), rr = useRef<HTMLCanvasElement>(null), lf = useRef<HTMLCanvasElement>(null), fc = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<HTMLCanvasElement>(null);
  const woolWas = useRef<Wool | null>(null); // lần vẽ vải trước
  const drawn = useRef(false); // đã hiện vải lần đầu chưa
  const fitZ = useRef(0), begun = useRef(false); // mức phóng vừa màn gần nhất; đã vẽ lượt nào chưa
  const [back] = useState(() => BACK.get(keyOf(P)));
  const hist = useRef<Hist[]>(back ? [...back.hist] : []), redoS = useRef<Redo[]>(back ? [...back.redo] : []);
  useEffect(() => { BACK.delete(stepKey); }, [stepKey]); // chỉ dùng một lần, lúc vừa chuyển về mảnh
  /* AG-086: số bước hoàn tác/làm lại giữ ở state để khóa nút khi lịch sử rỗng (không đọc ref lúc render). */
  const [hc, setHc] = useState({ u: back?.hist.length ?? 0, r: back?.redo.length ?? 0 });
  const syncHist = () => setHc({ u: hist.current.length, r: redoS.current.length });
  const selDrag = useRef<[number, number] | null>(null);
  const down = useRef(false), pan = useRef<{ x: number; y: number; l: number; t: number } | null>(null), lastCell = useRef<[number, number] | null>(null);
  const flash = useRef<ReturnType<typeof setInterval> | null>(null);
  /* Nét bút đang vẽ: cả nét là một bước hoàn tác (Đánh giá tổng thể 22/12). base = danh sách lúc bắt đầu nét. */
  const stroke = useRef<{ k: "e" | "s"; base: Edit[]; add: Edit[]; h: Hist } | null>(null);
  const endStrokeRef = useRef<() => void>(() => {});

  const set = doc.set;
  // Đang kéo thì bỏ hoa văn đó khỏi lưới nền một lần; bản kéo vẽ ở lớp phủ nên kéo vẫn nhẹ với lưới lớn.
  const hideId = ghost?.id ?? null;
  const g: GridResult = useMemo(() => (hideId ? computeGrid({ ...P, motifs: P.motifs?.filter((m) => m.id !== hideId) }, set, doc.edits, doc.sedits) : gridOf(P, set, doc.edits, doc.sedits)), [P, set, doc.edits, doc.sedits, hideId]);
  const moCur: PlacedMotif | null = ghost ?? P.motifs?.find((m) => m.id === moSel) ?? null;
  /* Bước Kiểm tra hỏi máy chủ trên đúng file sẽ xuất, như Xuất xưởng: khe cổ, kéo cò chỉ đo được trên file. */
  const { edits, sedits, serverId, carriers } = doc, clean = !app.dirty && !!doc.rev, asking = tab === "ai" && !hideId && !!app.online;
  const plan = useMemo(() => (asking ? planOfDoc({ P, set, edits, sedits, serverId, carriers }, g, now, clean) : null), [asking, P, set, edits, sedits, serverId, carriers, g, now, clean]);
  const server = useServerCheck(plan, app.online, 300), checked = server.out?.[0], found = checked?.findings;
  const feeders = useCarriers(doc, g, now, clean, app.online, mode === "expert" && !hideId);
  const edited = doc.edits.length + doc.sedits.length;
  const early = useMemo(() => checksOf(P, g, set, now, mode === "expert", edited, t), [P, g, set, now, mode, edited, t]);
  const items = useMemo(() => (found ? mergeServer(early, found, t, lang) : early), [early, found, t, lang]);
  const review = useMemo(() => {
    // Đỏ trước, rồi Vàng; cùng mức thì mục có nút tự sửa lên đầu
    const seen = new Map<string, number>(), lv: Record<Level, number> = { err: 0, warn: 2, info: 4, ok: 6 }, rank = (it: Issue) => lv[it.l] + (it.act === "apply" || it.act === "bed" || it.act === "neck" ? 0 : 1);
    return items.map((it): ReviewItem => {
      const k = it.l + (it.rule ?? it.check ?? it.kind ?? it.t), n = seen.get(k) ?? 0;
      seen.set(k, n + 1);
      return { key: n ? k + n : k, it };
    }).sort((a, b) => rank(a.it) - rank(b.it));
  }, [items]);
  const opened = openKey === null ? undefined : review.find((x) => x.key === openKey) ?? review.find((x) => x.it.l === "err" || x.it.l === "warn");
  const openIt = opened?.it, spots = useMemo(() => (asking && openIt ? spotsOf(openIt, g, P) : []), [asking, openIt, g, P]);
  const regions = useMemo(() => regionsOf(spots), [spots]), regNow = Math.min(regAt, Math.max(0, regions.length - 1)), region = regions[regNow];
  const rowH = (z * set.ratio) / 100;
  const ch = Math.max(2, Math.round((CELL * set.ratio) / 100));
  const layerS = view === "stitch";
  const knit = knitOf(P, g), real = useMemo(() => lastReal(reals ?? [], P.gauge, knit, realState), [reals, P.gauge, knit, realState]);
  const spans = useMemo(() => pieceSpans(P), [P]);

  /* ---------- thay đổi dữ liệu ---------- */
  const commit = useCallback((next: Partial<Pick<Doc, "set" | "edits" | "sedits">>) => app.updateDoc({ ...doc, ...next }), [app, doc]);
  const push = (k: "e" | "s", add: Edit[]) => {
    if (!add.length) return;
    hist.current.push({ k, n: add.length }); redoS.current = []; syncHist();
    commit(k === "e" ? { edits: [...doc.edits, ...add] } : { sedits: [...doc.sedits, ...add] });
  };
  const pushBoth = (e: Edit[], sx: Edit[]) => {
    if (!e.length && !sx.length) return;
    hist.current.push({ k: "b", n: e.length, ns: sx.length }); redoS.current = []; syncHist();
    commit({ edits: [...doc.edits, ...e], sedits: [...doc.sedits, ...sx] });
  };
  const pushSnap = (next: Snap) => {
    KEYS.set(next.P, keyOf(P));  // cùng khóa: Studio không khởi tạo lại, giữ lịch sử hoàn tác
    hist.current.push({ k: "snap", n: 0, prev: { P, set, edits: doc.edits, sedits: doc.sedits }, next }); redoS.current = []; syncHist();
    app.updateDoc({ ...doc, ...next });
  };
  const restore = (sn: Snap) => { setSelA(null); setGhost(null); setHover(null); app.updateDoc({ ...doc, ...sn }); };
  const undo = () => { endStrokeRef.current(); undoStep(); syncHist(); setStatus(""); };  // câu "đã bỏ n mũi" không còn đúng nữa
  const undoStep = () => {
    const h = hist.current.pop(); if (!h) return;
    if (h.k === "snap") { redoS.current.push({ k: "snap", items: [], prev: h.prev, next: h.next }); restore(h.prev!); return; }
    if (h.k === "b") {
      const ea = doc.edits.slice(), sa = doc.sedits.slice();
      const items = ea.splice(ea.length - h.n, h.n), sitems = sa.splice(sa.length - (h.ns ?? 0), h.ns ?? 0);
      redoS.current.push({ k: "b", items, sitems }); commit({ edits: ea, sedits: sa }); return;
    }
    const arr = (h.k === "s" ? doc.sedits : doc.edits).slice(), items = arr.splice(arr.length - h.n, h.n);
    redoS.current.push({ k: h.k, items });
    commit(h.k === "s" ? { sedits: arr } : { edits: arr });
  };
  const redo = () => { endStrokeRef.current(); redoStep(); syncHist(); };
  const redoStep = () => {
    const h = redoS.current.pop(); if (!h) return;
    if (h.k === "snap") { hist.current.push({ k: "snap", n: 0, prev: h.prev, next: h.next }); restore(h.next!); return; }
    if (h.k === "b") { hist.current.push({ k: "b", n: h.items.length, ns: h.sitems?.length ?? 0 }); commit({ edits: [...doc.edits, ...h.items], sedits: [...doc.sedits, ...(h.sitems ?? [])] }); return; }
    hist.current.push({ k: h.k, n: h.items.length });
    commit(h.k === "s" ? { sedits: [...doc.sedits, ...h.items] } : { edits: [...doc.edits, ...h.items] });
  };
  const setSet = (k: keyof typeof set, v: number | BackStyle) => {
    const ns = { ...set, [k]: v };
    if (k === "colors" && typeof v === "number" && paint >= v) setPaint(0);
    commit({ set: ns });
  };
  const applyTuck = () => {
    const add = autoTuck(P, set, doc.edits, doc.sedits);
    push("s", add);
    app.toast(add.length ? say(t("Phần mềm đã chèn {n} mũi bắt sợi", { n: add.length }), overNote(doc.sedits, [...doc.sedits, ...add], t)) : t("Không chèn được thêm mũi bắt sợi"));
  };
  /** Chèn lại mũi bắt sợi ở các hàng bị đụng; note = câu báo nếu đè lên mũi sửa tay. */
  const reknit = (nP: Project, edits: Edit[], rows: Set<number>) => {
    const sedits = retuck(nP, set, edits, doc.sedits, rows);
    return { sedits, note: overNote(doc.sedits, sedits, t) };
  };

  /* ---------- 4 lệnh KnitPaint (engine ở backend) ---------- */
  const runCommands = async (steps: Step[]): Promise<boolean> => {
    if (!app.online) throw new Error(t("Chưa kết nối máy chủ, chưa chạy được lệnh."));
    const res = await applyCommands(toCanvas(P, g), steps, lock, g.k);
    setLock(res.mask);
    const isLine = (r: { op: string }) => r.op === "insert" || r.op === "delete";
    const changed = res.reports.filter((r) => !isLine(r)).reduce((a, r) => a + r.changed, 0), blocked = res.reports.reduce((a, r) => a + r.blocked, 0);
    const lines = res.reports.filter(isLine).reduce((a, r) => a + r.changed, 0);
    let lost = 0;
    if (!lines) {
      const d = diffEdits(P, g, res.canvas); pushBoth(d.e, byHand(d.s));
    } else {
      const { lost: n, ...next } = shiftLines(P, set, g, doc.edits, doc.sedits, steps, res.reports, res.canvas);
      lost = n; pushSnap(next);
      setSelA(null); setBaseArea(null); setMoSel(null);
    }
    const msg = res.reports.every((r) => r.op === "mask")
      ? t("Đã cập nhật khóa màu")
      : lines ? t("Đã chạy lệnh: đổi {n} ô, chèn/xóa {l} dòng, giữ nguyên {b} ô bị khóa", { n: changed, l: lines, b: blocked })
        : t("Đã chạy lệnh: đổi {n} ô, giữ nguyên {b} ô bị khóa", { n: changed, b: blocked });
    const all = say(msg, lost ? t("Đã xóa {n} hoa văn nằm trọn trong phần xóa", { n: lost }) : "");
    setStatus(all); app.toast(all);
    const note = res.reports.find((r) => r.note);
    if (note) app.toast(note.note);
    return true;
  };
  const planFn = (text: string) => planCommands(text, toCanvas(P, g), P, G, g.k, selA, lock, serverId ?? null);

  /* ---------- hoa văn đặt trên mảnh ---------- */
  /** Ghi hoa văn mới (null = bỏ). Ô sửa tay trong khung cũ đi theo (chỉ đổi màu thì nằm yên tại chỗ); mũi bắt sợi ở hàng bị đụng được chèn lại. */
  const putMotif = (next: PlacedMotif | null, id = next?.id) => {
    const old = P.motifs?.find((m) => m.id === id) ?? null, recolored = !!old && !!next && next.colors.some((v, i) => v !== old.colors[i]);
    let edits = doc.edits, mo = next;
    if (old && !recolored) {
      const a = absorbEdits(old, edits, groundOf(g));
      edits = a.edits;
      if (mo && a.mo !== old) mo = { ...mo, cells: a.mo.cells, colors: a.mo.colors, flipX: !!mo.flipX !== !!old.flipX, flipY: !!mo.flipY !== !!old.flipY };
    }
    const motifs = mo ? (old ? P.motifs!.map((m) => (m.id === id ? mo! : m)) : [...(P.motifs ?? []), mo]) : (P.motifs ?? []).filter((m) => m.id !== id);
    const nP: Project = { ...P, motifs }, rows = new Set<number>();
    for (const m of [old, mo]) if (m) rowsOf(m, P).forEach((r) => rows.add(r));
    const { sedits, note } = reknit(nP, edits, rows);
    pushSnap({ P: nP, set, edits, sedits });
    setMoSel(mo?.id ?? null);
    if (!mo) {
      const cut = gone(handCells(doc.edits, []), handCells(edits, []));
      setStatus(say(cut ? t("Đã bỏ hoa văn, kèm {n} mũi sửa tay trong khung", { n: cut }) : t("Đã bỏ hoa văn"), note));
      return;
    }
    const at = placements(mo, W, H);
    const n = computeGrid(nP, set, edits, sedits).list.filter((f) => at.some(([r, c]) => f[0] >= r && f[0] < r + mo!.h && f[2] >= c && f[1] < c + mo!.w)).length;
    setStatus(say(n ? t("Hoa văn có {n} đoạn sợi dài, xem ở bước Kiểm tra", { n }) : t("Hoa văn không có sợi dài"), note));
  };
  /** Thay cả danh sách vật thể (gộp, tách, ẩn, đổi cách đặt) thành một bước hoàn tác; chèn lại mũi bắt sợi ở hàng bị đụng. */
  const setMotifs = (list: PlacedMotif[], msg: string, selId: string | null = moSel) => {
    const nP: Project = { ...P, motifs: list }, rows = new Set<number>(), old = new Map((P.motifs ?? []).map((m) => [m.id, m]));
    for (const m of list) {
      const o = old.get(m.id);
      if (o !== m) { rowsOf(m, P).forEach((r) => rows.add(r)); if (o) rowsOf(o, P).forEach((r) => rows.add(r)); }
      old.delete(m.id);
    }
    for (const o of old.values()) rowsOf(o, P).forEach((r) => rows.add(r));
    const { sedits, note } = reknit(nP, doc.edits, rows), text = say(msg, note);
    pushSnap({ P: nP, set, edits: doc.edits, sedits });
    setMoSel(selId && list.some((m) => m.id === selId) ? selId : null);
    setStatus(text); app.toast(text);
  };
  /** Nhận diện (lại) mọi họa tiết trên lưới đang thấy. Lưới nhìn thấy giữ nguyên, trừ vài mũi ở mép các bản của nhóm ×N (`evened`). */
  const detectAll = () => {
    const r = detectMotifs(P, g, computeGrid({ ...P, motifs: [] }, set, [], []));
    const ev = r.P.layers?.evened ?? 0, rows = new Set<number>();
    if (ev) for (const m of r.P.motifs ?? []) if ((m.inst?.length ?? 0) > 1) rowsOf(m, r.P).forEach((y) => rows.add(y));
    const { sedits, note } = reknit(r.P, r.edits, rows);
    pushSnap({ P: r.P, set, edits: r.edits, sedits });
    setMoSel(r.P.motifs?.[0]?.id ?? null); toMove(); setTab("motif"); showEdit();
    const msg = say(t("AI đã nhận diện {n} họa tiết", { n: r.P.motifs?.length ?? 0 }), ev ? t("Đã chỉnh {n} mũi ở mép cho các bản giống nhau", { n: ev }) : "", note);
    setStatus(msg); app.toast(msg);
  };
  /** Bỏ phần hình của ảnh nằm trong bo gấu, một bước hoàn tác. */
  const cleanHem = () => {
    const r = plainHem(P, g.m, doc.edits), rows = new Set(Array.from({ length: P.ribN }, (_, i) => H - 1 - i));
    const { sedits, note } = reknit(r.P, r.edits, rows), cut = gone(handCells(doc.edits, []), handCells(r.edits, []));
    pushSnap({ P: r.P, set, edits: r.edits, sedits });
    const msg = say(cut ? t("Đã bỏ {n} mũi sửa tay ở bo gấu", { n: cut }) : "", note, t("Đã làm trơn bo gấu. Ctrl+Z để hoàn tác."));
    setStatus(msg); app.toast(msg);
  };
  const liftCells = (cells: [number, number][], ground: number): PlacedMotif | null => {
    if (!cells.length) return null;
    const L = lift(P, g, doc.edits, cells, ground, tvi("Hoa văn {n}", { n: (P.motifs?.length ?? 0) + 1 }));
    pushSnap({ P: L.P, set, edits: L.edits, sedits: doc.sedits });
    setMoSel(L.mo.id); setTab("motif");
    return L.mo;
  };
  const addMotif = (b: { name: string; cells: number[][] }) => {
    const r0 = P.shape?.neck.length ? Math.max(...P.shape.neck.map((n) => n[0])) + 6 : 4;  // dưới cổ một chút
    const m0 = fromBlock(b, g.k, { r: r0, c: 0 });
    // khối nhỏ phóng nguyên lần cho dễ thấy (khoảng 6 cm), không méo nét
    const n = Math.max(1, Math.round((6 * G.npc) / m0.w)), mo = resize(m0, m0.w * n, m0.h * n);
    putMotif({ ...mo, c: Math.floor((W - mo.w) / 2), r: Math.max(0, Math.min(H - mo.h, r0)) });
    toMove(); showEdit(); seeCloth();
  };
  const dupMotif = () => { if (moCur) putMotif({ ...withAnchor(moCur, Math.min(H - 3, moCur.r + 4), Math.min(W - 3, moCur.c + moCur.w + 2)), id: newMotifId(), name: moCur.name, hidden: false }); };
  const addColor = (hex: string) => {
    const k = g.k;  // chèn ngay sau các màu đang dùng để màu mới hiện được
    const at = <T,>(a: T[], v: T) => [...a.slice(0, k), v];
    const nP: Project = { ...P, pal: at(P.pal, hex), rgb: at(P.rgb, hex2(hex)), names: at(P.names, colorName(hex2(hex))) };
    if (k < P.pal.length) { const flat = computeGrid({ ...P, motifs: [] }, set, [], []); nP.base = flat.m.map((row) => row.map((v) => Math.max(0, v))); nP.motifs = P.motifs?.map((m) => ({ ...m, colors: m.colors.map((v) => Math.min(v, k - 1)) })); }
    pushSnap({ P: nP, set: { ...set, colors: k + 1 }, edits: doc.edits, sedits: doc.sedits });
  };
  /** Ô đang ở một góc của khung chọn: [dấu ngang, dấu dọc] (-1 trái/trên, 1 phải/dưới). */
  const cornerAt = (e: { clientX: number; clientY: number }): [number, number] | null => {
    if (!moCur) return null;
    const b = cv.current!.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const [hx, hy] = knob(moCur, sx, sy, z, rowH);
      if (Math.abs(x - hx) <= 9 && Math.abs(y - hy) <= 9) return [sx, sy];
    }
    return null;
  };
  const moDown = (e: React.PointerEvent) => {
    const p = cellAt(e), corner = cornerAt(e);
    if (corner) { moDrag.current = { k: "size", at: p, from: moCur, sx: corner[0], sy: corner[1] }; return; }
    const hp = hitPlace(P, p[0], p[1]);
    let mo = hp ? P.motifs![hp.i] : null, inst = hp?.k ?? 0;
    // trong khung hoa văn đang chọn cũng kéo được, kể cả bấm vào chỗ trống của nó
    const inBox = moCur ? placements(moCur, W, H).findIndex(([r, c]) => p[0] >= r && p[0] < r + moCur.h && p[1] >= c && p[1] < c + moCur.w) : -1;
    if (moCur && !mo && inBox >= 0) { mo = moCur; inst = inBox; }
    if (!mo && inb(p)) {
      const ground = groundOf(g), cells = pickFigure(g, p[0], p[1], ground);
      if (cells.length > 0.35 * P.inside || cells.length > 40000) setStatus(t("Hình này dính liền cả mảnh. Kéo khung quanh phần cần lấy."));
      else if (cells.length > 2) mo = liftCells(cells, ground);
    }
    if (mo) { setMoSel(mo.id); setTab("motif"); moDrag.current = { k: "move", at: p, from: mo, sx: 0, sy: 0, inst }; }
    else { setMoSel(null); moDrag.current = { k: "band", at: p, from: null, sx: 0, sy: 0 }; }
  };
  const moMove = (e: React.PointerEvent) => {
    const d = moDrag.current; if (!d) return;
    const p = cellAt(e), dr = p[0] - d.at[0], dc = p[1] - d.at[1];
    if (d.k === "band") {
      const cl = (v: number, m: number) => Math.max(0, Math.min(m - 1, v));
      if (Math.abs(dr) + Math.abs(dc) > 2) setBand([cl(Math.min(p[0], d.at[0]), H), cl(Math.min(p[1], d.at[1]), W), cl(Math.max(p[0], d.at[0]), H), cl(Math.max(p[1], d.at[1]), W)]);
      return;
    }
    const m = d.from!;
    if (!dr && !dc && !ghost) return;
    if (d.k === "move") {
      // rải kín thì dời quá một vòng là lặp lại chính nó; đặt một lần thì luôn chừa vài mũi trong mảnh
      // Giữ chỗ cũ nhiều bản: chỉ dời bản đang kéo
      if (m.rep === "orig" && (m.inst?.length ?? 0) > 1) setGhost(moveInst(m, d.inst ?? 0, dr, dc));
      else setGhost(withAnchor(m, Math.max(MOTIF_MIN - m.h, Math.min(H - MOTIF_MIN, m.r + dr)), Math.max(MOTIF_MIN - m.w, Math.min(W - MOTIF_MIN, m.c + dc))));
    } else {
      const n = resize(m, m.w + d.sx * dc, m.h + d.sy * dr, { keep: !e.shiftKey });
      setGhost(withAnchor(n, d.sy < 0 ? m.r + m.h - n.h : m.r, d.sx < 0 ? m.c + m.w - n.w : m.c));
    }
  };
  const moUp = () => {
    const d = moDrag.current; moDrag.current = null;
    if (!d) return;
    if (d.k !== "band" || band) showEdit(); else if (tab === "motif") dropEdit();  // mở khi thả chuột: mở lúc đang kéo thì vải nhảy chỗ
    if (ghost) { putMotif(ghost); setGhost(null); }
    if (band) {
      const ground = groundOf(g);
      if (!liftCells(figureIn(g, band, ground), ground)) setStatus(t("Trong khung không có hoa văn nào."));
      setBand(null);
    }
  };

  /* ---------- đổi hình mảnh theo số đo ---------- */
  const shapeOne = async (req: ShapeReq, to: GaugeInfo): Promise<ShapePieceOut> => {
    if (!app.online) throw new Error(t("Cần máy chủ KnitAI để tính lại mảnh."));
    const res = (await shapePieces([{ ...req, with_profile: true, density: req.density ?? densityOf(to) }])).pieces[req.id];
    if ("error" in res) throw new Error(res.error);
    const bad = res.messages.find((m) => m.level === "error");
    if (bad) throw new Error(t(bad.msg, bad.params));
    return res;
  };
  /** Tính lại hình mảnh theo mật độ của mẫu. `renew`: theo hồ sơ máy hiện tại, cả các mảnh và size khác trong bộ. */
  const refitPiece = async (req: ShapeReq, renew = false, by?: RealMeasure) => {
    const sh = P.shape!, own = editReq(sh.parts, sh.part, sh.size, req);
    const parts = renew ? noDensity(own) : by ? withReal(own, sh.part, { wales: by.wales, courses: by.courses }, densityOf(fabric), !!P.garment) : own;
    const to = renew ? now : by ? { ...dense(G, by), pending: by.state === "raw" } : dense(G, parts.find((p) => p.id === sh.part)!.reqs[sh.size].density);
    const out = await shapeOne(parts.find((p) => p.id === sh.part)!.reqs[sh.size], to);
    // Mục nào đang để mức mặc định của mẫu thì theo mức mặc định mới
    const nset = { ...set, fl: set.fl === G.fl ? to.fl : set.fl, ratio: set.ratio === defaultRatio(G) ? defaultRatio(to) : set.ratio };
    const { dropped, ...next } = refit(P, nset, doc.edits, doc.sedits, out, to, { ...sh, parts });
    const lost = lostCells(P, next.P, set);
    pushSnap({ ...next, set: nset }); setSelA(null); setBaseArea(null); setSeg(null); setFigure(null);
    const msg = say(
      t("Đã tính lại mảnh: {w} kim × {h} hàng", { w: next.P.W, h: next.P.H }), lost ? t("{n} mũi hoa văn nằm ngoài hình mới", { n: lost }) : "",
      dropped ? t("Đã bỏ {n} mũi sửa tay nằm ngoài hình mới, Ctrl+Z để lấy lại", { n: dropped }) : "",
    );
    setStatus(msg); app.toast(msg);
    requestAnimationFrame(() => refitRef.current()); // mảnh đổi khổ thì vừa lại màn, trừ khi người dùng đã tự phóng
  };
  /** Mở bản khác (size khác, mảnh khác) thành mẫu riêng; bản đang mở phải lưu xong trước. `make` trả null = người dùng thôi. */
  const openCopy = async (make: () => Promise<(Snap & { note?: string; tags?: string[] }) | null>) => {
    const got = await make();
    if (!got) return;
    const { note, ...next } = got;
    if ((app.dirty || !doc.serverId) && !(await save())) throw new Error(t("Chưa lưu được bản đang mở nên chưa chuyển."));
    STEP_MEM.set(keyOf(next.P), [sstep, smax]); LOOK_MEM.set(keyOf(next.P), [mode, view]); // đứng nguyên ở bước đang làm
    app.setDoc({ ...doc, ...next, serverId: null, status: "Nháp" });
    app.setDirty(true); app.setSavedAt(null);
    if (note) app.toast(note);
  };
  const baseName = P.shape ? P.name.replace(new RegExp(` · (${P.shape.sizes.join("|")})$`), "") : P.name;
  const toSize = (i: number) => openCopy(async () => {
    const sh = P.shape!, part = sh.parts.find((p) => p.id === sh.part)!;
    const { dropped, ...next } = refit(P, set, doc.edits, doc.sedits, await shapeOne(part.reqs[i], G), dense(G, part.reqs[i].density), { ...sh, size: i });
    if (dropped && !window.confirm(t("{n} mũi sửa tay nằm ngoài hình size {s} nên bản size {s} không có các mũi đó. Bản size {o} vẫn giữ đủ. Tiếp tục?", { n: dropped, s: sh.sizes[i], o: sh.sizes[sh.size] }))) return null;
    const ref = kitOf(doc.tags);
    return { ...next, P: { ...next.P, name: `${baseName} · ${sh.sizes[i]}`.slice(0, 120) }, set, ...(ref && { tags: kitTags(doc.tags, { ...ref, size: i }) }) };
  });
  /** Đưa mảnh đang vẽ lên áo 3D rồi mở màn đó. */
  const on3D = async () => {
    const same = P.garment && app.garment?.id === P.garment.id;
    if (!same && app.garment?.items.length && !window.confirm(t("Áo 3D đang mở là áo khác. Thay bằng áo có mảnh này?"))) return;
    const ask = densityAsk(doc, app.garment, now, t);
    if (ask && !window.confirm(ask)) return;
    try {
      const res = await sendWorn(doc, app.garment, now, t);
      app.setGarment(res.garment); app.updateDoc(res.doc, app.dirty);
      if (res.note) app.toast(res.note);
      go("ao-3d");
    } catch (e) { app.toast(errorText(e, t, t("Không đưa được mảnh lên áo"))); }
  };
  /* ---------- lưu ---------- */
  const saveAs = useCallback(async (doc: Doc) => {
    if (!app.online) { app.toast(t("Chưa kết nối máy chủ, chưa lưu được. Bấm Thử lại ở dải đỏ phía trên.")); return false; }
    setSaving(true);
    try {
      let mine = doc, kept: Awaited<ReturnType<typeof saveDoc>>;
      try { kept = await saveDoc(doc, now); } catch (e) {
        if (!(e instanceof StaleError) || !window.confirm(t("Mẫu này đã được lưu ở nơi khác sau khi mở ở đây. Lưu bản đang mở thành một mẫu riêng? Bản kia giữ nguyên."))) throw e;
        mine = { ...doc, serverId: null, status: "Nháp", tags: noKit(doc.tags), P: { ...P, name: t("{name} (bản riêng)", { name: P.name.slice(0, 100) }) } };
        kept = await saveDoc(mine, now);
      }
      if (mine === doc) app.updateDoc({ ...mine, ...kept }, false); else app.setDoc({ ...mine, ...kept });
      app.setDirty(false); app.setSavedAt(hhmm());
      app.toast(t("Đã lưu “{name}” vào thư viện", { name: mine.P.name }));
      return true;
    } catch (e) {
      app.toast(errorText(e, t, t("Không lưu được")));
      return false;
    } finally { setSaving(false); }
  }, [app, now, P, t]);
  const save = useCallback(() => saveAs(doc), [saveAs, doc]);
  const { setSaver } = app;
  useEffect(() => { setSaver(save); return () => setSaver(null); }, [setSaver, save]);

  /* ---------- chuyển mảnh ---------- */
  /** Mảnh của áo 3D: đưa phần đang sửa về áo rồi mở mảnh kia kèm hoa văn của áo. Chỉ xem, chưa sửa thì không lưu thêm mẫu. */
  const wearTo = async (key: PartKey) => {
    const own = P.garment!, live = app.garment?.id === own.id, here = wornKey(P);
    if (!live && app.garment?.items.length && !isSaved(app.garment) && !window.confirm(t("Áo 3D đang mở là áo khác. Thay bằng áo có mảnh này?"))) return;
    const ask = here && !(live && isSynced(doc)) && densityAsk(doc, app.garment, now, t);
    if (ask && !window.confirm(ask)) return;
    const base = live ? app.garment! : own, sent = here && !(live && isSynced(doc)) ? await sendWorn(doc, base, now, t) : { garment: base, note: "" }; // chưa sửa gì thì áo giữ nguyên
    const sh = P.shape!, tags = kitTags(doc.tags, { kit: kitId(sent.garment, doc), part: sh.part, size: sh.size });
    const open = await openWorn(sent.garment, key, app.gauges, { ...doc, tags }, live, t, (m) => window.confirm(m));
    if (app.dirty && (doc.serverId || !isSynced(doc) || hemOnly(doc))) { if (!(await saveAs({ ...doc, tags }))) return; }
    else if (doc.serverId && !kitOf(doc.tags)) await updateProject(doc.serverId, { tags });
    if (open.row && !(await claimProject(open.row.id, t))) return;
    app.setGarment(open.garment);
    show(open.doc, open.dirty, open.row, say(sent.note, open.note, strayNote(open.stray, t)));
  };
  /** Mở mẫu khác của cùng áo, đứng nguyên ở bước đang làm. */
  const show = (next: Doc, dirty: boolean, row: ProjectSummary | null | undefined, note: string) => {
    const kit = kitOf(next.tags)?.kit, slot = (s: PieceShape) => `${kit}:${s.part}:${s.size}`;
    if (kit && P.shape && next.P.shape) {
      PIECE_HIST.put(slot(P.shape), keyOf(P), doc, hist.current, redoS.current);
      const was = PIECE_HIST.take(slot(next.P.shape), next);
      if (was) { KEYS.set(next.P, was.key); BACK.set(was.key, was); } // cùng khóa với lúc rời đi, vì các bước "snap" giữ mẫu cũ
    }
    STEP_MEM.set(keyOf(next.P), [sstep, smax]); LOOK_MEM.set(keyOf(next.P), [mode, view]);
    fade(() => { app.setDoc(next); app.setDirty(dirty); });
    app.setSavedAt(row ? new Date(row.updated * 1000).toLocaleDateString(lang === "en" ? "en-GB" : "vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }) : null);
    if (note) app.toast(note);
  };
  /** Đổi hẳn hình trên lưới (mảnh khác, cách nhìn khác, khung quanh lưới giữ nguyên): hình cũ tan vào hình mới. Đang phóng to quá khung thì đổi ngay. */
  const fade = (change: () => void) => {
    const a = cv.current?.getBoundingClientRect(), b = sc.current?.getBoundingClientRect(), fits = a && b && a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1;
    if (fits) crossfade(() => flushSync(change)); else change();
  };
  /** Gọi trước khi đổi cỡ hay chỗ của vải: vải lướt từ chỗ đang đứng tới chỗ mới. */
  const slideFrom = useRef<DOMRect | null>(null);
  const hold = () => {
    slideFrom.current = cv.current?.getBoundingClientRect() ?? null;
    requestAnimationFrame(() => requestAnimationFrame(() => { slideFrom.current = null; })); // lưới vừa lại sau khi bảng mở nằm trong cùng khung hình
  };
  const [swap, setSwap] = useState<string | null>(null);
  /** Chuyển sang mảnh khác của áo: đã lưu thì mở bản đó, chưa có thì dựng mới. Mảnh đang mở được lưu trước. */
  const toPart = async (id: string) => {
    const sh = P.shape!, part = sh.parts.find((p) => p.id === id)!, worn = P.garment && wornPart(part, sh.size);
    if (worn) { await wearTo(worn); return; }
    const ref = kitOf(doc.tags), kit = ref?.kit ?? P.garment?.id ?? newKitId();
    const at = (p: string) => ({ kit, part: p, size: sh.size });
    const saved = ref ? savedParts(await listProjects(kitQuery(kit)), kit, sh.size) : new Map<string, ProjectSummary>(), row = saved.get(id);
    let next: Doc, mark = false, note = "";
    if (row) {
      ({ item: next, mark, note } = settle(await openDoc(row.id, app.gauges), (m) => window.confirm(m), t, row.name));
    } else {
      const src = await sourceFor(doc, saved), G2 = dense(pinned(app.gauges[part.gauge], P.pins), part.reqs[sh.size].density);
      const name = `${baseName.split(" · ")[0]} · ${t(part.n)}${sh.sizes.length < 2 ? "" : " · " + sh.sizes[sh.size]}`.slice(0, 120);
      const made = newPiece({ ...src, k: src === doc ? g.k : computeGrid(src.P, src.set, src.edits, src.sedits).k }, part, await shapeOne(part.reqs[sh.size], G2), G2, name);
      next = { ...made, yarn: src.yarn, carriers: src.carriers, serverId: null, status: "Nháp", tags: kitTags(doc.tags, at(id)) };
      if (P.garment) made.P.garment = P.garment; // để từ bo, nẹp còn quay lại được các mảnh của áo
      FRESH.add(made.P);
    }
    const tags = kitTags(doc.tags, at(sh.part));
    if (app.dirty || (!doc.serverId && !FRESH.has(P))) { if (!(await saveAs({ ...doc, tags }))) return; }
    else if (doc.serverId && !ref) await updateProject(doc.serverId, { tags });  // chỉ ghi nhãn áo, không đụng bản vẽ và bản dệt đã lưu
    if (row && !(await claimProject(row.id, t))) return;
    show(next, mark, row, note);
  };
  const pickPart = async (id: string) => {
    setSwap(id);
    try { await toPart(id); } catch (e) { app.toast(errorText(e, t, t("Không mở được mảnh"))); } finally { setSwap(null); }
  };

  /* ---------- vẽ ---------- */
  useEffect(() => {
    const c = cv.current; if (!c || (!begun.current && z !== fitZ.current)) return; // vừa mở: chờ đo khung xong rồi vẽ một lần đúng cỡ
    begun.current = true;
    const ctx = c.getContext("2d")!, wool = view === "wool";
    // Vải: phóng to thì vẽ mũi to gấp đôi cho nét, trừ mảnh quá lớn. Chỉ vẽ lại mũi vừa đổi để bút không khựng.
    const cw = wool && z > CELL && W * H * 256 * (set.ratio / 100) < 24e6 ? 2 * CELL : CELL, rh = cw === CELL ? ch : Math.round((cw * set.ratio) / 100);
    const detail = woolDetail(z * (window.devicePixelRatio || 1)), key = wool ? [cw, rh, detail, P.pal.join(), mode, JSON.stringify(P.shape?.neck ?? 0)].join("|") : "";
    const fits = (w: Wool | null) => !!w && w.key === key && w.mask === P.mask;
    let was = wool && fits(woolWas.current) ? woolWas.current : null, stop: (() => void) | undefined;
    if (!was) { c.width = W * cw; c.height = H * rh; }
    if (!was && wool && leftWool?.g === g && fits(leftWool)) { ctx.drawImage(leftWool.cv, 0, 0); was = leftWool; }
    const next = (woolWas.current = wool ? { key, mask: P.mask, g, sheet: was?.sheet ?? woolSheet(P.pal, cw, rh, detail) } : null);
    c.style.width = W * z + "px"; c.style.height = Math.round(H * rowH) + "px";
    // Thu nhỏ dưới cỡ vẽ: nét trong ô (len, ký hiệu) cần làm mịn, không thì vỡ thành sọc
    c.style.imageRendering = wool || (z < CELL && view !== "grid") ? "auto" : "";
    const o = ov.current!; o.width = W * CELL; o.height = H * ch; o.style.width = c.style.width; o.style.height = c.style.height;
    const hatch = cbg === "dark" ? "#322f2c" : "#d9d5ce";
    const symbol = (ctx: CanvasRenderingContext2D, t: number, x: number, y: number) => {
      const sym = stitchSymbol(t);
      const cx = x + CELL / 2, cy = y + ch / 2;
      if (mode === "expert" && CODES[t]) { ctx.fillStyle = CODES[t][1]; ctx.globalAlpha = 0.55; ctx.fillRect(x, y, CELL, ch); ctx.globalAlpha = 1; }
      if (!sym) return;
      ctx.strokeStyle = "#111"; ctx.lineWidth = 1.4; ctx.beginPath();
      if (sym === "knit-front" || sym === "knit-both") { ctx.moveTo(x + 1.5, y + 2); ctx.lineTo(cx, y + ch - 2); ctx.lineTo(x + CELL - 1.5, y + 2); }
      if (sym === "knit-back" || sym === "knit-both") { ctx.moveTo(x + 1.5, cy); ctx.lineTo(x + CELL - 1.5, cy); }
      else if (sym === "miss") ctx.arc(cx, cy, 1, 0, 6.3);
      else if (sym === "tuck") { ctx.strokeStyle = "#7a1f9e"; ctx.moveTo(x + 1.5, y + 2); ctx.lineTo(x + 1.5, y + ch - 3); ctx.lineTo(x + CELL - 1.5, y + ch - 3); ctx.lineTo(x + CELL - 1.5, y + 2); }
      else if (sym === "move-left") {
        ctx.lineWidth = 1.1;
        ctx.moveTo(x + CELL - 1.2, cy); ctx.lineTo(x + 1.5, cy);
        ctx.moveTo(x + 4, y + 1.1); ctx.lineTo(x + 1.5, cy); ctx.lineTo(x + 4, y + ch - 1.1);
      } else if (sym === "move-right") {
        ctx.lineWidth = 1.1;
        ctx.moveTo(x + 1.2, cy); ctx.lineTo(x + CELL - 1.5, cy);
        ctx.moveTo(x + CELL - 4, y + 1.1); ctx.lineTo(x + CELL - 1.5, cy); ctx.lineTo(x + CELL - 4, y + ch - 1.1);
      } else if (sym === "transfer") {
        ctx.lineWidth = 1.0;
        ctx.moveTo(cx, y + 0.8); ctx.lineTo(x + CELL - 1.2, cy); ctx.lineTo(cx, y + ch - 0.8); ctx.lineTo(x + 1.2, cy); ctx.closePath();
      } else if (sym === "cable") {
        ctx.lineWidth = 1.15;
        ctx.moveTo(x + 1.8, y + 1.1); ctx.lineTo(x + CELL - 1.8, y + ch - 1.1);
        ctx.moveTo(x + CELL - 1.8, y + 1.1); ctx.lineTo(x + 1.8, y + ch - 1.1);
      }
      ctx.stroke(); ctx.lineWidth = 1;
    };
    if (wool) {
      const { sheet } = next!, cut = () => { if (mode === "basic") neckCut(ctx, P, cw, rh); }; // cổ đã cắt: thấy nền bày vải phía sau
      if (was) { if (was.g !== g) for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) if (was.g.m[r][q] !== g.m[r][q] || was.g.S[r][q] !== g.S[r][q]) woolCell(ctx, sheet, P, g, r, q); if (was !== leftWool) cut(); } // bản cất đã cắt cổ rồi, cắt lần nữa thì mép bị mỏng
      else if (drawn.current || "vai" in document.documentElement.dataset) { woolAll(ctx, sheet, P, g); cut(); }
      else { // vừa vào màn: vẽ dần từng dải rồi vải hiện lên, màn hình không đứng chờ
        woolWas.current = null; c.style.opacity = "0";
        stop = soon(woolRows(ctx, sheet, P, g), (late) => { cut(); woolWas.current = next; drawn.current = true; c.style.opacity = ""; if (late) appear(c); });
      }
      if (woolWas.current) drawn.current = true;
    } else paintTiles(ctx, W, H, CELL, ch,
      (r, c2) => { const v = g.m[r][c2]; return v < 0 ? (mode === "basic" ? -1 : -2) : (view === "stitch" ? g.S[r][c2] * 256 : 0) + v; },
      (ctx, r, c2) => {
        const v = g.m[r][c2];
        if (v < 0) { ctx.fillStyle = hatch; ctx.fillRect(0, 0, CELL, ch); if (z < 4) return; ctx.strokeStyle = "rgba(120,130,150,.22)"; ctx.beginPath(); ctx.moveTo(0, ch); ctx.lineTo(CELL, 0); ctx.stroke(); return; }
        ctx.fillStyle = P.pal[v]; ctx.fillRect(0, 0, CELL, ch);
        if (view === "stitch") { ctx.fillStyle = "rgba(255,255,255,.62)"; ctx.fillRect(0, 0, CELL, ch); symbol(ctx, g.S[r][c2], 0, 0); }
        else if (z >= 4) { ctx.strokeStyle = "rgba(0,0,0,.12)"; ctx.strokeRect(0.5, 0.5, CELL - 1, ch - 1); }
      }); // Cơ bản: ngoài hình mảnh để trống, thấy đúng dáng miếng vải
    if (view === "float") {
      ctx.globalCompositeOperation = "source-atop"; ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(0, 0, c.width, c.height); ctx.globalCompositeOperation = "source-over";
      for (const s of g.list) { ctx.fillStyle = "rgba(235,40,30,.92)"; ctx.fillRect(s[1] * CELL, s[0] * ch, (s[2] - s[1] + 1) * CELL, ch); }
    }
    // thước
    const fg = css("--muted"), line = css("--line");
    const rcv = rc.current!; rcv.width = W * z; rcv.height = 24; rcv.style.width = W * z + "px"; rcv.style.height = "24px";
    let x = rcv.getContext("2d")!; x.clearRect(0, 0, rcv.width, 24); x.fillStyle = fg; x.strokeStyle = line; x.font = "10px sans-serif"; x.textBaseline = "top";
    const step = z >= 14 ? 5 : z >= 6 ? 10 : z >= 1.4 ? 20 : 50;
    for (let c2 = 0; c2 < W; c2++) {
      const n = c2 + 1;
      if (n % step === 0 || n === 1) { x.beginPath(); x.moveTo(c2 * z + 0.5, 14); x.lineTo(c2 * z + 0.5, 24); x.stroke(); x.fillText(String(n), c2 * z + 2, 2); }
      else if (z >= 8 && n % 5 === 0) { x.beginPath(); x.moveTo(c2 * z + 0.5, 19); x.lineTo(c2 * z + 0.5, 24); x.stroke(); }
    }
    const hh = Math.round(H * rowH), rrv = rr.current!;
    rrv.width = 44; rrv.height = hh; rrv.style.width = "44px"; rrv.style.height = hh + "px";
    x = rrv.getContext("2d")!; x.clearRect(0, 0, 44, hh); x.fillStyle = fg; x.strokeStyle = line; x.font = "10px sans-serif"; x.textBaseline = "middle"; x.textAlign = "right";
    const rs = rowH >= 14 ? 1 : [5, 10, 20, 50].find((n) => n * rowH >= 11) ?? 100; // số hàng không đè nhau khi thu nhỏ
    for (let r = 0; r < H; r++) { const no = H - r; if (no % rs === 0 || (no === 1 && (rs - 1) * rowH >= 10)) { x.beginPath(); x.moveTo(38, r * rowH + rowH / 2 + 0.5); x.lineTo(44, r * rowH + rowH / 2 + 0.5); x.stroke(); x.fillText(String(no), 35, Math.max(6, Math.min(hh - 6, r * rowH + rowH / 2))); } }
    if (mode === "expert") {
      const f = fc.current!; f.width = 70; f.height = hh; f.style.width = "70px"; f.style.height = hh + "px";
      x = f.getContext("2d")!; x.clearRect(0, 0, 70, hh); x.font = "11px sans-serif"; x.textBaseline = "middle";
      for (let r = 0; r < H; r++) {
        const y = r * rowH, rib = isRibRow(P, r);
        x.strokeStyle = line; x.beginPath(); x.moveTo(0, y + 0.5); x.lineTo(70, y + 0.5); x.stroke();
        x.fillStyle = rib ? "#2e86de" : "#a9cbef"; x.fillRect(2, y, 14, rowH); x.fillStyle = rib ? "#e67e22" : "#f6c99b"; x.fillRect(19, y, 14, rowH); x.fillStyle = "#7f8c8d"; x.fillRect(36, y, 14, rowH);
        if (rowH >= 9) { x.fillStyle = fg; x.textAlign = "left"; x.fillText((H - r) % 2 ? "→" : "←", 55, y + rowH / 2); }
      }
    }
    if (view === "split" && simRef.current) {
      const b = simRef.current.getBoundingClientRect();
      woolTo(simRef.current, P, g, CELL, set.ratio, Math.min(b.width / W, (b.height / H) * (100 / set.ratio)) * (window.devicePixelRatio || 1));
      neckCut(simRef.current.getContext("2d")!, P, simRef.current.width / W, simRef.current.height / H);
    }
    return () => { stop?.(); c.style.opacity = ""; };
  }, [g, view, mode, z, rowH, ch, W, H, P, set.ratio, themeShown, cbg]);
  useEffect(() => {
    const c = cv.current;
    return () => { if (c && woolWas.current) leftWool = { ...woolWas.current, cv: c }; };
  }, []);

  // Cột Cò: mọi cò chạy ở hàng, số lấy từ máy chủ nên đúng như file .DAT; chưa có số thì chỉ hiện màu
  useEffect(() => {
    const l = lf.current; if (!l || mode !== "expert") return;
    const hh = Math.round(H * rowH);
    l.width = LFW; l.height = hh; l.style.width = LFW + "px"; l.style.height = hh + "px";
    const x = l.getContext("2d")!; x.font = "10px sans-serif"; x.textBaseline = "middle"; x.textAlign = "center";
    for (let r = 0; r < H; r++) {
      const cs = rowColors(g, r), w = 14 / cs.length;
      cs.forEach((v, i) => { x.fillStyle = P.pal[v]; x.fillRect(2 + i * w, r * rowH, w, rowH); });
      if (feeders && rowH >= 9) { x.fillStyle = css("--muted"); x.fillText(cs.map((v) => feeders[v] || "–").join(" "), (LFW + 16) / 2, r * rowH + rowH / 2, LFW - 18); }
    }
  }, [g, feeders, mode, rowH, W, H, P, themeShown]);

  useEffect(() => {
    const o = ov.current; if (!o) return;
    const x = o.getContext("2d")!; x.clearRect(0, 0, o.width, o.height);
    if (mode === "expert" && (lock.color.length || lock.stitch.length)) {
      x.fillStyle = "rgba(20,20,20,.38)";
      for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (P.mask[r][c] && (lock.color.includes(g.m[r][c]) || lock.stitch.includes(g.S[r][c]))) x.fillRect(c * CELL + 1, r * ch + 1, CELL - 2, ch - 2);
    }
    for (const [a, col, dash] of [[baseArea, "#c0392b", [4, 3]], [selA, "#0b57d0", [6, 3]]] as [Area | null, string, number[]][]) {
      if (!a || mode !== "expert") continue;
      x.save(); x.strokeStyle = col; x.lineWidth = 2; x.setLineDash(dash);
      x.strokeRect(a[1] * CELL + 1, a[0] * ch + 1, (a[3] - a[1] + 1) * CELL - 2, (a[2] - a[0] + 1) * ch - 2);
      x.fillStyle = col + "22"; x.fillRect(a[1] * CELL, a[0] * ch, (a[3] - a[1] + 1) * CELL, (a[2] - a[0] + 1) * ch); x.restore();
    }
    if (view !== "wool" || mode === "expert") neckGuide(x, P, CELL, ch, CELL / z);  // dẫn để đặt hoa văn
    if (spots.length) {
      const px = CELL / z, py = ch / rowH;  // nét khung giữ nguyên cỡ trên màn hình ở mọi mức phóng
      // Vùng đang xem tô đậm, vùng khác tô nhạt để vẫn thấy hoa văn
      for (const [r, a, b] of spots) {
        const on = region && r >= region.r0 && r <= region.r1 && a >= region.c0 && b <= region.c1;
        x.fillStyle = on ? "rgba(255,205,0,.85)" : "rgba(255,205,0,.32)"; x.fillRect(a * CELL, r * ch, (b - a + 1) * CELL, ch);
      }
      if (region) {
        const X = region.c0 * CELL - 3 * px, Y = region.r0 * ch - 3 * py, w = (region.c1 - region.c0 + 1) * CELL + 6 * px, h = (region.r1 - region.r0 + 1) * ch + 6 * py;
        for (const [col, n] of [["#fff", 5], ["#1b1917", 2.5]] as const) { x.strokeStyle = col; x.lineWidth = n * px; x.strokeRect(X, Y, w, h); }
      }
    }
    if (ghost) eachCell(ghost, P, (r, c, v) => { x.fillStyle = P.pal[Math.min(v, P.pal.length - 1)]; x.fillRect(c * CELL, r * ch, CELL, ch); });
    if (tool === "move") {
      const box = (r: number, c: number, h: number, w: number, dash: number[]) => {
        x.setLineDash([]); x.strokeStyle = "#fff"; x.lineWidth = 4 * px; x.strokeRect(c * CELL, r * ch, w * CELL, h * ch);
        x.setLineDash(dash.map((d) => d * px)); x.strokeStyle = "#0b57d0"; x.lineWidth = 2 * px; x.strokeRect(c * CELL, r * ch, w * CELL, h * ch); x.setLineDash([]);
      };
      const px = CELL / z;  // giữ nét và nút góc cùng cỡ trên màn hình ở mọi mức phóng
      // khung mảnh của mọi họa tiết khác (nét đứt mảnh) để thấy chỗ bấm kéo; bản khác của họa tiết đang chọn nét đứt đậm
      let nBox = 0;
      for (const m of P.motifs ?? []) {
        if (m.hidden || m.id === moCur?.id) continue;
        for (const [r0, c0] of placements(m, W, H)) {
          if (++nBox > 400) break;
          x.setLineDash([3 * px, 3 * px]); x.strokeStyle = "rgba(11,87,208,.55)"; x.lineWidth = px; x.strokeRect(c0 * CELL, r0 * ch, m.w * CELL, m.h * ch);
        }
      }
      x.setLineDash([]);
      if (moCur?.rep === "orig") moCur.inst?.slice(1).forEach(([r0, c0]) => box(r0, c0, moCur.h, moCur.w, [5, 3]));
      if (moCur) {
        box(moCur.r, moCur.c, moCur.h, moCur.w, []);
        const hy = (ch / rowH) * 5, hx = px * 5;
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
          const [kx, ky] = knob(moCur, sx, sy, z, rowH), cx = kx * px, cy = (ky * ch) / rowH;
          x.fillStyle = "#fff"; x.fillRect(cx - hx, cy - hy, 2 * hx, 2 * hy); x.strokeStyle = "#0b57d0"; x.lineWidth = 2 * px; x.strokeRect(cx - hx, cy - hy, 2 * hx, 2 * hy);
        }
      }
      if (band) box(band[0], band[1], band[2] - band[0] + 1, band[3] - band[1] + 1, [6, 4]);
      return;
    }
    if (!hover || tool === "ruler") return;
    const [r, c] = hover;
    x.strokeStyle = "#fff"; x.lineWidth = 3; x.strokeRect(c * CELL + 1, r * ch + 1, CELL - 2, ch - 2);
    x.strokeStyle = "#0b57d0"; x.lineWidth = 1.5; x.strokeRect(c * CELL + 1, r * ch + 1, CELL - 2, ch - 2);
    x.fillStyle = "rgba(11,87,208,.12)"; x.fillRect(0, r * ch, o.width, ch);
  }, [hover, ch, rowH, g, view, cbg, themeShown, z, lock, selA, baseArea, mode, P, H, W, tool, ghost, moCur, band, spots, region]);

  useEffect(() => { if (slideFrom.current && cv.current) glide(cv.current.parentElement!, slideFrom.current); }); // sau khi lưới đã vẽ đúng cỡ mới

  /* thu phóng quanh một điểm (con trỏ chuột) để ô đang nhìn không chạy mất */
  const zoomAnchor = useRef<{ ax: number; ay: number; cx: number; cy: number } | null>(null);
  const zoomTo = useCallback((nz: number, at?: { clientX: number; clientY: number }) => {
    const s = sc.current, c = cv.current;
    nz = Math.max(ZMIN, Math.min(ZMAX, nz));
    if (s && c) {
      const sr = s.getBoundingClientRect(), cr = c.getBoundingClientRect();
      const ax = at ? at.clientX - sr.left : s.clientWidth / 2, ay = at ? at.clientY - sr.top : s.clientHeight / 2;
      zoomAnchor.current = { ax, ay, cx: (sr.left + ax - cr.left) / cr.width, cy: (sr.top + ay - cr.top) / cr.height };
    }
    setZ(nz);
  }, []);
  useLayoutEffect(() => {
    const a = zoomAnchor.current, s = sc.current, c = cv.current;
    if (!a || !s || !c) return;
    zoomAnchor.current = null;
    const sr = s.getBoundingClientRect(), cr = c.getBoundingClientRect();
    s.scrollLeft += cr.left + a.cx * cr.width - (sr.left + a.ax);
    s.scrollTop += cr.top + a.cy * cr.height - (sr.top + a.ay);
  }, [z]);
  /* Ctrl + lăn chuột / chụm hai ngón trên lưới: phóng lưới, chặn trình duyệt phóng cả trang.
     React gắn onWheel dạng passive nên không chặn được; phải gắn trực tiếp với passive: false. */
  const zRef = useRef(z);
  useEffect(() => { zRef.current = z; }, [z]);
  useEffect(() => {
    const s = sc.current; if (!s) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const f = Math.exp(-Math.max(-100, Math.min(100, e.deltaY)) * 0.0025);
      zoomTo(Math.round(zRef.current * f * 10) / 10, e);
    };
    const stop = (e: Event) => e.preventDefault();
    s.addEventListener("wheel", onWheel, { passive: false });
    s.addEventListener("gesturestart", stop);
    s.addEventListener("gesturechange", stop);
    return () => { s.removeEventListener("wheel", onWheel); s.removeEventListener("gesturestart", stop); s.removeEventListener("gesturechange", stop); };
  }, [zoomTo]);

  /* vừa màn khi mở / đổi chế độ; mở, đóng bảng sửa hay đổi cỡ cửa sổ thì vừa lại nếu người dùng chưa tự phóng */
  const refitRef = useRef(() => {});
  const fit = useCallback(() => {
    const s = sc.current; if (!s) return;
    const wide = window.innerWidth > 900, [px, py] = mode === "expert" ? [150, 30] : wide ? [64, 48] : [32, 32];  // thước ở Chuyên sâu, lề quanh vải ở Cơ bản
    let nz = Math.min((s.clientWidth - px) / W, (s.clientHeight - py) / ((H * set.ratio) / 100));
    nz = Math.max(ZMIN, Math.min(ZMAX, Math.floor(nz * 20) / 20));
    fitZ.current = nz; setZ(nz);
  }, [mode, W, H, set.ratio]);
  useLayoutEffect(() => { // trước khi vẽ: không có khung hình nào vải còn ở cỡ cũ
    if (window.innerWidth <= 900) setRclosed(true); // eslint-disable-line react-hooks/set-state-in-effect -- phải đo khung rồi mới biết cỡ vải
    fit();
    // chỉ khi mở mẫu / đổi chế độ / mở hay đóng xem song song (khung lưới đổi bề ngang)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, view === "split"]);

  useEffect(() => { refitRef.current = () => { if (z === fitZ.current) fit(); }; });
  useEffect(() => {
    const s = sc.current; if (!s) return;
    const ro = new ResizeObserver(() => flushSync(() => refitRef.current())); // vừa lại ngay trong khung hình này
    ro.observe(s);
    return () => ro.disconnect();
  }, []);

  const stepTools = (n: SStep, md: Mode = mode): Tool[] => toolsOf(n, md);
  const has = (tl: Tool) => stepTools(sstep).includes(tl);
  const goStep = (n: SStep, unlock = false) => {
    if (n === 5) { setSmax(5); go("xuat"); return; }
    if (n > smax && !unlock) return;
    hold();
    if (unlock && n > smax) setSmax(n);
    setSstepS(n);
    if (window.innerWidth > 900) setRclosed(!panelOpen(n, mode));
    const tabs = tabsOf(n, mode);
    if (!tabs.includes(tab)) setTab(tabs[0]);
    const tl = stepTools(n);
    if (ruling || !tl.includes(tool)) setTool(tl[0]);
  };
  const setMode = (m: Mode) => { if (m !== mode) { hold(); toMode(m); } };
  const seeAs = (v: View) => { if (v === view) return; if (v === "split" || view === "split") { hold(); setView(v); } else fade(() => setView(v)); };
  const toMode = (m: Mode) => {
    setModeS(m);
    if (m === "expert") setView("stitch");
    else if (view === "stitch") setView("wool");
    if (window.innerWidth > 900) setRclosed(!panelOpen(sstep, m));
    if (!tabsOf(sstep, m).includes(tab)) setTab(tabsOf(sstep, m)[0]);
    const tl = stepTools(sstep, m);
    if (!tl.includes(tool)) setTool(tl[0]);
  };
  const chooseTool = (t: Tool) => {
    if (ruling || t === "ruler") hold(); // cất hay mở thước thì bảng phải đổi, vải lướt tới chỗ mới
    if (t === "ruler" && !ruling) { beforeRuler.current = tool; setRclosed(window.innerWidth <= 900); }
    else if (t === "ruler") t = beforeRuler.current ?? stepTools(sstep)[0]; // bấm lần nữa là cất thước
    if (ruling) { setSeg(null); setFigure(null); if (window.innerWidth > 900) setRclosed(!panelOpen(sstep, mode)); }
    if (t === "pen" || t === "bucket") drawWith.current = t;
    setTool(t); setStamp(null); setStatus("");
  };

  /* ---------- thao tác trên lưới ---------- */
  const cellAt = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = cv.current!.getBoundingClientRect();
    return [Math.floor(((e.clientY - r.top) / r.height) * H), Math.floor(((e.clientX - r.left) / r.width) * W)];
  };
  /* ---------- thước ---------- */
  const rulerPoint = (e: { clientX: number; clientY: number }): Pt => {
    const b = cv.current!.getBoundingClientRect();
    return snapPoint(P, [((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H], [8 / z, 8 / rowH]);
  };
  const rulerDown = (e: React.PointerEvent) => {
    const b = cv.current!.getBoundingClientRect(), near = (p: Pt) => Math.hypot(p[0] * z - (e.clientX - b.left), p[1] * rowH - (e.clientY - b.top)) <= 14;
    const from = seg && near(seg.a) ? seg.b : seg && near(seg.b) ? seg.a : null; // kéo lại một đầu của đoạn đang có
    segDrag.current = { from: from ?? rulerPoint(e), x: e.clientX, y: e.clientY, moved: false };
  };
  const rulerMove = (e: React.PointerEvent) => {
    const d = segDrag.current!;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return;
    d.moved = true;
    const p = rulerPoint(e);
    setFigure(null); setSeg({ a: d.from, b: e.shiftKey ? p : straighten(d.from, p, [z, rowH]) });
  };
  const rulerUp = (e: React.PointerEvent) => {
    const d = segDrag.current; segDrag.current = null;
    if (!d || d.moved) return;
    const p = cellAt(e);
    setSeg(null); setFigure(figureBox(P, g, p[0], p[1], groundOf(g)));
  };
  const inb = (p: [number, number]) => p[0] >= 0 && p[1] >= 0 && p[0] < H && p[1] < W && P.mask[p[0]][p[1]];
  const fill = (p: [number, number]): Edit[] => {
    if (layerS && mode !== "expert") { setStatus(t("Lớp mũi chỉ xem ở chế độ Cơ bản. Chuyển sang Chuyên sâu để sửa mũi.")); return []; }
    const arr = layerS ? g.S : g.m;
    const r = floodFill(p, H, W, (y, x) => arr[y][x], (y, x) => !!P.mask[y]?.[x], layerS ? pen : paint);
    // Không dừng im lặng: chạm giới hạn thì báo số ô đã tô
    if (r.capped) setStatus(t("Tô vùng dừng ở {n} ô (giới hạn mỗi lần tô). Bấm tô tiếp vào phần còn lại.", { n: r.edits.length }));
    else if (r.edits.length) setStatus(t("Đã tô {n} ô.", { n: r.edits.length }));
    return layerS ? byHand(r.edits) : r.edits;
  };
  /* Bút: nối các ô giữa hai lần rê (rê nhanh không hở nét), cả nét vào một bước hoàn tác. */
  const strokeTo = (k: "e" | "s", cells: [number, number][]) => {
    const drawn = cells.filter(inb).map((q): Edit => [q[0], q[1], k === "s" ? pen : paint]), add = k === "s" ? byHand(drawn) : drawn;
    if (!add.length) return;
    let st = stroke.current;
    if (!st || st.k !== k) {
      const h: Hist = { k, n: 0 };
      hist.current.push(h); redoS.current = [];
      st = stroke.current = { k, base: k === "e" ? doc.edits : doc.sedits, add: [], h };
    }
    st.add.push(...add); st.h.n = st.add.length; syncHist();
    const all = [...st.base, ...st.add];
    commit(k === "e" ? { edits: all } : { sedits: all });
  };
  const endStroke = () => {
    const st = stroke.current; stroke.current = null;
    if (st && !st.h.n) { const i = hist.current.lastIndexOf(st.h); if (i >= 0) hist.current.splice(i, 1); syncHist(); }
  };
  const stampAt = (id: string, p: [number, number]) => {
    const s = STAMPS[id]; if (!s) return;
    push(s[1], s[2](P, p[0], p[1], g.k, paint).filter((e) => inb([e[0], e[1]])));
    setStatus(t("Đã đặt mẫu con: {name}. Phần mềm đã kiểm lại.", { name: t(s[0]) }));
    if (sstep === 1) goStep(2, true);  // đặt mẫu con là đã sang việc bố trí
  };
  const act = (e: React.PointerEvent, first: boolean) => {
    const p = cellAt(e);
    if (tool === "pen") {
      const last = lastCell.current;
      if (!first && last && last[0] === p[0] && last[1] === p[1]) return;
      lastCell.current = p;
      if (layerS && mode !== "expert") { if (inb(p)) setStatus(t("Lớp mũi chỉ xem ở chế độ Cơ bản. Chuyển sang Chuyên sâu để sửa mũi.")); return; }
      strokeTo(layerS ? "s" : "e", !first && last ? lineCells(last, p) : [p]);
      return;
    }
    if (!inb(p)) return;
    if (tool === "bucket" && first) push(layerS ? "s" : "e", fill(p));
    else if (tool === "stamp" && first && stamp) stampAt(stamp, p);
    else if (tool === "pick" && first) {
      if (layerS) { setPen(g.S[p[0]][p[1]]); setStatus(t("Đã hút: {name}", { name: stitchNameT(g.S[p[0]][p[1]], t) })); }
      else { const v = g.m[p[0]][p[1]];
        setPaint(v); setHit((n) => n + 1); if (has("pen")) { setTool(drawWith.current); down.current = false; } // còn giữ chuột thì không vẽ lây
        setStatus(t("Đã lấy màu {name}", { name: t(yarnLabels(P.pal)[v]) }));
      }
    }
  };
  const centerOn = (r: number, c: number) => {
    const s = sc.current; if (!s) return;
    const sr = s.getBoundingClientRect(), cr = cv.current!.getBoundingClientRect();
    s.scrollLeft += cr.left + (c + 0.5) * z - (sr.left + s.clientWidth / 2); s.scrollTop += cr.top + (r + 0.5) * rowH - (sr.top + s.clientHeight / 2);
  };
  const goRegion = (i: number) => { const q = regions[i]; if (q) { setRegAt(i); centerOn((q.r0 + q.r1) / 2, (q.c0 + q.c1) / 2); } };
  const jump = (r: number, c: number) => {
    centerOn(r, c);
    if (flash.current) clearInterval(flash.current);
    let n = 0; setHover([r, c]);
    flash.current = setInterval(() => { n++; setHover(n % 2 ? null : [r, c]); if (n > 5) { clearInterval(flash.current!); setHover([r, c]); } }, 180);
  };
  useEffect(() => () => { if (flash.current) clearInterval(flash.current); }, []);

  useEffect(() => { endStrokeRef.current = endStroke; });

  /* Kệ thêm hoa văn chỉ có một nơi: bảng bên của bước Bố trí. Nút Thêm mở kệ, bấm lần nữa thì cất. */
  const shelfOn = sstep === 2 && !rclosed && !moCur;
  const openShelf = () => {
    hold();
    if (shelfOn) { setRclosed(true); return; }
    if (sstep !== 2) goStep(2, true);
    setMoSel(null); setRclosed(false);
  };

  /* phím tắt */
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keyRef.current = (e: KeyboardEvent) => {
      // Ctrl + / Ctrl − phóng lưới thay vì cả trang. Ctrl 0 để lại cho trình duyệt (đưa trang về 100%).
      if ((e.ctrlKey || e.metaKey) && !e.altKey && ["=", "+", "-", "_"].includes(e.key)) {
        e.preventDefault(); zoomTo(zstep(z, e.key === "=" || e.key === "+" ? 1 : -1)); return;
      }
      const tag = ((e.target as HTMLElement).tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
      if (e.key === "?" && !mod) { setKeysOpen((v) => !v); return; }
      if (e.key === "Escape") { setKeysOpen(false); segDrag.current = null; setSeg(null); setFigure(null); setMoSel(null); setGhost(null); setBand(null); moDrag.current = null; }
      if (tool === "move" && moCur && !ghost) {
        const st = e.shiftKey ? 10 : 1, d = ({ ArrowUp: [-st, 0], ArrowDown: [st, 0], ArrowLeft: [0, -st], ArrowRight: [0, st] } as Record<string, [number, number]>)[e.key];
        if (d && !mod) { e.preventDefault(); putMotif(withAnchor(moCur, moCur.r + d[0], moCur.c + d[1])); return; }
        if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); putMotif(null, moCur.id); return; }
        if (mod && k === "d") { e.preventDefault(); dupMotif(); return; }
      }
      if (mod && k === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if (mod && k === "y") { e.preventDefault(); redo(); return; }
      if (mod && k === "s") { e.preventDefault(); save(); return; }
      const m = ({ v: "move", p: "pen", b: "bucket", i: "pick", h: "hand", m: "sel", r: "ruler" } as Record<string, Tool>)[k];
      if (m && !mod && (m !== "sel" || mode === "expert") && stepTools(sstep).includes(m)) chooseTool(m);
    };
  });
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener("keydown", h);
    const up = () => { down.current = false; pan.current = null; selDrag.current = null; endStrokeRef.current(); };
    window.addEventListener("pointerup", up);
    return () => { window.removeEventListener("keydown", h); window.removeEventListener("pointerup", up); };
  }, []);

  /* ---------- kết quả kiểm ---------- */
  const cnt = { err: 0, warn: 0, info: 0, ok: 0 };
  items.forEach((i) => cnt[i.l]++);
  const explain = async (it: Issue) => {
    if (!it.kind) return;
    const key = it.t + JSON.stringify(it.params ?? {});
    setAdvice({ key, a: null });
    try { setAdvice({ key, a: await aiExplain({ kind: it.kind, gauge: P.gauge, ...it.params }) }); }
    catch (e) { setAdvice({ key, a: null, err: errorText(e, t, t("Không hỏi được AI")) }); }
  };
  /* Nút sửa ngay trên dòng lỗi (prototype 21/12): việc engine làm được thì làm, còn lại đưa tới bước sửa được. Xem từng vùng trên lưới nằm ở CheckReview.
     Trả về mã việc; runFix làm khi bấm. */
  type Fix = "tuck" | "bed" | "colors" | "specks" | "place" | "neck";
  const fewColors = Math.max(2, G.colorsDefault);
  const fixesOf = (it: Issue): [Fix, string][] => {
    if (it.l === "ok") return [];
    const out: [Fix, string][] = [];
    if (it.act === "apply") out.push(["tuck", t(AUTO_TUCK_LABEL)]);
    if (it.act === "bed") out.push(["bed", t("Đặt lại đúng giường")]);
    if (it.kind === "row_colors" && set.colors > fewColors) out.push(["colors", t("Gộp về {n} màu", { n: fewColors })]);
    if (it.kind === "small_cluster" && set.clean < now.minCluster && now.minCluster <= 8) out.push(["specks", t("Xóa chấm lẻ")]);
    if (it.act === "neck") out.push(["neck", t("Dời hình xuống dưới cổ")]);
    if (it.rule === "float_front") out.push(["place", t("Sang bước Bố trí")]);
    return out;
  };
  const runFix = (fix: Fix) => {
    if (fix === "tuck") applyTuck();
    else if (fix === "bed") { const add = fixTucks(g, doc.sedits); push("s", add); app.toast(t("Đã đặt lại {n} mũi bắt sợi", { n: add.length })); }
    else if (fix === "colors") { setSet("colors", fewColors); app.toast(t("Đã gộp màu. Muốn trả lại thì chỉnh Số màu sợi ở bước Họa tiết.")); }
    else if (fix === "specks") { setSet("clean", now.minCluster); app.toast(t("Đã xóa chấm lẻ. Muốn trả lại thì chỉnh Xóa chấm lẻ ở bước Họa tiết.")); }
    else if (fix === "neck") setMotifs(belowNeck(P.motifs ?? [], neckCutsOf(P)), t("Đã dời hình xuống dưới cổ"));
    else goStep(2);
  };
  const locRows: [Level, number, number, string][] = [
    ...g.adj.map((a) => ["warn", a[0], a[1], t("Hai mũi bắt sợi liền nhau")] as [Level, number, number, string]),
    ...g.list.map((f) => ["warn", f[0], f[1], t("Sợi ngầm {n} mũi (kim {a}–{b})", { n: f[2] - f[1] + 1, a: f[1] + 1, b: f[2] + 1 })] as [Level, number, number, string]),
    ...g.bed.map((a) => ["warn", a[0], a[1], t("Mũi bắt sợi sai giường")] as [Level, number, number, string]),
    ...g.lost.map((a) => ["info", a[0], a[1], t("Mũi sửa tay bị đè")] as [Level, number, number, string]),
    ...g.front.map((f) => ["warn", f[0], f[1], t("Sợi lộ mặt phải")] as [Level, number, number, string]),
  ];
  const onLoc = (e: React.SyntheticEvent<HTMLElement>) => jump(Number(e.currentTarget.dataset.r), Number(e.currentTarget.dataset.c));
  const verdict: [Tone, string, string] = cnt.err ? ["err", t("Còn {n} điểm phải sửa", { n: cnt.err }), t("Sửa xong mới xuất được file cho xưởng.")]
    : server.checking ? ["wait", t("Đang kiểm mẫu…"), t("Phần mềm đang đọc thử đúng file sẽ gửi xưởng.")]
    : server.err ? ["warn", t("Chưa kiểm được file xuất"), t("Máy chủ chưa trả lời. Kết quả bên dưới mới kiểm trên lưới.")]
    : cnt.warn && checked?.signed ? ["ok", t("Đã ký nhận, xuất được"), t("{n} điểm Vàng đã có người chấp nhận.", { n: cnt.warn })]
    : cnt.warn ? ["warn", t("Nên xem lại {n} điểm", { n: cnt.warn }), t("Đây là các mục Vàng. Muốn giữ nguyên thì ký nhận ở bước Xuất xưởng.")]
    : found ? ["ok", t("Mẫu sẵn sàng xuất"), t("Không có lỗi nào. Bấm Tiếp để xuất cho xưởng.")]
    : ["warn", t("Mới kiểm trên lưới"), t("Kết nối máy chủ để kiểm đúng file sẽ gửi xưởng.")];
  const editStitch = mode === "expert" && stepTools(sstep).includes("pen");
  const usedCodes = useMemo(() => [...new Set(g.S.flatMap((row, r) => row.filter((_, c) => P.mask[r][c])))].sort((a, b) => a - b), [g, P]);

  /* Soi mũi: ô đang trỏ, hiện ở chân bảng của hai bước Cách dệt và Kiểm tra (Chuyên sâu), không phải đổi tab. */
  const probe: { name: string; at?: string; col?: number } | null = (() => {
    if (mode !== "expert" || sstep < 3) return null;
    const [r, c] = hover ?? [-1, -1];
    if (r < 0 || c < 0 || r >= H || c >= W) return { name: t("Rê chuột lên lưới để soi từng mũi") };
    if (!P.mask[r][c]) return { name: t("Ngoài hình mảnh (cổ/nách), không dệt") };
    const col = g.m[r][c], used = new Set(g.m[r].filter((v) => v >= 0));
    return { col, name: stitchNameT(g.S[r][c], t), at: [t("Kim {c}, hàng {r}", { c: c + 1, r: H - r }), t(yarnLabels(P.pal)[col]), isRibRow(P, r) ? t("Bo 1×1") : t("Thân"), (H - r) % 2 ? t("trái → phải") : t("phải → trái"), t("{n} màu", { n: used.size })].join(" · ") };
  })();
  /* Màu nền, và trên lưới có hình liền nền (chưa tách thành họa tiết) hay không */
  const ground = useMemo(() => groundOf(g), [g]);
  const art = useMemo(() => {
    if (tab !== "motif") return false;
    const m = P.motifs?.length ? computeGrid({ ...P, motifs: [] }, set, doc.edits, doc.sedits).m : g.m, seen = new Set<number>();
    for (const row of m) for (const v of row) if (v >= 0) seen.add(v);
    return seen.size > 1;
  }, [tab, P, set, doc.edits, doc.sedits, g]);
  const pic = useMemo(() => (tab === "ai" || ruling ? thumbDataUrl(P, g, G, ruling ? 280 : 160) : ""), [tab, ruling, P, g, G]);
  const own = densityOf(fabric), byNow = byReal && real ? real : own;
  const marks = ((): Mark[] => {
    if (!ruling) return [];
    const cm = (v: number) => { const s = cm1(v).toFixed(1); return (lang === "vi" ? s.replace(".", ",") : s) + " cm"; };
    const text = (s: Seg, brief = false) => {
      const m = measure(s, byNow), n = Math.round(m.needles), h = Math.round(m.rows);
      return [cm(m.cm), !brief && n > 0 && t("{n} kim", { n }), !brief && h > 0 && t("{n} hàng", { n: h })].filter(Boolean).join(" · ");
    };
    if (seg) return [{ ...seg, text: text(seg), grip: true }];
    if (!figure) return [{ ...spans.w, text: text(spans.w) }, { ...spans.h, text: text(spans.h) }];
    const { x0, x1, y0, y1 } = figure;
    return [...gapsOf(P, figure).map((s) => ({ ...s, text: text(s, true), soft: true })), { a: [x0, y0] as Pt, b: [x1, y0] as Pt, text: "" }, { a: [x1, y0] as Pt, b: [x1, y1] as Pt, text: "" }]
      .map((m) => (m.text ? m : { ...m, text: text(m) }));
  })();
  const pc = pieceOf(P.piece), mostColors = Math.max(2, Math.min(P.pal.length, G.maxColors));
  const savedNow = app.dirty ? t("Có thay đổi chưa lưu") : app.savedAt ? t("Đã lưu {time}", { time: app.savedAt }) : t("Chưa lưu");
  /* Tên áo đứng riêng, tên mảnh và cỡ xuống dòng dưới */
  const partN = P.shape && openPart(P.shape).n, tail = partN ? [t(partN), partN].map((n) => ` · ${n}`).find((n) => baseName.endsWith(n)) : undefined;
  const title = tail ? baseName.slice(0, -tail.length) : baseName;
  const titleMeta = [partN ? t(partN) : t(pc.n), P.shape && P.shape.sizes.length > 1 && t("cỡ {s}", { s: P.shape.sizes[P.shape.size] }), mode === "expert" && `${P.gauge} · ${W}×${H}`, savedNow].filter(Boolean).join(" · ");
  const pane = ruling ? null : tab, shapeNow = P.shape?.parts.find((p) => p.id === P.shape!.part)?.reqs[P.shape.size];
  const canPaint = has("pen") || has("stamp");
  const TOOLS: [Tool, string, string][] = [["move", "Chọn, kéo, phóng hoa văn (V)", "move"], ["pen", "Bút chấm (P)", "pen"], ["bucket", "Tô vùng cùng màu/mũi (B)", "bucket"], ["pick", "Hút màu / mũi (I)", "pick"], ["hand", "Kéo khung nhìn (H)", "hand"], ["ruler", "Thước đo cm (R)", "ruler"], ["sel", "Chọn vùng cho lệnh (M)", "sel"]];
  const toolBtn = ([tl, ti, ic]: [Tool, string, string]) => <button key={tl} type="button" className="tool named" aria-pressed={tool === tl} title={t(ti)} aria-label={t(ti)} onClick={() => chooseTool(tl)}><Icon n={ic} /><small aria-hidden="true">{t(TS[tl])}</small></button>;

  return (
    <section className="view studio-view">
      <div className="cad">
        <div className="cad-top">
          <div className="cad-title"><h1 title={P.name}>{title}</h1><small title={titleMeta}>{titleMeta}</small></div>
          <ol className="stepper ssteps" aria-label={t("Các bước")}>
            {SSTEPS.map((st) => {
              const lockd = st.n > smax;
              return (
                <li key={st.n} className={st.n < sstep ? "done" : lockd ? "lock" : undefined} aria-current={st.n === sstep ? "step" : undefined}>
                  <button type="button" disabled={lockd} aria-disabled={lockd} title={t(st.sub)} onClick={() => goStep(st.n)}><span className="n">{st.n < sstep ? <Icon n="check" size={12} sw={3} /> : st.n}</span>{t(st.t)}</button>
                </li>
              );
            })}
          </ol>
          <div className="cad-act">
            {wornKey(P) && <button className="btn quiet" title={t("Xem trên áo 3D")} aria-label={t("Xem trên áo 3D")} onClick={on3D} disabled={saving}><Icon n="shirt" /></button>}
            <button className="btn" onClick={save} disabled={saving}><Icon n="save" />{saving ? t("Đang lưu…") : t("Lưu")}</button>
            {sstep > 1 && <button type="button" className="btn" title={t(SSTEPS[sstep - 2].t)} aria-label={t("Quay lại: {s}", { s: t(SSTEPS[sstep - 2].t) })} onClick={() => goStep((sstep - 1) as SStep)}><Icon n="back" /></button>}
            <button type="button" className="btn primary ssteps-next" onClick={() => goStep((sstep + 1) as SStep, true)}>{t("Tiếp: {s}", { s: t(SSTEPS[sstep].t) })}<Icon n="next" /></button>
            <Pop face={<Icon n="dots" />} label={t("Việc khác")} cls="btn quiet" box="menu right">{(close) => <>
              <a href="#xuat"><Icon n="down" />{t("Xuất xưởng")}</a>
              <button type="button" onClick={() => { close(); setCbg(cbg === "grey" ? "dark" : "grey"); }}><Icon n="contrast" />{cbg === "grey" ? t("Nền lưới tối") : t("Nền lưới xám")}</button>
              <button type="button" onClick={() => { close(); setKeysOpen(true); }}><Icon n="keys" />{t("Phím tắt")}</button>
              <button type="button" onClick={() => { close(); replayCoach(); }}><Icon n="info" />{t("Xem lại hướng dẫn lần đầu")}</button>
            </>}</Pop>
          </div>
        </div>
        <div className={"cad-body" + (mode === "basic" ? " basic" : " expert") + (rclosed ? " rclosed" : "")} data-canvas={cbg}>
          {keysOpen && (
            <div className="keys-pop" id="keysPop" role="dialog" aria-label={t("Phím tắt trong Studio")}>
              <h2>{t("Phím tắt trong Studio")}</h2>
              <dl>
                <dt>Ctrl+Z</dt><dd>{t("Hoàn tác")}</dd>
                <dt>Ctrl+Y</dt><dd>{t("Làm lại")} (Ctrl+Shift+Z)</dd>
                <dt>Ctrl+S</dt><dd>{t("Lưu")}</dd>
                <dt>V</dt><dd>{t("Chọn hoa văn: kéo để dời, kéo góc để phóng (giữ Shift để méo), mũi tên để nhích, Delete để bỏ, Ctrl+D nhân đôi")}</dd>
                <dt>P · B · I · H · M</dt><dd>{t("Bút · Tô vùng · Hút màu · Kéo khung nhìn · Chọn vùng (Chuyên sâu)")}</dd>
                <dt>R</dt><dd>{t("Thước: bấm hoa văn để đo, kéo để đo hai điểm (giữ Shift để đo chéo), Esc để về cả mảnh")}</dd>
                <dt>Ctrl + / − / {t("lăn chuột")}</dt><dd>{t("Thu phóng lưới")}</dd>
                <dt>?</dt><dd>{t("Mở/đóng bảng này")}</dd>
              </dl>
              <button type="button" className="btn sm" onClick={() => { setKeysOpen(false); replayCoach(); }}>{t("Xem lại hướng dẫn lần đầu")}</button>
            </div>
          )}
          <div className="cad-main">
            <div className="cad-view">
              <div className="seg" role="group" aria-label={t("Chế độ làm việc")}>
                <button aria-pressed={mode === "basic"} onClick={() => setMode("basic")}>{t("Cơ bản")}</button><button aria-pressed={mode === "expert"} onClick={() => setMode("expert")}>{t("Chuyên sâu")}</button>
              </div>
              <span className="sp" />
              <ViewPicker view={view} setView={seeAs} pal={P.pal.slice(0, g.k)} ground={ground} />
              {rclosed && <button type="button" className="btn sm ropen" onClick={() => { hold(); setRclosed(false); }}><Icon n="panel" />{t(ruling ? "Thước" : SSTEPS[sstep - 1].sub)}</button>}
            </div>
            {editStitch && <div className="banner">{t("Chế độ Chuyên sâu: sửa trực tiếp từng mũi bằng mã 0–255 ở thanh dưới. Sửa sai có thể gây lỗi máy; phần mềm kiểm lại sau mỗi lần sửa và khi xuất.")}</div>}
            <div className={"cad-split" + (view === "split" ? " on" : "") + (view === "wool" && z <= 8 ? " cloth" : "")}>
          <div className="cad-tools" role="toolbar" aria-label={t("Công cụ")} aria-orientation="vertical"><div className="toolcard">
            {TOOLS.filter(([tl]) => stepTools(sstep).includes(tl)).map(toolBtn)}
            <i className="cut" />
            <button type="button" className="tool named" title={t("Hoàn tác (Ctrl+Z)")} aria-label={t("Hoàn tác")} disabled={hc.u === 0} onClick={undo}><Icon n="undo" /><small aria-hidden="true">{t("Hoàn tác")}</small></button>
            {hc.r > 0 && <button type="button" className="tool named" title={t("Làm lại (Ctrl+Y)")} aria-label={t("Làm lại")} onClick={redo}><Icon n="redo" /><small aria-hidden="true">{t("Làm lại")}</small></button>}
            {has("stamp") && <><i className="cut" />
              <button type="button" className="tool named add" aria-pressed={shelfOn} title={t("Thêm hoa văn, mẫu dệt")} aria-label={t("Thêm hoa văn, mẫu dệt")} onClick={openShelf}><Icon n="plus" /><small aria-hidden="true">{t("Thêm")}</small></button></>}
          </div></div>
            <div className="scroller" ref={sc}>
              <div className="gridwrap">
                <div className="corner" title={t("Hàng") + " ↑ " + t("Kim") + " →"}><span>{t("Hàng")} ↑<br />{t("Kim")} →</span></div>
                <div className="lfh" title={t("Các cò chạy ở hàng này, đúng số trong file .DAT sẽ xuất")}>{t("Cò")}</div>
                <canvas className="rulerc" ref={rc} height={24} />
                <div className="funch" title={t("Độ chặt · Tốc độ · Kéo vải · Chiều chạy")}>{t("Chặt·Tốc·Kéo")}</div>
                <canvas className="rulerr" ref={rr} width={44} />
                <canvas className="lfc" ref={lf} width={LFW} />
                <div className={"stage2" + (drag ? " drop" : "")} style={{ position: "relative", ...(tool === "move" ? { cursor: ghost ? "grabbing" : "default", touchAction: "none" } : ruling ? { cursor: "crosshair", touchAction: "none" } : {}) }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => { e.preventDefault(); setDrag(false); const id = e.dataTransfer.getData("text/plain"); const p = cellAt(e); if (inb(p) && stepTools(sstep).includes("stamp")) stampAt(id, p); }}
                  onPointerDown={(e) => {
                    if (e.button === 1 || tool === "hand") { const s = sc.current!; pan.current = { x: e.clientX, y: e.clientY, l: s.scrollLeft, t: s.scrollTop }; e.currentTarget.setPointerCapture(e.pointerId); e.preventDefault(); return; }
                    if (tool === "sel") {
                      const p = cellAt(e), q: [number, number] = [Math.max(0, Math.min(H - 1, p[0])), Math.max(0, Math.min(W - 1, p[1]))];
                      selDrag.current = q; setSelA([q[0], q[1], q[0], q[1]]); e.currentTarget.setPointerCapture(e.pointerId); return;
                    }
                    if (tool === "move") { e.currentTarget.setPointerCapture(e.pointerId); moDown(e); return; }
                    if (ruling) { if (e.button === 0) { e.currentTarget.setPointerCapture(e.pointerId); rulerDown(e); } return; }
                    down.current = true; lastCell.current = null; e.currentTarget.setPointerCapture(e.pointerId); act(e, true);
                  }}
                  onPointerMove={(e) => {
                    if (pan.current) { const s = sc.current!; s.scrollLeft = pan.current.l - (e.clientX - pan.current.x); s.scrollTop = pan.current.t - (e.clientY - pan.current.y); return; }
                    if (tool === "move" && moDrag.current) { moMove(e); return; }
                    if (segDrag.current) { rulerMove(e); return; }
                    const p = cellAt(e);
                    if (p[0] >= 0 && p[1] >= 0 && p[0] < H && p[1] < W && (!hover || hover[0] !== p[0] || hover[1] !== p[1])) setHover(p);
                    if (selDrag.current) {
                      const a = selDrag.current, q: [number, number] = [Math.max(0, Math.min(H - 1, p[0])), Math.max(0, Math.min(W - 1, p[1]))];
                      setSelA([Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[0], q[0]), Math.max(a[1], q[1])]);
                    }
                    if (down.current && tool === "pen") act(e, false);
                  }}
                  onPointerUp={(e) => { if (ruling) rulerUp(e); else moUp(); }} onPointerCancel={() => { moDrag.current = null; segDrag.current = null; setGhost(null); setBand(null); down.current = false; endStroke(); }}
                  onPointerLeave={() => setHover(null)}>
                  <canvas ref={cv} className="cvx" aria-label={t("Lưới mũi dệt")} />
                  <canvas ref={ov} className="cvx" style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }} />
                  {ruling && <RulerLayer marks={marks} box={figure} z={z} rowH={rowH} w={W * z} h={H * rowH} />}
                </div>
                <canvas className="funcc" ref={fc} width={70} />
              </div>
            </div>
            <div className="simpane" hidden={view !== "split"}>
              <div style={{ fontSize: 13, marginBottom: 6 }}>{t("Vải mô phỏng")} <InfoTip text={t("Mô phỏng vải giản lược: mặt phải hình chữ V, mặt trái gạch ngang, bắt sợi chấm sáng. Không phải mô phỏng máy chạy.")} /></div>
              <canvas ref={simRef} />
            </div>
            <div className="cad-foot">
              {g.list.length > 0 && <button type="button" className="pill warn" title={t("Xem chỗ sợi dài trên lưới")} aria-pressed={view === "float"} onClick={() => seeAs(view === "float" ? "wool" : "float")}>{t("{n} chỗ sợi dài mặt sau", { n: g.list.length })}</button>}
              {!g.list.length && view === "float" && <span className={"pill " + (set.back === "bag" ? "info" : "ok")}>{set.back === "bag" ? t("Mặt sau bag đặc: chưa kiểm sợi dài") : t("Mặt sau không có sợi nào dài quá {n} mũi", { n: set.fl })}</span>}
              <div className="cad-say" role="status">
                {mode === "expert" && <><span>{hover ? t("Kim {c} · Hàng {r}", { c: hover[1] + 1, r: H - hover[0] }) : t("Kim – · Hàng –")}</span><span>{t("Tối đa {n} màu/hàng", { n: g.maxc })}{g.maxc > G.maxColors ? " " + t("(vượt)") : ""}</span></>}
                {(status || mode === "expert") && <span>{status || t(TN[tool])}</span>}
                {(seg || figure) && <span className="sr">{marks.filter((m) => !m.soft).map((m) => m.text).join(", ")}</span>}
              </div>
              <div className="zoombar" role="group" aria-label={t("Thu phóng lưới")}>
                <button title={t("Thu nhỏ lưới (Ctrl −)")} aria-label={t("Thu nhỏ")} disabled={z <= ZMIN} onClick={() => { hold(); zoomTo(zstep(z, -1)); }}><Icon n="minus" /></button>
                <button className="zpct" title={t("Về 100%")} aria-label={t("Mức phóng {n}%, bấm để về 100%", { n: zpct(z) })} onClick={() => { hold(); zoomTo(Z100); }}>{zpct(z)}%</button>
                <button title={t("Phóng to lưới (Ctrl +)")} aria-label={t("Phóng to")} disabled={z >= ZMAX} onClick={() => { hold(); zoomTo(zstep(z, 1)); }}><Icon n="plus" /></button>
                <button className="zfit" title={t("Vừa màn")} aria-label={t("Vừa màn")} onClick={() => { hold(); fit(); }}><Icon n="frame" /></button>
              </div>
            </div>
            </div>
            <div className="cad-dock">
              {P.shape && P.shape.parts.length > 1 && <PieceRail doc={doc} shape={P.shape} g={g} G={G} busy={swap} onPick={(id) => void pickPart(id)} />}
              <YarnDock pal={P.pal.slice(0, g.k)} names={yarnLabels(P.pal)} g={g} numbered={mode === "expert"} hit={hit} on={canPaint || has("pick") ? paint : null} aim={tool === "pick" && !layerS && hover ? g.m[hover[0]]?.[hover[1]] ?? null : null}
                onPick={canPaint ? (i) => { setPaint(i); if (view === "stitch") setView(mode === "expert" ? "grid" : "wool"); if (has("pen") && (tool === "hand" || tool === "pick")) chooseTool("pen"); } : undefined}>
                {canPaint && g.k < G.maxColors && (
                  <Pop face={<><i className="yadd"><Icon n="plus" /></i><span>{t("Thêm sợi")}</span></>} label={t("Thêm màu sợi")} cls="yarnb" box="yarnpick" up>{(close) => <>
                    <div className="yarngrid">{YARNS.filter((c) => !P.pal.slice(0, g.k).includes(c)).map((c) => <button key={c} type="button" title={t(yarnName(c))} aria-label={t(yarnName(c))} onClick={() => { addColor(c); setPaint(g.k); close(); }}><YarnBall color={c} size={38} /></button>)}</div>
                    <label className="yarnown">{t("Màu khác")}<input type="color" value={newYarn} onChange={(e) => setNewYarn(e.target.value)} /><button type="button" className="btn sm" onClick={() => { addColor(newYarn); setPaint(g.k); close(); }}>{t("Thêm")}</button></label>
                  </>}</Pop>
                )}
              </YarnDock>
            </div>
            {(editStitch || view === "stitch") && <div className="cad-pal">
              {editStitch ? <CodePalette pen={pen} onPen={(k) => { setPen(k); if (view !== "stitch") setView("stitch"); }} group={codeGroup} onGroup={setCodeGroup} used={usedCodes} /> : <StitchLegend codes={usedCodes} />}
            </div>}
          </div>
          <aside className="cad-right" ref={side} aria-label={t("Bảng thuộc tính")}>
            <button type="button" className="tool rclose" title={t("Đóng bảng")} aria-label={t("Đóng bảng")} onClick={() => { hold(); setRclosed(true); }}><Icon n="close" /></button>
            {ruling ? <h2 className="rhead">{t("Thước")} <InfoTip text={t("Mở thước là thấy rộng, cao của mảnh. Bấm một hoa văn để đo nó và khoảng cách tới các mép, kéo để đo hai điểm bất kỳ. Số ảo tính từ mật độ của mẫu, nên chỉ đúng khi mật độ đúng với vải thật.")} /></h2> : tabsOf(sstep, mode).length > 1 ? <div className="rtabs" role="tablist">
              {([["cfg", "Phiếu dệt"], ["cmd", "Lệnh"]] as [Tab, string][]).filter(([tb]) => tabsOf(sstep, mode).includes(tb)).map(([tb, l]) => (
                <button key={tb} role="tab" aria-selected={tab === tb} onClick={() => setTab(tb)}>{t(l)}</button>
              ))}
            </div> : tab === "motif" && moCur ? <button type="button" className="rback" onClick={() => { setMoSel(null); setRclosed(false); }}><Icon n="back" />{t("Xong, về kệ hoa văn")}</button>
              : sstep !== 4 && <h2 className="rhead">{t(SSTEPS[sstep - 1].sub)}</h2>}
            {ruling && <RulerPanel key={P.gauge + knit} P={P} pic={pic} spans={spans} knit={knit} own={own} state={realState} setState={setRealState} rows={reals} setRows={setReals} real={real} byReal={byReal} setByReal={setByReal}
              regrid={shapeNow ? (m) => refitPiece(shapeNow, false, m) : null} />}
            {pane === "motif" && (
              <MotifPanel P={P} G={G} k={g.k} online={app.online} sel={ghost ?? moCur} onSelect={(id) => { setMoSel(id); if (id) toMove(); else dropEdit(); }} change={putMotif} preview={setGhost} remove={() => moCur && putMotif(null, moCur.id)}
                duplicate={dupMotif} center={() => moCur && putMotif(withAnchor(moCur, moCur.r, Math.floor((W - moCur.w) / 2)))} add={addMotif} art={art} stamps={<div className="stamps">
                  {Object.entries(STAMPS).map(([id, s]) => { const lack = s[1] === "e" && g.k < 2; return (
                    <button key={id} type="button" className="stamp" draggable={!lack} disabled={lack} aria-pressed={tool === "stamp" && stamp === id} title={lack ? t("Cần từ 2 cuộn len. Bấm Thêm sợi ở hàng cuộn len.") : t("Kéo thả lên lưới, hoặc bấm rồi bấm vào lưới")}
                      onDragStart={(e) => { e.dataTransfer.setData("text/plain", id); setDrag(true); }} onDragEnd={() => setDrag(false)}
                      onClick={() => { setTool("stamp"); setStamp(id); seeCloth(); setStatus(t("Bấm vào vải để đặt {name}", { name: t(s[0]) })); }}><StampSwatch id={id} pal={P.pal} /><span>{t(s[0])}</span></button>
                  ); })}
                </div>}
                detect={detectAll} cleanHem={cleanHem} setList={setMotifs} />
            )}
            {pane === "quick" && (
              <div className="rpane" role="tabpanel">
                <section className="pgroup" aria-labelledby="pg-color">
                  <h3 id="pg-color">{t("Màu và độ sạch")}</h3>
                  <div className="pfield">
                    <div className="pfield-head"><b id="sColorsL">{t("Số màu sợi")}</b><InfoTip text={t("Gộp màu về màu gần nhất. Tối đa {n} màu (giới hạn số màu mỗi hàng).", { n: G.maxColors })} /></div>
                    {mostColors > 2 ? <div className="ycount" role="group" aria-labelledby="sColorsL">{Array.from({ length: mostColors - 1 }, (_, i) => i + 2).map((n) => (
                      <button key={n} type="button" aria-pressed={set.colors === n} onClick={() => setSet("colors", n)}><i aria-hidden="true">{P.pal.slice(0, n).map((c, i) => <b key={i} style={{ background: c }} />)}</i>{t("{n} màu", { n })}</button>
                    ))}</div> : <p className="phelp">{t("Mẫu này dùng {n} màu sợi. Muốn thêm thì bấm Thêm sợi ở hàng cuộn len.", { n: g.k })}</p>}
                  </div>
                  <ParamField id="sClean" label={t("Xóa chấm lẻ")} value={set.clean} min={0} max={8} unit={t("mũi")}
                    help={t("Xóa cụm lẻ nhỏ hơn N mũi.")} onChange={(v) => setSet("clean", v)} />
                </section>
                <details className="more" open={mode === "expert" || undefined}><summary>{t("Tùy chỉnh thêm")}</summary>
                <section className="pgroup" aria-labelledby="pg-back">
                  <h3 id="pg-back">{t("Mặt sau và sợi nổi")}</h3>
                  <div className="pfield">
                    <div className="pfield-head"><label htmlFor="sBack">{t("Kiểu mặt sau")}</label><GuideHint id="mat-sau" /></div>
                    <select id="sBack" className="pselect" value={set.back ?? "float"} onChange={(e) => setSet("back", e.target.value as BackStyle)}>{BACK_STYLES.map(([k, l]) => <option key={k} value={k}>{t(l)}</option>)}</select>
                    {(set.back ?? "float") !== "float" && <p className="phelp">{set.back === "bag" ? t("Mặt sau bag đặc chưa vẽ trong file .DAT: lưới không kiểm sợi dài, máy chủ vẫn đếm theo file lúc xuất.") : t("Chưa rõ thì giữ Sợi nổi. Ngưỡng sợi dài của mắt chim và thang còn chờ thợ xác nhận.")}</p>}
                  </div>
                  <ParamField id="sFloat" label={t("Sợi dài mặt sau tối đa")} value={set.fl} min={3} max={Math.max(now.flRange[1], set.fl)} def={now.fl} unit={t("mũi")} extra={<GuideHint id="float" />}
                    help={t("Sợi trôi mặt sau dài hơn N mũi thì báo. Mặc định {gauge}: {fl} (khoảng {a}–{b}, số tạm).", { gauge: P.gauge, fl: now.fl, a: now.flRange[0], b: now.flRange[1] })} onChange={(v) => setSet("fl", v)} />
                </section>
                <section className="pgroup" aria-labelledby="pg-cell">
                  <h3 id="pg-cell">{t("Tỷ lệ ô lưới")}</h3>
                  <ParamField id="sRatio" label={t("Tỷ lệ ô ngang/dọc")} value={set.ratio} min={50} max={130} scale={100} def={defaultRatio(G)}
                    help={t("Theo mật độ kim/hàng; chỉnh khi ảnh bị dẹt/phình sau khi dệt thử.")} onChange={(v) => setSet("ratio", v)} />
                </section>
                <button className="btn" style={{ width: "100%" }} onClick={() => { setOpenKey(undefined); setRegAt(0); goStep(4, true); app.toast(t("Phần mềm đã kiểm lại {n} hàng", { n: H })); }}>{t("Kiểm mũi lại")}</button>
                </details>
              </div>
            )}
            {pane === "cfg" && <PieceSheet P={P} g={g} G={G} ground={ground} older={older} measure={() => chooseTool("ruler")} refit={refitPiece} renew={(req) => refitPiece(req, true)} toSize={toSize} />}
            {pane === "ai" && (
              <CheckReview pic={pic} tone={verdict[0]} title={verdict[1]} sub={verdict[2]} items={review.filter((x) => edited || x.it.t !== t("Sửa tay"))}
                open={opened?.key ?? null} setOpen={(k) => { setOpenKey(k); setRegAt(0); }} regions={regions} at={regNow} goTo={goRegion} rowNo={(r) => rowNo(P, r)}
                actions={(it) => <>
                  {fixesOf(it).map(([fix, label], i) => <button key={fix} type="button" className={"btn sm" + (i ? "" : " primary")} onClick={() => runFix(fix)}>{fix === "tuck" ? <>{t(AUTO_TUCK_LABEL)}</> : label}</button>)}
                  {it.kind && <button type="button" className="btn sm" onClick={() => explain(it)}><Icon n="spark" />{t("AI giải thích")}</button>}
                  {(it.kind === "float" || it.kind === "bed_width") && <button type="button" className="btn sm quiet" onClick={() => openGuide(it.kind === "float" ? "float" : "may")}>{t("Đọc hướng dẫn")}</button>}
                </>}
                more={(it) => advice?.key === it.t + JSON.stringify(it.params ?? {}) && (
                  <div className="advice">
                    {!advice.a && !advice.err && <span className="muted"><span className="spin" /> {t("AI đang soạn lời giải thích…")}</span>}
                    {advice.err && <span style={{ color: "var(--err)" }}>{advice.err}</span>}
                    {advice.a && <>
                      <b>{t("Vì sao:")}</b> {advice.a.why}
                      <ul>{advice.a.fix.map((f) => <li key={f}>{f}</li>)}</ul>
                      {advice.a.machine_note && <p style={{ margin: "6px 0 0" }}><b>{t("Ghi chú máy:")}</b> {advice.a.machine_note}</p>}
                      <small>{t("Giải thích bởi {name}.", { name: advice.a.provider_label })}{advice.a.fallback_reason ? " " + advice.a.fallback_reason : ""} {t("AI chỉ giải thích, không tự sửa lưới.")}</small>
                    </>}
                  </div>
                )}
                table={mode === "expert" && locRows.length > 0 && (
                  <details className="rvmore"><summary>{t("Bảng từng vị trí ({n})", { n: locRows.length })}</summary>
                    <div className="tw" style={{ maxHeight: 240, overflow: "auto" }}><table className="loc"><thead><tr><th>{t("Hàng")}</th><th>{t("Kim")}</th><th>{t("Nội dung")}</th></tr></thead><tbody>
                      {locRows.slice(0, 60).map((r, i) => (
                        <tr key={i} tabIndex={0} data-r={r[1]} data-c={r[2]} onClick={onLoc} onKeyDown={(e) => { if (e.key === "Enter") onLoc(e); }}>
                          <td className="mono">{rowNo(P, r[1])}</td><td className="mono">{r[2] + 1}</td><td>{r[3]}</td>
                        </tr>
                      ))}
                    </tbody></table></div>
                    {locRows.length > 60 && <p className="muted" style={{ margin: "6px 0 0", fontSize: 12 }}>{t("Bảng ghi 60 vị trí đầu.")}</p>}
                  </details>
                )} />
            )}
            {pane === "cmd" && mode === "expert" && (
              <CommandsPanel P={P} g={g} G={G} lock={lock} setLock={setLock} sel={selA} setSel={setSelA} baseArea={baseArea} setBaseArea={setBaseArea} run={runCommands} plan={planFn} />
            )}
            {probe && <div className="probe" aria-label={t("Soi mũi")}>
              {probe.col === undefined ? <p>{probe.name}</p> : <><i style={{ background: P.pal[probe.col] }} /><div><b>{probe.name}</b><small>{probe.at}</small></div></>}
            </div>}
          </aside>
        </div>
        <Coach />
      </div>
    </section>
  );
}
