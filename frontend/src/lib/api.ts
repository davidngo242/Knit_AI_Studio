import type { BodyTable } from "./garment/body";
import type { Known } from "./garment/people";
import type { StitchInfo } from "./knit/datStitch";
import { FALLBACK_GAUGES } from "./knit/constants";
import type { Seam } from "./knit/seam";
import type { BackStyle, GaugeId, GaugeInfo, Motif, PieceId } from "./knit/types";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

type RangedValue = { value: number; range: [number, number]; pending_workshop: boolean; source: string };
type FloatLimitPreset = { value: number; range: [number, number]; pending_workshop?: boolean; source?: string };

export type MachinePreset = {
  id: string;
  label: string;
  gauge: number;
  needles_per_inch: number;
  needle_pitch_mm: number;
  products: string[];
  density_per_10cm: { wales: number; courses: number; pending_workshop: boolean };
  yarn_count_nm?: { ranges: { from: number; to: number; by: string }[] } | null;
  bed_needles?: RangedValue | null;
  usable_needles?: { first: number; last: number; pending_workshop: boolean; source: string } | null;
  max_needles?: number | null;
  machines?: {
    model: string; width_inch: number; width_cm: number;
    yarn_carrier_rails: number | null; max_yarn_carriers: number | null; max_racking_inch: number | null;
    pending_workshop: boolean; source: string;
  }[];
  max_colors_per_row: RangedValue;
  float_max_stitches: RangedValue;
  float_limits?: Record<string, FloatLimitPreset> | null;
  min_cluster_stitches: RangedValue;
  pending: boolean;
  aspect_ratio: number;
};

/** Lỗi gọi máy chủ. `message` là câu tiếng Việt đã điền biến; `key` + `vars` để giao diện dịch bằng t(key, vars). */
export class ApiError extends Error {
  readonly key: string;
  constructor(message: string, readonly status: number, readonly vars?: Record<string, string | number>) {
    let s = message;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
    super(s);
    this.key = message;
  }
}

/** Câu lỗi theo ngôn ngữ đang chọn; câu từ máy chủ (detail) chưa có bản dịch thì giữ nguyên. */
export function errorText(e: unknown, t: (vi: string, vars?: Record<string, string | number>) => string, fallback: string): string {
  if (e instanceof ApiError) return t(e.key, e.vars);
  return e instanceof Error ? t(e.message) : fallback;
}

