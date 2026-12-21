// ==================== 基本身份 ====================

// 用戶基本身份（僅供顯示，媒合邏輯不依賴這個欄位）
export type Role = "sales" | "vendor" | "both";

// 舊欄位型別（保留在資料庫但新演算法不使用）
export type ContactLevel = "junior" | "middle" | "senior";
export type Familiarity = "light" | "medium" | "deep";

// ==================== 層級（四層） ====================
// 4=高階主管, 3=經理級, 2=課長級, 1=專員級, 0=不限
export const JOB_LEVELS = [
  { value: 4, label: "高階主管", desc: "董事長、總經理、總監等高階主管" },
  { value: 3, label: "經理級", desc: "經理、副理、廠長等中高層" },
  { value: 2, label: "課長級", desc: "課長、主任、組長等基層主管" },
  { value: 1, label: "專員級", desc: "專員、工程師、技術員等一般職" },
] as const;

export function levelLabel(lv: number | null | undefined): string {
  const found = JOB_LEVELS.find((l) => l.value === lv);
  return found ? found.label : "";
}

// ==================== 部門別（精簡版，不含「不限」「其他」） ====================
export const DEPARTMENTS = [
  "經營管理", "業務", "採購", "研發", "生產製造", "製程",
  "設備", "品保", "工程", "廠務", "自動化", "資訊", "財務",
];

// ==================== 產業 / 地區（沿用既有清單） ====================
// 產業：母分類底下有子分類（12/14 會議，參考舊簡報「電子產業中 半導體製造、封裝」的寫法）。
// 存進資料庫與媒合比對的都是「子分類」；母分類只是畫面上的分組和「整類全選」的捷徑。
// 子分類名稱不能重複。要增減項目只改這一張表。
export const INDUSTRY_GROUPS: { label: string; items: string[] }[] = [
  {
    label: "電子產業",
    items: ["半導體製造", "半導體封裝測試", "IC 設計", "面板／光電", "電子零組件", "電子組裝代工", "電腦與週邊", "通訊網路"],
  },
  { label: "機械產業", items: ["工具機", "產業機械", "自動化設備", "精密零件加工", "模具"] },
  { label: "化工與材料", items: ["化工原料", "特用化學品", "塑膠橡膠", "金屬材料", "紡織"] },
  { label: "能源與環境", items: ["電力設備", "綠能", "水處理", "環保工程", "消防安全"] },
  { label: "生技醫療", items: ["醫療器材", "製藥", "生技", "醫療院所"] },
  { label: "民生消費", items: ["食品飲料", "消費品", "零售通路", "餐飲"] },
  { label: "營建工程", items: ["營造", "機電工程", "建材", "無塵室工程"] },
  { label: "資訊與服務", items: ["軟體／資訊服務", "物流", "金融保險", "顧問服務"] },
  { label: "其他", items: ["其他產業"] },
];

// 全部子分類（「不限」就是這一整串）
export const INDUSTRIES: string[] = INDUSTRY_GROUPS.flatMap((g) => g.items);

// 子分類屬於哪個母分類
export function industryParent(item: string): string {
  const g = INDUSTRY_GROUPS.find((x) => x.items.includes(item));
  return g ? g.label : "";
}

// 舊資料的產業名稱 → 新的子分類。資料庫裡的舊資料不動，讀出來時換算
const LEGACY_INDUSTRY: Record<string, string[]> = {
  半導體: ["半導體製造", "半導體封裝測試"],
  電子製造: ["電子零組件", "電子組裝代工"],
  面板: ["面板／光電"],
  食品: ["食品飲料"],
  化工材料: ["化工原料", "特用化學品"],
  機械設備: ["工具機", "產業機械", "自動化設備"],
  其他: ["其他產業"],
};

export function normalizeIndustries(list: string[] | null | undefined): string[] {
  const out: string[] = [];
  for (const v of list || []) {
    const mapped = LEGACY_INDUSTRY[v] || [v];
    for (const m of mapped) if (!out.includes(m)) out.push(m);
  }
  return out;
}

// 整個母分類：都選了 → 全部取消；否則補齊
export function toggleIndustryGroup(selected: string[], items: string[]): string[] {
  const all = items.every((r) => selected.includes(r));
  if (all) return selected.filter((r) => !items.includes(r));
  return [...selected, ...items.filter((r) => !selected.includes(r))];
}

