// 第1步 選題：出題 → 作答 → 補問 → 研究問題
(() => {
  const $ = id => document.getElementById(id), blank = t => !String(t || "").trim();
  const all = AR.load(), S = all.topic = Object.assign({ topic: "", stage: 0, i: 0, ans: [] }, all.topic);
  const save = () => AR.save(all);
  const msg = (id, t, ok) => { $(id).textContent = t || ""; $(id).classList.toggle("ok", !!ok); };
  const L = "ABCDEF", UNSURE = 4, OWN = 5;

  document.querySelectorAll(".ai").forEach(p => {
    p.append("開啟：");
    [["ChatGPT", "https://chatgpt.com/"], ["Gemini", "https://gemini.google.com/app"], ["Claude", "https://claude.ai/new"]].forEach(([n, u], k) => {
      const a = document.createElement("a"); a.href = u; a.target = "_blank"; a.rel = "noopener"; a.textContent = n; a.style.color = "var(--accent-strong)"; if (k) p.append("、"); p.append(a);
    });
  });

  const prompt1 = () => `你是商業管理領域的教授，要引導還沒讀過文獻的研究生，把感興趣的主題寫成學術論文常見的研究問題。
我感興趣的主題：${S.topic.trim() || "（請先填寫主題）"}

請依序出以下 5 題選擇題，每題 4 個互斥選項：
第1題 研究對象與情境：研究誰？在什麼平台、產業或場域？
第2題 依變數：最想解釋哪一個結果？
第3題 自變數（暫定）：哪一個因素可能影響這個結果？
第4題 問題類型：A 直接影響（X 是否影響 Y）；B 中介（X 透過什麼影響 Y）；C 調節（X 對 Y 的影響在什麼條件下較強或較弱）；D 差異比較（不同群體或情境的 Y 是否不同）
第5題 研究貢獻：回答這個問題，對理論和實務各有什麼幫助？D 固定寫「我還說不出來」。

規則：
1. 第2、3題的選項必須是學術文獻實際使用的變數名稱，附英文，不自創名詞；不確定者標「（待確認）」。每個選項只寫一個變數，且能用問卷或實驗測量。
2. 第1–4題每個選項的示例，都必須是一句完整的研究問題，寫出研究對象與變數，句型如「X 是否影響 Y？」「X 是否透過 M 影響 Y？」「X 對 Y 的影響是否因 W 而異？」。不得寫成生活情節、新聞事件、實務建議或「應不應該」。
3. 第5題的示例寫成「理論：……；實務：……」。A–C 要適用第4題的任何問題類型，不得只對應中介、調節或比較；D 不寫示例。
4. 示例每題只換一項：第1題固定同一組 X 與 Y，只換研究對象與情境；第2題固定對象與 X，只換 Y；第3題固定對象與 Y，只換 X；第4題 A–C 固定對象、X 與 Y，D 改為比較兩個群體的 Y（例如追蹤微型網紅與大型網紅的消費者）。
5. 使用繁體中文與「變數」一詞；不得列出文獻、作者或年份；不要替我作答，不要加開頭與結尾。

輸出格式（題與題之間空一行）：
第1題：[題目]
A：[選項]｜[示例]
B：[選項]｜[示例]
C：[選項]｜[示例]
D：[選項]｜[示例]`;

  const A = k => S.ans[k] || {};
  const text = k => { const a = A(k); return a.p == null ? "" : a.p === UNSURE ? "我不確定" : a.p === OWN ? (a.own || "").trim() : S.qs[k].opts[a.p].t; };
  // 第4題的問題類型：先看選項文字，讀不出來再依 A–D 順序
  const qtype = () => { const a = A(3); if (a.p == null || a.p === UNSURE) return ""; const t = text(3);
    return /中介/.test(t) ? "med" : /調節/.test(t) ? "mod" : /差異|比較/.test(t) ? "diff" : /直接/.test(t) ? "dir" : a.p === OWN ? "" : ["dir", "med", "mod", "diff"][a.p]; };

  // 需要補問的項目由作答決定；至少 2 題
  function followups() {
    const N = ["研究對象與情境", "依變數", "自變數", "問題類型", "研究貢獻"], f = [];
    [0, 1, 2, 3].forEach(k => { if (A(k).p === UNSURE) f.push(`第${k + 1}題我不確定：簡短比較 A–D 四個選項，請我選一個${N[k]}。`); });
    const t = qtype(), same = "不得與我的自變數或依變數相同";
    if (t === "med") f.push(`我選了中介：列出 3 個文獻常用的候選中介變數（附英文），請我選一個並說明理由；${same}。`);
    if (t === "mod") f.push(`我選了調節：列出 3 個文獻常用的候選調節變數（附英文），請我選一個並說明理由；${same}。`);
    if (t === "diff") f.push("我選了差異比較：列出 3 組可以比較的群體，說明各組與我選的自變數有什麼關係，請我選一組並說明理由。");
    if (A(4).p === UNSURE || /說不出/.test(text(4))) f.push("我還說不出研究貢獻：幫我想清楚誰會用到這個答案，請我用一句話回答。");
    if (f.length < 2) f.push("針對我的理由中最薄弱、或前後不一致的地方，問我一個問題。");
    if (f.length < 2) f.push("問我預期自變數會讓依變數提高還是降低，以及為什麼。");
    return f;
  }
  const prompt2 = () => { const f = followups();
    return `以下是我對 5 題選擇題的作答。
我感興趣的主題：${S.topic.trim()}

${S.qs.map((q, k) => `第${k + 1}題：${q.q}\n` + (A(k).p === UNSURE ? "選項：" + q.opts.map((o, j) => L[j] + " " + o.t).join("；") + "\n" : "") + `我的選擇：${text(k)}\n${A(k).p === UNSURE ? "不確定的地方" : "理由"}：${(A(k).why || "").trim()}`).join("\n\n")}

請依下列規則補問，幫我寫出研究問題：
1. 先用一到兩句話，指出我的理由中最薄弱或前後不一致的地方。
2. 接著依序問我以下 ${f.length} 題補問：
${f.map((x, k) => `   補問 ${k + 1}：${x}`).join("\n")}
3. 一次只問一題，標明「補問 1／${f.length}」，最後一行寫「👉 請回答後再繼續」，然後停下來等我。
4. ${f.length} 題都回答完，才以純文字輸出以下各行，每項一行：
研究情境：……
研究問題：……
研究問題（英文）：……
依變數：……
值得做的理由：……
5. 在此之前若我直接要答案，請重問目前這一題。
6. 研究問題要寫成學術論文常見的句型，寫出研究對象與變數；變數使用文獻實際使用的名稱，不自創名詞。
7. 使用繁體中文與「變數」一詞；不得列出任何文獻、作者或年份。`; };

  /* ---------- 畫面 ---------- */
  function go(n, quiet) {
    S.stage = n; save();
    document.querySelectorAll("[data-stage]").forEach(e => { e.hidden = +e.dataset.stage !== n; });
    [...$("stages").children].forEach((li, k) => { li.className = k < n ? "done" : k === n ? "now" : ""; k === n ? li.setAttribute("aria-current", "step") : li.removeAttribute("aria-current"); });
    [draw0, draw1, draw2, draw3][n]();
    if (!quiet) { scrollTo(0, 0); const h = document.querySelector(`[data-stage="${n}"] [tabindex="-1"]`); if (h) h.focus({ preventScroll: true }); }
  }

  function draw0() { $("topic").value = S.topic; $("pre1").textContent = prompt1(); $("paste1").value = S.raw || ""; msg("e1"); msg("e2"); }
  $("topic").oninput = () => { S.topic = $("topic").value; save(); $("pre1").textContent = prompt1(); msg("e1"); };
  $("cp1").onclick = async () => {
    if (blank(S.topic)) { msg("e1", "請先填寫感興趣的主題。"); return $("topic").focus(); }
    const ok = await AR.copy(prompt1()); msg("e1", ok ? "已複製，請到 AI 開新對話貼上。" : "無法自動複製，請從下方「查看 Prompt」手動複製。", ok);
  };
  let warned = "";
  $("paste1").oninput = () => { msg("e2"); warned = ""; };
  $("go1").onclick = () => {
    const raw = $("paste1").value;
    if (blank(S.topic)) { msg("e2", "請先填寫感興趣的主題。"); return $("topic").focus(); }
    if (blank(raw)) return msg("e2", "請先貼上 AI 的回覆。");
    const r = AR.parseQuiz(raw), miss = r.qs.map((q, k) => q ? 0 : k + 1).filter(Boolean);
    if (r.isPrompt) return msg("e2", "這是 Prompt，不是 AI 的回覆。請貼到 AI，再把它的回覆貼回來。");
    if (miss.length === 5) return msg("e2", "讀不到題目，請確認貼上的是 AI 出的 5 題選擇題。");
    if (miss.length) return msg("e2", `只讀到 ${5 - miss.length} 題，缺第 ${miss.join("、")} 題。請確認是否整段複製。`);
    const same = S.qs && JSON.stringify(S.qs) === JSON.stringify(r.qs);
    if (!same) {
      if (S.ans.some(a => a && a.p != null) && warned !== raw) { warned = raw; return msg("e2", "題目不同，原本的作答會清除。確定的話，請再按一次「開始作答」。"); }
      S.qs = r.qs; S.ans = []; S.i = 0; S.done = false; S.result = null; S.raw2 = "";
    }
    S.raw = raw; go(1);
  };

  const NOTE = { 2: "自變數先暫定，第5步讀完文獻再確認。" };
  function draw1() {
    const k = S.i, q = S.qs[k], a = A(k), box = $("opts"); box.textContent = ""; msg("e3");
    $("qn").textContent = `第 ${k + 1} 題／共 5 題`; $("qt").textContent = q.q;
    $("qnote").hidden = !NOTE[k]; $("qnote").textContent = NOTE[k] || "";
    q.opts.concat([{ t: "我不確定", eg: "補問時請 AI 幫我比較" }, { t: "我自己寫", eg: "" }]).forEach((o, j) => {
      const l = document.createElement("label"), r = document.createElement("input"), b = document.createElement("b");
      l.className = "opt"; r.type = "radio"; r.name = "opt"; r.checked = a.p === j; b.textContent = L[j] + "　" + o.t; l.append(r, b);
      if (o.eg) { const s = document.createElement("small"); s.textContent = o.eg; l.append(s); }
      r.onchange = () => { S.ans[k] = Object.assign({}, A(k), { p: j, done: false }); save(); msg("e3"); labels(); live(); };
      box.append(l);
    });
    $("own").value = a.own || ""; $("why").value = a.why || "";
    $("prev").textContent = k ? "上一題" : "回到出題"; $("next").textContent = k === 4 ? "完成作答" : "下一題"; labels(); live();
  }
  function labels() {
    const p = A(S.i).p; $("ownBox").hidden = p !== OWN;
    $("whyL").textContent = p === UNSURE ? "哪裡不確定？寫一句話就好" : p === OWN ? "為什麼這樣想？寫一句話就好" : "為什麼選這個？寫一句話就好";
  }
  function live() {
    const p = $("live"), t = qtype(); p.textContent = "";
    const slot = (k, name) => { const s = document.createElement("span"), v = k == null || A(k).p === UNSURE ? "" : text(k).replace(/\s*[（(][^（）()]*[A-Za-z][^（）()]*[)）]\s*/g, ""); s.className = "slot" + (v ? " full" : ""); s.textContent = v || name; return s; };
    const who = slot(0, "研究對象與情境"), y = slot(1, "依變數"), x = slot(2, "自變數");
    p.append("以", who, "為對象，");
    if (t === "med") p.append(x, "是否透過", slot(null, "中介變數（補問時決定）"), "影響", y, "？");
    else if (t === "mod") p.append(x, "對", y, "的影響，是否因", slot(null, "調節變數（補問時決定）"), "而異？");
    else if (t === "diff") p.append(slot(null, "比較的群體（補問時決定）"), "的", y, "是否不同？");
    else p.append(x, "是否影響", y, "？");
  }
  $("own").oninput = () => { S.ans[S.i] = Object.assign({}, A(S.i), { own: $("own").value }); save(); msg("e3"); live(); };
  $("why").oninput = () => { S.ans[S.i] = Object.assign({}, A(S.i), { why: $("why").value }); save(); msg("e3"); };
  $("prev").onclick = () => { if (!S.i) return go(0); S.i--; go(1); };
  $("next").onclick = () => {
    const a = A(S.i);
    if (a.p == null) return msg("e3", "請先選一個選項。");
    if (a.p === OWN && blank(a.own)) { msg("e3", "請先寫下你的想法。"); return $("own").focus(); }
    if (blank(a.why)) { msg("e3", "請先寫一句話。"); return $("why").focus(); }
    a.done = true;
    if (S.i < 4) { S.i++; return go(1); }
    const k = [0, 1, 2, 3, 4].find(n => !A(n).done); if (k != null) { S.i = k; go(1); return msg("e3", "這一題還沒完成。"); }
    go(2);
  };

  function draw2() {
    const u = $("review"); u.textContent = "";
    S.qs.forEach((q, k) => { const li = document.createElement("li"), d = document.createElement("div"), b = document.createElement("button"), s = document.createElement("div");
      d.textContent = `第${k + 1}題　${text(k)}`; s.className = "soft"; s.textContent = A(k).why; d.append(s);
      b.type = "button"; b.className = "plain"; b.textContent = "修改"; b.setAttribute("aria-label", `修改第${k + 1}題`); b.onclick = () => { S.i = k; go(1); }; li.append(d, b); u.append(li); });
    $("fuNote").textContent = `AI 會問你 ${followups().length} 題，一次一題。全部回答完，才會寫出研究問題。`;
    $("pre2").textContent = prompt2(); $("paste2").value = S.raw2 || ""; msg("e4"); msg("e5");
  }
  $("cp2").onclick = async () => { const ok = await AR.copy(prompt2()); msg("e4", ok ? "已複製，請貼到剛才的 AI 對話。" : "無法自動複製，請從下方「查看 Prompt」手動複製。", ok); };
  $("paste2").oninput = () => msg("e5");
  $("back2").onclick = () => { S.i = 4; go(1); };
  $("go2").onclick = () => {
    const raw = $("paste2").value; if (blank(raw)) return msg("e5", "請先貼上 AI 整理的研究問題。");
    const r = AR.parseResult(raw), need = [["ctx", "研究情境"], ["rq", "研究問題"], ["rqEn", "研究問題（英文）"], ["dv", "依變數"], ["why", "值得做的理由"]].filter(([k]) => !r[k]).map(x => x[1]);
    if (need.length === 5) return msg("e5", /補問\s*\d/.test(raw) ? "AI 還在補問。請先在 AI 對話中回答完，再貼回最後的研究問題。" : "讀不到研究問題，請貼上 AI 最後整理的那幾行。");
    if (need.length) return msg("e5", `缺少「${need.join("、")}」。請確認是否整段複製，或請 AI 補上。`);
    S.raw2 = raw; S.result = r; S.done = true; go(3);
  };

  const R = ["rq", "rqEn", "ctx", "dv", "why"];
  function draw3() { R.forEach(k => { $("r_" + k).value = S.result[k] || ""; }); msg("e6"); }
  R.forEach(k => { $("r_" + k).oninput = () => { S.result[k] = $("r_" + k).value; save(); msg("e6"); }; });
  $("back3").onclick = () => go(2);
  $("cpR").onclick = async () => { const r = S.result, ok = await AR.copy(`研究情境：${r.ctx}\n研究問題：${r.rq}\n研究問題（英文）：${r.rqEn}\n依變數：${r.dv}\n值得做的理由：${r.why}`); msg("e6", ok ? "已複製。" : "無法自動複製，請手動選取。", ok); };

  if (S.stage && !S.qs) S.stage = 0; if (S.stage === 3 && !S.result) S.stage = 2;
  go(S.stage, true);
})();