export async function req<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: typeof init?.body === "string" ? { "Content-Type": "application/json", ...init?.headers } : init?.headers,
    });
  } catch {
    throw new ApiError("Chưa kết nối được máy chủ KnitAI. Kiểm tra cửa sổ chạy backend.", 0);
  }
  if (!res.ok) {
    let msg: string | null = null;
    try {
      const body = await res.json();
      if (typeof body.detail === "string") msg = body.detail;
      else if (Array.isArray(body.detail) && body.detail[0]?.msg) msg = body.detail[0].msg;
    } catch { /* giữ thông báo mặc định */ }
    throw msg !== null ? new ApiError(msg, res.status) : new ApiError("Máy chủ báo lỗi {status}", res.status, { status: res.status });
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const health = () => req<{ status: string }>("/api/health");
export const fetchMachines = () => req<MachinePreset[]>("/api/machines");

export function toGauge(m: MachinePreset): GaugeInfo {
  const id = m.id as GaugeId;
  const fb = FALLBACK_GAUGES[id] ?? FALLBACK_GAUGES["7G"];
  const floatLimits: GaugeInfo["floatLimits"] = m.float_limits && Object.keys(m.float_limits).length
    ? Object.fromEntries(
        Object.entries(m.float_limits).map(([k, v]) => [k, { value: v.value, range: [v.range[0], v.range[1]] as [number, number] }]),
      )
    : fb.floatLimits;
  return {
    id,
    label: id === "7G" ? "7G · len dày" : id === "12G" ? "12G · hàng mỏng, bo cổ" : m.label,
    npc: m.density_per_10cm.wales / 10,
    rpc: m.density_per_10cm.courses / 10,
    npi: m.needles_per_inch,
    pitch: m.needle_pitch_mm,
    fl: m.float_max_stitches.value,
    flRange: m.float_max_stitches.range,
    floatLimits,
    maxN: m.max_needles ?? m.bed_needles?.value ?? fb.maxN,
    maxColors: m.max_colors_per_row.range[1],
    colorsDefault: m.max_colors_per_row.value,
    minCluster: m.min_cluster_stitches.value,
    pending: m.pending,
    products: m.products,
    yarnNm: m.yarn_count_nm?.ranges.map((r): [number, number, string] => [r.from, r.to, r.by]),
  };
}

/* ---------------- Ảnh → lưới (engine máy chủ, K2-K3) ---------------- */
/** `mask`: chuỗi 0/1 từ hàng trên cùng. Tắt khử nhiễu và ép màu mỗi hàng: 3 phương án tự làm hai việc này theo mức riêng. */
export function gridFromImage(image: Blob, o: { gauge: GaugeId; needles: number; rows: number; mask: string; colors: number }, signal?: AbortSignal) {
  const fd = new FormData();
  fd.append("file", image, "nguon.png");
  fd.append("preset_id", o.gauge);
  fd.append("needles", String(o.needles));
  fd.append("rows", String(o.rows));
  fd.append("mask", o.mask);
  fd.append("n_colors", String(o.colors));
  for (const k of ["enforce_row_limit", "denoise", "smooth"]) fd.append(k, "false");
  return req<{ needles: number; rows: number; palette: string[]; grid: number[][] }>("/api/grid/from-image", { method: "POST", body: fd, signal });
}

/* ---------------- AI ---------------- */
export interface Understood { field: string; label: string; source: string }
/** Một khối trong kho họa tiết hợp với câu mô tả (backend app/ai/intent.py BlockMatch). */
export interface BlockMatch {
  id: string; name: string; score: number; via: "phrase" | "bm25" | "semantic" | "llm"; matched: string;
  motif: Motif | null; label: string; label_text: string; width: number; height: number; thumb: string | null;
  float_ok: boolean | null; max_float: number | null; float_limit: number | null;
}
export interface DesignIntent {
  motif: Motif; motif_found: boolean; palette_id: string | null; colors: string[]; color_names: string[];
  text: string | null; piece: PieceId | null; gauge: GaugeId | null; width_cm: number | null; height_cm: number | null;
  n_colors: number | null; understood: Understood[]; unknown: string[]; confidence: "cao" | "trung bình" | "thấp";
  provider: string; provider_label: string; fallback_reason: string | null;
  /** Kho họa tiết: khối được chọn, các khối gợi ý, họa tiết kho chưa có, nhãn tin cậy (có thể thiếu ở bộ luật trình duyệt). */
  block_id?: string | null; blocks?: BlockMatch[]; missing?: string[]; trust_label?: string | null;
  /** Câu Bộ não cần hỏi lại, và cảnh báo dệt theo bộ kiểm lỗi chung (presets/check_rules.json). */
  asks?: string[]; warnings?: { rule: string; level: "error" | "warning" | "info"; text: string }[];
}
export interface Advice { title: string; why: string; fix: string[]; machine_note: string | null; provider: string; provider_label: string; fallback_reason: string | null }
export type IssueKind = "float" | "adjacent_tuck" | "row_colors" | "rib" | "bed_width" | "small_cluster" | "bmp_untested";

export const aiParse = (text: string, base_motif?: Motif | null) =>
  req<DesignIntent>("/api/ai/parse", { method: "POST", body: JSON.stringify({ text, base_motif: base_motif ?? null }) });
export const aiExplain = (body: { kind: IssueKind; gauge: GaugeId; count?: number; value?: number; limit?: number; row?: number; needle?: number }) =>
  req<Advice>("/api/ai/explain", { method: "POST", body: JSON.stringify(body) });

export interface AiField { key: string; label: string; secret: boolean; value?: string; has_value?: boolean; hint?: string; from_env?: boolean }
export interface AiModule { id: string; label: string; kind: string; cost: string; privacy: string; configured: boolean; fields: AiField[]; used_for: string[] }
export interface AiProviders { modules: AiModule[]; tasks: Record<string, string>; task_labels: Record<string, string> }
export interface AiStatus { paid: boolean; tasks: Record<string, { provider: string; label: string; ready: boolean }> }

export const aiStatus = () => req<AiStatus>("/api/ai/status");
export const aiProviders = () => req<AiProviders>("/api/ai/providers");
export const aiSaveProvider = (id: string, values: Record<string, string | null>) =>
  req<AiProviders>(`/api/ai/providers/${id}`, { method: "PUT", body: JSON.stringify({ values }) });
export const aiDisconnect = (id: string) => req<AiProviders>(`/api/ai/providers/${id}`, { method: "DELETE" });
export const aiTest = (id: string) => req<{ ok: boolean; ms?: number; sample?: string; error?: string }>(`/api/ai/providers/${id}/test`, { method: "POST" });

/* ---------------- Kho họa tiết (motif_blocks) ---------------- */
export interface MotifFloat { limit: number; max_float: number; runs_over: number; ok: boolean }
export interface MotifBlock {
  id: string; name: string; aliases: string[]; motif: Motif | null; width: number; height: number;
  label: string; label_text: string; status: "named" | "unnamed"; source: { kind: string; [k: string]: unknown };
  float: Record<string, MotifFloat>; tags: string[]; colors: string[]; count?: number | null; thumb: string | null;
  cells?: number[][] | null;
}
export const listMotifs = (status?: "named" | "unnamed") =>
  req<{ items: MotifBlock[]; labels: Record<string, string>; unnamed: number }>("/api/motifs" + (status ? `?status=${status}` : ""));
export const getMotif = (id: string) => req<MotifBlock>(`/api/motifs/${encodeURIComponent(id)}`);
export const patchMotif = (id: string, body: { name?: string; aliases?: string[] }) =>
  req<MotifBlock>(`/api/motifs/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(body) });
export const deleteMotif = (id: string) => req<{ ok: boolean }>(`/api/motifs/${encodeURIComponent(id)}`, { method: "DELETE" });
export interface MotifImageOpts { needles: number; n_colors: number; gauge: GaugeId }
function motifImageForm(image: Blob, o: MotifImageOpts) {
  const fd = new FormData();
  fd.append("file", image, "hoa-tiet.png");
  fd.append("needles", String(o.needles));
  fd.append("n_colors", String(o.n_colors));
  fd.append("gauge", o.gauge);
  return fd;
}
export interface MotifPreview {
  width: number; height: number; cells: number[][]; colors: string[]; float: Record<string, MotifFloat>;
  /** Một khối, vẽ theo tỉ lệ mũi của cỡ kim. */
  thumb: string;
}
/** Lưới mà motifFromImage sẽ lưu với cùng ảnh và thông số; không ghi vào kho. */
export const previewMotifImage = (image: Blob, o: MotifImageOpts, signal?: AbortSignal) =>
  req<MotifPreview>("/api/motifs/from-image/preview", { method: "POST", body: motifImageForm(image, o), signal });
export function motifFromImage(image: Blob, o: MotifImageOpts & { name: string; aliases?: string }) {
  const fd = motifImageForm(image, o);
  fd.append("name", o.name);
  fd.append("aliases", o.aliases ?? "");
  return req<MotifBlock>("/api/motifs/from-image", { method: "POST", body: fd });
}
export interface DrawCheck { key: string; ok: boolean; text: string; detail: string }
export interface DrawResult {
  subject: string; core: string; gauge: GaugeId; via: "kho" | "model" | "dung_san" | "bieu_tuong" | null; provider: string | null;
  label: string | null; label_text?: string; message: string; notes?: string[]; aliases?: string[]; ok?: boolean; refused?: boolean;
  block_id?: string;
  block: (Partial<MotifBlock> & { cells: number[][]; colors: string[]; width: number; height: number; thumb: string | null;
    fixes?: string[]; checks?: { ok: boolean; items: DrawCheck[] } }) | null;
}
/** Bộ não tự vẽ chủ thể kho chưa có (chưa lưu; nhãn phỏng đoán, khóa xuất .DAT). */
export const drawMotif = (body: { text: string; gauge: GaugeId; colors?: string[]; prefer_model?: boolean; use_model?: boolean; large?: boolean }) =>
  req<DrawResult>("/api/motifs/draw", { method: "POST", body: JSON.stringify(body) });
/** Chữ thành lưới mũi vừa mảnh (nét to nhất còn chừa lề). `dropped`: ký tự font chưa có, đã bỏ. */
export const textCells = (body: { text: string; gauge: GaugeId; max_needles: number; max_rows: number }) =>
  req<{ text: string; cells: number[][]; width: number; height: number; lines: string[]; dropped: string }>("/api/motifs/text", { method: "POST", body: JSON.stringify(body) });
/** Thợ duyệt bản vẽ: máy chủ kiểm lại rồi đưa vào kho (nhãn chưa dệt thử). */
export const saveDrawnMotif = (body: { name: string; aliases: string[]; cells: number[][]; colors: string[]; gauge: GaugeId; via: string }) =>
  req<MotifBlock>("/api/motifs/draw/save", { method: "POST", body: JSON.stringify(body) });
export function motifImportDat(file: File, gauge: GaugeId, verified: boolean) {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("gauge", gauge);
  fd.append("verified", String(verified));
  return req<{ blocks: number; ids: string[]; status: string }>("/api/motifs/import-dat", { method: "POST", body: fd });
}

/* ---------------- Image AI (khe cắm thứ hai) ---------------- */
export interface ImageModule extends AiModule { paid: boolean; cloud: boolean; active: boolean }
export interface ImageAi {
  active: string; active_label: string; active_cloud: boolean; active_paid: boolean;
  daily_limit: number; used_today: number; modules: ImageModule[];
}
export interface ImageGenResult {
  image: string; source: { id: string; label: string; cloud: boolean; paid: boolean };
  engine: { needles: number; rows: number; palette: string[] }; used_today: number;
}
export const imageAi = () => req<ImageAi>("/api/ai/image");
export const imageSaveProvider = (id: string, values: Record<string, string | null>) =>
  req<ImageAi>(`/api/ai/image/providers/${id}`, { method: "PUT", body: JSON.stringify({ values }) });
export const imageDisconnect = (id: string) => req<ImageAi>(`/api/ai/image/providers/${id}`, { method: "DELETE" });
export const imageTest = (id: string) => req<{ ok: boolean; ms?: number; error?: string }>("/api/ai/image/test", { method: "POST", body: JSON.stringify({ provider: id }) });
export const imageSetActive = (id: string) => req<ImageAi>("/api/ai/image/active", { method: "PUT", body: JSON.stringify({ id }) });
export const imageSetLimit = (daily_limit: number) => req<ImageAi>("/api/ai/image/limit", { method: "PUT", body: JSON.stringify({ daily_limit }) });
export const imageGenerate = (body: { prompt: string; palette: string[]; preset_id: string; needles: number; n_colors: number; confirm_cloud: boolean }) =>
  req<ImageGenResult>("/api/ai/image/generate", { method: "POST", body: JSON.stringify(body) });
/* ---------------- Tách vùng trang phục (AI chạy trên máy) ---------------- */
export interface SegStatus { ready: boolean; runtime: boolean; model_present: boolean; reason: string; model: string; size_mb: number; license_note: string }
export interface SegRegion { id: string; label: string; area_pct: number; bbox: [number, number, number, number]; polygons: [number, number][][]; patch: string }
export interface SegResult { width: number; height: number; regions: SegRegion[]; model: string; note: string }
export const segStatus = () => req<SegStatus>("/api/ai/segment/status");
export const segDownload = () => req<SegStatus>("/api/ai/segment/download", { method: "POST" });
export const segmentImage = (file: Blob, name: string) => {
  const fd = new FormData();
  fd.append("file", file, name);
  return req<SegResult>("/api/ai/segment", { method: "POST", body: fd });
};
export const aiSetTasks = (tasks: Record<string, string>) => req<AiProviders>("/api/ai/tasks", { method: "PUT", body: JSON.stringify(tasks) });

/* ---------------- Thư viện ---------------- */
/** Nguồn mẫu trong thư viện: "app" = vẽ trong app, "dat" = .DAT có sẵn tải lên. */
/** app = vẽ kỹ thuật ở Studio, garment = vẽ 3D ở màn Áo 3D, dat = .DAT tải lên. */
export type ProjectKind = "app" | "garment" | "dat";
/** Nguồn lọc ở Thư viện: thêm "ok" = mẫu .DAT đã dệt đạt ở xưởng (nguồn mặc định, David 22/12). */
export type LibSource = ProjectKind | "all" | "ok";
export interface ProjectSummary {
  id: string; name: string; customer: string; gauge: GaugeId; piece: PieceId; wcm: number; hcm: number;
  needles: number; rows: number; status: "Nháp" | "Đã xuất"; tags: string[]; origin: string; thumb: string;
  created: number; updated: number; kind?: ProjectKind;
  /** Mẫu .DAT đánh dấu đã dệt đạt ở xưởng. */
  verified?: boolean;
}
export interface ProjectRecord extends ProjectSummary { data: unknown }
export type ProjectIn = Omit<ProjectSummary, "id" | "created" | "updated" | "kind" | "verified"> & { kind?: "app" | "garment"; data: unknown };

export const listProjects = (q = "", gauge?: string, sort: "new" | "name" = "new", kind: LibSource = "app") => {
  const p = new URLSearchParams({ sort });
  if (q) p.set("q", q);
  if (gauge && gauge !== "all") p.set("gauge", gauge);
  if (kind !== "app") p.set("kind", kind);
  return req<ProjectSummary[]>(`/api/projects?${p}`);
};
export const getProject = (id: string) => req<ProjectRecord>(`/api/projects/${encodeURIComponent(id)}`);
export const createProject = (p: ProjectIn) => req<ProjectRecord>("/api/projects", { method: "POST", body: JSON.stringify(p) });
export const updateProject = (id: string, p: Partial<ProjectIn>) =>
  req<ProjectRecord>(`/api/projects/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(p) });
