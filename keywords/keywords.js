// 第2步 關鍵字：產生關鍵字 → 試著搜尋 → 太廣或太窄時調整
(() => {
  const $ = id => document.getElementById(id), blank = t => !String(t || "").trim();
  const all = AR.load(), T = all.topic || {}, R = T.result || {}, F = T.frame || {};
  const S = all.keywords = Object.assign({ topic: "", rq: "", X: "", dv: "", stage: 0 }, all.keywords), save = () => AR.save(all);
  const msg = (id, t, ok) => { $(id).textContent = t || ""; $(id).classList.toggle("ok", !!ok); };
  // 還沒產生關鍵字之前，欄位跟著第1步的結果；研究問題改過時也更新
  const from = { topic: T.topic, rq: R.rq, X: F.X, dv: R.dv };
  if (T.done && S.src !== R.rq) { Object.keys(from).forEach(k => { if (from[k]) S[k] = from[k]; }); S.src = R.rq; save(); }
  document.querySelectorAll(".ai").forEach(AR.aiLinks);
  $("noTopic").hidden = !!T.done;

  const news = () => ((all.lit || {}).kws || []).filter(Boolean);
  const FORMAT = () => `只輸出以下各行，每項一行：
【英文關鍵字】研究主題、依變數、自變數各 2–4 個，以「；」分隔
【中文關鍵字】研究主題、依變數、自變數各 2–4 個，以「；」分隔
【Google Scholar】英文檢索字串，只放研究主題與依變數兩個概念
【Google Scholar 加自變數】英文檢索字串，放研究主題、依變數與自變數三個概念
【Google Scholar Labs】一句完整的英文研究問題
【中文資料庫】2–3 組，每組 2 個核心詞，以空格分隔，組間以「；」分隔

規則：
1. 只用學術文獻的篇名或關鍵詞實際使用的用語，不自創複合詞；不確定者在【英文關鍵字】或【中文關鍵字】標「（待確認）」，不要放進檢索字串。
2. 英文檢索字串：片語加雙引號，同義詞以 OR 連接並放進括號，不同概念以空格連接；不使用萬用字元（*），總長度不超過 256 個字元。
3. 「消費者」「大學生」這類太廣的對象，以及「問卷」「量表」，不放進檢索字串。
4. 不得列出任何文獻、作者或年份，也不要加開頭與結尾。`;
  const info = () => `研究主題：${S.topic.trim()}\n研究問題：${S.rq.trim()}\n自變數（暫定）：${S.X.trim() || "尚未決定"}\n依變數：${S.dv.trim()}`;
  const prompt = () => `你是商業管理領域的教授，要幫研究生找出檢索文獻用的關鍵字。\n${info()}\n\n${FORMAT()}`;
  const fixPrompt = () => `我用下面的檢索字串試著搜尋，結果${S.fb === "wide" ? "太多不相關的文獻，請改用更精確的用語縮小範圍" : "太少，請改用較常見或較寬的用語擴大範圍"}。
${info()}

目前的檢索字串：
【Google Scholar】${S.res.gs}
${S.res.gsx ? "【Google Scholar 加自變數】" + S.res.gsx + "\n" : ""}【中文資料庫】${S.res.db}
${news().length ? `\n我在搜尋時發現的用語：${news().join("；")}。請判斷是否適合，適合的話加入檢索字串。\n` : ""}
請重新產生關鍵字，${FORMAT()}`;

  function go(n, quiet) {
    S.stage = n; save();
    document.querySelectorAll("[data-stage]").forEach(e => { e.hidden = +e.dataset.stage !== n; });
    [...$("stages").children].forEach((li, k) => { li.className = k < n ? "done" : k === n ? "now" : ""; });
    n ? draw1() : draw0();
    if (!quiet) { scrollTo(0, 0); document.querySelector(`[data-stage="${n}"] [tabindex="-1"]`).focus({ preventScroll: true }); }
  }
  const IN = ["topic", "rq", "X", "dv"];
  function draw0() { IN.forEach(k => { $(k).value = S[k] || ""; }); $("paste").value = S.raw || ""; $("pre").textContent = prompt(); msg("e1"); msg("e2"); }
  IN.forEach(k => { $(k).oninput = () => { S[k] = $(k).value; save(); $("pre").textContent = prompt(); msg("e1"); }; });
  const need = () => { const m = [["topic", "研究主題"], ["rq", "研究問題"], ["dv", "依變數"]].find(x => blank(S[x[0]])); return m; };
  $("cp").onclick = async () => { const m = need(); if (m) { msg("e1", `請先填寫${m[1]}。`); return $(m[0]).focus(); }
    const ok = await AR.copy(prompt()); msg("e1", ok ? "已複製，請到 AI 貼上。" : "無法自動複製，請從下方「查看 Prompt」手動複製。", ok); };
  function take(raw, e) {
    if (blank(raw)) { msg(e, "請先貼上 AI 的回覆。"); return false; }
    const r = AR.parseKw(raw); if (r.isPrompt) { msg(e, "這是 Prompt，不是 AI 的回覆。請貼到 AI，再把它的回覆貼回來。"); return false; }
    const m = [["en", "英文關鍵字"], ["zh", "中文關鍵字"], ["gs", "Google Scholar"], ["labs", "Google Scholar Labs"], ["db", "中文資料庫"]].filter(x => !r[x[0]]).map(x => x[1]);
    if (m.length === 5) { msg(e, "讀不到關鍵字，請確認貼上的是 AI 的回覆。"); return false; }
    if (m.length) { msg(e, `缺少「${m.join("、")}」。請確認是否整段複製。`); return false; }
    S.res = r; S.fb = ""; S.done = false; return true;
  }
  $("paste").oninput = () => { msg("e2"); };
  $("go1").onclick = () => { const raw = $("paste").value; if (S.res && raw === S.raw) return go(1); if (take(raw, "e2")) { S.raw = raw; go(1); } };

  const el = (n, p, ...k) => { const e = Object.assign(document.createElement(n), p); e.append(...k); return e; };
  const link = (t, u) => el("a", { className: "btn", href: u, target: "_blank", rel: "noopener" }, t);
  const cpb = t => { const b = el("button", { type: "button", onclick: async () => { b.textContent = await AR.copy(t) ? "已複製" : "請手動複製"; setTimeout(() => { b.textContent = "複製"; }, 1500); } }, "複製"); return b; };
  const row = (name, hint, items) => el("div", { className: "kw" }, el("b", {}, name), ...(hint ? [el("p", { className: "soft" }, hint)] : []), ...items.flatMap(([t, ...btn]) => [el("code", {}, t), el("div", { className: "row" }, cpb(t), ...btn)]));
  const gs = q => link("到 Google Scholar 搜尋", "https://scholar.google.com/scholar?q=" + encodeURIComponent(q));
  function draw1() {
    const r = S.res, box = $("res"); box.textContent = "";
    box.append(row("Google Scholar：研究主題＋依變數", "先用這一組，了解整體有哪些研究。", [[r.gs, gs(r.gs)]]));
    if (r.gsx) box.append(row("Google Scholar：再加上自變數", "找和研究問題最接近的文獻。", [[r.gsx, gs(r.gsx)]]));
    box.append(row("Google Scholar Labs：用一句話提問", "需要登入 Google 帳號。", [[r.labs, link("開啟 Google Scholar Labs", "https://scholar.google.com/scholar_labs/search")]]));
    box.append(row("中文資料庫", "每次用一組。", r.db.split(/[；;]/).map(x => x.trim()).filter(Boolean).map(x => [x])),
      el("div", { className: "row" }, link("華藝線上圖書館", "https://www.airitilibrary.com/"), link("臺灣博碩士論文網", "https://ndltd.ncl.edu.tw/")));
    box.append(el("details", { className: "learn" }, el("summary", {}, "全部關鍵字"), el("p", {}, "英文：" + r.en), el("p", {}, "中文：" + r.zh)));
    fb();
  }
  const FB = [["ok", "找得到相關文獻"], ["wide", "太多不相關"], ["narrow", "太少"]];
  function fb() {
    const f = $("fb"); [...f.querySelectorAll("label")].forEach(x => x.remove());
    FB.forEach(([v, t]) => f.append(el("label", {}, el("input", { type: "radio", name: "fb", checked: S.fb === v, onchange: () => { S.fb = v; S.done = false; save(); fix(); } }), el("span", {}, t)))); fix();
  }
  function fix() { const on = S.fb === "wide" || S.fb === "narrow"; $("fix").hidden = !on; $("paste2").value = ""; msg("e3");
    if (on) $("fixNote").textContent = "把調整 Prompt 貼到同一個 AI 對話，再貼回新的結果。" + (news().length ? `會一併帶入你發現的新關鍵字：${news().join("、")}。` : ""); }
  $("cpFix").onclick = async () => { const ok = await AR.copy(fixPrompt()); msg("e3", ok ? "已複製，請到 AI 貼上。" : "無法自動複製，請再試一次。", ok); };
  $("goFix").onclick = () => { const raw = $("paste2").value; if (take(raw, "e3")) { S.raw = raw; go(1); msg("e3", "已更新，請再搜尋一次。", true); } };
  $("back1").onclick = () => go(0);
  $("done").onclick = () => { if (S.fb !== "ok") return msg("e3", S.fb ? "請先調整關鍵字，直到找得到相關文獻。" : "請先試著搜尋，再選擇結果如何。"); S.done = true; save(); location.href = "../literature/"; };
  go(S.stage && S.res ? 1 : 0, true);
})();
