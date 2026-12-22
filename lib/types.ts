// ==================== 基本身份 ====================

// 12/21 會議：不再請會員選「業務／廠商」身分，畫面上也不顯示。
// 資料庫的 role 欄位還在（必填），新註冊一律寫入 DEFAULT_ROLE，媒合不看這個欄位
export const DEFAULT_ROLE: Role = "both";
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

// ==================== 部門別 ====================
// 依 2018 年「搜尋_部門別」清單（45 項，原表第一項「無關」就是畫面上的「不限」）。
// 要增減項目只改這一張表。
export const DEPARTMENTS = [
  "經營管理", "生產/製造", "人力資源", "研發", "財務會計", "資訊管理",
  "建廠/新建工程", "總務/行政", "福委會", "採購", "客服", "創意/設計",
  "廠務/工務", "倉管/資材", "品保", "工業設計", "工程", "設備",
  "製程", "製造", "自動化", "工安環保", "生產管理", "業務",
  "行銷企畫", "廣告", "編輯", "出版", "推廣", "新聞",
  "稽核", "法務", "節目", "新媒體", "秘書", "公關",
  "警衛", "府、院", "部、局", "司、處、室", "署、委員會", "所、組",
  "民意機關", "其他公務單位", "其他",
];

// 改版前的部門名稱 → 現在的名稱。資料庫裡的舊資料不動，讀出來時換算
const LEGACY_DEPARTMENT: Record<string, string> = {
  生產製造: "生產/製造",
  廠務: "廠務/工務",
  資訊: "資訊管理",
  財務: "財務會計",
};

export function normalizeDepartments(list: string[] | null | undefined): string[] {
  const out: string[] = [];
  for (const v of list || []) {
    const m = LEGACY_DEPARTMENT[v] || v;
    if (!out.includes(m)) out.push(m);
  }
  return out;
}

