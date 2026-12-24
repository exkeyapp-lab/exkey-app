"use client";

// 產業選擇器（註冊、編輯人脈資料共用）。
// 72 個母分類預設收合，點開才看到子分類；可以用關鍵字找。
// selected 裡放的是「母分類｜子分類」完整名稱，空陣列 = 不限。

import { useMemo, useState } from "react";
import { INDUSTRY_GROUPS, groupKeys, industryKey, industryName, toggleIndustryGroup } from "@/lib/types";

export default function IndustryPicker({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [q, setQ] = useState("");
  const kw = q.trim().toLowerCase();

  // 有關鍵字時：母分類名稱符合 → 整類列出；否則只列符合的子分類
  const visible = useMemo(() => {
    if (!kw) return INDUSTRY_GROUPS.map((g) => ({ g, items: g.items }));
    return INDUSTRY_GROUPS.map((g) => ({
      g,
      items: g.label.toLowerCase().includes(kw) ? g.items : g.items.filter((i) => i.toLowerCase().includes(kw)),
    })).filter((x) => x.items.length > 0);
  }, [kw]);

  function toggle(key: string) {
    onChange(selected.includes(key) ? selected.filter((x) => x !== key) : [...selected, key]);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onChange([])}
          className={`px-4 py-2 text-sm border transition ${
            selected.length === 0
              ? "bg-purple-600 border-purple-600 text-white"
              : "bg-white border-gray-200 text-gray-600 hover:border-purple-400"
          }`}
        >
          不限
        </button>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="輸入關鍵字找產業，例：半導體、醫療、貿易"
          aria-label="用關鍵字找產業"
          className="flex-1 min-w-[12em] px-3 py-2 text-sm border border-gray-200 bg-white focus:border-purple-600 outline-none"
        />
      </div>

      {selected.length > 0 && (
        <div className="mt-3 border border-purple-100 bg-purple-50 p-3">
          <div className="text-xs text-gray-500 mb-2">已選 {selected.length} 項（點一下可取消）</div>
          <div className="flex flex-wrap gap-1.5">
            {selected.slice(0, 30).map((k) => (
              <button
                type="button"
                key={k}
                onClick={() => toggle(k)}
                className="px-2.5 py-1 text-xs bg-purple-600 text-white"
              >
                {industryName(k)} ×
              </button>
            ))}
            {selected.length > 30 && <span className="text-xs text-gray-500 py-1">…還有 {selected.length - 30} 項</span>}
          </div>
        </div>
      )}

      {/* 72 個母分類放在固定高度的框裡捲動，頁面不會被拉得很長 */}
      <div className="mt-3 border border-gray-200 bg-white divide-y divide-gray-100 max-h-80 overflow-y-auto">
        {visible.length === 0 && (
          <div className="p-4 text-sm text-gray-500">
            找不到「{q.trim()}」。換個字試試，或選最接近的一項，再到補充說明寫清楚。
          </div>
        )}
        {visible.map(({ g, items }) => {
          const keys = groupKeys(g);
          const picked = keys.filter((k) => selected.includes(k)).length;
          const all = picked === keys.length;
          const isOpen = kw ? true : !!open[g.label];
          return (
            <div key={g.label}>
              <button
                type="button"
                onClick={() => setOpen((o) => ({ ...o, [g.label]: !o[g.label] }))}
                aria-expanded={isOpen}
                className="w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-purple-50"
              >
                <span className={`text-sm ${picked > 0 ? "font-bold text-purple-900" : "text-gray-800"}`}>{g.label}</span>
                <span className="shrink-0 text-xs text-gray-500">
                  {picked > 0 ? (all ? "整類已選" : `已選 ${picked}／${keys.length}`) : `${keys.length} 項`}
                  {!kw && <span className="ml-2 text-gray-400">{isOpen ? "收合" : "展開"}</span>}
                </span>
              </button>
              {isOpen && (
                <div className="px-3 pb-3">
                  {g.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onChange(toggleIndustryGroup(selected, keys))}
                      className={`mb-2 px-3 py-1 text-xs border transition ${
                        all
                          ? "bg-gold-600 border-gold-600 text-purple-900 font-semibold"
                          : "bg-white border-gold-400 text-gold-900"
                      }`}
                    >
                      {all ? "取消整類" : "整類全選"}
                    </button>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {items.map((it) => {
                      const k = industryKey(g.label, it);
                      const on = selected.includes(k);
                      return (
                        <button
                          type="button"
                          key={k}
                          onClick={() => toggle(k)}
                          aria-pressed={on}
                          className={`px-3 py-1.5 text-sm border transition ${
                            on
                              ? "bg-purple-600 border-purple-600 text-white"
                              : "bg-white border-gray-200 text-gray-600 hover:border-purple-400"
                          }`}
                        >
                          {it}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
