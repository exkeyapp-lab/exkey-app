"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { type NetworkEntry } from "@/lib/types";
import { entryCount, entrySummary, matchAll, totalCount } from "@/lib/match";

interface DailyCount {
  day: string;
  count: number;
}
interface Overview {
  total_members: number;
  total_unlocks: number;
  daily: DailyCount[];
}
interface MemberRow {
  id: string;
  name: string;
  email: string | null;
  role: string;
  points: number;
  created_at: string;
  unlocked_times: number;
}
interface UnlockRow {
  created_at: string;
  unlocker_name: string;
  target_name: string;
}
interface TopupRow {
  id: string;
  created_at: string;
  name: string | null;
  email: string | null;
  amount_ntd: number;
  bank_last5: string | null;
}
interface InvoiceInfo {
  email: string | null;
  name: string | null;
  tax_id: string | null;
  title: string | null;
  address: string | null;
}
interface ReferralRow {
  created_at: string;
  referrer: string;
  referrer_email: string | null;
  referred: string;
  referred_email: string | null;
  awarded: boolean;
}

// 後台人脈資料：資料庫回來的一筆人脈資料
interface AdminEntry {
  profile_id: string;
  name: string | null;
  company: string | null;
  email: string | null;
  is_active: boolean;
  entry_id: string;
  kind: "seek" | "offer";
  industries: string[] | null;
  regions: string[] | null;
  departments: string[] | null;
  level: number | null;
  note: string | null;
  created_at: string;
}
// 後台會員基本資料：資料庫回來的一筆
interface AdminProfile {
  profile_id: string;
  name: string | null;
  company: string | null;
  bio: string | null;
  role: string | null;
  line_id: string | null;
  email: string | null;
  is_active: boolean;
  points: number | null;
  created_at: string;
}
// 和某一位會員媒合的筆數
interface PartnerCount {
  profile_id: string;
  name: string;
  toHim: number; // 別人能介紹他要找的
  fromHim: number; // 他能介紹別人要找的
}
// 下拉清單裡的一位會員
interface MemberDetail {
  profile_id: string;
  name: string;
  company: string;
  email: string;
  is_active: boolean;
  entries: NetworkEntry[];
  seekCount: number; // 找人脈展開後的筆數
  offerCount: number; // 介紹人脈展開後的筆數
  partners: PartnerCount[]; // 和哪些會員媒合、各幾筆
  matchedTotal: number; // 媒合的總筆數
  bio?: string | null;
  role?: string | null;
  line_id?: string | null;
  points?: number | null;
  created_at?: string | null;
}

function roleText(r: string | null | undefined): string {
  return r === "sales" ? "業務" : r === "vendor" ? "廠商" : r === "both" ? "業務兼廠商" : "";
}

function toEntry(e: AdminEntry): NetworkEntry {
  return {
    id: e.entry_id,
    profile_id: e.profile_id,
    kind: e.kind,
    industries: e.industries || [],
    regions: e.regions || [],
    departments: e.departments || [],
    level: e.level || 0,
    note: e.note,
    created_at: e.created_at,
  };
}

// 把人脈資料依會員分組，算出每位會員自己的筆數，以及和其他「媒合中」會員媒合的筆數
function buildMembers(list: AdminEntry[], profiles: AdminProfile[] | null): MemberDetail[] {
  const map = new Map<string, MemberDetail>();
  const blank = (id: string, name: string | null, company: string | null, email: string | null, active: boolean): MemberDetail => ({
    profile_id: id,
    name: name || "（未命名）",
    company: company || "",
    email: email || "",
    is_active: active,
    entries: [],
    seekCount: 0,
    offerCount: 0,
    partners: [],
    matchedTotal: 0,
  });

  // 有基本資料函式時，沒填人脈資料的會員也列出來
  (profiles || []).forEach((p) => {
    const m = blank(p.profile_id, p.name, p.company, p.email, p.is_active);
    m.bio = p.bio;
    m.role = p.role;
    m.line_id = p.line_id;
    m.points = p.points;
    m.created_at = p.created_at;
    map.set(p.profile_id, m);
  });
  list.forEach((e) => {
    let m = map.get(e.profile_id);
    if (!m) {
      m = blank(e.profile_id, e.name, e.company, e.email, e.is_active);
      map.set(e.profile_id, m);
    }
    const entry = toEntry(e);
    m.entries.push(entry);
    if (entry.kind === "seek") m.seekCount += entryCount(entry);
    else m.offerCount += entryCount(entry);
  });

  const all = Array.from(map.values());
  // 媒合只算媒合中的會員（已停用的不會出現在任何人的名單裡）
  const active = all.filter((m) => m.is_active && m.entries.length > 0);
  active.forEach((m) => {
    const mySeeks = m.entries.filter((e) => e.kind === "seek");
    const myOffers = m.entries.filter((e) => e.kind === "offer");
    active.forEach((o) => {
      if (o.profile_id === m.profile_id) return;
      const toHim = totalCount(matchAll(mySeeks, o.entries.filter((e) => e.kind === "offer")));
      const fromHim = totalCount(matchAll(o.entries.filter((e) => e.kind === "seek"), myOffers));
      if (toHim + fromHim > 0) {
        m.partners.push({ profile_id: o.profile_id, name: o.name, toHim, fromHim });
        m.matchedTotal += toHim + fromHim;
      }
    });
    m.partners.sort((a, b) => b.toHim + b.fromHim - (a.toHim + a.fromHim));
  });
  return all;
}