// ==================== 產業 ====================
// 依 2018 年「搜尋_產業別」清單：72 個母分類、461 個子分類（原表 462 項，
// 「水電能源」底下的「熱能供應」重複一次，只留一個；另外改了幾個明顯的錯字）。
// 子分類名稱在不同母分類底下會重複（製程設備、製程耗材、通路…），
// 所以存進資料庫與媒合比對的是「母分類｜子分類」這個完整名稱。
// 要增減項目只改這一張表。
export const INDUSTRY_GROUPS: { label: string; items: string[] }[] = [
  { label: "家具/家飾/辦公設備/裝設品", items: ["木竹家飾/裝設品製造或加工", "金屬家具/家飾/裝設品製造或加工", "非金屬家具/家飾/裝設品製造或加工", "家具/家飾/裝設品表面塗裝或加工", "辦公設備製造或加工", "製程設備", "製程耗材", "通路"] },
  { label: "電力/電器/空調/照明設備", items: ["電力機械器材製造修配", "家用電器製造", "空調", "照明設備製造", "電池製造", "電力器材製造", "製程設備", "製程耗材", "通路"] },
  { label: "機械設備", items: ["木工機械", "自動控制", "農業及園藝機械製造修配", "污染防治設備製造修配", "金屬加工用機械製造修配", "專用生產機械製造修配", "原動機及鍋爐製造修配", "事務機器製造", "通用機械製造修配", "其他機械製造修配", "製程設備", "製程耗材", "通路"] },
  { label: "運輸工具", items: ["船舶及零件製造修配", "軌道車輛及零件製造修配", "汽車/零件製造", "機車/零件製造", "自行車/零件製造", "航空器/零件製造修配", "其他運輸工具/零件製造修配", "製程設備", "製程耗材", "通路"] },
  { label: "生技藥品", items: ["藥品製造", "醫材", "製程設備", "製程耗材", "通路"] },
  { label: "化工", items: ["化妝品製造", "清潔用品製造", "化學原料製造", "人造纖維製造", "塑膠/橡膠/合成樹脂製造", "塗料/染料/顏料製造", "其他化學製造", "製程設備", "製程耗材", "通路"] },
  { label: "食品/飲料/菸酒原料或成品", items: ["製酒", "糖果點心", "食品製造或加工", "食用油品及穀製品製造", "調味用品製造", "製糖", "飲料製造", "乳品製造", "菸酒製造或加工", "屠宰", "其他食品製造", "製程設備", "製程耗材", "通路"] },
  { label: "育樂用品", items: ["體育用品", "文具", "禮品", "玩具", "製程設備", "製程耗材", "通路"] },
  { label: "精密儀器及醫療器材", items: ["鐘錶製造", "精密儀器製造", "醫療器材製造", "製程設備", "製程耗材", "通路"] },
  { label: "紡織印染", items: ["紡紗", "織布", "不織布", "網/毯/氈/纜/繩製造", "印染整理", "其他紡織印染", "製程設備", "製程耗材", "通路"] },
  { label: "鞋類/紡織品", items: ["鞋類製造", "成衣", "婚紗", "帽製品", "服飾品製造", "其他紡織品製造", "製程設備", "製程耗材", "通路"] },
  { label: "紙", items: ["造紙", "紙容器製造", "加工紙製造", "其他紙製品製造", "製程設備", "製程耗材", "通路"] },
  { label: "印刷", items: ["印刷", "製版", "裝訂及加工", "其他印刷", "製程設備", "製程耗材", "出版通路"] },
  { label: "包裝工業", items: ["包裝設備", "包裝材料", "包裝服務"] },
  { label: "塑膠及橡膠製品", items: ["塑膠製品製造", "橡膠製品製造", "製程設備", "製程耗材", "通路"] },
  { label: "石油及煤製品", items: ["石油煉製", "其他石油及煤製品製造", "製程設備", "製程耗材", "通路"] },
  { label: "金屬工業", items: ["鋼鐵工業", "鋁工業", "銅工業", "鎂工業", "不鏽鋼工業", "金屬容器製造", "金屬鍛造/粉末冶金", "金屬手工具製造", "金屬結構及建築組件製造", "金屬表面處理及熱處理", "模具設計與製造", "其他金屬製造", "製程設備", "製程耗材", "通路"] },
  { label: "非金屬製品", items: ["陶瓷製品製造", "玻璃及製品製造", "水泥及製品製造", "防火/耐火材料製造", "石製品製造", "其他非金屬礦物製品製造", "製程設備", "製程耗材", "通路"] },
  { label: "其他製造", items: ["其他製造"] },
  { label: "網路/軟體", items: ["網路", "多媒體", "數位內容", "電玩", "電腦軟體", "電腦系統整合服務", "其他網路及軟體"] },
  { label: "電信通訊", items: ["電信", "通訊機械器材", "其他電信及通訊", "製程設備", "製程耗材", "通路"] },
  { label: "電腦/消費性電子", items: ["電腦及週邊設備製造", "資料儲存媒體製造", "消費性電子產品製造", "製程設備", "製程耗材", "通路"] },
  { label: "光電光學", items: ["LED光電", "LCD光電", "封裝", "太陽能", "光電器材製造", "製程設備", "製程耗材", "通路"] },
  { label: "電子零組件", items: ["被動電子元件製造", "印刷電路板製造(PCB)", "其他電子零組件", "製程設備", "製程耗材", "通路"] },
  { label: "半導體", items: ["IC設計", "半導體製造", "IC測試", "IC封裝", "製程設備", "製程耗材", "製程原物料", "通路"] },
  { label: "建築/土木工程", items: ["建築工程", "土木工程", "管道/管線工程", "其他營造", "設備", "建材"] },
  { label: "居家裝修/空調/水電", items: ["廚衛", "空調/水機電工程", "裝潢/裝修", "通路"] },
  { label: "建築設計/規劃", items: ["建築設計", "室內設計", "景觀設計", "光設計", "建築及工程技術服務", "視聽工程/舞台架設"] },
  { label: "不動產", items: ["不動產經營/開發", "代銷", "其他不動產"] },
  { label: "養護醫療服務", items: ["醫院", "診所", "動物醫院", "護理之家/安養中心/檢驗所", "其他醫療保健", "藥局", "婦幼用品", "照護輔具", "設備", "耗材"] },
  { label: "環境衛生", items: ["環境工程", "環境衛生/污染防治", "設備", "耗材"] },
  { label: "運輸", items: ["海運", "鐵路", "捷運", "汽車客運", "汽車貨運", "民航", "空運", "其他陸上運輸", "設備", "耗材"] },
  { label: "快遞/郵政", items: ["快遞", "郵政"] },
  { label: "倉儲/運輸輔助", items: ["倉儲", "倉儲配送/運輸物流", "報關", "船務代理", "貨運承攬", "陸上運輸輔助", "水上運輸輔助", "航空運輸輔助", "其他運輸輔助", "設備", "耗材"] },
  { label: "人力仲介代徵", items: ["外勞仲介", "人力仲介代徵"] },
  { label: "租賃/維修", items: ["運輸工具租賃", "機械設備租賃/維修", "物品租賃/維修", "辦公設備租賃/維修"] },
  { label: "汽機車維修/服務", items: ["汽機車維修", "汽車美容", "停車場", "其他汽機車服務", "設備", "耗材"] },
  { label: "美容美髮/婚紗攝影", items: ["美容/美體", "美髮", "婚紗服務", "攝影/沖印服務"] },
  { label: "保全樓管/徵信", items: ["保全樓管", "物業管理", "徵信"] },
  { label: "旅遊/休閒/運動服務", items: ["旅遊服務", "休閒服務", "運動服務", "網咖"] },
  { label: "餐飲服務", items: ["餐廳/餐館", "飲料店", "早餐店", "麵包店/點心烘焙店", "其他餐飲", "餐飲設備", "餐飲耗材", "烘焙設備"] },
  { label: "住宿服務", items: ["飯店/旅館", "其他住宿服務", "設備", "耗材"] },
  { label: "金融機構", items: ["金融控股", "信託投資", "銀行", "信用合作社", "郵局", "農會/漁會", "信用卡推廣", "融資貸款", "其他金融機構"] },
  { label: "投資理財", items: ["創投", "證券/期貨/基金", "其他投資理財"] },
  { label: "保險業", items: ["產物保險", "人身保險", "社會保險", "車險", "保險輔助", "其他保險"] },
  { label: "法律服務", items: ["法律服務", "代書服務", "專利申請"] },
  { label: "會計服務", items: ["會計服務"] },
  { label: "顧問/研發/設計/檢驗/認證服務", items: ["工商顧問", "檢測", "認證", "生化科技研發", "自然科學研發", "人文/社會科學研發", "市調/產業研究分析/工商徵信", "專門設計", "其他專業科學技術"] },
  { label: "電影", items: ["電影製片", "電影發行", "電影映演", "設備"] },
  { label: "廣播電視", items: ["廣播", "電視", "廣電節目供應", "設備"] },
  { label: "廣告/公關/傳播經紀", items: ["廣告/行銷/公關", "藝人/模特兒經紀", "其他廣告公關/傳播經紀"] },
  { label: "報紙/雜誌/書", items: ["雜誌出版", "報紙出版", "書出版"] },
  { label: "教育服務", items: ["才藝/安親班", "補習班", "學前教育事業", "小學教育事業", "中學教育事業", "職學校教育事業", "大專校院教育事業", "特殊教育事業", "其他文教補教"] },
  { label: "其他服務", items: ["寵物服務", "家事/清潔服務", "洗衣服務", "殯葬服務", "婚姻介紹", "其他服務"] },
  { label: "出版", items: ["書籍出版", "有聲出版", "其他出版"] },
  { label: "藝文", items: ["藝文服務", "藝術/技藝表演", "圖書館/博物館/美術館/其他機構"] },
  { label: "批發", items: ["電腦週邊/電子通訊批發", "家庭電器/設備用品批發", "建材/傢俱批發", "機械器具批發", "汽機車及用品批發", "藥品/化妝品/清潔用品批發", "食品什貨批發", "農/畜/水產品批發", "文教/育樂用品批發", "鐘錶/眼鏡批發", "鞋類/布類/服飾/配件批發", "首飾/貴金屬批發", "化學原料及製品批發", "燃料批發", "綜合商品批發代理", "醫療器材批發", "其他商品批發"] },
  { label: "零售", items: ["量販流通", "百貨", "電腦週邊/電子通訊零售", "家庭電器/設備用品零售", "建材/傢俱零售", "機械器具零售", "汽機車及用品零售", "藥品/化妝品/清潔用品零售", "食品什貨零售", "農/畜/水產品零售", "文教/育樂用品零售", "鐘錶/眼鏡零售", "鞋類/布類/服飾/配件零售", "珠寶首飾/貴金屬零售", "燃料零售", "醫療器材門市", "電話行銷", "其他商品零售"] },
  { label: "組織行銷", items: ["傳直銷"] },
  { label: "電商平台", items: ["B2B2C", "C2C", "B2C", "O2O", "媒合服務", "應用服務"] },
  { label: "貿易代理商", items: ["雜貨/禮品貿易", "電腦週邊/電子通訊貿易", "家庭電器/設備用品貿易", "建材/傢俱貿易", "機械器具貿易", "汽機車及用品貿易", "藥品/化妝品/清潔用品貿易", "食品什貨貿易", "農/畜/水產品貿易", "文教/育樂用品貿易", "鐘錶/眼鏡貿易", "鞋類/布類/服飾/配件貿易", "首飾/貴金屬貿易", "化學原料及製品貿易", "燃料貿易", "綜合商品貿易代理", "其他商品貿易"] },
  { label: "寵物/農畜牧", items: ["寵物用品", "農產/園藝", "肥料", "畜牧", "飼料", "設備", "耗材", "藥物", "通路"] },
  { label: "林業", items: ["林場", "伐木", "藥物", "設備", "耗材"] },
  { label: "漁撈水產養殖", items: ["飼料", "藥物", "設備", "耗材"] },
  { label: "水電能源", items: ["用水供應", "電力供應", "熱能供應", "氣體燃料供應", "設備", "耗材"] },
  { label: "循環經濟", items: ["太陽能", "風能", "生質能", "汽電共生", "冷熱循環", "資源回收"] },
  { label: "能源開採", items: ["石油/天然氣/地熱", "煤礦開採", "設備", "耗材"] },
  { label: "其他礦業", items: ["金屬礦", "非金屬礦", "設備", "耗材"] },
  { label: "土石採取", items: ["土石採取", "河海砂礫採取", "其他土石採取", "設備", "耗材"] },
  { label: "社福/協會/基金會", items: ["社會福利機構", "協會/基金會", "其他社會服務"] },
  { label: "宗教/職業團體", items: ["宗教團體", "職業團體", "其他宗教/職業團體"] },
  { label: "政治機構", items: ["政府/民意機關", "國際組織/外國機構", "國防事業"] },
];

