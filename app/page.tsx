import Link from "next/link";

// 首頁。名詞依《ExKey 品牌知識庫與名詞統一定義》：
// 找人脈、介紹人脈、自動媒合、關鍵夥伴、超級夥伴（交叉媒合）、立即連繫。
// 視覺概念是「人脈存摺」：媒合結果像存摺一樣一筆一筆列出來。

// 示意用的存摺列（非真實會員資料）
const SAMPLE_ROWS = [
  ["新竹市", "半導體", "採購", "經理級"],
  ["新竹市", "半導體", "採購", "高階主管"],
  ["新竹縣", "半導體", "採購", "經理級"],
  ["台南", "半導體", "廠務", "經理級"],
];

const STEPS = [
  {
    title: "登錄找人脈、介紹人脈",
    body: "找人脈是你想認識的關鍵人，介紹人脈是你能介紹的關鍵人。用地區、產業、部門、層級描述，不用寫任何人的姓名。先登錄其中一種就可以開始。",
  },
  {
    title: "自動媒合",
    body: "系統把你的資料和其他會員的資料逐筆比對，四個條件都符合才算媒合一筆，並告訴你和每位關鍵夥伴媒合了幾筆。",
  },
  {
    title: "立即連繫",
    body: "看過對方的詳細資料，確定想談，再按「立即連繫」取得對方的 LINE ID。",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-purple-50">
      {/* 主視覺 */}
      <section className="bg-purple-900 text-white border-b-4 border-gold-600">
        <div className="max-w-5xl mx-auto px-5 pt-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-gold-600 text-purple-900 flex items-center justify-center font-extrabold text-sm">
              EK
            </div>
            <span className="text-lg font-bold tracking-wide">ExKey 關鍵人脈</span>
          </div>
          <Link href="/login" className="text-sm border border-white/40 px-4 py-2 hover:bg-white/10">
            會員登入
          </Link>
        </div>

        <div className="max-w-5xl mx-auto px-5 pt-12 pb-14 grid md:grid-cols-[1.05fr_0.95fr] gap-10 md:gap-12 items-center">
          <div>
            <p className="text-sm text-gold-400 mb-4">業務與廠商的關鍵人脈網</p>
            <h1 className="text-[44px] md:text-[64px] font-extrabold leading-[1.1]">
              沒關係
              <br />
              <span className="text-gold-400">找</span> 關係
            </h1>
            <p className="mt-6 text-base md:text-lg text-purple-100 leading-relaxed max-w-md">
              每個人既是人脈的需求者，也可能是人脈的提供者。登錄你的找人脈與介紹人脈，系統自動媒合出你的關鍵夥伴。
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link
                href="/onboarding"
                className="bg-gold-600 hover:bg-gold-400 text-purple-900 font-bold px-8 py-4 text-center"
              >
                免費開始媒合
              </Link>
              <Link
                href="#how"
                className="border border-white/50 hover:bg-white/10 text-white font-medium px-8 py-4 text-center"
              >
                了解運作方式
              </Link>
            </div>
            <p className="text-sm text-purple-100/80 mt-4">免費註冊，約兩分鐘完成，不需要信用卡</p>
          </div>

          {/* 存摺樣張：自動媒合結果的示意 */}
          <div aria-label="自動媒合結果示意" className="bg-white text-gray-900 border-t-4 border-gold-600">
            <div className="px-4 pt-4 pb-3 flex items-start justify-between gap-3 border-b border-purple-100">
              <div>
                <div className="text-[11px] text-gray-500">自動媒合結果（示意，非真實會員）</div>
                <div className="mt-1 text-lg font-bold text-purple-900">陳先生</div>
                <div className="text-sm text-gray-500">業務・設備代理商</div>
              </div>
              <div className="text-right">
                <span className="ek-seal">超級夥伴</span>
                <div className="mt-2 text-sm text-gray-500">
                  媒合 <span className="ek-figure text-3xl text-purple-900">14</span> 筆
                </div>
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="flex items-baseline justify-between text-[13px] border-l-4 border-purple-600 pl-2.5 mb-2">
                <span className="text-gray-700">他的介紹人脈符合你的找人脈</span>
                <span className="text-gray-500">
                  <span className="font-bold text-purple-900">12</span> 筆
                </span>
              </div>
              <div className="ek-ledger">
                <div className="ek-ledger-head">
                  <span>筆</span>
                  <span>地區</span>
                  <span>產業</span>
                  <span>部門</span>
                  <span>層級</span>
                </div>
                {SAMPLE_ROWS.map((r, i) => (
                  <div key={i} className="ek-ledger-row">
                    <span>{i + 1}</span>
                    <span>{r[0]}</span>
                    <span>{r[1]}</span>
                    <span>{r[2]}</span>
                    <span>{r[3]}</span>
                  </div>
                ))}
                <div className="px-2 py-1.5 text-[11px] text-gray-500 border-t border-dashed border-purple-100">
                  其餘 8 筆略
                </div>
              </div>
              <div className="flex items-baseline justify-between text-[13px] border-l-4 border-gold-600 pl-2.5 mt-3">
                <span className="text-gray-700">他的找人脈符合你的介紹人脈</span>
                <span className="text-gray-500">
                  <span className="font-bold text-purple-900">2</span> 筆
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 運作方式 */}
      <section id="how" className="max-w-5xl mx-auto px-5 py-14">
        <h2 className="text-2xl md:text-3xl font-bold text-purple-900">三個步驟找到關鍵夥伴</h2>
        <ol className="mt-8 border-t-2 border-purple-900">
          {STEPS.map((s, i) => (
            <li key={s.title} className="grid grid-cols-[3rem_1fr] md:grid-cols-[5rem_16rem_1fr] gap-x-4 py-6 border-b border-purple-100">
              <div className="ek-figure text-4xl md:text-5xl text-gold-600">{i + 1}</div>
              <h3 className="text-lg font-bold text-gray-900 self-center">{s.title}</h3>
              <p className="col-start-2 md:col-start-3 text-sm text-gray-600 leading-relaxed mt-2 md:mt-0 self-center max-w-xl">
                {s.body}
              </p>
            </li>
          ))}
        </ol>

        <p className="text-sm text-gray-600 mt-6 leading-relaxed max-w-2xl">
          你的 LINE ID 不會公開顯示，只有對你按下「立即連繫」的會員看得到。平台不會把你的個人資料出售或提供給無關的第三人，詳見
          <Link href="/terms" className="text-purple-600 underline mx-0.5">
            隱私權政策
          </Link>
          。
        </p>
      </section>

      {/* 關鍵夥伴與超級夥伴 */}
      <section className="bg-white border-y border-purple-100">
        <div className="max-w-5xl mx-auto px-5 py-14 grid md:grid-cols-2 gap-8">
          <div className="border-l-4 border-purple-600 pl-5">
            <span className="ek-tag">關鍵夥伴</span>
            <p className="mt-3 text-sm text-gray-700 leading-relaxed">
              有一個方向媒合的會員：他的介紹人脈符合你的找人脈，或他的找人脈符合你的介紹人脈。
            </p>
          </div>
          <div className="border-l-4 border-seal pl-5">
            <span className="ek-seal">超級夥伴</span>
            <p className="mt-3 text-sm text-gray-700 leading-relaxed">
              兩個方向都媒合，也就是交叉媒合：你們各自能介紹對方想找的關鍵人。
            </p>
          </div>
        </div>
      </section>

      {/* 為誰打造 */}
      <section className="max-w-5xl mx-auto px-5 py-14">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-purple-900 text-white p-6 border-l-4 border-gold-600">
            <h3 className="font-bold text-gold-400 mb-2">如果你是業務</h3>
            <p className="text-sm text-purple-100 leading-relaxed">
              你有客戶通路，想找好產品代理。登錄找人脈，讓能介紹廠商窗口的會員找到你。
            </p>
          </div>
          <div className="bg-gold-100 p-6 border-l-4 border-purple-900">
            <h3 className="font-bold text-purple-900 mb-2">如果你是廠商</h3>
            <p className="text-sm text-gray-800 leading-relaxed">
              你有好產品，想打進市場。登錄找人脈，讓有通路、有客戶關係的業務找到你。
            </p>
          </div>
        </div>

        <div className="mt-12">
          <Link
            href="/onboarding"
            className="inline-block bg-purple-900 hover:bg-purple-600 text-white font-bold px-10 py-4"
          >
            免費開始媒合
          </Link>
        </div>
      </section>

      {/* 頁尾 */}
      <footer className="bg-purple-900 text-purple-100 text-sm">
        <div className="max-w-5xl mx-auto px-5 py-8 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>© 2026 ExKey 關鍵人脈・關鍵人脈資訊股份有限公司</div>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/terms" className="underline hover:text-white">
              服務條款與隱私權政策
            </Link>
            <span>
              聯絡我們：
              <a href="mailto:exkey.app@gmail.com" className="underline hover:text-white">
                exkey.app@gmail.com
              </a>
            </span>
          </div>
        </div>
      </footer>
    </main>
  );
}