export const deleteProject = (id: string) => req<void>(`/api/projects/${encodeURIComponent(id)}`, { method: "DELETE" });
export interface LockHolder { machine: string; user: string; at: number }
export const lockProject = (id: string, force = false) =>
  req<{ ok: boolean; holder?: LockHolder }>(`/api/projects/${encodeURIComponent(id)}/lock`, { method: "POST", body: JSON.stringify({ force }) });
export async function unlockProject(id: string, opts?: { keepalive?: boolean }): Promise<void> {
  try {
    const init: RequestInit = opts?.keepalive ? { method: "DELETE", keepalive: true } : { method: "DELETE" };
    await fetch(`${API_URL}/api/projects/${encodeURIComponent(id)}/lock`, init);
  } catch {
    /* lỗi mạng khi nhả khóa không chặn người dùng */
  }
}

/* ---------------- Lưu trữ ---------------- */
export interface StorageInfo { library_dir: string; index_path: string; app_dir: string; count: number; env_override: boolean }
export const getStorage = () => req<StorageInfo>("/api/settings/storage");
export const setStorage = (library_dir: string) => req<StorageInfo>("/api/settings/storage", { method: "PUT", body: JSON.stringify({ library_dir }) });
export const reindexStorage = () => req<StorageInfo>("/api/settings/storage/reindex", { method: "POST" });