export const INDUSTRY_SEP = "｜";

export function industryKey(parent: string, item: string): string {
  return parent + INDUSTRY_SEP + item;
}

// 一個母分類底下全部子分類的完整名稱
export function groupKeys(g: { label: string; items: string[] }): string[] {
  return g.items.map((i) => industryKey(g.label, i));
}

// 全部子分類的完整名稱（「不限」就是這一整串）
export const INDUSTRIES: string[] = INDUSTRY_GROUPS.flatMap((g) => groupKeys(g));
const INDUSTRY_SET = new Set(INDUSTRIES);

export function industryParent(key: string): string {
  const i = key.indexOf(INDUSTRY_SEP);
  return i >= 0 ? key.slice(0, i) : "";
}
export function industryItem(key: string): string {
  const i = key.indexOf(INDUSTRY_SEP);
  return i >= 0 ? key.slice(i + 1) : key;
}

// 單獨顯示一個子分類時的寫法：「半導體・IC封裝」。母子同名（會計服務）就只寫一次
export function industryName(key: string): string {
  const p = industryParent(key);
  const it = industryItem(key);
  return !p || p === it ? it : `${p}・${it}`;
}

// 改版前的產業名稱 → 現在的子分類。資料庫裡的舊資料不動，讀出來時換算。
// 是近似對應，會員重新編輯存檔後就會變成新名稱
const LEGACY_INDUSTRY: Record<string, string[]> = {
  // 更早的七項
  半導體: ["半導體製造", "半導體封裝測試"],
  電子製造: ["電子零組件", "電子組裝代工"],
  面板: ["面板／光電"],
  食品: ["食品飲料"],
  化工材料: ["化工原料", "特用化學品"],
  機械設備: ["工具機", "產業機械", "自動化設備"],
  其他: ["其他產業"],
  // 12/21 版的四十項
  半導體製造: ["半導體｜半導體製造"],
  半導體封裝測試: ["半導體｜IC測試", "半導體｜IC封裝"],
  "IC 設計": ["半導體｜IC設計"],
  "面板／光電": ["光電光學｜LCD光電", "光電光學｜LED光電", "光電光學｜光電器材製造"],
  電子零組件: ["電子零組件｜被動電子元件製造", "電子零組件｜印刷電路板製造(PCB)", "電子零組件｜其他電子零組件"],
  電子組裝代工: ["電腦/消費性電子｜消費性電子產品製造"],
  電腦與週邊: ["電腦/消費性電子｜電腦及週邊設備製造", "電腦/消費性電子｜資料儲存媒體製造"],
  通訊網路: ["電信通訊｜電信", "電信通訊｜通訊機械器材", "電信通訊｜其他電信及通訊"],
  工具機: ["機械設備｜金屬加工用機械製造修配"],
  產業機械: ["機械設備｜專用生產機械製造修配", "機械設備｜通用機械製造修配"],
  自動化設備: ["機械設備｜自動控制"],
  精密零件加工: ["金屬工業｜其他金屬製造"],
  模具: ["金屬工業｜模具設計與製造"],
  化工原料: ["化工｜化學原料製造"],
  特用化學品: ["化工｜其他化學製造"],
  塑膠橡膠: ["塑膠及橡膠製品｜塑膠製品製造", "塑膠及橡膠製品｜橡膠製品製造"],
  金屬材料: ["金屬工業｜鋼鐵工業", "金屬工業｜鋁工業", "金屬工業｜銅工業", "金屬工業｜鎂工業", "金屬工業｜不鏽鋼工業"],
  紡織: ["紡織印染｜紡紗", "紡織印染｜織布", "紡織印染｜不織布"],
  電力設備: ["電力/電器/空調/照明設備｜電力機械器材製造修配", "電力/電器/空調/照明設備｜電力器材製造"],
  綠能: ["循環經濟｜太陽能", "循環經濟｜風能", "循環經濟｜生質能"],
  水處理: ["環境衛生｜環境工程", "機械設備｜污染防治設備製造修配"],
  環保工程: ["環境衛生｜環境工程", "環境衛生｜環境衛生/污染防治"],
  消防安全: ["居家裝修/空調/水電｜空調/水機電工程"],
  醫療器材: ["精密儀器及醫療器材｜醫療器材製造", "生技藥品｜醫材"],
  製藥: ["生技藥品｜藥品製造"],
  生技: ["顧問/研發/設計/檢驗/認證服務｜生化科技研發"],
  醫療院所: ["養護醫療服務｜醫院", "養護醫療服務｜診所"],
  食品飲料: ["食品/飲料/菸酒原料或成品｜食品製造或加工", "食品/飲料/菸酒原料或成品｜飲料製造"],
  消費品: ["化工｜化妝品製造", "化工｜清潔用品製造"],
  零售通路: ["零售｜量販流通", "零售｜百貨"],
  餐飲: ["餐飲服務｜餐廳/餐館", "餐飲服務｜飲料店"],
  營造: ["建築/土木工程｜建築工程", "建築/土木工程｜土木工程"],
  機電工程: ["居家裝修/空調/水電｜空調/水機電工程"],
  建材: ["建築/土木工程｜建材"],
  無塵室工程: ["建築/土木工程｜其他營造"],
  "軟體／資訊服務": ["網路/軟體｜電腦軟體", "網路/軟體｜電腦系統整合服務"],
  物流: ["倉儲/運輸輔助｜倉儲配送/運輸物流"],
  金融保險: ["金融機構｜銀行", "保險業｜產物保險", "保險業｜人身保險"],
  顧問服務: ["顧問/研發/設計/檢驗/認證服務｜工商顧問"],
  其他產業: ["其他製造｜其他製造", "其他服務｜其他服務"],
};

