"use client";

import Logo from "@/app/Logo";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import NotificationBell from "../NotificationBell";
import {
  PUBLIC_PROFILE_COLUMNS,
  ENTRY_COLUMNS,
  contactItems,
  INDUSTRY_GROUPS,
  groupKeys,
  industryKey,
  type Contacts,
  type PublicProfile,
  type NetworkEntry,
} from "@/lib/types";
import { matchAll, totalCount, sliceRows, entrySummary, entryCount, type Axes, type DetailRow } from "@/lib/match";

// ==================== 媒合 ====================
// 名詞依《ExKey 品牌知識庫與名詞統一定義》：
//   關鍵夥伴 = 有一個方向媒合的會員；超級夥伴 = 兩個方向都媒合（交叉媒合）
// 兩個方向：
//   toMe   = 我的找人脈 × 對方的介紹人脈
//   fromMe = 對方的找人脈 × 我的介紹人脈
// 只要其中一個方向有媒合就會出現在名單裡。

type Recommendation = PublicProfile & {
  toMe: Axes[];
  fromMe: Axes[];
  toMeCount: number;
  fromMeCount: number;
  mutual: boolean;
  // 對方自己登錄的人脈資料（詳細資料用）
  seeks: NetworkEntry[];
  offers: NetworkEntry[];
};

const LIST_LIMIT = 30;
const ROW_PAGE = 20;

type UnlockState =
  | { stage: "idle" }
  | { stage: "confirm" }
  | { stage: "loading" }
  | { stage: "revealed"; contacts: { label: string; value: string }[] }
  | { stage: "nopoints" }
  | { stage: "error" };

const UNLOCK_COST = 10;
const SITE_URL = "https://exkey-app.vercel.app";
const REF_BANNER_KEY = "exkey_ref_banner_seen";

// 分享訊息：先講清楚是誰、這是什麼、誰經營，最後才是推薦碼和連結，對方才不會當詐騙
function buildInviteMessage(senderName: string, code: string, link: string): string {
  return [
    `${senderName} 邀請你加入 ExKey 關鍵人脈`,
    "",
    "ExKey 是業務人員的人脈平台，會員互相介紹人脈：依產業、地區、部門、層級自動媒合你想認識的關鍵人，媒合後才取得聯絡方式。",
    "",
    `用我的推薦碼註冊，我們各得 5 點信用點數（可用來連繫關鍵夥伴）`,
    `推薦碼：${code}`,
    "",
    "註冊連結（推薦碼會自動帶入）：",
    link,
    "",
    "由關鍵人脈資訊股份有限公司經營",
    `服務條款：${SITE_URL}/terms`,
  ].join("\n");
}

