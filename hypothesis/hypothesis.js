// 第6步 假說推導：每條箭頭寫一個假說與理由 → NotebookLM 檢查 → 修正 → 寫一段推導
(() => {
  const $ = id => document.getElementById(id), blank = t => !String(t || "").trim();
  const all = AR.load(), C = all.conc || {};
  if (!C.done || !C.frame) { $("need").hidden = false; $("app").hidden = true; $("stages").hidden = true; return; }
  const S = all.hyp = Object.assign({ stage: 0, i: 0, h: [] }, all.hyp), save = () => AR.save(all);
  const refs = ((all.cmp || {}).rows || []).map(r => r.ref).sort((a, b) => a.localeCompare(b));
  const msg = (id, t, ok) => { $(id).textContent = t || ""; $(id).classList.toggle("ok", !!ok); };
  const el = (n, p, ...k) => { const e = Object.assign(document.createElement(n), p); e.append(...k); return e; };
  let uid = 0;
  const pills = (title, os, cur, set) => { const name = "p" + ++uid; return el("fieldset", { className: "pills" }, el("legend", { className: "fld" }, title), ...os.map((o, j) => el("label", {}, el("input", { type: "radio", name, checked: cur === j, onchange: () => set(j) }), el("span", {}, o)))); };

  // 由研究架構圖列出要寫的假說：直接影響 → 中介 → 調節
  function arrows(f) {
    const v = k => String(f[k] || "").trim().replace(/\s*[（(][^（）()]*[A-Za-z][^（）()]*[)）]$/, ""), t = f.type, A = [], P = { xm: ["X", "Me"], my: ["Me", "Y"], xy: ["X", "Y"] };
    const path = t === "mod" ? "xy" : t === "both" ? f.path || "xm" : "", dir = p => A.push({ k: p, kind: "dir", a: v(P[p][0]), b: v(P[p][1]) });
    if (t === "diff") return [{ k: "diff", kind: "diff", a: v("G1"), b: v("G2"), y: v("Y") }];
    if (t === "med" || t === "both") { dir("xm"); dir("my"); if (f.direct || path === "xy") dir("xy"); A.push({ k: "med", kind: "med", a: v("X"), m: v("Me"), b: v("Y") }); } else dir("xy");
    if (path) A.push({ k: "mod", kind: "mod", m: v("Mo"), a: v(P[path][0]), b: v(P[path][1]) });
    return A;
  }
  const A = arrows(C.frame), sig = JSON.stringify(A);
  if (S.sig !== sig) {   // 架構圖改過：變數相同的假說保留，其餘重寫
    const old = S.h; S.h = A.map(a => old.find(h => h.at === JSON.stringify(a)) || { at: JSON.stringify(a), t: a.kind === "med" ? auto(a, {}) : "", lit: [] });
    Object.assign(S, { sig, stage: 0, i: Math.max(0, S.h.findIndex(h => !h.ok)), res: null, fin: null, raw: "", done: false, pi: null, para: "" }); save();
  }
  function auto(a, h) {   // 選好方向後先給一句，學生可以改
    if (a.kind === "med") return `${a.m}在${a.a}對${a.b}的影響中具有中介效果。`;
    if (a.kind === "mod") return blank(h.cond) ? "" : `${a.m}調節${a.a}對${a.b}的影響；${h.cond.trim()}時，影響較強。`;
    if (h.d == null || h.d === 2) return "";
    if (a.kind === "diff") return h.d ? `${a.b}的${a.y}高於${a.a}。` : `${a.a}的${a.y}高於${a.b}。`;
    return `${a.a}對${a.b}有${h.d ? "負" : "正"}向影響。`;
  }
  const title = a => ({ dir: `${a.a} → ${a.b}`, med: `${a.a} → ${a.m} → ${a.b}（中介效果）`, mod: `${a.m}調節「${a.a} → ${a.b}」（調節效果）`, diff: `${a.a}與${a.b}的${a.y}差異` })[a.kind];
  const lit = h => h.none ? "還沒有找到" : h.lit.join("、"), noTh = h => /^(還沒|沒有|無$|未)/.test(String(h.th || "").trim());

  // 一個假說的填寫欄位（第1、3階段共用）
  function form(box, a, h, edit) {
    const id = "f" + ++uid, T = el("textarea", { className: "short", id: id + "t", value: h.t || "" });
    const put = () => { const was = h.auto, now = auto(a, h); if (blank(h.t) || h.t === was) { h.t = now; T.value = now; } h.auto = now; edit(); };
    if (a.kind === "med" && !h.auto) h.auto = auto(a, h);
    T.oninput = () => { h.t = T.value; edit(); };
    const K = [];
    if (a.kind === "dir") K.push(pills("我預期的方向", ["正向：前者愈高，後者愈高", "負向：前者愈高，後者愈低", "其他，我自己寫"], h.d, j => { h.d = j; put(); }));
    if (a.kind === "diff") K.push(pills(`誰的${a.y}比較高？`, [a.a, a.b, "其他，我自己寫"], h.d, j => { h.d = j; put(); }));
    if (a.kind === "mod") { const i = el("input", { type: "text", id: id + "c", value: h.cond || "", autocomplete: "off", placeholder: "例如：美妝產品、涉入度高" }); i.oninput = () => { h.cond = i.value; put(); }; K.push(el("label", { className: "fld", htmlFor: id + "c" }, "在什麼情況下，影響會比較強？"), i); }
    const txt = (k, label, ph, area) => { const i = el(area ? "textarea" : "input", { id: id + k, value: h[k] || "", placeholder: ph }); if (area) i.className = "short"; else { i.type = "text"; i.autocomplete = "off"; } i.oninput = () => { h[k] = i.value; edit(); }; return [el("label", { className: "fld", htmlFor: id + k }, label), i]; };
    const L = el("fieldset", {}, el("legend", { className: "fld" }, "文獻：哪些文獻支持這個假說？")), none = el("input", { type: "checkbox", checked: !!h.none });
    const bs = refs.map(r => { const c = el("input", { type: "checkbox", checked: h.lit.includes(r) }); c.onchange = () => { h.lit = refs.filter((x, j) => bs[j].checked); if (c.checked) h.none = none.checked = false; edit(); }; L.append(el("label", { className: "chk" }, c, " " + r)); return c; });
    none.onchange = () => { h.none = none.checked; if (h.none) { h.lit = []; bs.forEach(b => { b.checked = false; }); } edit(); }; L.append(el("label", { className: "chk" }, none, " 還沒有找到"));
    box.replaceChildren(...K, el("label", { className: "fld", htmlFor: id + "t" }, "假說"), T, ...txt("th", "理論：哪個理論可以解釋？", "沒有的話，寫「還沒找到」"), L, ...txt("rs", "推論：為什麼會有這個影響？寫一兩句話", "", true));
  }
  function lacks(h) {
    const say = [...new Set(A.flatMap(a => [a.a, a.b, a.m, a.y]))].filter(Boolean).reduce((s, v) => s.split(v).join(""), String(h.t || ""));   // 變數名稱本身可以有「是否」
    if (blank(h.t)) return "請寫出假說。"; if (/可能(?!性)|也許|或許|是否|[？?]/.test(say)) return "假說要寫出明確的預期，不要用「可能」「是否」或問句。";
    if (blank(h.th)) return "請填寫理論；沒有的話，寫「還沒找到」。"; if (!h.lit.length && !h.none) return "請勾選文獻，或勾選「還沒有找到」。"; if (blank(h.rs)) return "請寫一兩句話說明推論。"; return "";
  }

  function go(n, quiet) {
    S.stage = n; save();
    document.querySelectorAll("[data-stage]").forEach(e => { e.hidden = +e.dataset.stage !== n; });
    [...$("stages").children].forEach((li, k) => { li.className = k < n ? "done" : k === n ? "now" : ""; });
    [draw0, draw1, draw2, draw3][n]();
    if (!quiet) { scrollTo(0, 0); document.querySelector(`[data-stage="${n}"] [tabindex="-1"]`).focus({ preventScroll: true }); }
  }
  function draw0() {
    const i = S.i, h = S.h[i], n = A.length; document.querySelector(".rqNow").textContent = C.rq; $("fig").innerHTML = Frame.svg(C.frame).code; $("tb").innerHTML = AR.cmpTable(all);
    $("cnt").textContent = `第 ${i + 1}／${n} 個假說`; $("ask").textContent = `H${i + 1}　${title(A[i])}`;
    form($("form"), A[i], h, () => { S.res = S.fin = null; S.raw = ""; S.done = false; h.ok = false; save(); msg("e0"); });
    $("b0").hidden = !i; $("x0").textContent = i < n - 1 ? "下一個假說" : "請 NotebookLM 檢查"; msg("e0");
  }
  const turn = i => { S.i = i; save(); draw0(); $("ask").scrollIntoView({ block: "start" }); };
  $("b0").onclick = () => turn(S.i - 1);
  $("x0").onclick = () => { const h = S.h[S.i], m = lacks(h); if (m) return msg("e0", m); h.ok = true; if (S.i < A.length - 1) return turn(S.i + 1); const u = S.h.findIndex(x => !x.ok); if (u >= 0) return turn(u); go(1); };

  const prompt = () => `接續前面的整理，請回到各篇全文，檢查我的假說。
我的研究問題：${C.rq}

我的假說：
${S.h.map((h, i) => `H${i + 1}：${h.t.trim()}\n理論：${h.th.trim()}\n文獻：${lit(h)}\n推論：${h.rs.trim()}`).join("\n\n")}

請每個假說寫一行，固定 6 欄，用「；」分隔，每行以「；」結尾：
假說編號；文獻是否支持；依據；不一致的結果；可用的理論；推論還缺什麼；

各欄寫法：
- 文獻是否支持：只寫「支持」「部分支持」「不支持」或「未提及」。中介與調節假說，要有文獻直接檢驗過才寫「支持」。
- 依據：支持這個假說的發現，附出處（作者, 年份）。
- 不一致的結果：與這個假說相反或不顯著的發現，附出處。
- 可用的理論：來源中用來解釋這個關係的理論，附出處。
- 推論還缺什麼：指出我的推論缺少的環節，或與來源不符的地方，只要指出，不要代寫。

規則：
- 只根據來源。來源沒有的內容寫「未提及」，不要猜測；推論標「（推論）」。
- 每欄用簡短的句子，欄位裡不要使用「；」。
- 不要使用表格，不要加開頭、結尾或引用編號；使用「變數」一詞。
- 最後一行寫「共 N 筆」。若無法一次寫完，停在完整的一行，寫「待續，已完成 N 筆」；我輸入「繼續」後再接著寫。`;
  function draw1() {
    $("list").replaceChildren(...S.h.map((h, i) => el("li", {}, el("div", {}, el("b", {}, `H${i + 1}　`), h.t), el("button", { type: "button", className: "plain", onclick: () => { S.i = i; go(0); } }, "修改"))));
    $("pre").textContent = prompt(); $("paste").value = S.raw || ""; msg("e1"); msg("e2");
  }
  $("cp").onclick = async () => { const ok = await AR.copy(prompt()); msg("e1", ok ? "已複製，請到 NotebookLM 貼上。" : "無法自動複製，請從下方「查看 Prompt」手動複製。", ok); };
  $("paste").oninput = () => msg("e2"); $("b1").onclick = () => go(0);
  $("x1").onclick = () => {
    const raw = $("paste").value; if (blank(raw)) return msg("e2", "請先貼上 NotebookLM 的回覆。"); if (S.res && raw === S.raw) return go(2);
    const r = AR.parseHyp(raw); if (r.isPrompt) return msg("e2", "這是 Prompt，不是 NotebookLM 的回覆。");
    if (r.bad.length) return msg("e2", `H${r.bad.join("、H")} 的欄位不是 6 欄。請 NotebookLM 照格式重寫這幾行，再整段貼上。`);
    const m = S.h.map((h, i) => i + 1).filter(n => !r.rows[n]);
    if (m.length) return msg("e2", r.more ? `還沒寫完，缺少 H${m.join("、H")}。請在 NotebookLM 輸入「繼續」，把兩段回覆一起貼上。` : `讀不到 H${m.join("、H")}。請確認是否整段複製，或請 NotebookLM 照格式重寫。`);
    S.raw = raw; S.res = S.h.map((h, i) => r.rows[i + 1]); S.fin = S.h.map(h => Object.assign(JSON.parse(JSON.stringify(h)), { dec: null })); S.pi = null; S.para = ""; S.done = false; go(2);
  };

  function draw2() {
    $("vs").replaceChildren(...S.fin.map((f, i) => {
      const h = S.h[i], r = S.res[i], ed = el("div", { hidden: f.dec !== 1 }), chg = () => { S.done = false; save(); msg("e3"); };
      const line = (k, v) => el("div", {}, el("span", { className: "soft" }, k + "："), v);
      form(ed, A[i], f, chg);
      const box = el("div", { className: "pair" }, el("h3", { tabIndex: -1 }, `H${i + 1}　${h.t}`), el("div", { className: "two rows" },
        el("div", {}, el("b", {}, "我寫的"), line("理論", h.th), line("文獻", lit(h)), line("推論", h.rs)),
        el("div", {}, el("b", {}, "NotebookLM"), line("文獻是否支持", r.v), line("依據", r.b), line("不一致的結果", r.c), line("可用的理論", r.t), line("推論還缺什麼", r.g))),
        pills("看過之後，我決定", ["維持", "修改"], f.dec, j => { f.dec = j; ed.hidden = j !== 1; chg(); }), ed);
      return box;
    })); msg("e3");
  }
  $("b2").onclick = () => go(1);
  const same = (a, b) => ["t", "th", "rs"].every(k => String(a[k]).trim() === String(b[k]).trim()) && lit(a) === lit(b);
  const F = i => S.fin[i].dec === 1 ? S.fin[i] : S.h[i];
  $("x2").onclick = () => {
    for (let i = 0; i < S.fin.length; i++) {
      const f = S.fin[i]; let m = f.dec == null ? "請決定維持或修改。" : f.dec === 1 ? lacks(f) || (same(f, S.h[i]) ? "還沒有修改內容；不需要改的話，請選「維持」。" : "") : "";
      if (m) { msg("e3", `H${i + 1}：${m}`); return $("vs").children[i].querySelector("h3").focus(); }
    } go(3);
  };

  function draw3() {
    const th = [], li = []; S.h.forEach((h, i) => { const f = F(i); if (noTh(f)) th.push("H" + (i + 1)); if (f.none) li.push("H" + (i + 1)); });
    $("lack").hidden = !th.length && !li.length; $("lack").textContent = [th.length && `還缺理論：${th.join("、")}`, li.length && `還缺文獻：${li.join("、")}`].filter(Boolean).join("；") + "。之後要補上，假說才有足夠的根據。";
    if (S.pi == null) S.pi = 0; save();
    $("pick").replaceChildren(pills("要寫哪一個假說？", S.h.map((h, i) => "H" + (i + 1)), S.pi, j => { S.pi = j; S.done = false; save(); mat(); msg("e4"); })); $("pick").hidden = S.h.length < 2;
    $("para").value = S.para || ""; mat(); msg("e4");
  }
  function mat() { const f = F(S.pi); $("mat").replaceChildren(...[["理論說明", f.th], ["文獻證據", lit(f)], ["推論", f.rs]].map(([k, v]) => el("div", {}, el("dt", {}, k), el("dd", {}, v)))); $("tail").textContent = `H${S.pi + 1}：${f.t}`; }
  $("para").oninput = () => { S.para = $("para").value; S.done = false; save(); msg("e4"); };
  $("b3").onclick = () => go(2);
  function check() {
    const n = String(S.para || "").replace(/\s/g, "").length; if (!n) { msg("e4", "請寫出推導段落。"); $("para").focus(); return false; }
    if (n < 60) { msg("e4", "段落太短了。請確認有理論說明、文獻證據和推論。"); $("para").focus(); return false; }
    S.done = true; save(); return true;
  }
  $("dl").onclick = async () => { if (!check()) return; try { await Record.download(); msg("e4", "已下載 Word 研究紀錄。", true); } catch (e) { msg("e4", "無法產生 Word 檔，請換一個瀏覽器再試。"); } };
  Steps.check = () => S.stage < 3 ? "還沒寫推導段落。" : check() ? "" : $("e4").textContent;
  if (S.stage > 1 && !S.res) S.stage = 1; if (S.stage && S.h.some(h => !h.ok)) S.stage = 0;
  go(S.stage, true);
})();