export function normalizeIndustries(list: string[] | null | undefined): string[] {
  const out: string[] = [];
  const add = (v: string, depth: number) => {
    if (INDUSTRY_SET.has(v)) {
      if (!out.includes(v)) out.push(v);
      return;
    }
    const mapped = LEGACY_INDUSTRY[v];
    if (mapped && depth < 3) mapped.forEach((m) => add(m, depth + 1));
    else if (!out.includes(v)) out.push(v);
  };
  for (const v of list || []) add(v, 0);
  return out;
}

// 整個母分類：都選了 → 全部取消；否則補齊。keys 是完整名稱
export function toggleIndustryGroup(selected: string[], keys: string[]): string[] {
  const all = keys.every((r) => selected.includes(r));
  if (all) return selected.filter((r) => !keys.includes(r));
  return [...selected, ...keys.filter((r) => !selected.includes(r))];
}

// 畫面上顯示產業用，一個母分類寫成一項：
// 整類都選 →「半導體（全部）」；只選幾項 →「半導體：IC封裝、製程設備」
export function industryLabels(list: string[] | null | undefined): string[] {
  const sel = normalizeIndustries(list);
  const out: string[] = [];
  const used = new Set<string>();
  for (const g of INDUSTRY_GROUPS) {
    const keys = groupKeys(g);
    const picked = g.items.filter((_, i) => sel.includes(keys[i]));
    if (picked.length === 0) continue;
    keys.forEach((k) => used.add(k));
    if (g.items.length === 1) out.push(industryName(keys[0]));
    else if (picked.length === g.items.length) out.push(`${g.label}（全部）`);
    else out.push(`${g.label}：${picked.join("、")}`);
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
  normalizeDepartments(list).forEach((v) => (DEPARTMENTS.includes(v) ? known.push(v) : custom.push(v)));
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