export type SizeRow = "body" | "polo" | "cuff";
export type SizeTable = Record<SizeRow, Record<SizeId, number | null>>;
export const getSizeTable = () => req<SizeTable>("/api/settings/sizes");
export const setSizeTable = (table: SizeTable) => req<SizeTable>("/api/settings/sizes", { method: "PUT", body: JSON.stringify(table) });

export const getBodyTable = () => req<BodyTable>("/api/settings/bodies");
export const setBodyTable = (table: BodyTable) => req<BodyTable>("/api/settings/bodies", { method: "PUT", body: JSON.stringify(table) });

export const getPeople = () => req<Known[]>("/api/settings/people");
export const rememberPerson = (p: Known) => req<Known[]>("/api/settings/people", { method: "POST", body: JSON.stringify(p) });
export const adoptPeople = (people: Known[]) => req<Known[]>("/api/settings/people/adopt", { method: "POST", body: JSON.stringify(people) });
export const forgetPerson = (name: string) => req<Known[]>("/api/settings/people/forget", { method: "POST", body: JSON.stringify({ name }) });
/** Số đo thật của một mảnh đã dệt (backend/app/library/measured.py). wales, courses: kim, hàng trên 10 cm, máy chủ tính. */
export interface RealMeasure { id: string; at: number; name: string; gauge: GaugeId; knit: "plain" | "color" | "rib"; state: "washed" | "raw"; needles: number; rows: number; width_cm: number; height_cm: number; wales: number; courses: number }
export const getMeasured = () => req<RealMeasure[]>("/api/settings/measured");
export const addMeasured = (m: Omit<RealMeasure, "id" | "at" | "wales" | "courses">) => req<RealMeasure[]>("/api/settings/measured", { method: "POST", body: JSON.stringify(m) });
export const forgetMeasured = (id: string) => req<RealMeasure[]>("/api/settings/measured/forget", { method: "POST", body: JSON.stringify({ id }) });

/* ---------------- Xuất ---------------- */
export interface NeckCutIn { name: string; stitches: number }
export interface PackageIn {
  project_id: string | null; name: string; customer: string; yarn_type?: string; code?: string; piece: string; gauge: GaugeId; machine: string;
  /** Mật độ (trên 10 cm) đã dùng để tính lưới của mẫu; thiếu thì phiếu ghi số của hồ sơ máy hiện tại. */
  density?: { wales: number; courses: number; pending: boolean };
  wcm: number; hcm: number; grid: number[][]; palette: string[]; color_names: string[]; yarn_codes: string[];
  /** Lớp mũi, và lớp mũi trước khi thêm mũi bắt sợi: cùng khổ với grid, ghi vào file .DAT. */
  stitches: number[][]; base_stitches: number[][]; back: BackStyle;
  float_limit: number; float_count: number; warnings: string[]; origin: string; mockup_png: string | null;
  /** Hình bị đường cổ cắt; thiếu = không có. Máy chủ báo Vàng, phải ký. */
  neck_cut?: NeckCutIn[];
  /** Còn mục Vàng chưa ký thì máy chủ không xuất (409). */
  sign?: SignIn;
}
/** Người chấp nhận mục Vàng; `keys` = khóa của đúng các mục đã xem. */
export interface SignIn { name: string; reason: string; keys: string[] }
export interface CheckedPiece { piece: string; findings: DatCheckFinding[] }
/** Kiểm trên đúng bản vẽ sẽ xuất, không ghi gì. */
export const checkPackages = (pieces: PackageIn[]) =>
  req<{ pieces: CheckedPiece[] }>("/api/export/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pieces: pieces.map((p) => ({ ...p, mockup_png: null })) }) });
export async function exportPackage(body: PackageIn): Promise<{ blob: Blob; name: string }> {
  return fetchPackage("/api/export/package", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}
/** Cả áo: mỗi mảnh một thư mục, một .DAT riêng. */
export const exportGarment = (body: { project_id: string | null; name: string; code: string; size: string; gauge: GaugeId; pieces: (PackageIn & { count: number })[]; mockup_png: string | null }) =>
  fetchPackage("/api/export/garment", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
async function fetchPackage(path: string, init: RequestInit): Promise<{ blob: Blob; name: string }> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, init);
  } catch {
    throw new ApiError("Chưa kết nối được máy chủ KnitAI để tạo gói.", 0);
  }
  if (!res.ok) {
    let msg: string | null = null;
    try { const b = await res.json(); if (typeof b.detail === "string") msg = b.detail; } catch { /* bỏ qua */ }
    throw msg !== null ? new ApiError(msg, res.status) : new ApiError("Máy chủ báo lỗi {status}", res.status, { status: res.status });
  }
  return { blob: await res.blob(), name: res.headers.get("X-Package-Name") || "goi-knitai.zip" };
}

