// 第4步 文獻比較表：NotebookLM 分批整理全部 → 隨機抽 2 篇，用關鍵字對照原文核實 → 比較表
(() => {
  const $ = id => document.getElementById(id), blank = t => !String(t || "").trim();
  const all = AR.load(), F = AR.COLS.slice(1);
  const S = all.cmp = Object.assign({ stage: 0, ca: 0, chk: [{}, {}] }, all.cmp), save = () => AR.save(all);
  // 舊進度（先自己整理、再和 NotebookLM 比對）轉成新的格式；轉過來的核對結果不必補貼原文
  if (!S.v) {
    S.chk = S.chk.map((C, i) => { const m = (S.mine || {})[(S.pick || [])[i]] || {}, o = C.row == null ? {} : { row: C.row }; F.forEach(([f]) => { if (C.row != null && C[f] != null) o[f] = C[f] === 1 ? { d: 1, t: m[f] || "", old: true } : { d: 0, old: true }; }); return o; });
    S.stage = Math.max(0, S.stage - 1); S.v = 2; if (S.nlm) S.n = String(S.nlm.length);
  }
  const msg = (id, t, ok) => { $(id).textContent = t || ""; $(id).classList.toggle("ok", !!ok); };
  const el = (n, p, ...k) => { const e = Object.assign(document.createElement(n), p); e.append(...k); return e; };
  function go(n, quiet) {
    S.stage = n; save();
    document.querySelectorAll("[data-stage]").forEach(e => { e.hidden = +e.dataset.stage !== n; });
    [...$("stages").children].forEach((li, k) => { li.className = k < n ? "done" : k === n ? "now" : ""; });
    [draw1, draw2, draw3][n]();
    if (!quiet) { scrollTo(0, 0); document.querySelector(`[data-stage="${n}"] [tabindex="-1"]`).focus({ preventScroll: true }); }
  }
  const int = k => { const v = String(S[k] == null ? "" : S[k]).replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).trim(); return /^[1-9]\d{0,2}$/.test(v) ? +v : null; };
  const COLS7 = "第一作者（年份）；研究對象；自變數；中介或調節變數；依變數；主要發現；未來研究方向；";
  const RULES = parts => `規則：
- 固定 7 欄，以「；」分隔，每行以「；」結尾；欄位內有多項時用「、」分隔，不要在欄位內使用「；」。
- 每一篇都要單獨一行，不得合併、跳過或重複。
- 變數名稱寫英文原文並附中文；沒有中介或調節變數的寫「無」。
- 研究對象寫出誰、在什麼情境或產品類別；主要發現寫出影響的方向。
- 只根據來源；來源沒有寫的填「未提及」，不得猜測；推論的內容標「（推論）」。
- 不要加開頭、說明或引用編號。
${parts ? "- 每批最後一行寫「待續，已完成 N 筆」，然後停下來；我輸入「繼續」後，接著整理下一批。" : "- 若輸出會被截斷，請在完整的一行後停止，寫「待續，已完成 N 筆」；我輸入「繼續」後接著寫。"}全部完成後，最後一行寫「共 N 筆」。`;
  const prompt = () => { const n = int("n"), b = int("b"), p = b < n; return `請整理此 Notebook 中的每一篇文獻，共 ${n} 篇。${p ? `依來源清單的順序，每次只整理 ${b} 篇，` : ""}不要使用表格，每篇一行：
${COLS7}

${RULES(p)}`; };
  const fill = () => { const miss = int("n") - S.nlm.length, b = int("b"); return `以下 ${S.nlm.length} 篇文獻已經整理完成：
${S.nlm.map(r => r.ref).join("、")}

此 Notebook 共有 ${int("n")} 篇文獻。請找出還沒有列出的文獻，${b && b < miss ? `每次只整理 ${b} 篇，` : ""}不要使用表格，每篇一行：
${COLS7}

${RULES(b && b < miss)}
- 不要重複已經完成的文獻；全部都有了，只寫「共 0 筆」。`; };
  const numErr = () => int("n") == null ? ["請先填寫「筆記本裡有幾篇文獻」。", "n"] : int("n") < 2 ? ["比較文獻至少需要 2 篇。", "n"] : int("b") == null ? ["請先填寫「每次整理幾篇」。", "b"] : null;
  function draw1() {
    ["n", "b"].forEach(k => { $(k).value = S[k] == null ? "" : S[k]; $(k).oninput = () => { S[k] = $(k).value; S.done = false; save(); msg("e1"); msg("e5"); see(); count(); }; });
    $("paste").value = S.raw || ""; wrong = ""; ["e1", "e2", "e4b", "e5"].forEach(k => msg(k)); see(); count();
  }
  const see = () => { const bad = numErr(); $("pre").textContent = bad ? "填好上面兩格，就會出現完整的 Prompt。" : prompt(); $("how").textContent = !bad && int("b") < int("n") ? `在 NotebookLM 一直輸入「繼續」，大約會有 ${Math.ceil(int("n") / int("b"))} 批回覆。每一批都貼在這裡，接在前一批後面。全部貼完，再按「開始核實」。` : "把整段回覆貼在這裡。"; };
  $("cp").onclick = async () => { const m = numErr(); if (m) { msg("e1", m[0]); return $(m[1]).focus(); } const ok = await AR.copy(prompt()); msg("e1", ok ? "已複製，請到 NotebookLM 貼上。" : "無法自動複製，請從下方「查看 Prompt」手動複製。", ok); };
  $("cpF").onclick = async () => { const m = numErr(); if (m) { msg("e4b", m[0]); return $(m[1]).focus(); } const ok = await AR.copy(fill()); msg("e4b", ok ? "已複製，請貼到同一個對話，再把回覆接著貼在上面空格的最後面。" : "無法自動複製，請換一個瀏覽器再試。", ok); };

  const norm = x => String(x || "").toLowerCase().replace(/[\s.,，。、;；:：()（）&]/g, ""), same = r => norm(r.ref);
  function reset() { S.rows = null; S.full = null; S.out = []; S.chk = [{}, {}]; S.ca = 0; }   // 順序改變時，核實的結果要重來
  // 看最後一批回覆的最後一行，判斷要輸入「繼續」，還是用補漏 Prompt：[要不要補漏, 說明]
  function ending(got) {
    const x = strip(S.raw || ""), m = [...x.matchAll(/(待續[，,、\s]*已完成|共)\s*(\d+)\s*[筆篇]/g)].pop(), after = m ? x.slice(m.index + m[0].length) : "";
    if (!m || after.split("\n").some(l => l.split("；").length > 4)) return [true, "最後沒有看到「待續」或「共 N 筆」，可能中途斷掉。請先在 NotebookLM 輸入「繼續」；沒有新的文獻，再用補漏 Prompt。"];
    const k = +m[2], lost = k > got ? `NotebookLM 寫的是 ${k} 筆，這裡只讀到 ${got} 篇，可能有一批忘了貼，請先回去找。` : "";
    if (/^待續/.test(m[1])) return [false, lost + "NotebookLM 還沒寫完，請輸入「繼續」，再把回覆貼在最後面。"];
    return [true, lost + (k ? `NotebookLM 已經寫完，但是篇數不夠。${lost ? "找不到的話，" : ""}請用補漏 Prompt。` : "NotebookLM 說沒有漏掉的文獻。請核對來源清單的篇數，有些檔案可能沒有成功上傳。")];
  }
  // 兩筆的內容有多像（0 到 1）：比較研究對象、自變數、依變數與主要發現裡相鄰兩字的重疊。標準是工具自己定的
  const pairs = r => { const x = norm([r.s, r.X, r.Y, r.f].join("")), o = new Set(); for (let i = 0; i < x.length - 1; i++) o.add(x.slice(i, i + 2)); return o; };
  const alike = (a, b) => { const p = pairs(a), q = pairs(b); let n = 0; p.forEach(x => { if (q.has(x)) n++; }); return n / (Math.min(p.size, q.size) || 1); };
  function count() {
    const L = S.nlm || [], n = int("n"); $("got").hidden = !L.length; if (!L.length) return; const d = n == null ? 0 : n - L.length, E = ending(L.length);
    $("cnt").textContent = n == null ? `已經讀到 ${L.length} 篇` : `已經讀到 ${L.length}／${n} 篇`; $("cntS").textContent = n == null ? "請填寫筆記本裡有幾篇文獻。" : d > 0 ? `還少 ${d} 篇。${E[1]}` : d < 0 ? "讀到的比填寫的多，請確認篇數，或刪除重複的文獻。" : "全部都讀到了。"; $("fillR").hidden = d <= 0 || !E[0];
    const by = {}; L.forEach((r, k) => { (by[same(r)] = by[same(r)] || []).push(k); }); S.ok2 = S.ok2 || [];
    const many = n != null && L.length > n;   // 讀到的比填寫的多，才把同名的全部列出來；否則只列內容很像的
    const D = Object.entries(by).filter(([k, v]) => v.length > 1 && !S.ok2.includes(k + v.length)).map(([k, v]) => [k, v, many ? v : v.filter(x => v.some(y => y !== x && alike(L[x], L[y]) >= .4))]).filter(d => d[2].length > 1); $("dupBox").hidden = !D.length;
    $("dup").replaceChildren(...D.flatMap(([k, v, show]) => [...show.map(x => el("li", {}, el("div", {}, L[x].ref, el("div", { className: "soft" }, L[x].f)), el("div", {}, el("button", { type: "button", className: "plain", onclick: () => { S.del = (S.del || []).concat(id(L[x])); S.nlm.splice(x, 1); reset(); S.done = false; save(); msg("e5"); count(); } }, "刪除")))), el("li", {}, el("span", {}), el("button", { type: "button", className: "plain", onclick: () => { S.ok2.push(k + v.length); save(); count(); } }, "是不同的文獻，都保留"))]));
    $("refs").replaceChildren(...L.map(r => el("li", {}, r.ref)));
  }
  // 空格裡放全部的回覆，每次貼上就重新讀一次。連 Prompt 一起貼上時，先把 Prompt 拿掉
  const strip = x => x.replace(/\r/g, "").replace(/(?:請整理此 Notebook 中的|以下 \d+ 篇文獻已經整理完成)[\s\S]*?全部完成後，最後一行寫「共 N 筆」。(?:\n- 不要重複已經完成的文獻[^\n]*)?/g, "");
  const id = x => same(x) + "|" + norm(x.f);
  let wrong = "";
  function readAll() {
    const raw = $("paste").value, r = AR.parseTable(strip(raw)), has = new Set(S.del || []), L = (r.rows || []).filter(x => { const k = id(x); if (has.has(k)) return false; has.add(k); return true; }), was = S.nlm || [];
    const keep = was.every((x, k) => L[k] && JSON.stringify(x) === JSON.stringify(L[k])); if (!keep) reset(); S.rows = null; S.full = null; S.nlm = L; S.raw = raw; S.done = false; save();
    wrong = r.isPrompt ? "貼上的內容包含 Prompt。請只貼 NotebookLM 的回覆。" : r.bad.length ? `「${r.bad[0][0]}」這一行有 ${r.bad[0][1]} 欄，應該是 7 欄${r.bad.length > 1 ? `；共有 ${r.bad.length} 行有問題` : ""}。請在空格裡直接修改，或請 NotebookLM 重新整理這一篇。` : !blank(raw) && !L.length ? "讀不到文獻，請確認是否整段複製。" : "";
    msg("e2", wrong || ""); msg("e5"); count();
  }
  $("paste").oninput = readAll;
  let sure = "", armed = 0;
  $("clr").onclick = () => { if (!armed) { armed = setTimeout(() => { armed = 0; $("clr").textContent = "全部清除，重新貼上"; }, 6000); $("clr").textContent = "確定清除？再按一次"; return; } clearTimeout(armed); armed = 0; $("clr").textContent = "全部清除，重新貼上"; S.nlm = null; S.raw = ""; S.ok2 = []; S.del = []; S.done = false; reset(); save(); draw1(); };
  $("x1").onclick = () => {
    if (wrong) { msg("e2", wrong); return $("paste").focus(); } const m = numErr(), L = S.nlm || []; if (L.length && int("n") == null && m) { msg("e5", m[0]); return $("n").focus(); }
    if (L.length < 2) return msg("e5", L.length ? "比較文獻至少需要 2 篇。" : "請先貼上 NotebookLM 的回覆。");
    const t = L.length !== int("n") ? `讀到 ${L.length} 篇，和填寫的 ${int("n")} 篇不同。` : ""; if (t && sure !== t) { sure = t; return msg("e5", t + "確定要繼續，請再按一次「開始核實」。"); }
    S.ca = 0; go(1);
  };

  // 核實：隨機抽 2 篇，打不開 PDF 時可以換一篇
  function pickOne(i) { const no = [S.chk[0].row, S.chk[1].row].filter(x => x != null), L = S.nlm.map((_, k) => k).filter(k => !no.includes(k)); if (L.length) S.chk[i] = { row: L[Math.floor(Math.random() * L.length)] }; S.done = false; save(); }
  const isC = s => /[\u4e00-\u9fff]/.test(s), NIL = s => /^(無|未提及|沒有)[。.]?$/.test(String(s).trim());
  // 搜尋用的關鍵字：變數由儲存格取出，其他欄用論文常見的用語
  const WORDS = { s: [["樣本", "受訪者", "研究對象", "有效問卷"], ["participants", "respondents", "sample", "data"]], M: [["中介", "調節", "干擾"], ["mediat", "moderat", "interaction"]], X: [["自變數", "研究假設", "假說"], ["independent variable", "hypothes"]], Y: [["依變數", "應變數", "研究假設"], ["dependent variable", "outcome", "hypothes"]], f: [["研究結果", "顯著", "成立", "結論"], ["results", "significant", "supported", "we find"]], n: [["未來研究", "研究限制", "後續研究"], ["future research", "future studies", "limitation"]] };
  function words(f, r) {
    const zh = isC(r.ref), base = WORDS[f][zh ? 0 : 1], v = String(r[f] || ""); if (!/^[XMY]$/.test(f) || NIL(v)) return base;
    const all = v.replace(/（推論）/g, "").split(/[、,，/；;（）()：:]+/).map(x => x.trim()).filter(x => x.length > 1 && x.length < 40), own = all.filter(x => isC(x) === zh); return [...new Set(own.length ? own : base)].slice(0, 5);
  }
  const OPT = ["正確", "要修改", "原文找不到"];
  function draw2() {
    [0, 1].forEach(k => { if (S.chk[k].row == null || !S.nlm[S.chk[k].row]) { S.chk[k] = {}; pickOne(k); } }); const i = S.ca, C = S.chk[i];
    $("cn").textContent = `第 ${i + 1} 篇／共 2 篇`; msg("e3");
    $("rowPick").replaceChildren(el("h3", { style: "margin-top:20px" }, "抽到的文獻"), el("div", { className: "row" }, el("b", {}, S.nlm[C.row].ref), ...(S.nlm.length > 2 ? [el("button", { type: "button", className: "plain", onclick: () => { pickOne(i); draw2(); } }, "換一篇")] : [])), el("p", { className: "soft" }, "打不開全文時，再換一篇。換了之後，這一篇的核實要重新做。"));
    $("cf").replaceChildren(...F.map(([f, t]) => {
      const r = S.nlm[C.row], c = C[f] = C[f] || {}, ed = () => { S.done = false; delete c.old; save(); msg("e3"); }, box = el("div", {});
      const inp = (id, lab, k, ph) => { const a = el("textarea", { className: "short", id, value: c[k] || "", placeholder: ph || "" }); a.oninput = () => { c[k] = a.value; ed(); }; return [el("label", { className: "fld", htmlFor: id }, lab), a]; };
      const more = () => box.replaceChildren(...(c.d === 1 ? inp("t_" + f, "改成什麼？", "t") : c.d === 2 ? [el("p", { className: "soft" }, "比較表會改寫成「未提及」。")] : []));
      const q = el("div", {}, ...inp("q_" + f, NIL(r[f]) ? "找到的原文（沒有就空白）" : "找到的原文", "q", "貼上一句話，也可以加上頁碼")); more();
      return el("div", { className: "pair" }, el("h3", {}, t), el("div", { className: "live", style: "margin-top:0" }, el("p", { className: "soft" }, "AI 整理的內容"), el("p", {}, r[f])),
        el("p", { className: "soft gap" }, "搜尋："), el("div", { className: "row" }, ...words(f, r).map(w => { const b = el("button", { type: "button", className: "plain", ariaLabel: "複製 " + w, onclick: async () => { b.textContent = await AR.copy(w) ? "已複製" : "無法複製"; setTimeout(() => { b.textContent = w; }, 1200); } }, w); return b; })), q,
        el("fieldset", { className: "pills" }, el("legend", { className: "fld" }, "AI 整理得對嗎？"), ...OPT.map((o, j) => el("label", {}, el("input", { type: "radio", name: "c_" + f, checked: c.d === j, onchange: () => { c.d = j; ed(); more(); } }), el("span", {}, o)))), box);
    }));
    $("cx").textContent = i ? "產生比較表" : "核實下一篇";
  }
  $("cb").onclick = () => { if (!S.ca) return go(0); S.ca = 0; go(1); };
  // 還沒核對完的地方：[說明, 欄位]
  const miss = i => {
    const C = S.chk[i]; if (C.row == null) return ["還沒有抽出文獻。", ""];
    for (const [f, t] of F) { const c = C[f] || {}; if (c.d == null) return [`請核實「${t}」。`, "q_" + f]; if (c.old) continue;
      if (c.d !== 2 && blank(c.q) && !(c.d === 0 && NIL(S.nlm[C.row][f]))) return [`「${t}」：請貼上找到的原文；找不到就選「原文找不到」。`, "q_" + f]; if (c.d === 1 && blank(c.t)) return [`「${t}」：請填寫要改成什麼。`, "t_" + f]; }
    return null;
  };
  const stop = m => { if (!m) return false; msg("e3", m[0]); const x = m[1] && $(m[1]); if (x) x.focus(); return true; };
  $("cx").onclick = () => { if (stop(miss(S.ca))) return; if (!S.ca) { S.ca = 1; return go(1); } if (miss(0)) { S.ca = 0; go(1); return stop(miss(0)); } build(); go(2); };
  // 核對後以原文為準
  const fixed = (c, f) => c[f] && (c[f].d === 1 && !blank(c[f].t) || c[f].d === 2);
  function build() { S.full = S.nlm.map(r => Object.assign({}, r)); S.chk.forEach((C, i) => { if (C.row == null) return; F.forEach(([f]) => { if (fixed(C, f)) S.full[C.row][f] = C[f].d === 2 ? "未提及" : C[f].t.trim(); }); if (!miss(i)) S.full[C.row].ok = true; }); pickRows(); save(); }
  // rows 是列入比較的文獻，後面各步只用 rows；full 是全部，out 記錄不列入的順序
  function pickRows() { S.out = S.out || []; S.rows = S.full.filter((_, k) => !S.out.includes(k)); }
  function setOut(k, on) { S.out = S.out.filter(x => x !== k).concat(on ? k : []); pickRows(); S.done = false; save(); draw3(); }
  function draw3() {
    if (!S.full) { S.full = S.rows; S.out = []; }   // 舊進度
    const fix = S.chk.reduce((n, C) => n + F.filter(([f]) => fixed(C, f)).length, 0), rest = S.rows.filter(r => !r.ok).length;
    $("vnote").textContent = `已對照原文核實 2 篇${fix ? `，其中 ${fix} 處依原文修改` : ""}。${rest > 0 ? `其他 ${rest} 篇是 NotebookLM 整理的，引用之前要回原文確認。` : ""}`;
    $("tb").innerHTML = AR.cmpTable(all); msg("e4"); const ids = S.full.map((_, k) => k).filter(k => !S.out.includes(k));
    $("tb").querySelectorAll("tbody tr").forEach((tr, j) => tr.cells[0].append(el("br"), el("button", { type: "button", className: "plain", ariaLabel: "不列入 " + S.rows[j].ref, onclick: () => { if (ids.length <= 2) return msg("e4", "比較文獻至少需要 2 篇，不能再拿掉。"); setOut(ids[j], true); } }, "不列入")));
    $("outBox").hidden = !S.out.length; $("outL").replaceChildren(...S.out.map(k => el("li", {}, el("div", {}, S.full[k].ref, el("div", { className: "soft" }, S.full[k].f)), el("div", {}, el("button", { type: "button", className: "plain", onclick: () => setOut(k, false) }, "加回來")))));
  }
  $("cpT").onclick = async () => { const T = AR.COLS.map(c => c[1]).join("\t") + "\n" + S.rows.map(r => AR.COLS.map(([k]) => r[k]).join("\t")).join("\n");
    let ok = true; try { await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([AR.cmpTable(all).replace("<table>", '<table border="1" style="border-collapse:collapse">')], { type: "text/html" }), "text/plain": new Blob([T], { type: "text/plain" }) })]); } catch (e) { ok = await AR.copy(T); }
    msg("e4", ok ? "已複製，可以貼到 Word。" : "無法自動複製，請手動選取表格。", ok); };
  $("b3").onclick = () => { S.ca = 1; go(1); };
  $("done").onclick = () => { S.done = true; save(); location.href = "../conclusion/"; };
  if (S.stage > 0 && (S.nlm || []).length < 2) S.stage = 0; if (S.stage === 2 && (miss(0) || miss(1))) S.stage = 1;
  go(S.stage, true);
})();