// 手機：開原生分享面板（LINE、訊息等）；電腦：直接複製到剪貼簿。
// 電腦版瀏覽器的分享面板常叫不出來又回報「取消」，所以電腦不走那條。
// 複製也被擋的話回傳 failed，由畫面把整段文字秀出來讓人手動複製。
async function shareOrCopy(text: string): Promise<"shared" | "copied" | "failed"> {
  const isMobile =
    typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (isMobile && typeof navigator !== "undefined" && "share" in navigator) {
    try {
      await (navigator as Navigator & { share: (d: { text: string }) => Promise<void> }).share({ text });
      return "shared";
    } catch {
      // 面板叫不出來或使用者取消，往下改用複製
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch {}
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    if (ok) return "copied";
  } catch {}
  return "failed";
}
// 複製失敗時的備援：把訊息整段秀出來，讓人自己全選複製
function InviteTextPanel({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <div className="mt-3 bg-white text-gray-800 rounded-xl p-3 border border-gold-100">
      <div className="text-xs text-gray-500 mb-2">瀏覽器不讓我們自動複製。點下面的文字框 → 全選 → 複製，貼給朋友即可。</div>
      <textarea
        readOnly
        value={text}
        rows={9}
        onFocus={(e) => e.currentTarget.select()}
        className="w-full text-xs leading-relaxed p-2 rounded-lg border border-gray-200 bg-gray-50 resize-none"
      />
      <button onClick={onClose} className="mt-2 text-xs text-gray-500 underline">
        關閉
      </button>
    </div>
  );
}


// 「最近」：這位會員最後一次登錄人脈資料的時間，沒有就用加入時間
function recency(r: { created_at: string; seeks: NetworkEntry[]; offers: NetworkEntry[] }): number {
  let t = Date.parse(r.created_at) || 0;
  for (const e of [...r.seeks, ...r.offers]) {
    const x = Date.parse(e.created_at) || 0;
    if (x > t) t = x;
  }
  return t;
}

// ==================== 視覺元件 ====================

// 存摺列：一筆一筆列出地區、產業、部門、層級
function Ledger({ rows }: { rows: DetailRow[] }) {
  return (
    <div className="ek-ledger">
      <div className="ek-ledger-head">
        <span>筆</span>
        <span>地區</span>
        <span>產業</span>
        <span>部門</span>
        <span>層級</span>
      </div>
      {rows.map((r, i) => (
        <div key={i} className="ek-ledger-row">
          <span>{i + 1}</span>
          <span>{r.region}</span>
          <span>{r.industry}</span>
          <span>{r.department}</span>
          <span>{r.level}</span>
        </div>
      ))}
    </div>
  );
}

// 一個方向媒合的筆數，點開可以一筆一筆看
function MatchBlock({
  title,
  tone,
  list,
  count,
  emptyText,
}: {
  title: string;
  tone: "offer" | "seek";
  list: Axes[];
  count: number;
  emptyText: string;
}) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(ROW_PAGE);
  const edge = tone === "offer" ? "border-purple-600" : "border-gold-600";
  const rows = open ? sliceRows(list, 0, shown) : [];
  return (
    <div className={`border-l-4 pl-3 ${edge}`}>
      <div className="flex items-baseline justify-between gap-3">
        <div className="text-[13px] text-gray-700 leading-snug">{title}</div>
        {count > 0 ? (
          <div className="shrink-0 text-sm text-gray-500">
            <span className="ek-figure text-xl text-purple-900">{count.toLocaleString()}</span> 筆
          </div>
        ) : (
          <div className="shrink-0 text-xs text-gray-400">{emptyText}</div>
        )}
      </div>
      {count > 0 && (
        <button
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="mt-1 text-xs text-purple-600 underline underline-offset-2"
        >
          {open ? "收合" : "一筆一筆看"}
        </button>
      )}
      {open && (
        <div className="mt-2">
          <Ledger rows={rows} />
          {shown < count && (
            <button
              onClick={() => setShown((n) => n + ROW_PAGE * 5)}
              className="mt-2 text-xs text-purple-600 underline underline-offset-2"
            >
              再顯示 {Math.min(100, count - shown).toLocaleString()} 筆（共 {count.toLocaleString()} 筆）
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// 對方的詳細資料：自我介紹＋他登錄的每一筆找人脈、介紹人脈與補充說明。
// 聯絡方式不在這裡，要按「立即連繫」才取得。
function EntryLines({ label, list, tone }: { label: string; list: NetworkEntry[]; tone: "offer" | "seek" }) {
  const head = tone === "offer" ? "bg-purple-900 text-white" : "bg-gold-600 text-purple-900";
  return (
    <div>
      <div className={`flex items-baseline justify-between px-3 py-1.5 text-xs font-semibold ${head}`}>
        <span>{label}</span>
        <span>{list.reduce((n, e) => n + entryCount(e), 0).toLocaleString()} 筆</span>
      </div>
      {list.length === 0 ? (
        <div className="px-3 py-3 text-xs text-gray-400 border border-t-0 border-purple-100 bg-white">
          他還沒有登錄{label.replace("他的", "").replace("資料庫", "")}
        </div>
      ) : (
        <ol className="border border-t-0 border-purple-100 bg-white divide-y divide-dashed divide-purple-100">
          {list.map((e, i) => (
            <li key={e.id} className="px-3 py-2.5">
              <div className="flex items-baseline justify-between gap-3">
                <div className="text-[13px] text-gray-900 leading-relaxed">
                  <span className="text-gray-400 mr-1.5">{i + 1}.</span>
                  {entrySummary(e)}
                </div>
                <div className="shrink-0 text-[11px] text-gray-500">{entryCount(e).toLocaleString()} 筆</div>
              </div>
              {e.note && e.note.trim() && (
                <p className="mt-1.5 text-xs text-gray-600 leading-relaxed border-l-2 border-gold-400 pl-2 whitespace-pre-wrap">
                  {e.note.trim()}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function MemberDetail({ p }: { p: Recommendation }) {
  return (
    <div className="mt-3 bg-purple-50 border border-purple-100 p-3 space-y-3">
      <dl className="grid grid-cols-[4.5em_1fr] gap-y-1.5 text-[13px]">
        <dt className="text-gray-500">公司</dt>
        <dd className="text-gray-900">{p.company || "未填寫"}</dd>
        <dt className="text-gray-500">自我介紹</dt>
        <dd className="text-gray-900 leading-relaxed whitespace-pre-wrap">{p.bio || "未填寫"}</dd>
      </dl>
      <EntryLines label="他的找人脈資料庫" list={p.seeks} tone="seek" />
      <EntryLines label="他的介紹人脈資料庫" list={p.offers} tone="offer" />
      <p className="text-[11px] text-gray-500 leading-relaxed">
        沒選的條件算全部，所以登錄一次可以展開成很多筆。聯絡方式要按「立即連繫」才會顯示。
      </p>
    </div>
  );
}

// 載入中的骨架卡，比「載入中...」三個字更不像壞掉
function SkeletonCard() {
  return (
    <div className="bg-white rounded-2xl border border-purple-100 p-5 shadow-sm animate-pulse">
      <div className="flex items-center gap-3">
        <div className="w-14 h-14 rounded-2xl bg-purple-100" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-24 bg-purple-100 rounded" />
          <div className="h-3 w-36 bg-gray-100 rounded" />
        </div>
        <div className="w-14 h-14 rounded-full bg-gray-100" />
      </div>
      <div className="mt-5 space-y-2">
        <div className="h-3 w-full bg-gray-100 rounded" />
        <div className="h-3 w-3/5 bg-gray-100 rounded" />
      </div>
      <div className="mt-5 h-11 bg-purple-100 rounded-xl" />
    </div>
  );
}

// ==================== 頁面 ====================

export default function Discover() {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [noProfile, setNoProfile] = useState(false);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [name, setName] = useState("");
  const [unlocks, setUnlocks] = useState<Record<string, UnlockState>>({});
  const [points, setPoints] = useState<number | null>(null);
  const [refCode, setRefCode] = useState<string | null>(null);
  const [showRefBanner, setShowRefBanner] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [inviteFallback, setInviteFallback] = useState<string | null>(null);
  const [hasEntries, setHasEntries] = useState(true);
  const [detailOpen, setDetailOpen] = useState<Record<string, boolean>>({});
  // 每位會員留了哪幾種聯絡方式（只有種類，沒有內容）
  const [kinds, setKinds] = useState<Record<string, string[]>>({});
  // 篩選：全部／只看超級夥伴／只看還沒連繫過；另可指定產業
  const [filter, setFilter] = useState<"all" | "mutual" | "new">("all");
  const [industryFilter, setIndustryFilter] = useState("");
  const [contacted, setContacted] = useState<Set<string>>(new Set());

  async function refreshWallet() {
    const { data } = await supabase.rpc("get_my_wallet");
    if (data && typeof data.points === "number") setPoints(data.points);
  }

  useEffect(() => {
    async function load() {
      // 未登入者導回登入頁
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        router.replace("/login");
        return;
      }
      const uid = userData.user.id;

      // 讀取自己的檔案（基本資料）與自己的人脈資料
      const { data: mine } = await supabase
        .from("profiles")
        .select(PUBLIC_PROFILE_COLUMNS)
        .eq("user_id", uid)
        .order("created_at", { ascending: false })
        .limit(1);

      if (!mine || mine.length === 0) {
        setNoProfile(true);
        setLoading(false);
        return;
      }
      const me = mine[0] as unknown as PublicProfile;
      setName(me.name);
      refreshWallet();

      // 我的推薦碼：第一次進媒合頁時提示一次，之後在「點數不足」時再提
      supabase.rpc("my_referral").then(({ data: ref }) => {
        const code = ref && typeof ref === "object" ? (ref as { code: string | null }).code : null;
        if (!code) return;
        setRefCode(code);
        try {
          if (!localStorage.getItem(REF_BANNER_KEY)) setShowRefBanner(true);
        } catch {}
      });

      // 全站媒合中會員的基本資料 ＋ 所有人脈資料（資料庫只會給看得見的檔案的資料）
      const [{ data: people, error: pErr }, { data: entries, error: eErr }] = await Promise.all([
        supabase.from("profiles").select(PUBLIC_PROFILE_COLUMNS).eq("is_active", true),
        supabase.from("network_entries").select(ENTRY_COLUMNS),
      ]);
      if (pErr || eErr || !people || !entries) {
        setLoading(false);
        return;
      }

      const byProfile = new Map<string, NetworkEntry[]>();
      (entries as unknown as NetworkEntry[]).forEach((e) => {
        const list = byProfile.get(e.profile_id) || [];
        list.push(e);
        byProfile.set(e.profile_id, list);
      });
      const myEntries = byProfile.get(me.id) || [];
      const mySeeks = myEntries.filter((e) => e.kind === "seek");
      const myOffers = myEntries.filter((e) => e.kind === "offer");
      setHasEntries(myEntries.length > 0);
      if (myEntries.length === 0) {
        // 找人脈、介紹人脈都沒有，就沒有東西可以比對
        setRecommendations([]);
        setLoading(false);
        return;
      }

      const scored = (people as unknown as PublicProfile[])
        .filter((p) => p.id !== me.id && p.user_id !== uid)
        .map((p) => {
          const theirs = byProfile.get(p.id) || [];
          if (theirs.length === 0) return null;
          const theirOffers = theirs.filter((e) => e.kind === "offer");
          const theirSeeks = theirs.filter((e) => e.kind === "seek");

          const toMe = matchAll(mySeeks, theirOffers);
          const fromMe = matchAll(theirSeeks, myOffers);
          const toMeCount = totalCount(toMe);
          const fromMeCount = totalCount(fromMe);
          // 兩個方向都沒有媒合的人不列出來
          if (toMeCount + fromMeCount === 0) return null;

          return {
            ...p,
            toMe,
            fromMe,
            toMeCount,
            fromMeCount,
            mutual: toMeCount > 0 && fromMeCount > 0,
            seeks: theirSeeks,
            offers: theirOffers,
          } as Recommendation;
        })
        .filter((r): r is Recommendation => r !== null)
        // 排列演算法（2018 製作頁面匯整第 61 頁）：自動媒合、超級夥伴列表都是「最近」在前。
        // 最近 = 這位會員最後一次登錄人脈資料（或加入）的時間。不再用媒合筆數排序
        .sort((a, b) => recency(b) - recency(a))
      ;

      setRecommendations(scored);
      // 已經連繫過的人（篩選「還沒連繫過」用）
      supabase.rpc("my_unlocks").then(({ data: mu }) => {
        if (Array.isArray(mu)) setContacted(new Set((mu as { id: string }[]).map((u) => u.id)));
      });
      // 連繫前先讓人知道對方留了哪幾種聯絡方式（失敗就不顯示，不影響其他功能）
      if (scored.length > 0) {
        supabase.rpc("contact_kinds", { p_ids: scored.map((r) => r.id) }).then(({ data: k }) => {
          if (k) setKinds(k as Record<string, string[]>);
        });
      }
      setLoading(false);
    }
    load();
  }, []);

  function setUnlock(id: string, state: UnlockState) {
    setUnlocks((prev) => ({ ...prev, [id]: state }));
  }

  // 確認後才向伺服器要聯絡方式（一次一筆，伺服器端留下紀錄）
  async function handleUnlock(id: string) {
    setUnlock(id, { stage: "loading" });
    const { data, error } = await supabase.rpc("reveal_line_id", { target_id: id });
    if (error) {
      if (error.message.includes("NO_POINTS")) {
        setUnlock(id, { stage: "nopoints" });
      } else {
        setUnlock(id, { stage: "error" });
      }
      return;
    }
    // 扣點與紀錄由 reveal_line_id 完成；再取對方留的全部聯絡方式
    let items = contactItems({ line_id: (data as string | null) || null });
    const { data: all } = await supabase.rpc("get_contacts", { p_target: id });
    if (all) items = contactItems(all as Contacts);
    setUnlock(id, { stage: "revealed", contacts: items });
    setContacted((prev) => new Set(prev).add(id));
    refreshWallet();
  }

  const shareLink = refCode ? `${SITE_URL}/onboarding?ref=${refCode}` : "";

  async function copyShareLink() {
    if (!shareLink || !refCode) return;
    const text = buildInviteMessage(name || "你的朋友", refCode, shareLink);
    const r = await shareOrCopy(text);
    if (r === "copied") {
      setInviteFallback(null);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1500);
    } else if (r === "failed") {
      setInviteFallback(text);
    }
  }

  // 產業篩選的選項：只列這批媒合結果裡真的有的產業。
  // 超過 40 項（通常是有人選不限）就只列母分類，免得選單太長
  const presentIndustries = new Set<string>();
  for (const r of recommendations)
    for (const a of [...r.toMe, ...r.fromMe]) for (const i of a.industries) presentIndustries.add(i);
  const filterGroups = INDUSTRY_GROUPS.map((g) => ({
    label: g.label,
    items: g.items.filter((i) => presentIndustries.has(industryKey(g.label, i))),
  })).filter((g) => g.items.length > 0);
  const filterParentsOnly = presentIndustries.size > 40;

  // 套用篩選後要顯示的名單（最多 LIST_LIMIT 位）
  const filtered = recommendations.filter((r) => {
    if (filter === "mutual" && !r.mutual) return false;
    if (filter === "new" && contacted.has(r.id)) return false;
    if (industryFilter) {
      // 選母分類（值以 @ 開頭）就是底下任何一個子分類有媒合都算
      const wanted = industryFilter.startsWith("@")
        ? groupKeys(INDUSTRY_GROUPS.find((g) => g.label === industryFilter.slice(1)) || { label: "", items: [] })
        : [industryFilter];
      const hit = [...r.toMe, ...r.fromMe].some((a) => a.industries.some((i) => wanted.includes(i)));
      if (!hit) return false;
    }
    return true;
  });
  const shown = filtered.slice(0, LIST_LIMIT);
  const filtering = filter !== "all" || industryFilter !== "";

  function dismissRefBanner() {
    setShowRefBanner(false);
    try {
      localStorage.setItem(REF_BANNER_KEY, "1");
    } catch {}
  }


  return (
    <main className="min-h-screen bg-purple-50 pb-12">
      {/* 頂部固定列 */}
      <header className="sticky top-0 z-20 ek-rich-bar">
        <div className="max-w-md mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Logo tone="dark" />
          </Link>
          <div className="flex items-center gap-2">
            <NotificationBell tone="dark" />
            {points != null && (
              <Link
                href="/topup"
                className="bg-white/10 border border-gold-400/50 text-gold-400 text-xs font-semibold px-3 py-1.5 rounded-full"
              >
                {points} 點
              </Link>
            )}
            <button
              onClick={() => router.push("/member")}
              className="text-xs text-white/85 border border-white/25 px-3 py-1.5 rounded-full"
            >
              會員專區
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-md mx-auto px-4">
        {/* 標題區 */}
        <div className="pt-7 pb-5">
          <h1 className="text-[26px] leading-tight font-bold text-purple-900">
            {name ? `${name}，自動媒合結果` : "自動媒合"}
          </h1>
          <p className="text-sm text-gray-500 mt-1.5">
            {loading
              ? "正在比對全站人脈條件..."
              : recommendations.length > 0
              ? `自動媒合，成功配對 ${recommendations.length} 位關鍵夥伴`
              : "依你的找人脈、介紹人脈比對"}
          </p>
        </div>

        {/* 第一次進來：邀請提示（可關） */}
        {!loading && !noProfile && showRefBanner && refCode && (
          <div className="mb-5 ek-rich text-white rounded-2xl p-4 overflow-hidden">
            <button
              onClick={dismissRefBanner}
              aria-label="關閉"
              className="absolute top-3 right-3 w-7 h-7 rounded-full bg-white/15 text-white text-sm leading-none"
            >
              ×
            </button>
            <div className="text-xs text-purple-100 mb-1">你的邀請連結已準備好</div>
            <div className="text-sm leading-relaxed pr-8">
              分享給同業，每成功邀請一位，你和對方各得 <span className="font-bold text-gold-400">5 點</span>
              。你的推薦碼：<span className="font-bold tracking-widest text-gold-400">{refCode}</span>
            </div>
            <button
              onClick={copyShareLink}
              className="mt-3 w-full bg-gold-600 text-purple-900 text-sm font-bold py-2.5 rounded-xl"
            >
              {copiedLink ? "邀請訊息已複製，貼給朋友即可" : "分享邀請給同業"}
            </button>
            {inviteFallback && <InviteTextPanel text={inviteFallback} onClose={() => setInviteFallback(null)} />}
          </div>
        )}

        {/* 載入中 */}
        {loading && (
          <div className="space-y-4">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}

        {/* 尚未建立檔案 */}
        {!loading && noProfile && (
          <div className="bg-white rounded-2xl border border-purple-100 p-7 shadow-sm text-center">
            <div className="w-14 h-14 rounded-2xl ek-rich-sm mx-auto mb-4 flex items-center justify-center">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </div>
            <p className="text-base font-semibold text-purple-900 mb-1">還沒有你的人脈檔案</p>
            <p className="text-sm text-gray-500 mb-5 leading-relaxed">
              填好你的找人脈、介紹人脈，
              <br />
              系統才知道要幫你媒合誰
            </p>
            <button
              onClick={() => router.push("/onboarding")}
              className="w-full bg-gold-600 text-purple-900 font-semibold py-3.5 rounded-xl shadow-sm"
            >
              開始建立檔案
            </button>
          </div>
        )}

        {/* 一筆人脈資料都沒有 */}
        {!loading && !noProfile && !hasEntries && (
          <div className="bg-white rounded-2xl border border-gold-100 p-7 shadow-sm text-center mb-4">
            <p className="text-base font-semibold text-purple-900 mb-1">你的人脈資料庫還是空的</p>
            <p className="text-sm text-gray-500 mb-5 leading-relaxed">
              找人脈或介紹人脈，先填其中一種就可以開始媒合。
              <br />
              兩種都填，才有機會交叉媒合成為超級夥伴
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => router.push("/entry?kind=seek")}
                className="flex-1 bg-gold-600 text-purple-900 font-semibold py-3 rounded-xl"
              >
                新增找人脈
              </button>
              <button
                onClick={() => router.push("/entry?kind=offer")}
                className="flex-1 bg-purple-600 text-white font-semibold py-3 rounded-xl"
              >
                新增介紹人脈
              </button>
            </div>
          </div>
        )}

        {/* 沒有媒合 */}
        {!loading && !noProfile && hasEntries && recommendations.length === 0 && (
          <div className="bg-white rounded-2xl border border-purple-100 p-7 shadow-sm text-center">
            <div className="w-14 h-14 rounded-2xl bg-purple-100 mx-auto mb-4 flex items-center justify-center">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#4A2D8F" strokeWidth="2" strokeLinecap="round">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
            </div>
            <p className="text-base font-semibold text-purple-900 mb-1">目前還沒有媒合到關鍵夥伴</p>
            <p className="text-sm text-gray-500 mb-5 leading-relaxed">
              平台還在累積人脈中。
              <br />
              把條件放寬（不確定的項目選不限），或多登錄幾筆人脈資料
            </p>
            <button
              onClick={() => router.push("/member")}
              className="w-full border border-purple-600 text-purple-600 font-semibold py-3 rounded-xl"
            >
              調整我的人脈資料庫
            </button>
          </div>
        )}

        {/* 篩選 */}
        {!loading && recommendations.length > 0 && (
          <div className="mb-4 bg-white border border-purple-100 p-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["all", "全部"],
                  ["mutual", "只看超級夥伴"],
                  ["new", "只看還沒連繫過"],
                ] as ["all" | "mutual" | "new", string][]
              ).map(([v, label]) => (
                <button
                  key={v}
                  onClick={() => setFilter(v)}
                  aria-pressed={filter === v}
                  className={`px-3 py-1.5 text-sm border ${
                    filter === v ? "bg-purple-900 border-purple-900 text-white" : "bg-white border-purple-100 text-gray-700"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <label htmlFor="ind-filter" className="text-xs text-gray-500 shrink-0">
                產業
              </label>
              <select
                id="ind-filter"
                value={industryFilter}
                onChange={(e) => setIndustryFilter(e.target.value)}
                className="flex-1 text-sm border border-purple-100 bg-white px-2 py-1.5"
              >
                <option value="">全部產業</option>
                {filterGroups.map((g) =>
                  filterParentsOnly ? (
                    <option key={g.label} value={`@${g.label}`}>
                      {g.label}
                    </option>
                  ) : (
                    <optgroup key={g.label} label={g.label}>
                      {g.items.length > 1 && <option value={`@${g.label}`}>{g.label}（整類）</option>}
                      {g.items.map((i) => (
                        <option key={i} value={industryKey(g.label, i)}>
                          {i}
                        </option>
                      ))}
                    </optgroup>
                  )
                )}
              </select>
            </div>
            <div className="mt-2 text-xs text-gray-500">
              {filtering ? `符合篩選 ${filtered.length} 位` : `共 ${recommendations.length} 位`}
              {filtered.length > LIST_LIMIT && `，先列出前 ${LIST_LIMIT} 位`}
            </div>
          </div>
        )}

        {!loading && recommendations.length > 0 && filtered.length === 0 && (
          <div className="bg-white border border-purple-100 p-6 text-center text-sm text-gray-500">
            沒有符合篩選的關鍵夥伴
            <div className="mt-3">
              <button
                onClick={() => {
                  setFilter("all");
                  setIndustryFilter("");
                }}
                className="text-purple-600 underline underline-offset-2"
              >
                清除篩選
              </button>
            </div>
          </div>
        )}

        {/* 推薦清單 */}
        <div className="space-y-4">
          {shown.map((p, idx) => {
            const unlock = unlocks[p.id] || { stage: "idle" };
            const top = idx === 0 && shown.length > 1 && !filtering;

            return (
              <div
                key={p.id}
                className={`bg-white rounded-2xl shadow-sm overflow-hidden border ${
                  top ? "border-gold-400" : "border-purple-100"
                }`}
              >
                {top && (
                  <div className="bg-gold-600 text-purple-900 text-[11px] font-bold tracking-wide px-4 py-1.5">
                    最近登錄人脈資料的一位
                  </div>
                )}

                <div className="p-5">
                  {/* 身份列 */}
                  <div className="flex items-start gap-3">
                    <div className="w-14 h-14 rounded-2xl ek-rich-sm text-white flex items-center justify-center text-xl font-bold shrink-0 shadow-sm">
                      {p.name[0]}
                    </div>
                    <div className="flex-1 min-w-0 pt-0.5">
                      <div className="text-lg font-bold text-purple-900 truncate">{p.name}</div>
                      <div className="text-sm text-gray-500 truncate">
                        {p.company || ""}
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {p.is_verified && (
                          <span className="text-[11px] bg-gold-50 text-gold-900 border border-gold-100 px-2 py-0.5 rounded-full font-medium">
                            已驗證
                          </span>
                        )}
                        {p.mutual ? (
                          <span className="ek-seal">超級夥伴</span>
                        ) : (
                          <span className="ek-tag">關鍵夥伴</span>
                        )}
                        {contacted.has(p.id) && (
                          <span className="text-[11px] text-gray-500 border border-gray-200 px-1.5 py-0.5">已連繫過</span>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0 text-center">
                      <div className="text-[11px] text-gray-500 mb-1">媒合</div>
                      <div className="ek-figure text-3xl text-purple-900">
                        {(p.toMeCount + p.fromMeCount).toLocaleString()}
                      </div>
                      <div className="text-[11px] text-gray-500 mt-1">筆</div>
                    </div>
                  </div>

                  {/* 自我介紹 */}
                  {p.bio && <p className="mt-4 text-sm text-gray-600 leading-relaxed line-clamp-2">{p.bio}</p>}

                  {/* 兩個方向各媒合幾筆 */}
                  <div className="mt-4 space-y-4">
                    <MatchBlock
                      title="他的介紹人脈符合你的找人脈"
                      tone="offer"
                      list={p.toMe}
                      count={p.toMeCount}
                      emptyText="沒有媒合"
                    />
                    <MatchBlock
                      title="他的找人脈符合你的介紹人脈"
                      tone="seek"
                      list={p.fromMe}
                      count={p.fromMeCount}
                      emptyText="沒有媒合"
                    />
                  </div>

                  {/* 對方的詳細資料 */}
                  <button
                    onClick={() => setDetailOpen((prev) => ({ ...prev, [p.id]: !prev[p.id] }))}
                    aria-expanded={!!detailOpen[p.id]}
                    className="mt-4 w-full border border-purple-600 text-purple-600 text-sm font-semibold py-2.5"
                  >
                    {detailOpen[p.id] ? "收合詳細資料" : `看${p.name}的詳細資料`}
                  </button>
                  {detailOpen[p.id] && <MemberDetail p={p} />}

                  {/* 解鎖區 */}
                  <div className="mt-5">
                    {unlock.stage === "idle" && (
                      <button
                        onClick={() => setUnlock(p.id, { stage: "confirm" })}
                        className="w-full bg-gold-600 text-purple-900 font-bold py-3.5 rounded-xl shadow-sm active:scale-[0.99] transition"
                      >
                        立即連繫
                      </button>
                    )}

                    {unlock.stage === "confirm" && (
                      <div className="bg-purple-50 border border-purple-100 rounded-xl p-4">
                        <div className="text-sm font-bold text-purple-900 mb-1.5">
                          立即連繫 {p.name}
                        </div>
                        <p className="text-xs text-gray-500 mb-4 leading-relaxed">
                          取得對方聯絡方式需 <span className="font-bold text-purple-600">{UNLOCK_COST} 點</span>
                          {points != null && (
                            <>
                              ，你目前有 <span className="font-bold text-purple-600">{points} 點</span>
                            </>
                          )}
                          。連繫過的關鍵夥伴之後免費查看，不重複扣點。
                        </p>
                        {kinds[p.id] && (
                          <p className="text-xs text-gray-700 mb-4 -mt-2">
                            {kinds[p.id].length > 0 ? (
                              <>對方已留聯絡方式</>
                            ) : (
                              <span className="text-gold-900 font-semibold">對方目前沒有留聯絡方式，連繫後可能拿不到資料</span>
                            )}
                          </p>
                        )}
                        <div className="flex gap-2">
                          <button
                            onClick={() => setUnlock(p.id, { stage: "idle" })}
                            className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-500 text-sm font-medium"
                          >
                            取消
                          </button>
                          <button
                            onClick={() => handleUnlock(p.id)}
                            className="flex-1 bg-gold-600 text-purple-900 font-bold py-2.5 rounded-xl text-sm"
                          >
                            確認連繫（扣 {UNLOCK_COST} 點）
                          </button>
                        </div>
                      </div>
                    )}

                    {unlock.stage === "loading" && (
                      <div className="bg-purple-50 border border-purple-100 rounded-xl py-3.5 text-center text-sm text-purple-600 font-medium">
                        處理中...
                      </div>
                    )}

                    {unlock.stage === "revealed" && (
                      <div className="bg-purple-900 p-4">
                        <div className="text-[11px] text-purple-100 mb-2">對方的聯絡方式</div>
                        {unlock.contacts.length === 0 ? (
                          <div className="text-sm text-purple-100">對方沒有留下聯絡方式</div>
                        ) : (
                          <div className="space-y-2">
                            {unlock.contacts.map((c) => (
                              <div key={c.label} className="flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="text-[11px] text-purple-100">{c.label}</div>
                                  <div className="font-bold text-gold-400 text-base break-all whitespace-pre-wrap">{c.value}</div>
                                </div>
                                <button
                                  onClick={() => navigator.clipboard.writeText(c.value)}
                                  className="shrink-0 text-sm bg-gold-600 text-purple-900 font-bold px-4 py-2"
                                >
                                  複製
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {unlock.stage === "nopoints" && (
                      <div className="bg-gold-50 border border-gold-100 rounded-xl p-4">
                        <p className="text-sm font-bold text-gold-900 mb-1">信用點數不足</p>
                        <p className="text-xs text-gray-600 mb-3 leading-relaxed">
                          連繫一位需 {UNLOCK_COST} 點。用一杯咖啡的錢，創造無限的機會：100 點 NT$500，可連繫 10
                          位關鍵夥伴。
                        </p>
                        <button
                          onClick={() => router.push("/member")}
                          className="w-full bg-gold-600 text-purple-900 font-bold py-3 rounded-xl text-sm"
                        >
                          前往會員專區加值
                        </button>
                        {refCode && (
                          <div className="mt-3 pt-3 border-t border-gold-100">
                            <p className="text-xs text-gray-600 mb-2 leading-relaxed">
                              或邀請同業加入：每成功一位，你和對方各得 5 點
                            </p>
                            <button
                              onClick={copyShareLink}
                              className="w-full border border-gold-600 text-gold-900 font-semibold py-2.5 rounded-xl text-sm bg-white"
                            >
                              {copiedLink ? "邀請訊息已複製，貼給朋友即可" : "分享邀請給同業"}
                            </button>
                            {inviteFallback && (
                              <InviteTextPanel text={inviteFallback} onClose={() => setInviteFallback(null)} />
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {unlock.stage === "error" && (
                      <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                        <p className="text-sm text-red-600 mb-2">連繫失敗，請稍後再試</p>
                        <button onClick={() => handleUnlock(p.id)} className="text-sm text-purple-600 underline">
                          重試
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* 底部說明 */}
        {!loading && recommendations.length > 0 && (
          <p className="text-center text-xs text-gray-400 mt-7 leading-relaxed">
            一筆 = 一個地區 × 一個產業 × 一個部門 × 一個層級，四項都符合才算媒合一筆。
            <br />
            自動媒合到的關鍵夥伴就是成功配對；找人脈與介紹人脈雙向都媒合的是超級夥伴。連繫過的關鍵夥伴可永久免費查看。
          </p>
        )}
      </div>
    </main>
  );
}
