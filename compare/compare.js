// 第4步 文獻比較表：NotebookLM 分批整理全部 → 隨機抽 2 篇，每項用一句原文核實 → 比較表
(() => {
  const $ = id => document.getElementById(id), blank = t => !String(t || "").trim();
  const all = AR.load(), F = AR.COLS.slice(2), K = F.filter(([k]) => /^[sYf]$/.test(k));   // K 是要核實的三項
  const S = all.cmp = Object.assign({ stage: 0, ca: 0, chk: [{}, {}] }, all.cmp), save = () => AR.save(all);
  // 舊進度（先自己整理、再和 NotebookLM 比對）轉成新的格式；轉過來的核對結果不必補貼原文
  if (!S.v) {
    S.chk = S.chk.map((C, i) => { const m = (S.mine || {})[(S.pick || [])[i]] || {}, o = C.row == null ? {} : { row: C.row }; F.forEach(([f]) => { if (C.row != null && C[f] != null) o[f] = C[f] === 1 ? { d: 1, t: m[f] || "", old: true } : { d: 0, old: true }; }); return o; });
    S.stage = Math.max(0, S.stage - 1); S.v = 2; if (S.nlm) S.n = String(S.nlm.length);
  }
  // 核實改成每項一句原文：已經產生比較表的保留，核實到一半的重做
  if (S.v === 2) { S.chk = S.chk.map(c => { if (S.stage !== 2) return c.row == null ? {} : { row: c.row }; F.forEach(([f]) => { if (c[f] && c[f].d != null) c[f].old = true; }); return c; }); S.v = 3; }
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
  const COLS8 = "第一作者（年份）；篇名；研究對象；自變數；中介或調節變數；依變數；主要發現；未來研究方向；";
  const RULES = parts => `規則：
- 固定 8 欄，以「；」分隔，每行以「；」結尾；欄位內有多項時用「、」分隔，不要在欄位內使用「；」。
- 每一篇都要單獨一行，不得合併、跳過或重複。
- 篇名照原文抄寫，不要翻譯；英文只寫前 8 個字，中文只寫前 15 個字。
- 變數名稱寫英文原文並附中文；沒有中介或調節變數的寫「無」。
- 研究對象寫出誰、在什麼情境或產品類別；主要發現寫出影響的方向。
- 只根據來源；來源沒有寫的填「未提及」，不得猜測；推論的內容標「（推論）」。
- 不要加開頭、說明或引用編號。
${parts ? "- 每批最後一行寫「待續，已完成 N 筆」，然後停下來；我輸入「繼續」後，接著整理下一批。" : "- 若輸出會被截斷，請在完整的一行後停止，寫「待續，已完成 N 筆」；我輸入「繼續」後接著寫。"}全部完成後，最後一行寫「共 N 筆」。`;
  const UNK = "無法確定";
  const prompt = () => { const n = int("n"), b = int("b"), p = b < n; return `請整理此 Notebook 中的每一篇文獻，共 ${n} 篇。${p ? `依來源清單的順序，每次只整理 ${b} 篇，` : ""}不要使用表格，每篇一行：
${COLS8}

${RULES(p)}`; };
  const fill = () => { const miss = int("n") - S.nlm.length, b = int("b"); return `以下 ${S.nlm.length} 篇文獻已經整理完成：
${S.nlm.map(r => r.ref + (named(r) ? " " + r.ti : "")).join("、")}

此 Notebook 共有 ${int("n")} 篇文獻。請找出還沒有列出的文獻，${b && b < miss ? `每次只整理 ${b} 篇，` : ""}不要使用表格，每篇一行：
${COLS8}

${RULES(b && b < miss)}
- 不要重複已經完成的文獻；全部都有了，只寫「共 0 筆」。`; };
  const numErr = () => int("n") == null ? ["請先填寫「筆記本裡有幾篇文獻」。", "n"] : int("n") < 2 ? ["比較文獻至少需要 2 篇。", "n"] : int("b") == null ? ["請先填寫「每次整理幾篇」。", "b"] : null;
  function draw1() {
    ["n", "b"].forEach(k => { $(k).value = S[k] == null ? "" : S[k]; $(k).oninput = () => { S[k] = $(k).value; S.done = false; save(); msg("e1"); msg("e5"); see(); count(); }; });
    $("paste").value = S.raw || ""; wrong = ""; ["e1", "e2", "e4b", "e5", "eT", "eT2"].forEach(k => msg(k)); see(); count();
  }
  const see = () => { const bad = numErr(); $("pre").textContent = bad ? "填好上面兩格，就會出現完整的 Prompt。" : prompt(); $("how").textContent = !bad && int("b") < int("n") ? `在 NotebookLM 一直輸入「繼續」，大約會有 ${Math.ceil(int("n") / int("b"))} 批回覆。每一批都貼在這裡，接在前一批後面。全部貼完，再按「開始核實」。` : "把整段回覆貼在這裡。"; };
  $("cp").onclick = async () => { const m = numErr(); if (m) { msg("e1", m[0]); return $(m[1]).focus(); } const ok = await AR.copy(prompt()); msg("e1", ok ? "已複製，請到 NotebookLM 貼上。" : "無法自動複製，請從下方「查看 Prompt」手動複製。", ok); };
  $("cpF").onclick = async () => { const m = numErr(); if (m) { msg("e4b", m[0]); return $(m[1]).focus(); } const ok = await AR.copy(fill()); msg("e4b", ok ? "已複製，請貼到同一個對話，再把回覆接著貼在上面空格的最後面。" : "無法自動複製，請換一個瀏覽器再試。", ok); };

  const named = r => !blank(r.ti) && r.ti !== UNK;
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
  const alike = (a, b) => { if (named(a) && named(b)) return norm(a.ti) === norm(b.ti) ? 1 : 0; const p = pairs(a), q = pairs(b); let n = 0; p.forEach(x => { if (q.has(x)) n++; }); return n / (Math.min(p.size, q.size) || 1); };
  function count() {
    const L = S.nlm || [], n = int("n"); $("got").hidden = !L.length; if (!L.length) return; const d = n == null ? 0 : n - L.length, E = ending(L.length);
    $("cnt").textContent = n == null ? `已經讀到 ${L.length} 篇` : `已經讀到 ${L.length}／${n} 篇`; $("cntS").textContent = n == null ? "請填寫筆記本裡有幾篇文獻。" : d > 0 ? `還少 ${d} 篇。${E[1]}` : d < 0 ? "讀到的比填寫的多，請確認篇數，或刪除重複的文獻。" : "全部都讀到了。"; $("fillR").hidden = d <= 0 || !E[0];
    const by = {}; L.forEach((r, k) => { (by[same(r)] = by[same(r)] || []).push(k); }); S.ok2 = S.ok2 || [];
    const many = n != null && L.length > n;   // 讀到的比填寫的多，才把同名的全部列出來；否則只列內容很像的
    const D = Object.entries(by).filter(([k, v]) => v.length > 1 && !S.ok2.includes(k + v.length)).map(([k, v]) => [k, v, many ? v : v.filter(x => v.some(y => y !== x && alike(L[x], L[y]) >= .4))]).filter(d => d[2].length > 1); $("dupBox").hidden = !D.length;
    $("dup").replaceChildren(...D.flatMap(([k, v, show]) => [...show.map(x => el("li", {}, el("div", {}, L[x].ref + "　" + (L[x].ti || ""), el("div", { className: "soft" }, L[x].f)), el("div", {}, el("button", { type: "button", className: "plain", onclick: () => { S.del = (S.del || []).concat(id(L[x])); S.nlm.splice(x, 1); reset(); S.done = false; save(); msg("e5"); count(); } }, "刪除")))), el("li", {}, el("span", {}), el("button", { type: "button", className: "plain", onclick: () => { S.ok2.push(k + v.length); save(); count(); } }, "是不同的文獻，都保留"))]));
    $("refs").replaceChildren(...L.map(r => el("li", {}, r.ref + (r.ti ? "　" + r.ti : ""))));
    const no = L.filter(r => blank(r.ti)).length; $("tiBox").hidden = !no; $("tiN").textContent = `有 ${no} 篇沒有篇名。請複製下面的 Prompt，讓 NotebookLM 補上；原本的內容不用重做。`;
  }
  // 空格裡放全部的回覆，每次貼上就重新讀一次。連 Prompt 一起貼上時，先把 Prompt 拿掉
  const strip = x => x.replace(/\r/g, "").replace(/(?:請整理此 Notebook 中的|以下 \d+ 篇文獻已經整理完成)[\s\S]*?全部完成後，最後一行寫「共 N 筆」。(?:\n- 不要重複已經完成的文獻[^\n]*)?/g, "");
  const id = x => same(x) + "|" + norm(x.f);
  let wrong = "";
  function readAll() {
    const raw = $("paste").value, r = AR.parseTable(strip(raw)), has = new Set(S.del || []), L = (r.rows || []).filter(x => { const k = id(x); if (has.has(k)) return false; has.add(k); return true; }), was = S.nlm || []; L.forEach(x => { if (blank(x.ti) && (S.tt || {})[id(x)]) x.ti = S.tt[id(x)]; });
    const keep = was.every((x, k) => L[k] && id(x) === id(L[k])); if (!keep) reset(); S.rows = null; S.full = null; S.nlm = L; S.raw = raw; S.done = false; save();
    wrong = r.isPrompt ? "貼上的內容包含 Prompt。請只貼 NotebookLM 的回覆。" : r.bad.length ? `「${r.bad[0][0]}」這一行有 ${r.bad[0][1]} 欄，應該是 8 欄${r.bad.length > 1 ? `；共有 ${r.bad.length} 行有問題` : ""}。請在空格裡直接修改，或請 NotebookLM 重新整理這一篇。` : !blank(raw) && !L.length ? "讀不到文獻，請確認是否整段複製。" : "";
    msg("e2", wrong || ""); msg("e5"); count();
  }
  $("paste").oninput = readAll;

  /* 補篇名：舊格式沒有篇名，請 NotebookLM 依內容找出來，再合併進原本的內容 */
  const askT = () => `以下文獻已經整理完成。請依研究對象和主要發現，找出每一篇在此 Notebook 中的篇名。
${S.nlm.map((r, k) => blank(r.ti) ? `${k + 1}. ${r.ref}；研究對象：${r.s}；主要發現：${r.f}` : "").filter(Boolean).join("\n")}

規則：
- 每篇一行，格式為：編號；篇名；
- 篇名照原文抄寫，不要翻譯；英文只寫前 8 個字，中文只寫前 15 個字。
- 同一作者同一年有多篇時，依內容分辨；無法確定的寫「編號；${UNK}；」。
- 每一篇都要寫，編號照上面的，不要重新編號。
- 不要加開頭、說明或引用編號。`;
  $("cpT2").onclick = async () => { S.tq = S.nlm.map(id); save(); const ok = await AR.copy(askT()); msg("eT", ok ? "已複製，請貼到 NotebookLM 的同一個對話。" : "無法自動複製，請換一個瀏覽器再試。", ok); };
  $("tiPaste").oninput = () => {
    const raw = $("tiPaste").value; if (blank(raw)) return; if (/找出每一篇在此 Notebook 中的篇名/.test(raw)) return msg("eT", "貼上的內容包含 Prompt。請只貼 NotebookLM 的回覆。");
    if (!S.tq) return msg("eT", "請先按上面的按鈕複製 Prompt。");   // 編號以複製當時的順序為準
    const tt = S.tt = S.tt || {}, hit = {}; let n = 0;
    raw.replace(/\*\*|`/g, "").split("\n").forEach(l => { const m = l.match(/^\s*(\d+)\s*[.、．]?\s*[；;]\s*(.+?)\s*[；;]?\s*$/); if (!m || !S.tq[m[1] - 1]) return; hit[S.tq[m[1] - 1]] = m[2].replace(/\s*\[\d+(?:[,，\s\-–]+\d+)*\]/g, "").replace(/[；;]/g, "，").trim(); });
    S.nlm.forEach(x => { const k = id(x); if (blank(x.ti) && hit[k]) { x.ti = tt[k] = hit[k]; n++; } });
    if (!n) return msg("eT", "讀不到篇名，請確認是否整段複製。"); S.rows = null; S.full = null; S.done = false; merge(); save(); $("tiPaste").value = ""; msg("e5"); count(); const u = S.nlm.filter(x => x.ti === UNK).length;
    msg(S.nlm.some(x => blank(x.ti)) ? "eT" : "eT2", `已補上 ${n} 篇的篇名。${u ? `其中 ${u} 篇無法確定，比較表會寫「${UNK}」。` : ""}${S.nlm.some(x => blank(x.ti)) ? "還有沒補到的，請再複製一次 Prompt。" : ""}`, true);
  };
  // 全部都有篇名之後，寫回上面的空格，變成 8 欄的格式；寫回後讀到的內容必須完全相同，否則維持原樣
  function merge() {
    if (S.nlm.some(x => blank(x.ti))) return; const by = {}; S.nlm.forEach(x => { by[id(x)] = x.ti; });
    const out = strip(S.raw || "").split("\n").map(l => { const p = AR.parseTable(l), x = p.rows && p.rows[0]; if (!x || p.rows.length !== 1 || !blank(x.ti) || l.split("；").length < 7) return l; const i = l.indexOf("；"), ti = by[id(x)]; return ti ? l.slice(0, i) + "；" + ti + l.slice(i) : l; }).join("\n");
    const has = new Set(S.del || []), L = (AR.parseTable(out).rows || []).filter(x => { const k = id(x); if (has.has(k)) return false; has.add(k); return true; }), same3 = L.length === S.nlm.length && L.every((x, k) => AR.COLS.every(([c]) => x[c] === S.nlm[k][c]));
    if (same3) { S.raw = out; $("paste").value = out; }
  }
  let sure = "", armed = 0;
  $("clr").onclick = () => { if (!armed) { armed = setTimeout(() => { armed = 0; $("clr").textContent = "全部清除，重新貼上"; }, 6000); $("clr").textContent = "確定清除？再按一次"; return; } clearTimeout(armed); armed = 0; $("clr").textContent = "全部清除，重新貼上"; S.nlm = null; S.raw = ""; S.ok2 = []; S.del = []; S.tt = {}; S.tq = null; S.done = false; reset(); save(); draw1(); };
  $("x1").onclick = () => {
    if (wrong) { msg("e2", wrong); return $("paste").focus(); } const m = numErr(), L = S.nlm || []; if (L.length && int("n") == null && m) { msg("e5", m[0]); return $("n").focus(); }
    if (L.length < 2) return msg("e5", L.length ? "比較文獻至少需要 2 篇。" : "請先貼上 NotebookLM 的回覆。");
    const t = L.length !== int("n") ? `讀到 ${L.length} 篇，和填寫的 ${int("n")} 篇不同。` : ""; const noT = L.filter(x => blank(x.ti)).length; if (!t && noT && sure !== "ti") { sure = "ti"; return msg("e5", `還有 ${noT} 篇沒有篇名。請先補上；不補也要繼續，請再按一次「開始核實」。`); }
    if (t && sure !== t) { sure = t; return msg("e5", t + "確定要繼續，請再按一次「開始核實」。"); }
    go(1);
  };

  // 核實：隨機抽 2 篇，打不開 PDF 時可以換一篇
  function pickOne(i) { const no = [S.chk[0].row, S.chk[1].row].filter(x => x != null), L = S.nlm.map((_, k) => k).filter(k => !no.includes(k)); if (L.length) S.chk[i] = { row: L[Math.floor(Math.random() * L.length)] }; S.done = false; save(); }
  const isC = s => /[\u4e00-\u9fff]/.test(s), OPT = ["正確", "要修改", "原文找不到"], row = i => S.nlm[S.chk[i].row], W = (i, f) => (S.chk[i][f] = S.chk[i][f] || {});
  const head = r => r.ref + (named(r) ? "　" + r.ti : ""), need = i => K.some(([f]) => blank(W(i, f).q));
  // 請 NotebookLM 每項抄一句原文，同學對照原文後再決定。換一篇時只問新的那一篇
  const ask = () => { const A = [0, 1].filter(need), L = A.length ? A : [0, 1]; return `請為下列 ${L.length} 篇文獻，從原文逐字抄出支持各項內容的句子，每項只抄一句：
${L.map(i => `${i + 1}. ${head(row(i))}\n${K.map(([f, t]) => `${t}：${row(i)[f]}`).join("\n")}`).join("\n")}

規則：
- 每項一行，格式為：編號；項目；原文句子；頁碼；
- 項目只寫「研究對象」「依變數」或「主要發現」；編號照上面的。
- 照原文的語言逐字抄寫，不要翻譯、改寫或省略。
- 同一作者同一年有多篇時，依篇名和內容分辨，不要混用不同文獻的句子。
- 原文沒有支持的句子，寫「編號；項目；找不到；無；」。
- 不要加開頭或說明。`; };
  const cite = x => x.replace(/\s*\[\d+(?:[,，\s\-–]+\d+)*\]/g, "").trim();
  function readAsk(raw) {
    const out = []; raw.replace(/\*\*|`/g, "").split("\n").forEach(l => {
      const p = l.trim().split(l.includes("；") ? "；" : ";").map(x => x.trim()); while (p.length && !p[p.length - 1]) p.pop(); const k = (p[0] || "").match(/^([12])\s*[.、．]?$/), f = K.find(x => x[1] === p[1]); if (!k || !f || p.length < 3) return;
      const pg = p.length > 3 ? cite(p.pop()) : ""; out.push([k[1] - 1, f[0], cite(p.slice(2).join("；")).replace(/^[「『“"]|[」』”"]$/g, "").trim(), pg]); });
    return out;
  }
  const NO = s => /^(找不到|無|沒有)[。.]?$/.test(String(s || "").trim());
  function draw2() {
    [0, 1].forEach(k => { if (S.chk[k].row == null || !S.nlm[S.chk[k].row]) { S.chk[k] = {}; pickOne(k); } });
    $("rowPick").replaceChildren(...[0, 1].map(i => el("div", { className: "pair" }, el("div", { className: "row" }, el("b", {}, `${i + 1}. ${head(row(i))}`), ...(S.nlm.length > 2 ? [el("button", { type: "button", className: "plain", onclick: () => { pickOne(i); S.ver = ""; save(); draw2(); } }, "換一篇")] : [])))));
    $("ver").value = S.ver || ""; $("preV").textContent = ask(); msg("eV"); msg("eV2"); msg("e3"); cards();
  }
  function cards() {
    const has = [0, 1].some(i => K.some(([f]) => !blank(W(i, f).q))); $("cf").hidden = !has; if (!has) return;
    $("cf").replaceChildren(el("h3", { style: "margin-top:20px" }, "③ 原文支持 AI 整理的內容嗎？"), el("p", { className: "soft" }, "先確認原文真的有這句話：複製句子的開頭，到 PDF 按 Ctrl + F（Mac 按 Command + F）搜尋。再看兩邊的意思合不合。"), ...[0, 1].flatMap(i => [el("h3", { style: "margin-top:20px" }, `${i + 1}. ${head(row(i))}`), ...K.map(([f, t]) => {
      const c = W(i, f), tid = `t_${i}_${f}`, box = el("div", {}), no = NO(c.q), ed = () => { S.done = false; delete c.old; save(); msg("e3"); };
      const more = () => { if (c.d !== 1) return box.replaceChildren(...(c.d === 2 ? [el("p", { className: "soft" }, `比較表的「${t}」會改寫成「原文找不到」。`)] : [])); if (c.t == null) c.t = row(i)[f]; const a = el("textarea", { className: "short", id: tid, value: c.t }); a.oninput = () => { c.t = a.value; ed(); }; box.replaceChildren(el("label", { className: "fld", htmlFor: tid }, "改成什麼？"), a); };
      const q = c.q || "", h = isC(q) ? q.slice(0, 10) : q.split(/\s+/).slice(0, 6).join(" "), b = el("button", { type: "button", className: "plain", ariaLabel: `複製第 ${i + 1} 篇${t}的句子開頭`, onclick: async () => { b.textContent = await AR.copy(h) ? "已複製" : "無法複製"; setTimeout(() => { b.textContent = "複製句子的開頭"; }, 1200); } }, "複製句子的開頭"); more();
      return el("div", { className: "pair" }, el("h3", {}, t), el("div", { className: "two" }, el("div", {}, el("b", {}, "AI 整理"), row(i)[f]), el("div", {}, el("b", {}, "原文" + (c.pg && !NO(c.pg) ? `（${/^\d+$/.test(c.pg) ? "第 " + c.pg + " 頁" : c.pg}）` : "")), blank(q) ? "（回覆裡沒有這一項）" : no ? "NotebookLM 找不到支持的句子" : q)), ...(blank(q) || no ? [] : [el("div", { className: "row" }, b)]),
        el("fieldset", { className: "pills" }, el("legend", { className: "sr" }, t + "核實結果"), ...OPT.map((o, j) => el("label", {}, el("input", { type: "radio", name: `c_${i}_${f}`, checked: c.d === j, onchange: () => { c.d = j; ed(); more(); } }), el("span", {}, o)))), box);
    })]));
  }
  $("cpV").onclick = async () => { const ok = await AR.copy(ask()); msg("eV", ok ? "已複製，請貼到 NotebookLM 的同一個對話。" : "無法自動複製，請從下方「查看 Prompt」手動複製。", ok); };
  $("ver").oninput = () => {
    const raw = $("ver").value; S.ver = raw; msg("e3"); if (blank(raw)) { save(); return msg("eV2"); } if (/從原文逐字抄出支持各項內容/.test(raw)) { save(); return msg("eV2", "貼上的內容包含 Prompt。請只貼 NotebookLM 的回覆。"); }
    const r = readAsk(raw); r.forEach(([i, f, q, pg]) => { const c = W(i, f); if (q !== (c.q || "")) S.chk[i][f] = { q, pg }; else c.pg = pg; }); S.done = false; save();
    const m = [0, 1].flatMap(i => K.filter(([f]) => blank(W(i, f).q)).map(x => `第 ${i + 1} 篇的${x[1]}`)); msg("eV2", !r.length ? "讀不到原文句子，請確認是否整段複製。" : m.length ? `缺少${m.join("、")}，請 NotebookLM 補上。` : ""); cards();
  };
  $("cb").onclick = () => go(0);
  // 還沒核實完的地方：[說明, 欄位]
  const miss = i => {
    if (S.chk[i].row == null) return ["還沒有抽出文獻。", ""];
    for (const [f, t] of K) { const c = S.chk[i][f] || {}, n = `第 ${i + 1} 篇的${t}：`; if (c.old && c.d != null) continue;
      if (blank(c.q)) return [n + "請先複製 Prompt，再把 NotebookLM 的回覆貼回來。", "ver"]; if (c.d == null) return [n + "請選擇原文支不支持 AI 整理的內容。", ""]; if (c.d === 0 && NO(c.q)) return [n + "沒有找到原文，不能選「正確」。", ""]; if (c.d === 1 && blank(c.t)) return [n + "請填寫要改成什麼。", `t_${i}_${f}`]; }
    return null;
  };
  const stop = m => { if (!m) return false; msg("e3", m[0]); const x = m[1] && $(m[1]); if (x) x.focus(); return true; };
  $("cx").onclick = () => { if (stop(miss(0) || miss(1))) return; build(); go(2); };
  // 核實後以原文為準。舊進度可能核實過其他欄，一樣保留
  const fixed = (c, f) => c[f] && (c[f].d === 1 && !blank(c[f].t) || c[f].d === 2);
  function build() { S.full = S.nlm.map(r => Object.assign({}, r)); S.chk.forEach((c, i) => { if (c.row == null) return; F.forEach(([f]) => { if (fixed(c, f)) S.full[c.row][f] = c[f].d === 2 ? "原文找不到" : c[f].t.trim(); }); if (!miss(i)) S.full[c.row].ok = true; }); pickRows(); save(); }
  // rows 是列入比較的文獻，後面各步只用 rows；full 是全部，out 記錄不列入的順序
  function pickRows() { S.out = S.out || []; S.rows = S.full.filter((_, k) => !S.out.includes(k)); }
  function setOut(k, on) { S.out = S.out.filter(x => x !== k).concat(on ? k : []); pickRows(); S.done = false; save(); draw3(); }
  function draw3() {
    if (!S.full) { S.full = S.rows; S.out = []; }   // 舊進度
    const fix = S.chk.reduce((n, C) => n + F.filter(([f]) => fixed(C, f)).length, 0), rest = S.rows.filter(r => !r.ok).length;
    $("vnote").textContent = `已隨機抽 2 篇，對照原文核實${fix ? `，其中 ${fix} 處依原文修改` : ""}。${rest > 0 ? `其他 ${rest} 篇是 NotebookLM 整理的，引用之前要回原文確認。` : ""}`;
    $("tb").innerHTML = AR.cmpTable(all); msg("e4"); const ids = S.full.map((_, k) => k).filter(k => !S.out.includes(k));
    $("tb").querySelectorAll("tbody tr").forEach((tr, j) => tr.cells[0].append(el("br"), el("button", { type: "button", className: "plain", ariaLabel: "不列入 " + S.rows[j].ref, onclick: () => { if (ids.length <= 2) return msg("e4", "比較文獻至少需要 2 篇，不能再拿掉。"); setOut(ids[j], true); } }, "不列入")));
    $("outBox").hidden = !S.out.length; $("outL").replaceChildren(...S.out.map(k => el("li", {}, el("div", {}, S.full[k].ref, el("div", { className: "soft" }, S.full[k].f)), el("div", {}, el("button", { type: "button", className: "plain", onclick: () => setOut(k, false) }, "加回來")))));
  }
  $("cpT").onclick = async () => { const T = AR.colsOf(S.rows).map(c => c[1]).join("\t") + "\n" + S.rows.map(r => AR.colsOf(S.rows).map(([k]) => r[k]).join("\t")).join("\n");
    let ok = true; try { await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([AR.cmpTable(all).replace("<table>", '<table border="1" style="border-collapse:collapse">')], { type: "text/html" }), "text/plain": new Blob([T], { type: "text/plain" }) })]); } catch (e) { ok = await AR.copy(T); }
    msg("e4", ok ? "已複製，可以貼到 Word。" : "無法自動複製，請手動選取表格。", ok); };
  $("b3").onclick = () => { go(1); };
  $("done").onclick = () => { S.done = true; save(); location.href = "../conclusion/"; };
  if (S.stage > 0 && (S.nlm || []).length < 2) S.stage = 0; if (S.stage === 2 && (miss(0) || miss(1))) S.stage = 1;
  go(S.stage, true);
})();