/* ---- Hồ sơ bài dệt program.json (spec A5 23/12; khuôn ở docs/ky-thuat/03 mục 2.9) ---- */
/** Một lớp lưới: hàng từ trên xuống, [số hàng giống nhau, "giá trị*số kim,…"]. */
export interface PackedLayer { w: number; h: number; rows: [number, string][] }
export interface ParamRange { col: string; /** Hàng dệt [đầu, cuối), đếm như lớp màu. */ rows: [number, number]; /** all, first, not_first, transfer hoặc mã sợi. */ on: string; value: number }
/** `form` layers: lớp màu + lớp mũi. drawing: mảnh của file .DAT có sẵn. Phần chưa biết phải giữ nguyên. */
export interface ProgramEntry {
  form: "layers" | "drawing" | (string & {}); color?: PackedLayer; stitch?: PackedLayer; under?: PackedLayer;
  /** Mã sợi của từng chỉ số màu. */
  yarns?: string[]; back?: BackStyle; float?: number | null; cm?: [number, number] | null; notes?: string[]; params?: ParamRange[];
  file?: string; piece?: number; sha256?: string; [key: string]: unknown;
}
export interface ProgramYarn { id: string; color: string; name: string; code: string; carriers: number[]; role: "ground" | "pattern" | "unused" | (string & {}); [key: string]: unknown }
export interface ProgramPiece { id: string; kind: string; name: string; count: number; sizes: Record<string, ProgramEntry>; [key: string]: unknown }
export interface Program { schema: number; rev: number; pins: Record<string, unknown>; yarns: ProgramYarn[]; pieces: ProgramPiece[]; design: Record<string, unknown> | null; edits: ProgramEdit[]; [key: string]: unknown }
export interface ProgramView {
  kind: string; saved: boolean; /** null: mẫu chưa có hồ sơ, trình duyệt tính rồi gửi lên khi bấm Lưu. */ program: Program | null;
  /** Mẫu đã bị lưu bằng đường cũ sau lần lưu hồ sơ. */
  pattern_changed: boolean;
  /** Dấu của pattern.json trên đĩa. */
  pattern_hash: string; external_ai: boolean;
}
export interface ProgramPieceIn {
  id: string; kind: string; name: string; count: number; /** "" = mẫu không chia size. */ size: string;
  grid: number[][]; stitches: number[][]; base_stitches: number[][]; palette: string[]; color_names: string[]; yarn_codes: string[]; yarn_ids?: (string | null)[];
  back: BackStyle; float_limit: number; cm: [number, number]; notes: string[]; params?: ParamRange[]; design_hash?: string; neck_cut?: NeckCutIn[];
}
export interface ProgramPinsIn { gauge: GaugeId; density: [number, number]; float_limit: number; min: number; pending: boolean; machine?: string }
/** Một chỗ sửa ở bản dệt: ai sửa, từ đề xuất nào, bám vào đâu. */
export interface ProgramEdit { id?: string; piece: string; size?: string | null; by?: string; proposal?: string | null; anchor?: Record<string, unknown> | null; step: Record<string, unknown> }
export interface ProgramBody {
  pins?: ProgramPinsIn; design?: Record<string, unknown>; pieces?: ProgramPieceIn[]; drop?: string[]; ground?: string;
  /** table: cò theo bảng sợi 5, 4, 3, 2 (mẫu mới phải gửi). old: thứ tự màu + 1. Thiếu: giữ cách đang dùng, hồ sơ mới thì old. */
  carriers?: "table" | "old"; edits?: ProgramEdit[]; dat_version?: number;
}
export interface ProgramIn extends ProgramBody {
  /** Số lần sửa của bản đang mở, 0 = chưa có hồ sơ. Khác bản trên máy chủ thì báo 409. */
  base_rev: number;
  /** Dấu pattern.json lúc mở; khác bản trên máy chủ thì báo 409. */
  pattern_hash?: string;
  /** Ghi luôn pattern.json trong cùng một lượt. */
  record?: Partial<ProjectIn>;
}
export interface ProgramPick { size?: string; pieces?: string[] }
export interface CheckedProgramPiece extends CheckedPiece { id: string; /** Chữ ký đã lưu còn hiệu lực, khỏi ký lại. */ signed: { name: string; reason: string } | null; /** Cò (R3) của từng chỉ số màu, 0 = chưa có cò. */ carriers: number[] }
export interface CheckedProgram { rev: number; size: string; pieces: CheckedProgramPiece[] }
const programUrl = (id: string) => `/api/projects/${encodeURIComponent(id)}/program`;
export const getProgram = (id: string) => req<ProgramView>(programUrl(id));
export const saveProgram = (id: string, body: ProgramIn) => req<ProgramView>(programUrl(id), { method: "PUT", body: JSON.stringify(body) });
export const checkProgram = (id: string, pick: ProgramPick = {}) => req<CheckedProgram>(`${programUrl(id)}/check`, { method: "POST", body: JSON.stringify(pick) });
/** Mẫu mới vào thư viện kèm hồ sơ, trong một lượt. */
export const createWithProgram = (record: ProjectIn, program: ProgramBody) => req<ProgramView & { id: string }>("/api/programs", { method: "POST", body: JSON.stringify({ record, program }) });
/** Kiểm bản đang mở như thể vừa lưu: máy chủ không ghi gì. */
export const tryProgram = async (body: { project_id: string | null; kind: "app" | "garment"; name: string; size?: string; program: ProgramBody }) =>
  req<CheckedProgram>("/api/programs/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: await bigBody(body) });
/** Bản vẽ cả áo dài cỡ 2 MB: ghép chữ xong thì nhường một nhịp rồi mới gửi, gửi bằng Blob để màn hình không khựng lúc chép. */
async function bigBody(body: unknown): Promise<Blob> {
  const text = JSON.stringify(body);
  await new Promise((r) => setTimeout(r));
  return new Blob([text]);
}
/** Một dòng nhật ký của mẫu (log.jsonl). `files`: tên file .DAT và mã băm. */
export type ProgramLogLine =
  | { event: "save"; at: number; rev: number; pieces: string[] }
  | { event: "export"; at: number; rev: number; size: string; files: Record<string, string> }
  | ({ event: "knit"; at: number; rev: number; size: string; file: string } & KnitResult);
export interface KnitResult { sha256: string; ok: boolean; date: string; machine: string; yarn: string; washed_cm: [number, number] | null; note: string }
export const getProgramLog = (id: string) => req<ProgramLogLine[]>(`${programUrl(id)}/log`);
export const addKnit = (id: string, body: KnitResult) => req<ProgramLogLine[]>(`${programUrl(id)}/log`, { method: "POST", body: JSON.stringify(body) });
/** Mọi mảnh trong một gói, mỗi mảnh một .DAT riêng. `signs` theo mã mảnh; thiếu thì máy chủ dùng chữ ký đã lưu. */
export const exportProgram = (id: string, body: ProgramPick & { machine?: string; code?: string; yarn_type?: string; mockup_png?: string | null; signs?: Record<string, SignIn> }) =>
  fetchPackage(`${programUrl(id)}/export`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

/* ---- Tính dáng & nhảy size (spec 2.22) ---- */
export interface ShapeMsg { level: "error" | "warn" | "info"; msg: string; params: Record<string, string | number>; text: string }
export interface ShapeStep { kind: string; amount: number; every: number; times: number; side: string; msg: string; text: string }
export interface ShapeSection { name: string; row_from: number; row_to: number; rows: number; needles_from: number; needles_to: number; steps: ShapeStep[] }
export interface ShapePiece {
  piece: string; label: string; cast_on: number; total_rows: number; widest: number; stitches_total: number; final_needles: number;
  sections: ShapeSection[]; messages: ShapeMsg[]; profile?: number[][][];
}
export interface ShapePlan { pieces: ShapePiece[]; messages: ShapeMsg[]; text: string }
export interface ShapeDefaults {
  measurements: Record<string, number>; rules: Record<string, number | boolean | string>; grade_step: Record<string, number>;
  sizes: string[]; base_size: string; density: { wales: number; courses: number; provisional: boolean }; max_needles: number | null;
}
export interface ShapeGrade {
  base_size: string; sizes: string[]; measurements: Record<string, Record<string, number>>; plans: Record<string, ShapePlan>;
  compare: { size: string; piece: string; label: string; cast_on: number; total_rows: number; d_cast_on: number; d_rows: number }[];
}
export interface ShapeBody {
  preset_id: string; density?: { wales: number; courses: number }; measurements: Record<string, number>; rules: Record<string, number | boolean | string>;
}
/** Một mảnh cần tính hình (backend app/api/shaping.py PieceIn). */
export interface ShapeReq {
  id: string; kind: "front" | "back" | "sleeve" | "band"; preset_id: GaugeId; neck?: "round" | "u" | "v"; half?: boolean;
  density?: { wales: number; courses: number }; measurements?: Record<string, number>; rules?: Record<string, number | boolean | string>;
  width_cm?: number; height_cm?: number; with_profile?: boolean;
  /** Chừa đường may; thiếu = không chừa. `folded`: bo gập đôi, cả hai cạnh dài nằm trong đường may. */
  seam?: Seam; folded?: boolean;
  /** Không bo: thân, tay dệt thêm bấy nhiêu cm ở mép dưới để gập vào trong. Chỉ có khi cao bo bằng 0. */
  turn_cm?: number;
  /** Nẹp dệt đứng: dài theo hàng dệt, ráp ở cạnh dọc. */
  upright?: boolean;
  /** Bo cổ đi theo hai thân [trước, sau]: máy chủ tính chiều dài theo vòng cổ thật, bỏ qua width_cm. Người dùng tự nhập dài thì bỏ mục này. */
  around?: ShapeReq[];
}
/** Hình sau khi may: bớt `dx` kim mỗi bên, `top` hàng trên cùng; span[hàng từ dưới lên] = [kim trái, kim phải]. */
export interface Finished { dx: number; top: number; w: number; h: number; span: [number, number][]; /** Số hàng đầu nằm trong đường ráp bo rời, hoặc phần gấu gập vào trong. */ bottom?: number }
export type ShapePieceOut = ShapePiece & { hem_rows: number; neck_line: number[][]; text: string; finished?: Finished; /** Dài bo cổ đã tính theo vòng cổ, chưa gồm phần chừa. */ width_cm?: number };
export interface ShapeSet { pieces: Record<string, ShapePieceOut | { error: string }>; checks: (ShapeMsg & { /** Số thứ tự size, với mục so hai thân. */ at?: string })[]; neck_opening_cm: number | null }
export const shapePieces = (items: ShapeReq[]) => req<ShapeSet>("/api/shaping/pieces", { method: "POST", body: JSON.stringify({ items }) });
export const shapeDefaults = (preset_id: string) => req<ShapeDefaults>(`/api/shaping/defaults?preset_id=${encodeURIComponent(preset_id)}`);
export const shapePlan = (b: ShapeBody) => req<ShapePlan>("/api/shaping/plan", { method: "POST", body: JSON.stringify(b) });
export const shapeGrade = (b: ShapeBody & { base_size: string; sizes: string[]; step: Record<string, number> }) =>
  req<ShapeGrade>("/api/shaping/grade", { method: "POST", body: JSON.stringify(b) });
export const shapeDensity = (b: { stitches: number; rows: number; width_cm: number; height_cm: number }) =>
  req<{ wales: number; courses: number }>("/api/shaping/density", { method: "POST", body: JSON.stringify(b) });

// --- P4: ghi chữ vào file .DAT có sẵn ---

export interface DatPiece {
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
  option_line: boolean;
  codes: Record<string, number>;
}
export interface DatInspectResult {
  status: string;
  width: number;
  height: number;
  compressed: boolean;
  pieces: DatPiece[];
}
export interface DatTextOptions {
  text: string;
  piece?: number | null;
  x?: number | null;
  y?: number | null;
  ink?: number | null;
  stroke_x?: number;
  stroke_y?: number;
  spacing?: number;
  rotate180?: boolean;
  panel?: boolean;
  allow_structure_change?: boolean;
  /** Cỡ kim để kiểm file vừa ghi (P5); bỏ trống thì máy chủ dùng 12G. */
  gauge?: GaugeId;
  /** Mẫu trong thư viện chứa file: mẫu đã dệt đạt thì mục Vàng có sẵn không phải ký lại. */
  project?: string;
}
export interface DatBox {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface DatTextReport {
  status: string;
  text: string;
  drawing: { width: number; height: number; compressed: boolean };
  piece: Omit<DatPiece, "codes">;
  text_box: DatBox & { y_from_bottom: number };
  region: DatBox;
  panel: boolean;
  background_codes: number[];
  ink_code: number;
  letter_cells: number;
  contrast: number;
  diff: {
    same_size: boolean;
    header_same: boolean;
    palette_same: boolean;
    wrapper_same: boolean;
    changed: number;
    bbox: [number, number, number, number] | null;
    by_region: Record<string, number>;
    outside: number;
    code_changes: Record<string, number>;
    only_inside_regions: boolean;
  };
  warnings: string[];
  /** Kiểm trước khi lên máy (P5) của đúng file trả về, so với mảnh gốc (UI-009). Máy chủ cũ không trả. */
  check?: DatCheckReport;
}
/** `CheckReport.to_dict()` của backend/engine/dat_check.py. `ok` = false khi có lỗi đỏ. */
export interface DatCheckFinding { level: "error" | "warning" | "info"; check: string; message: string; piece: number | null; /** Khóa để ký nhận, chỉ mục Vàng có. */ key?: string }
export interface DatCheckReport {
  status: string; file: string; source: string | null; ok: boolean; errors: number; warnings: number;
  /** Mục chưa kiểm và lý do: chưa kiểm không phải đã đạt. */
  not_run: Record<string, string>;
  width: number; height: number; findings: DatCheckFinding[];
}
export interface DatTextResult {
  filename: string;
  dat_base64: string; // chỉ chứa mảnh vừa ghi chữ
  pieces_left_out?: number;
  before_png: string;
  after_png: string;
  report: DatTextReport;
}

export function buildDatTextFormData(file: File | Blob, options: DatTextOptions, fileName = "collar.dat"): FormData {
  const fd = new FormData();
  fd.set("file", file, file instanceof File ? file.name : fileName);
  fd.set("text", options.text);
  if (options.piece != null) fd.set("piece", String(options.piece));
  if (options.x != null) fd.set("x", String(options.x));
  if (options.y != null) fd.set("y", String(options.y));
  if (options.ink != null) fd.set("ink", String(options.ink));
  if (options.stroke_x != null) fd.set("stroke_x", String(options.stroke_x));
  if (options.stroke_y != null) fd.set("stroke_y", String(options.stroke_y));
  if (options.spacing != null) fd.set("spacing", String(options.spacing));
  fd.set("rotate180", String(Boolean(options.rotate180)));
  fd.set("panel", String(Boolean(options.panel)));
  fd.set("allow_structure_change", String(Boolean(options.allow_structure_change)));
  if (options.gauge) fd.set("gauge", options.gauge);
  if (options.project) fd.set("project", options.project);
  return fd;
}

/** Kiểm trước khi lên máy một file .DAT (P5), không so với file gốc. */
export const datCheck = (file: File, gauge: GaugeId, project = "") => {
  const fd = new FormData();
  fd.set("file", file, file.name);
  fd.set("gauge", gauge);
  if (project) fd.set("project", project);
  return req<DatCheckReport>("/api/dat/check", { method: "POST", body: fd });
};

export const datInspect = (file: File | Blob, fileName = "collar.dat") => {
  const fd = new FormData();
  fd.set("file", file, file instanceof File ? file.name : fileName);
  return req<DatInspectResult>("/api/dat/inspect", { method: "POST", body: fd });
};

/** Gói .zip, mỗi mảnh của bản vẽ một file .DAT (máy không đọc file chứa nhiều mảnh).
 *  `gauge`: cỡ kim để máy chủ kiểm từng mảnh; thiếu thì máy chủ kiểm theo 12G. */
export const datSplit = (file: File | Blob, gauge?: GaugeId, fileName = "ban-ve.dat") => {
  const fd = new FormData();
  if (gauge) fd.set("gauge", gauge);
  fd.set("file", file, file instanceof File ? file.name : fileName);
  return fetchPackage("/api/dat/split", { method: "POST", body: fd });
};

export const datWriteText = (file: File | Blob, options: DatTextOptions, fileName?: string) =>
  req<DatTextResult>("/api/dat/text", { method: "POST", body: buildDatTextFormData(file, options, fileName) });

/* ---------------- Mẫu .DAT có sẵn trong thư viện ---------------- */
export interface DatVersion { file: string; label: string; created: number; width?: number; height?: number; pieces?: number; piece_list?: DatPiece[] }
export interface DatItemInfo {
  source: string; filename: string; width: number; height: number; compressed: boolean;
  pieces: DatPiece[]; versions: DatVersion[]; verified?: boolean;
}
/** Các mảnh của bản đang làm (0 = bản gốc). Bản đổi khổ hay ghi chữ chỉ còn một mảnh, khổ có thể khác gốc. */
export const datPieces = (d: DatItemInfo, version: number): DatPiece[] => (version > 0 && d.versions[version - 1]?.piece_list) || d.pieces;
export interface DatItemRecord extends ProjectSummary { kind: "dat"; data: { dat: DatItemInfo } }

export function isDatRecord(rec: ProjectRecord): rec is DatItemRecord {
  const d = rec.data as { dat?: unknown } | null;
  return rec.kind === "dat" && !!d && typeof d === "object" && !!d.dat;
}

export interface DatImportMeta { name?: string; gauge: GaugeId; customer?: string; tags?: string; verified?: boolean }
export function buildDatImportFormData(file: File | Blob, meta: DatImportMeta, fileName = "ban-ve.DAT"): FormData {
  const fd = new FormData();
  fd.set("file", file, file instanceof File ? file.name : fileName);
  fd.set("gauge", meta.gauge);
  if (meta.name?.trim()) fd.set("name", meta.name.trim());
  if (meta.customer?.trim()) fd.set("customer", meta.customer.trim());
  if (meta.tags?.trim()) fd.set("tags", meta.tags.trim());
  fd.set("verified", String(Boolean(meta.verified)));
  return fd;
}
/** Nạp .DAT có sẵn vào thư viện thành mẫu kind "dat"; file gốc giữ nguyên trong thư mục mẫu. */
export const importDatToLibrary = (file: File | Blob, meta: DatImportMeta) =>
  req<DatItemRecord>("/api/projects/import-dat", { method: "POST", body: buildDatImportFormData(file, meta) });

/** Lấy file .DAT của mẫu trong kho: version 0 = file gốc, 1, 2… = bản đã lưu. */
export async function libDatFile(id: string, version: number, fileName: string): Promise<File> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/projects/${encodeURIComponent(id)}/dat?version=${version}`);
  } catch {
    throw new ApiError("Chưa kết nối được máy chủ KnitAI. Kiểm tra cửa sổ chạy backend.", 0);
  }
  if (!res.ok) {
    let msg: string | null = null;
    try { const body = await res.json(); if (typeof body.detail === "string") msg = body.detail; } catch { /* giữ mặc định */ }
    throw msg !== null ? new ApiError(msg, res.status) : new ApiError("Máy chủ báo lỗi {status}", res.status, { status: res.status });
  }
  return new File([await res.blob()], fileName, { type: "application/octet-stream" });
}

/** Lưu bản .DAT đã sửa thành bản mới của mẫu (không ghi đè file gốc hay bản trước). */
export const addDatVersion = (id: string, bytes: Uint8Array<ArrayBuffer>, label: string, sign?: SignIn) => {
  const fd = new FormData();
  fd.set("file", new Blob([bytes], { type: "application/octet-stream" }), "ban-sua.DAT");
  fd.set("label", label.slice(0, 200));
  if (sign) fd.set("sign", JSON.stringify(sign));
  return req<DatItemRecord>(`/api/projects/${encodeURIComponent(id)}/dat/versions`, { method: "POST", body: fd });
};

/* ---------------- Đổi khổ theo chu kỳ, nhảy size (engine/dat_resize.py, thử nghiệm) ---------------- */
export type SizeId = "S" | "M" | "L" | "XL";
export interface RepeatInfo { piece: number; bed_width: number; knit_left: number; knit_right: number; knit_width: number; period: number | null; straight: boolean; reason: string }
export interface GradeRow { size: SizeId; base: boolean; width: number; delta: number; repeats: number; source: string; same_as_base: boolean; too_wide: boolean }
export interface RepeatOut { info: RepeatInfo; max_needles: number | null; status: string; sizes: GradeRow[] }
export interface ResizeOut { project: DatItemRecord; result: { old_width: number; new_width: number; delta: number; notes: string[]; moved: boolean; status: string } }
export interface GradeOut { project: DatItemRecord; made: { size: SizeId; width: number; moved: boolean; file: string }[]; skipped: { size: SizeId; reason: string }[]; status: string }

export const datRepeat = (id: string, version: number, piece: number, base: SizeId = "M", table: SizeRow | "" = "") =>
  req<RepeatOut>(`/api/projects/${encodeURIComponent(id)}/dat/repeat?version=${version}&piece=${piece}&base=${base}${table ? "&table=" + table : ""}`);
export const datResize = (id: string, body: { version: number; piece: number; width: number; anchor: "center" | "left" | "right" }) =>
  req<ResizeOut>(`/api/projects/${encodeURIComponent(id)}/dat/resize`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
export const datGrade = (id: string, body: { version: number; piece: number; base: SizeId; sizes: SizeId[]; table?: SizeRow }) =>
  req<GradeOut>(`/api/projects/${encodeURIComponent(id)}/dat/grade`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

/* ---------------- Cách dệt, sửa từng mũi (engine/dat_stitch.py, thử nghiệm) ---------------- */
export interface StitchEditOut {
  status: string; changed: number; code_changes: Record<string, number>; pieces_left_out: number; warnings: string[];
  check: DatCheckReport; project: DatItemRecord | null;
}
export const datStitches = (id: string, version: number, piece: number) =>
  req<StitchInfo>(`/api/projects/${encodeURIComponent(id)}/dat/stitches?version=${version}&piece=${piece}`);
/** `save` false: chỉ kiểm. Còn lỗi đỏ hoặc mục Vàng chưa ký thì máy chủ trả lỗi và không lưu. */
export const datEditStitches = (id: string, body: { version: number; piece: number; runs: [number, number, number, number][]; allow_structure_change: boolean; save: boolean; sign?: SignIn }) =>
  req<StitchEditOut>(`/api/projects/${encodeURIComponent(id)}/dat/stitches`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export function decodeBase64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