// 畫面上顯示產業用：整個母分類都選了就只寫母分類名稱，其餘照列
export function industryLabels(list: string[] | null | undefined): string[] {
  const sel = normalizeIndustries(list);
  const out: string[] = [];
  const used = new Set<string>();
  for (const g of INDUSTRY_GROUPS) {
    if (g.items.length > 1 && g.items.every((i) => sel.includes(i))) {
      out.push(`${g.label}（全部）`);
      g.items.forEach((i) => used.add(i));
    }
  }
  for (const v of sel) if (!used.has(v)) out.push(v);
  return out;
}

// 全台 22 地區（由北到南、東部、離島）。要全選就選「不限」
export const REGIONS = [
  "基隆", "台北", "新北", "桃園", "新竹市", "新竹縣", "苗栗",
  "台中", "彰化", "南投", "雲林", "嘉義市", "嘉義縣", "台南",
  "高雄", "屏東", "宜蘭", "花蓮", "台東", "澎湖", "金門", "連江"
];

// 地區快選：一次選一整區（再按一次取消）。只是選取的捷徑，存起來仍是各縣市
export const REGION_GROUPS: { label: string; regions: string[] }[] = [
  { label: "北北基", regions: ["基隆", "台北", "新北"] },
  { label: "桃竹苗", regions: ["桃園", "新竹市", "新竹縣", "苗栗"] },
  { label: "中彰投", regions: ["台中", "彰化", "南投"] },
  { label: "雲嘉南", regions: ["雲林", "嘉義市", "嘉義縣", "台南"] },
  { label: "高屏", regions: ["高雄", "屏東"] },
  { label: "宜花東", regions: ["宜蘭", "花蓮", "台東"] },
  { label: "離島", regions: ["澎湖", "金門", "連江"] },
];

// 按一個快選：整區都已選 → 整區取消；否則把整區補齊
export function toggleRegionGroup(selected: string[], group: string[]): string[] {
  const all = group.every((r) => selected.includes(r));
  if (all) return selected.filter((r) => !group.includes(r));
  return [...selected, ...group.filter((r) => !selected.includes(r))];
}

// ==================== 一組人脈條件（找人脈／介紹人脈共用結構） ====================
export interface NetworkSide {
  industries: string[];       // 空陣列 = 不限
  regions: string[];          // 空陣列 = 不限
  departments: string[];      // 空陣列 = 不限（不含自填文字，見 customDepartment）
  customDepartment: string;   // 舊資料自行填寫的部門。自填的字配不到別人，新表單已不提供，只為了讀舊資料保留
  level: number;               // 0 = 不限；1~4 為層級
  note: string;                // 一句話說明（選填）
}

export function emptyNetworkSide(): NetworkSide {
  return { industries: [], regions: [], departments: [], customDepartment: "", level: 0, note: "" };
}

// 把 customDepartment 併入 departments，回傳最終要存進資料庫的部門陣列
export function mergedDepartments(side: NetworkSide): string[] {
  const custom = side.customDepartment.trim();
  return custom ? [...side.departments, custom] : side.departments;
}

// 資料庫存的部門陣列 → 表單用的「已知清單 + 自填」
export function splitDepartments(list: string[] | null | undefined): { known: string[]; custom: string } {
  const known: string[] = [];
  const custom: string[] = [];
  (list || []).forEach((v) => (DEPARTMENTS.includes(v) ? known.push(v) : custom.push(v)));
  return { known, custom: custom.join("、") };
}

// ==================== 人脈資料：一個人可以登錄多筆 ====================
// kind = "seek" 找人脈（我想找什麼樣的關鍵人）
// kind = "offer" 介紹人脈（我能介紹什麼樣的關鍵人）
export type EntryKind = "seek" | "offer";

export interface NetworkEntry {
  id: string;
  profile_id: string;
  kind: EntryKind;
  industries: string[];
  regions: string[];
  departments: string[];
  level: number;            // 0 = 不限
  note: string | null;
  created_at: string;
}

export const ENTRY_COLUMNS = "id, profile_id, kind, industries, regions, departments, level, note, created_at";

export function kindLabel(k: EntryKind): string {
  return k === "seek" ? "找人脈" : "介紹人脈";
}

// 資料庫的一筆人脈資料 → 表單結構
export function entryToSide(e: NetworkEntry): NetworkSide {
  const dep = splitDepartments(e.departments);
  return {
    industries: normalizeIndustries(e.industries),
    regions: e.regions || [],
    departments: dep.known,
    customDepartment: dep.custom,
    level: e.level || 0,
    note: e.note || "",
  };
}

