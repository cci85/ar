// 第4步 文獻比較表：自己整理 2 篇 → NotebookLM 整理全部 → 核對這 2 篇 → 比較表
(() => {
  const $ = id => document.getElementById(id), blank = t => !String(t || "").trim();
  const all = AR.load(), kept = ((all.lit || {}).items || []).filter(x => x.keep === 0), F = AR.COLS.slice(1);
  if (kept.length < 2) { $("need").hidden = false; $("app").hidden = true; $("stages").hidden = true; return; }
  const S = all.cmp = Object.assign({ stage: 0, at: 0, ca: 0, pick: [], mine: null, chk: [{}, {}] }, all.cmp), save = () => AR.save(all);
  const msg = (id, t, ok) => { $(id).textContent = t || ""; $(id).classList.toggle("ok", !!ok); };
  const el = (n, p, ...k) => { const e = Object.assign(document.createElement(n), p); e.append(...k); return e; };
  const key = x => `${x.au}|${x.yr}|${x.ti}`, label = x => `${x.au}（${x.yr}）　${x.ti}`, find = k => kept.find(x => key(x) === k);
  const HINT = { s: "例如：追蹤美妝網紅的大學生", X: "", M: "沒有就寫「無」", Y: "", f: "例如：自我揭露愈多，知覺真實性愈高", n: "通常在論文最後一節；沒有就寫「無」" };
  [0, 1].forEach(i => { if (!find(S.pick[i])) S.pick[i] = key(kept.find(x => !S.pick.includes(key(x))) || kept[i]); });

  function go(n, quiet) {
    S.stage = n; save();
    document.querySelectorAll("[data-stage]").forEach(e => { e.hidden = +e.dataset.stage !== n; });
    [...$("stages").children].forEach((li, k) => { li.className = k < n ? "done" : k === n ? "now" : ""; });
    [draw0, draw1, draw2, draw3][n]();
    if (!quiet) { scrollTo(0, 0); document.querySelector(`[data-stage="${n}"] [tabindex="-1"]`).focus({ preventScroll: true }); }
  }
  const M = i => (S.mine && S.mine[S.pick[i]]) || {};
  function draw0() {
    const i = S.at, k = S.pick[i]; $("mn").textContent = `第 ${i + 1} 篇／共 2 篇`;
    $("pick").replaceChildren(...kept.filter(x => key(x) === k || key(x) !== S.pick[1 - i]).map(x => el("option", { value: key(x), selected: key(x) === k }, label(x))));
    $("mf").replaceChildren(...F.flatMap(([f, t]) => { const a = el(f === "f" || f === "n" ? "textarea" : "input", { id: "m_" + f, value: M(i)[f] || "", placeholder: HINT[f], autocomplete: "off" }); if (a.tagName === "INPUT") a.type = "text"; else a.className = "short";
      a.oninput = () => { S.mine = S.mine || {}; S.mine[k] = Object.assign({}, S.mine[k], { [f]: a.value }); S.chk[i] = {}; S.done = false; save(); msg("e0"); }; return [el("label", { className: "fld", htmlFor: "m_" + f }, t), a]; }));
    $("mp").style.visibility = i ? "visible" : "hidden"; $("mx").textContent = i ? "下一步" : "下一篇"; msg("e0");
  }
  $("pick").onchange = () => { S.pick[S.at] = $("pick").value; S.chk[S.at] = {}; save(); draw0(); };
  $("mp").onclick = () => { S.at = 0; go(0); };
  const lack = i => F.find(([f]) => blank(M(i)[f]));
  $("mx").onclick = () => { const m = lack(S.at); if (m) { msg("e0", `請填寫「${m[1]}」。`); return $("m_" + m[0]).focus(); }
    if (!S.at) { S.at = 1; return go(0); } if (lack(0)) { S.at = 0; go(0); return msg("e0", "這一篇還沒填完。"); } go(1); };

  const prompt = () => `請逐篇整理此 Notebook 中的每一篇文獻，不要使用表格，每篇一行：
第一作者（年份）；研究對象；自變數；中介或調節變數；依變數；主要發現；未來研究方向；

規則：
- 固定 7 欄，以「；」分隔，每行以「；」結尾；欄位內有多項時用「、」分隔，不要在欄位內使用「；」。
- 變數名稱寫英文原文並附中文；沒有中介或調節變數的寫「無」。
- 研究對象寫出誰、在什麼情境或產品類別；主要發現寫出影響的方向。
- 只根據來源；來源沒有寫的填「未提及」，不得猜測；推論的內容標「（推論）」。
- 若輸出會被截斷，請在完整的一行後停止，寫「待續，已完成 N 筆」；我輸入「繼續」後接著寫。
- 不要加開頭、說明或引用編號。全部完成後，最後一行寫「共 N 筆」。`;
  function draw1() { $("pre").textContent = prompt(); $("paste").value = S.raw || ""; $("upl").textContent = `共 ${kept.length} 篇：${kept.map(x => `${x.au}（${x.yr}）`).join("、")}。`; msg("e1"); msg("e2"); }
  $("cp").onclick = async () => { const ok = await AR.copy(prompt()); msg("e1", ok ? "已複製，請到 NotebookLM 貼上。" : "無法自動複製，請從下方「查看 Prompt」手動複製。", ok); };
  $("paste").oninput = () => msg("e2");
  $("b1").onclick = () => { S.at = 1; go(0); };
  $("x1").onclick = () => {
    const raw = $("paste").value; if (blank(raw)) return msg("e2", "請先貼上 NotebookLM 的回覆。");
    if (S.rows && raw === S.raw) { S.ca = 0; return go(2); }
    const r = AR.parseTable(raw); if (r.isPrompt) return msg("e2", "這是 Prompt，不是 NotebookLM 的回覆。");
    if (r.more) return msg("e2", "NotebookLM 還沒整理完。請在對話中輸入「繼續」，把後面的內容接著貼在同一格。");
    if (r.bad.length) return msg("e2", `「${r.bad[0][0]}」這一行有 ${r.bad[0][1]} 欄，應該是 7 欄。請 NotebookLM 重新整理這一篇，或在上面直接修改。`);
    if (r.rows.length < 2) return msg("e2", "讀到的文獻不到 2 篇，請確認是否整段複製。");
    if (r.total && r.total !== r.rows.length) return msg("e2", `NotebookLM 說共 ${r.total} 筆，但只讀到 ${r.rows.length} 筆。請確認是否整段複製。`);
    S.raw = raw; S.nlm = r.rows; S.rows = null; S.chk = [{}, {}]; S.ca = 0; S.done = false; build(); go(2);
  };

  // 核對：自動配對作者與年份，配對不到時由學生選擇
  const auto = i => { const p = find(S.pick[i]), a = p.au.toLowerCase().split(/[\s,]+/).filter(w => w.length > 1 || /[\u4e00-\u9fff]/.test(w)); return S.nlm.findIndex(r => r.ref.includes(p.yr) && a.some(w => r.ref.toLowerCase().includes(w))); };
  function draw2() {
    const i = S.ca, p = find(S.pick[i]), C = S.chk[i]; if (C.row == null) { const k = auto(i); if (k >= 0) C.row = k; }
    $("cn").textContent = `第 ${i + 1} 篇／共 2 篇`; $("ct").textContent = label(p); msg("e3");
    const sel = el("select", { id: "rp", onchange: () => { S.chk[i] = { row: sel.value === "" ? null : +sel.value }; save(); draw2(); } }, el("option", { value: "" }, "請選擇"), ...S.nlm.map((r, k) => el("option", { value: k, selected: C.row === k }, r.ref)));
    $("rowPick").replaceChildren(el("label", { className: "fld", htmlFor: "rp" }, "NotebookLM 的哪一筆是這篇？"), sel);
    $("cf").replaceChildren(...(C.row == null ? [] : F.map(([f, t]) => el("div", { className: "pair" }, el("h3", {}, t),
      el("div", { className: "two" }, el("div", {}, el("b", {}, "我的整理"), M(i)[f]), el("div", {}, el("b", {}, "NotebookLM"), S.nlm[C.row][f])),
      el("fieldset", { className: "pills" }, el("legend", { className: "sr" }, t + "核對結果"), ...["意思一樣", "我的正確", "NotebookLM 正確"].map((o, j) => el("label", {}, el("input", { type: "radio", name: "c_" + f, checked: C[f] === j, onchange: () => { C[f] = j; S.done = false; save(); msg("e3"); } }), el("span", {}, o))))))));
    $("cx").textContent = i ? "產生比較表" : "核對下一篇";
  }
  $("cb").onclick = () => { if (!S.ca) return go(1); S.ca = 0; go(2); };
  const miss = i => S.chk[i].row == null ? "請先選擇 NotebookLM 的哪一筆是這篇。" : (m => m ? `請核對「${m[1]}」。` : "")(F.find(([f]) => S.chk[i][f] == null));
  $("cx").onclick = () => { const m = miss(S.ca); if (m) return msg("e3", m); if (S.ca && S.chk[0].row === S.chk[1].row) return msg("e3", "兩篇選到同一筆，請重新選擇。"); if (!S.ca) { S.ca = 1; return go(2); } if (miss(0)) { S.ca = 0; go(2); return msg("e3", miss(0)); } build(); go(3); };
  // 核對後以正確的一方為準；意思一樣時用 NotebookLM 的寫法（有英文原名）
  function build() { S.rows = S.nlm.map(r => Object.assign({}, r)); S.chk.forEach((C, i) => { if (C.row == null) return; F.forEach(([f]) => { if (C[f] === 1) S.rows[C.row][f] = M(i)[f].trim(); }); S.rows[C.row].ok = true; }); save(); }
  function draw3() {
    const fix = S.chk.reduce((n, C) => n + F.filter(([f]) => C[f] === 1).length, 0), rest = S.rows.length - 2;
    $("vnote").textContent = `已核對 2 篇${fix ? `，其中 ${fix} 處改用你的整理` : ""}。${rest > 0 ? `其他 ${rest} 篇是 NotebookLM 整理的，引用之前要回原文確認。` : ""}`;
    $("tb").innerHTML = AR.cmpTable(all); msg("e4");
  }
  $("cpT").onclick = async () => { const T = AR.COLS.map(c => c[1]).join("\t") + "\n" + S.rows.map(r => AR.COLS.map(([k]) => r[k]).join("\t")).join("\n");
    let ok = true; try { await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([AR.cmpTable(all).replace("<table>", '<table border="1" style="border-collapse:collapse">')], { type: "text/html" }), "text/plain": new Blob([T], { type: "text/plain" }) })]); } catch (e) { ok = await AR.copy(T); }
    msg("e4", ok ? "已複製，可以貼到 Word。" : "無法自動複製，請手動選取表格。", ok); };
  $("b3").onclick = () => { S.ca = 1; go(2); };
  $("done").onclick = () => { S.done = true; save(); location.href = "../conclusion/"; };
  if (S.stage > 1 && !S.nlm) S.stage = 1; if (S.stage === 3 && (miss(0) || miss(1))) S.stage = 2;
  go(S.stage, true);
})();