function fmtDate(iso: string): string {
  return iso.slice(0, 10);
}

export default function Admin() {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [unlockLogs, setUnlockLogs] = useState<UnlockRow[]>([]);
  const [topups, setTopups] = useState<TopupRow[]>([]);
  const [referrals, setReferrals] = useState<ReferralRow[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [myEmail, setMyEmail] = useState("");
  const [activeMap, setActiveMap] = useState<Record<string, boolean> | null>(null);
  const [showInactive, setShowInactive] = useState(false);
  const [invoiceByEmail, setInvoiceByEmail] = useState<Record<string, InvoiceInfo>>({});
  const [details, setDetails] = useState<MemberDetail[]>([]);
  const [openDetail, setOpenDetail] = useState<string | null>(null);
  const [detailsReady, setDetailsReady] = useState(false);

  async function loadAll() {
    const [ov, mem, ul, tp, rf, st, iv, ne, mp] = await Promise.all([
      supabase.rpc("admin_overview"),
      supabase.rpc("admin_members"),
      supabase.rpc("admin_unlock_logs"),
      supabase.rpc("admin_topup_requests"),
      supabase.rpc("admin_referrals"),
      supabase.rpc("admin_member_status"),
      supabase.rpc("admin_invoice_info"),
      supabase.rpc("admin_network_entries"),
      supabase.rpc("admin_member_profiles"),
    ]);
    if (ov.error || mem.error || ul.error || tp.error) {
      setDenied(true);
      setLoading(false);
      return;
    }
    setOverview(ov.data as Overview);
    setMembers((mem.data as MemberRow[]) || []);
    setUnlockLogs((ul.data as UnlockRow[]) || []);
    setTopups((tp.data as TopupRow[]) || []);
    // 推薦紀錄函式還沒建（SQL 沒跑）時不擋整頁
    setReferrals(rf.error ? [] : ((rf.data as ReferralRow[]) || []));
    // 停用狀態函式還沒建（SQL 沒跑）時，列表照舊全部顯示
    if (!st.error && Array.isArray(st.data)) {
      const map: Record<string, boolean> = {};
      (st.data as { id: string; is_active: boolean }[]).forEach((r) => (map[r.id] = r.is_active));
      setActiveMap(map);
    }
    // 發票資料（SQL 沒跑時不擋整頁）
    if (!iv.error && Array.isArray(iv.data)) {
      const map: Record<string, InvoiceInfo> = {};
      (iv.data as InvoiceInfo[]).forEach((r) => {
        if (r.email) map[r.email] = r;
      });
      setInvoiceByEmail(map);
    }
    // 人脈明細（SQL 沒跑時不擋整頁）
    if (!ne.error && Array.isArray(ne.data)) {
      // 會員基本資料函式還沒建（SQL 沒跑）時，清單只列有人脈資料的會員
      setDetails(
        buildMembers(ne.data as AdminEntry[], !mp.error && Array.isArray(mp.data) ? (mp.data as AdminProfile[]) : null)
      );
      setDetailsReady(true);
    }
    setLoading(false);
  }

  useEffect(() => {
    async function init() {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        router.replace("/login");
        return;
      }
      setMyEmail(userData.user.email || "");
      loadAll();
    }
    init();
  }, []);

  async function addPoints(profileId: string, amount: number, note: string) {
    setBusyId(profileId);
    const { error } = await supabase.rpc("admin_add_points", {
      p_profile: profileId,
      p_amount: amount,
      p_note: note,
    });
    setBusyId(null);
    if (error) {
      alert("加點失敗：" + error.message);
      return;
    }
    loadAll();
  }

  function customAdd(profileId: string) {
    const raw = window.prompt("要加多少點？（可輸入負數扣點）", "100");
    if (raw == null) return;
    const amount = parseInt(raw, 10);
    if (isNaN(amount) || amount === 0) {
      alert("請輸入有效數字");
      return;
    }
    const note = window.prompt("備註（會寫進點數流水帳）", "管理員調整") || "管理員調整";
    addPoints(profileId, amount, note);
  }

  async function handleTopup(id: string, approve: boolean) {
    if (!window.confirm(approve ? "確認已收到匯款並加點？" : "確定拒絕此筆申請？")) return;
    setBusyId(id);
    const { error } = await supabase.rpc("admin_handle_topup", {
      p_request: id,
      p_approve: approve,
    });
    setBusyId(null);
    if (error) {
      alert("處理失敗：" + error.message);
      return;
    }
    loadAll();
  }

  // 產出「最近 14 個日曆天」的連續日期串，沒有註冊的日子補 0，
  // 避免長條圖只畫有資料的日期、日期軸斷裂
  function lastNDays(n: number): string[] {
    const out: string[] = [];
    const now = new Date();
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      out.push(`${d.getFullYear()}-${mm}-${dd}`);
    }
    return out;
  }

  const activeMembers = activeMap ? members.filter((m) => activeMap[m.id] !== false) : members;
  const inactiveMembers = activeMap ? members.filter((m) => activeMap[m.id] === false) : [];

  const countByDay = new Map((overview ? overview.daily : []).map((d) => [d.day, d.count]));
  const recentDays: DailyCount[] = lastNDays(14).map((day) => ({
    day,
    count: countByDay.get(day) ?? 0,
  }));
  const maxCount = Math.max(1, ...recentDays.map((d) => d.count));

  return (
    <main className="min-h-screen bg-purple-50 px-4 py-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-purple-900 rounded-full flex items-center justify-center text-gold-400 font-bold text-sm">
              EK
            </div>
            <span className="text-lg font-bold text-purple-900">ExKey 管理後台</span>
          </Link>
          <div className="flex items-center gap-3">
            {myEmail && <span className="text-xs text-gray-400">{myEmail}</span>}
            <button onClick={() => router.push("/member")} className="text-sm text-gray-500 underline">
              回會員專區
            </button>
          </div>
        </div>

        {loading && <div className="text-center py-12 text-gray-400">載入中...</div>}

        {!loading && denied && (
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm text-center text-gray-600">
            此頁僅限管理員使用
            {myEmail && <p className="text-xs text-gray-400 mt-2">目前登入：{myEmail}</p>}
          </div>
        )}

        {!loading && !denied && overview && (
          <div className="space-y-6">
            {/* 總覽 */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {activeMap ? activeMembers.length : overview.total_members}
                </div>
                <div className="text-xs text-gray-400 mt-1">
                  {activeMap ? "媒合中會員" : "總會員數"}
                  {activeMap && inactiveMembers.length > 0 && (
                    <span className="block text-[10px] text-gray-300">另有 {inactiveMembers.length} 筆已停用</span>
                  )}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm text-center">
                <div className="text-2xl font-bold text-gold-900">{overview.total_unlocks}</div>
                <div className="text-xs text-gray-400 mt-1">累計連繫次數</div>
              </div>
            </div>

            {/* 每日新增長條圖 */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
              <div className="text-sm font-semibold text-gray-900 mb-3">每日新增會員（近 14 天）</div>
              {recentDays.length === 0 ? (
                <p className="text-xs text-gray-400">尚無資料</p>
              ) : (
                <div className="flex items-end gap-1 h-36">
                  {recentDays.map((d) => (
                    <div key={d.day} className="flex-1 flex flex-col items-center justify-end h-full">
                      <div className="text-[10px] text-gray-500 mb-0.5">{d.count > 0 ? d.count : ""}</div>
                      <div
                        className="w-full bg-purple-600 rounded-t"
                        style={{ height: `${(d.count / maxCount) * 100}%`, minHeight: "3px" }}
                      />
                      <div className="text-[9px] text-gray-400 mt-1">
                        {recentDays.indexOf(d) % 2 === 0 ? d.day.slice(5) : ""}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 加值申請待處理 */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
              <div className="text-sm font-semibold text-gray-900 mb-3">
                加值申請待處理{topups.length > 0 && <span className="ml-2 text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full">{topups.length} 筆</span>}
              </div>
              {topups.length === 0 ? (
                <p className="text-xs text-gray-400">目前沒有待處理的申請</p>
              ) : (
                <div className="space-y-3">
                  {topups.map((t) => (
                    <div key={t.id} className="border border-gray-100 rounded-xl p-3">
                      <div className="text-sm font-medium text-gray-900">
                        {t.name || "（未建檔）"} <span className="text-xs text-gray-400">{t.email}</span>
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        NT${t.amount_ntd}・帳號末五碼 {t.bank_last5 || "—"}・{fmtDate(t.created_at)}
                      </div>
                      {t.email && invoiceByEmail[t.email] ? (
                        <div className="text-xs text-gray-600 mt-1.5 bg-gold-50 border border-gold-100 rounded-lg p-2 leading-relaxed">
                          <span className="font-semibold text-gold-900">發票：</span>
                          {invoiceByEmail[t.email].tax_id ? `統編 ${invoiceByEmail[t.email].tax_id}・` : "個人（無統編）・"}
                          {invoiceByEmail[t.email].title ? `抬頭 ${invoiceByEmail[t.email].title}・` : ""}
                          寄至 {invoiceByEmail[t.email].address || "（未填地址）"}
                        </div>
                      ) : (
                        <div className="text-[11px] text-gray-400 mt-1.5">未填發票資料</div>
                      )}
                      <div className="flex gap-2 mt-2">
                        <button
                          disabled={busyId === t.id}
                          onClick={() => handleTopup(t.id, true)}
                          className="flex-1 bg-green-600 disabled:bg-gray-300 text-white text-sm py-1.5 rounded-lg"
                        >
                          已收款，加點
                        </button>
                        <button
                          disabled={busyId === t.id}
                          onClick={() => handleTopup(t.id, false)}
                          className="px-4 border border-gray-200 text-gray-500 text-sm py-1.5 rounded-lg"
                        >
                          拒絕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 會員列表 */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
              <div className="text-sm font-semibold text-gray-900 mb-3">
                {activeMap ? `媒合中會員（${activeMembers.length}）` : `會員列表（${members.length}）`}
              </div>
              {activeMembers.length === 0 && <p className="text-xs text-gray-400">目前沒有媒合中的會員</p>}
              <div className="space-y-3">
                {activeMembers.map((m) => (
                  <div key={m.id} className="border border-gray-100 rounded-xl p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {m.name}
                          <span className="ml-2 text-xs text-gray-400">
                            {m.role === "sales" ? "業務" : m.role === "vendor" ? "廠商" : "業務+廠商"}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">{m.email || "（未綁帳號）"}</div>
                        <div className="text-xs text-gray-400 mt-0.5">
                          {fmtDate(m.created_at)}・{m.points} 點・被連繫 {m.unlocked_times} 次
                        </div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <button
                          disabled={busyId === m.id}
                          onClick={() => addPoints(m.id, 100, "管理員贈點")}
                          className="text-xs bg-gold-600 disabled:bg-gray-300 text-purple-900 font-semibold px-3 py-1.5 rounded-lg"
                        >
                          +100（贈點）
                        </button>
                        <button
                          disabled={busyId === m.id}
                          onClick={() => customAdd(m.id)}
                          className="text-xs border border-gray-200 text-gray-500 px-3 py-1.5 rounded-lg"
                        >
                          自訂
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {inactiveMembers.length > 0 && (
                <div className="mt-4 pt-3 border-t border-gray-100">
                  <button
                    onClick={() => setShowInactive((v) => !v)}
                    className="text-xs text-gray-500 underline"
                  >
                    {showInactive ? "收起" : "展開"}已停用的檔案（{inactiveMembers.length}）
                  </button>
                  <p className="text-[10px] text-gray-400 mt-1">
                    已停用的檔案不會出現在任何人的媒合名單裡，資料保留供對帳
                  </p>
                  {showInactive && (
                    <div className="space-y-2 mt-3">
                      {inactiveMembers.map((m) => (
                        <div key={m.id} className="border border-gray-100 rounded-xl p-3 bg-gray-50 opacity-70">
                          <div className="text-sm text-gray-700">
                            {m.name}
                            <span className="ml-2 text-[10px] bg-gray-200 text-gray-500 px-1.5 py-0.5 rounded">已停用</span>
                          </div>
                          <div className="text-xs text-gray-500 mt-0.5">{m.email || "（未綁帳號）"}</div>
                          <div className="text-xs text-gray-400 mt-0.5">
                            {fmtDate(m.created_at)}・{m.points} 點・被連繫 {m.unlocked_times} 次
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 會員資料與媒合筆數：下拉清單選會員 */}
            {detailsReady && (
              <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
                <div className="text-sm font-semibold text-gray-900 mb-1">會員資料與媒合筆數（{details.length} 位）</div>
                <p className="text-[11px] text-gray-400 mb-3 leading-relaxed">
                  從下拉清單選一位會員，看他的基本資料、填了幾筆、和其他會員媒合幾筆。一筆 = 一個地區 × 一個產業 × 一個部門 × 一個層級，四項都符合才算媒合一筆
                </p>
                {details.length === 0 ? (
                  <p className="text-xs text-gray-400">還沒有任何會員</p>
                ) : (
                  <div className="space-y-3">
                    <select
                      value={openDetail || ""}
                      onChange={(e) => setOpenDetail(e.target.value || null)}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 focus:border-purple-600 outline-none"
                    >
                      <option value="">請選擇會員（共 {details.length} 位）</option>
                      {details.map((m) => (
                        <option key={m.profile_id} value={m.profile_id}>
                          {m.name}
                          {m.company ? `・${m.company}` : ""}
                          {`（媒合 ${m.matchedTotal.toLocaleString()} 筆）`}
                          {m.is_active ? "" : "［已停用］"}
                        </option>
                      ))}
                    </select>
                    {details
                      .filter((m) => m.profile_id === openDetail)
                      .map((m) => (
                        <div key={m.profile_id} className="border border-gray-100 rounded-xl overflow-hidden">
                          {/* 基本資料 */}
                          <div className="p-3 text-xs space-y-1 leading-relaxed">
                            <div className="text-sm font-semibold text-gray-900">
                              {m.name}
                              {!m.is_active && (
                                <span className="ml-2 text-[10px] bg-gray-200 text-gray-500 px-1.5 py-0.5 rounded font-normal">
                                  已停用
                                </span>
                              )}
                            </div>
                            <div>
                              <span className="text-gray-400">公司：</span>
                              {m.company || "未填"}
                            </div>
                            {roleText(m.role) && (
                              <div>
                                <span className="text-gray-400">身份：</span>
                                {roleText(m.role)}
                              </div>
                            )}
                            <div>
                              <span className="text-gray-400">Email：</span>
                              {m.email || "未綁帳號"}
                            </div>
                            {m.line_id !== undefined && (
                              <div>
                                <span className="text-gray-400">LINE ID：</span>
                                {m.line_id || "未填"}
                              </div>
                            )}
                            {m.bio && (
                              <div>
                                <span className="text-gray-400">自我介紹：</span>
                                {m.bio}
                              </div>
                            )}
                            <div className="text-gray-500 pt-1">
                              {m.created_at ? `${fmtDate(m.created_at)} 註冊` : ""}
                              {typeof m.points === "number" ? `・${m.points} 點` : ""}
                            </div>
                          </div>

                          {/* 筆數 */}
                          <div className="border-t border-gray-100 bg-gray-50 p-3">
                            <div className="grid grid-cols-3 gap-2 text-center">
                              <div className="bg-white rounded-lg py-2">
                                <div className="text-base font-bold text-gold-900">{m.seekCount.toLocaleString()}</div>
                                <div className="text-[10px] text-gray-400 mt-0.5">找人脈筆數</div>
                              </div>
                              <div className="bg-white rounded-lg py-2">
                                <div className="text-base font-bold text-purple-600">{m.offerCount.toLocaleString()}</div>
                                <div className="text-[10px] text-gray-400 mt-0.5">介紹人脈筆數</div>
                              </div>
                              <div className="bg-white rounded-lg py-2">
                                <div className="text-base font-bold text-purple-900">{m.matchedTotal.toLocaleString()}</div>
                                <div className="text-[10px] text-gray-400 mt-0.5">媒合筆數</div>
                              </div>
                            </div>

                            {/* 和誰媒合、各幾筆 */}
                            <div className="mt-3">
                              <div className="text-[11px] font-semibold text-gray-500 mb-1">
                                媒合的會員（{m.partners.length} 位）
                              </div>
                              {m.partners.length === 0 ? (
                                <p className="text-xs text-gray-400">
                                  {!m.is_active
                                    ? "已停用的會員不參與媒合"
                                    : m.entries.length === 0
                                    ? "這位會員還沒有登錄任何人脈資料，不會出現在別人的自動媒合名單裡"
                                    : "目前沒有和任何會員媒合"}
                                </p>
                              ) : (
                                <div className="space-y-1">
                                  {m.partners.map((pt) => (
                                    <div key={pt.profile_id} className="flex items-center justify-between text-xs bg-white rounded-lg px-2.5 py-1.5">
                                      <span className="text-gray-900 truncate">{pt.name}</span>
                                      <span className="text-gray-500 shrink-0 ml-2">
                                        共 <span className="font-semibold text-purple-900">{(pt.toHim + pt.fromHim).toLocaleString()}</span> 筆
                                        <span className="text-gray-400">
                                          （對方能介紹 {pt.toHim.toLocaleString()}／對方在找 {pt.fromHim.toLocaleString()}）
                                        </span>
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* 他填了什麼（一筆人脈資料一行，不展開） */}
                            {m.entries.length > 0 && (
                              <div className="mt-3">
                                <div className="text-[11px] font-semibold text-gray-500 mb-1">他登錄的人脈資料（{m.entries.length} 筆）</div>
                                <div className="space-y-1">
                                  {m.entries.map((e) => (
                                    <div key={e.id} className="text-xs bg-white rounded-lg px-2.5 py-1.5 leading-relaxed">
                                      <span className={`font-semibold mr-1.5 ${e.kind === "seek" ? "text-gold-900" : "text-purple-600"}`}>
                                        {e.kind === "seek" ? "找" : "介紹"}
                                      </span>
                                      <span className="text-gray-700">{entrySummary(e)}</span>
                                      <span className="text-gray-400 ml-1.5">{entryCount(e).toLocaleString()} 筆</span>
                                      {e.note && <div className="text-gray-500 mt-0.5">「{e.note}」</div>}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* 推薦紀錄 */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
              <div className="text-sm font-semibold text-gray-900 mb-3">推薦紀錄（{referrals.length}）</div>
              {referrals.length === 0 ? (
                <p className="text-xs text-gray-400">尚無紀錄</p>
              ) : (
                <div className="space-y-2">
                  {referrals.map((r, i) => (
                    <div key={i} className="text-xs border-b border-gray-50 pb-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">
                          <span className="font-medium text-gray-900">{r.referrer}</span> 推薦了{" "}
                          <span className="font-medium text-gray-900">{r.referred}</span>
                        </span>
                        <span className="text-gray-400">{fmtDate(r.created_at)}</span>
                      </div>
                      <div className="flex justify-between mt-0.5 text-gray-400">
                        <span className="truncate">
                          {r.referrer_email || "—"} → {r.referred_email || "—"}
                        </span>
                        <span className={r.awarded ? "text-green-600" : "text-gray-400"}>
                          {r.awarded ? "已發點" : "超過上限未發點"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 解鎖流水 */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
              <div className="text-sm font-semibold text-gray-900 mb-3">立即連繫紀錄（近 100 筆）</div>
              {unlockLogs.length === 0 ? (
                <p className="text-xs text-gray-400">尚無紀錄</p>
              ) : (
                <div className="space-y-1.5">
                  {unlockLogs.map((u, i) => (
                    <div key={i} className="text-xs text-gray-600 flex justify-between border-b border-gray-50 pb-1.5">
                      <span>
                        <span className="font-medium">{u.unlocker_name}</span> 連繫了{" "}
                        <span className="font-medium">{u.target_name}</span>
                      </span>
                      <span className="text-gray-400">{fmtDate(u.created_at)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