// 表單結構 → 要送進 save_entry 的內容
export function sideToPayload(kind: EntryKind, side: NetworkSide, id?: string | null) {
  return {
    id: id || null,
    kind,
    industries: side.industries,
    regions: side.regions,
    departments: mergedDepartments(side),
    level: side.level || 0,
    note: side.note.trim() || null,
  };
}

// ==================== 用戶 Profile 的完整結構 ====================
export interface Profile {
  id: string;
  user_id: string | null;
  created_at: string;
  name: string;
  company: string | null;
  bio: string | null;
  line_id: string | null;
  role: Role;

  // 舊的單筆條件欄位（已改為人脈資料表，這些欄位保留但不再使用）
  offer_industries: string[];
  offer_regions: string[];
  offer_departments: string[];
  offer_level: number | null;
  offer_note: string | null;
  has_offer: boolean;
  seek_industries: string[];
  seek_regions: string[];
  seek_departments: string[];
  seek_level: number | null;
  seek_note: string | null;

  // 更舊的欄位（保留在資料庫，不使用）
  industries: string[];
  regions: string[];
  target_clients: string[];
  contact_level: ContactLevel;
  familiarity: Familiarity;
  level: number | null;
  seeking_level: number | null;

  view_count: number;
  interest_count: number;
  match_count: number;
  is_active: boolean;
  is_verified: boolean;
}

// ==================== 註冊過程中暫存的資料 ====================
export interface OnboardingData {
  role: Role | "";
  name: string;
  company: string;
  bio: string;
  seek: NetworkSide;
  hasOffer: boolean;
  offer: NetworkSide;
  // 聯絡方式：只有一欄，LINE、手機、電話、Email 想留什麼都寫在這裡（12/14 會議）。
  // 欄位名稱沿用 line_id，資料庫不用改
  line_id: string;
}

export const CONTACT_MAX = 100;

// 舊資料分成四欄，合成一欄的文字（編輯時帶入用）
export function mergeContacts(c: Partial<Contacts> | null | undefined): string {
  if (!c) return "";
  const parts: string[] = [];
  const line = (c.line_id || "").trim();
  if (line) parts.push(looksLikeLineId(line) ? `LINE：${line}` : line);
  if (c.mobile) parts.push(`手機：${c.mobile}`);
  if (c.phone) parts.push(`電話：${c.phone}`);
  if (c.email) parts.push(`Email：${c.email}`);
  return parts.join("／").slice(0, CONTACT_MAX);
}

// 只有一串英數字、沒有其他說明的，當作舊資料的 LINE ID
function looksLikeLineId(v: string): boolean {
  return /^[A-Za-z0-9._-]{3,}$/.test(v) && /[A-Za-z]/.test(v);
}

// 對方按下「立即連繫」後看得到的聯絡方式
export interface Contacts {
  line_id: string | null;
  mobile: string | null;
  phone: string | null;
  email: string | null;
}

// 把聯絡方式整理成畫面上要列的項目（沒留的不列）
export function contactItems(c: Partial<Contacts> | null | undefined): { label: string; value: string }[] {
  if (!c) return [];
  const out: { label: string; value: string }[] = [];
  const main = (c.line_id || "").trim();
  if (main) out.push({ label: looksLikeLineId(main) ? "LINE ID" : "聯絡方式", value: main });
  // 以下三項是舊資料（還沒重新儲存的會員），新資料都在上面那一欄
  if (c.mobile) out.push({ label: "手機", value: c.mobile });
  if (c.phone) out.push({ label: "電話", value: c.phone });
  if (c.email) out.push({ label: "Email", value: c.email });
  return out;
}

export function emptyOnboardingData(): OnboardingData {
  return {
    role: "",
    name: "",
    company: "",
    bio: "",
    seek: emptyNetworkSide(),
    hasOffer: false,
    offer: emptyNetworkSide(),
    line_id: "",
  };
}

// ==================== 公開查詢用（不含 line_id） ====================
export const PUBLIC_PROFILE_COLUMNS =
  "id, user_id, name, company, bio, role, is_verified, is_active, created_at";

export interface PublicProfile {
  id: string;
  user_id: string | null;
  name: string;
  company: string | null;
  bio: string | null;
  role: Role;
  is_verified: boolean;
  is_active: boolean;
  created_at: string;
}
