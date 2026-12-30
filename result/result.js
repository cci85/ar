// 結果寫作（講義主題 21）：核對數字 → 結果段落 → 表與圖 → 自我檢查。可以單獨使用；AI 檢查為選用
(() => {
  const $ = id => document.getElementById(id), t = s => String(s == null ? "" : s).trim(), blank = s => !t(s);
  const all = AR.load(), S = all.result = Object.assign({ stage: 0, i: 0, T: [{}], con: [], hf: [], fi: 0, figs: [{ k: 0 }], chk: [], from: {} }, all.result);
  const save = () => AR.save(all), msg = (id, x, ok) => { $(id).textContent = x || ""; $(id).classList.toggle("ok", !!ok); };
  const el = (n, p, ...k) => { const e = Object.assign(document.createElement(n), p); e.append(...k); return e; };
  const pills = (title, name, os, cur, set) => el("fieldset", { className: "pills" }, el("legend", { className: "fld" }, title), ...os.map((o, j) => o && el("label", {}, el("input", { type: "radio", name, checked: cur === j, onchange: () => set(j) }), el("span", {}, o))).filter(Boolean));
  const edit = () => { S.done = false; save(); };
  const end = s => t(s).replace(/[。．.；;，,、]+$/, ""), flat = s => end(t(s).split(/\s*\n+\s*/).map(end).filter(Boolean).join("。"));
  const cat = (a, b) => a + (/[A-Za-z0-9]$/.test(a) !== /^[A-Za-z0-9]/.test(b) && /[A-Za-z0-9\u4e00-\u9fff]$/.test(a) && /^[A-Za-z0-9\u4e00-\u9fff]/.test(b) ? " " : "") + b, join = (...a) => a.reduce(cat, "");
  const fld = (id, name, o, k, ph, f) => { const i = el("input", { type: "text", id, autocomplete: "off", value: o[k] || "", placeholder: ph || "" }); i.oninput = () => { o[k] = i.value; edit(); f(); }; return el("div", {}, el("label", { className: "fld", htmlFor: id }, name), i); };

  /* 自動帶入：學生沒有改過的欄位，跟著前面的步驟更新 */
  const lines = s => t(s).split("\n").map(x => end(x).replace(/^H\s*\d+[a-z]?\s*[：:.．、]?\s*/i, "")).filter(Boolean);
  if (!S.hb) S.hb = lines(S.hs);   // 檢定、結論目前對應的假說清單
  const Y = all.hyp || {}, PL = all.plan || {}, V = ((all.survey || {}).V || []).map(v => t(v.n)).filter(Boolean);
  const pre = { hs: (Y.h || []).map((h, i) => { const f = (Y.fin || [])[i]; return end((f && f.dec === 1 ? f : h).t).replace(/^H\s*\d+\s*[：:]\s*/i, ""); }).filter(Boolean).join("\n"), how: t(PL.now) && !((PL.f || {})[PL.id] || {}).demo ? `使用${t(PL.now)}` : "" };
  Object.entries(pre).forEach(([k, v]) => { if (S[k] == null || (S[k] === S.from[k] && v)) { S[k] = v; S.from[k] = v; } });

  const HS = () => lines(S.hs);
  // 假說增加、刪除或換順序時，檢定、發現與結論跟著原來的假說移動；認不出來的，請學生重新選擇
  function follow() {
    const a = S.hb, b = HS(), used = new Set(), to = a.map(h => { const j = b.findIndex((x, k) => x === h && !used.has(k)); if (j >= 0) used.add(j); return j; });
    if (a.length === b.length) { const free = b.map((_, k) => k).filter(k => !used.has(k)); to.forEach((j, i) => { if (j < 0) to[i] = free.shift(); }); }   // 行數相同，當作只改了文字
    S.hb = b; if (to.every((j, i) => j === i)) return "";
    const con = [], hf = []; let lost = 0; to.forEach((j, i) => { if (j >= 0) { con[j] = S.con[i]; hf[j] = S.hf[i]; } });
    S.T.forEach(x => { if (x.h >= 0 && x.h != null && x.h < a.length) { const j = to[x.h]; if (j < 0) { x.h = null; lost++; } else x.h = j; } });
    S.con = con; S.hf = hf; S.done = false;
    return "假說的順序改了，檢定、發現與結論已經跟著原來的假說移動。" + (lost ? `有 ${lost} 個檢定找不到原來的假說，請重新選擇它屬於哪裡。` : "請核對下面的清單。");
  }
  follow();
  // 檢定屬於哪裡：0 以上是假說的順序，-1 操弄檢核，-2 補充分析，-3 主要分析（沒有寫假說時）
  const whereOf = x => { const n = HS().length; return x.h == null ? null : x.h >= 0 ? (x.h < n ? x.h : null) : x.h === -3 && n ? null : x.h; };
  const WN = w => w == null ? "還沒選擇" : w >= 0 ? `H${w + 1}` : { "-1": "操弄檢核", "-2": "補充分析", "-3": "主要分析" }[w], isNew = x => !["s", "p", "d1", "m", "se"].some(k => !blank(x[k])) && x.h == null, TT = () => S.T.filter(x => !isNew(x));
  const TODO = "【待核對】", WHY = ["單尾檢定", "p 值經過校正", "其他原因"];

  /* 畫面 */
  function go(n, quiet) {
    S.stage = n; save();
    document.querySelectorAll("[data-stage]").forEach(e => { e.hidden = +e.dataset.stage !== n; });
    [...$("stages").children].forEach((li, k) => { li.className = k < n ? "done" : k === n ? "now" : ""; });
    [draw0, draw1, draw2, draw3][n]();
    if (!quiet) { scrollTo(0, 0); document.querySelector(`[data-stage="${n}"] [tabindex="-1"]`).focus({ preventScroll: true }); }
  }
  const stop = (id, x) => { if (!x) return false; msg(id, x[0]); if (x[1] && $(x[1])) $(x[1]).focus(); return true; };

  /* 1 核對數字 */
  const errOf = x => whereOf(x) == null ? ["請選擇這個檢定屬於哪裡。", "wh"] : (r => r.err ? [r.err[0], r.err[1] && "f_" + r.err[1]] : null)(Stat.check(x));
  function draw0() {
    $("skip").checked = !!S.skip; $("num").hidden = !!S.skip; $("hs").value = S.hs || ""; if (!S.T.length) S.T.push({}); S.i = Math.min(S.i, S.T.length - 1); form(); msg("e0");
  }
  $("skip").onchange = () => { S.skip = $("skip").checked; edit(); $("num").hidden = S.skip; msg("e0"); };
  $("hs").oninput = () => { S.hs = $("hs").value; edit(); msg("e0"); wh(); list(); };
  $("hs").onchange = () => { const m = follow(); save(); $("hsW").hidden = !m; $("hsW").textContent = m; if (m) { wh(); list(); } };
  let whBox;
  function wh() {
    const x = S.T[S.i], n = HS(), os = n.map((h, i) => [i, `H${i + 1}　${h}`]).concat(n.length ? [] : [[-3, "主要分析"]], [[-1, "操弄檢核"], [-2, "補充分析（事後增加的）"]]), c = whereOf(x);
    const s = el("select", { id: "wh" }, el("option", { value: "" }, "請選擇"), ...os.map(([v, l]) => el("option", { value: v, selected: v === c }, l)));
    s.onchange = () => { x.h = s.value === "" ? null : +s.value; edit(); msg("e0"); list(); }; whBox.replaceChildren(el("label", { className: "fld", htmlFor: "wh" }, "這個檢定屬於哪裡？"), s);
  }
  function form() {
    const x = S.T[S.i], k = x.k, set = f => j => { x[f] = j; edit(); msg("e0"); form(); }, upd = () => { x.why = null; msg("e0"); show(); }, F = (f, ph) => fld("f_" + f[0], f[1], x, f[0], ph && f[2] ? "例如：" + f[2] : "", upd);
    whBox = el("div", {}); $("formT").textContent = `第 ${S.i + 1} 個檢定`; const D = k == null ? null : Stat.K[k], O = D ? D.O.filter(o => !(k === 0 && x.pair && /^n/.test(o[0]))) : [];
    $("form").replaceChildren(whBox, pills("報表上是哪一種統計量？", "k", Stat.K.map(q => q.n), k, set("k")), ...(!D ? [] : [
      ...(k === 0 ? [pills("哪一種 t 檢定？", "pair", ["獨立樣本", "成對樣本"], x.pair ? 1 : 0, set("pair"))] : []),
      ...(k === 4 ? [el("p", { className: "soft gap" }, "適用羅吉斯迴歸、計數模型、結構方程模型，以及沒有自由度的 t 值（例如 PLS 的 bootstrapping）。p 值用常態分配計算。講義沒有教這一種，是工具自己加的。"), pills("報表寫的是", "zt", ["z 值", "t 值，沒有自由度"], x.zt || 0, set("zt"))] : []),
      ...(k === 5 ? [el("p", { className: "soft gap" }, "講義沒有教這一種，是工具自己加的。")] : []),
      ...(k === 3 || k === 4 ? [pills("係數的種類", "sy", ["未標準化（b）", "標準化（β）"], x.sy || 0, set("sy"))] : []),
      el("div", { className: "names" }, ...D.F.map(f => F(f, true)), F(["p", "報表的 p 值", ".025 或 < .001"], true)),
      ...(O.length ? [el("p", { className: "soft" }, k === 4 ? "選填：填寫係數，可以推算信賴區間。" : "選填：用來計算效果量或信賴區間。"), el("div", { className: "names" }, ...O.map(f => F(f, true)))] : []),
      el("p", { className: "soft" }, "請照報表填寫，小數位數愈多，計算愈準確。")]));
    wh(); show(); list();
  }
  function show() {
    const x = S.T[S.i], r = Stat.check(x), o = $("out"), fx = $("fix"); fx.replaceChildren(); o.hidden = !!r.err; list(); if (r.err) return;
    o.replaceChildren(el("p", {}, el("b", {}, r.ok ? "✓ p 值和統計量一致" : r.flip ? "✗ p 值和統計量不一致，而且會改變顯著與否的結論" : "✗ p 值和統計量不一致")),
      ...(r.ok ? [] : [el("p", {}, `您填的是 ${r.said}，由統計量重新計算是 ${r.now}。`), ...(r.one ? [el("p", {}, "您填的 p 值大約是重新計算的一半，可能是單尾檢定。")] : [])]),
      el("p", { className: "gap" }, el("span", { className: "soft" }, "論文寫法"), el("br"), el("b", {}, r.apa)), ...r.hints.map(h => el("p", { className: "soft" }, h)));
    if (r.ok) return;
    const nt = el("div", { hidden: x.why == null || !x.why && !r.one }, fld("whyN", x.why === 2 ? "請說明原因，會寫進初稿，例如：使用穩健標準誤" : "補充說明（選填），例如校正的方法", x, "note", "", () => { msg("e0"); list(); }));
    fx.replaceChildren(el("p", { className: "note gap" }, "請先核對報表，直接修改上面的數字。確定數字沒有抄錯時，再選擇原因。處理之後才能完成這一頁。"), pills("數字沒有抄錯，原因是", "why", WHY.map((w, i) => i || r.one ? w : null), x.why, j => { x.why = j; edit(); show(); }), nt);
  }
  const state = x => { const r = Stat.check(x); return errOf(x) ? "還沒填完" : r.ok ? "一致" : r.done ? WHY[x.why] : "不一致，待處理"; };
  function list() {
    const L = S.T; $("listBox").hidden = L.length < 2 && !TT().length; if (L.length < 2) { $("listBox").hidden = true; return; }
    $("list").replaceChildren(...L.map((x, i) => { const r = Stat.check(x); return el("li", {}, el("div", {}, el("b", {}, `${i + 1}. ${WN(whereOf(x))}　`), r.err ? "" : r.apa, el("div", { className: "soft" }, state(x) + (i === S.i ? "（正在填寫）" : ""))), el("div", {}, el("button", { type: "button", className: "plain", disabled: i === S.i, onclick: () => { S.i = i; save(); msg("e0"); form(); $("formT").scrollIntoView({ block: "center" }); } }, "修改"), el("button", { type: "button", className: "plain", onclick: () => { S.T.splice(i, 1); S.i = Math.max(0, S.i > i ? S.i - 1 : Math.min(S.i, S.T.length - 1)); edit(); form(); } }, "刪除"))); }));
  }
  $("add").onclick = () => { const m = errOf(S.T[S.i]); if (stop("e0", m)) return; const { k, pair, zt, sy } = S.T[S.i]; S.T.push({ k, pair, zt, sy });   /* 沿用上一個檢定的種類 */ S.i = S.T.length - 1; edit(); form(); $("formT").scrollIntoView({ block: "center" }); };
  function miss0() {
    if (S.skip) return null; const L = TT(); if (!L.length) return errOf(S.T[S.i] || {}) || ["請至少填寫一個檢定。"];
    const b = S.T.findIndex(x => !isNew(x) && errOf(x)); if (b < 0) return null; if (S.i !== b && S.stage === 0) { S.i = b; form(); } return [`第 ${b + 1} 個檢定：${errOf(S.T[b])[0]}`, errOf(S.T[b])[1]];
  }
  $("x0").onclick = () => { if (stop("e0", miss0())) return; if (!S.skip) { S.T = TT(); S.i = 0; } go(1); };
  (() => {   // 真實例子：Liu & Zheng (2024) 表 4，p 值與信賴區間由這一頁的程式計算
    const D = [["H1 資訊價值 → 擬社會關係", "0.174", "2.097", "0.036"], ["H2 娛樂價值 → 擬社會關係", "0.134", "1.699", "0.089"], ["H3 真實性 → 擬社會關係", "0.309", "2.799", "0.005"], ["H4 相似性 → 擬社會關係", "0.230", "2.459", "0.014"], ["H5 擬社會關係 → 品牌可信度", "0.550", "7.683", "0.000"], ["H6 擬社會關係 → 購買意願", "0.490", "7.615", "0.000"], ["H7 說服知識的調節（品牌可信度）", "-0.077", "2.360", "0.018"], ["H8 說服知識的調節（購買意願）", "0.033", "0.967", "0.334"]];
    const box = el("div", { className: "scroll" }); box.innerHTML = AR.tableHtml(["假說與路徑", "係數", "t 值", "論文的 p 值", "重新計算", "APA 寫法"], D.map(([n, m, s, p]) => { const r = Stat.check({ k: 4, zt: 1, sy: 1, m, s, p }); return [n, m, s, p, r.now, r.apa]; }));
    const src = el("p", { className: "soft" }, "資料來源："); src.append(el("a", { href: "https://doi.org/10.1057/s41599-023-02512-1", target: "_blank", rel: "noopener" }, "Liu & Zheng (2024)"), "，表 4。論文採 ", el("a", { href: "https://creativecommons.org/licenses/by/4.0/", target: "_blank", rel: "noopener" }, "CC BY 4.0"), " 授權。變數的中文名稱、重新計算的 p 值與信賴區間，都是網站整理的，不是論文原文。");
    $("ex").append(el("p", { className: "gap" }, "8 個假說的 p 值，和 t 值重新計算的結果都一致。改成 APA 格式時，要注意四件事："), el("ul", { className: "do" }, el("li", {}, "H5 和 H6 的 0.000，要寫成 p < .001。"), el("li", {}, "p 值不可能超過 1，不寫小數點前面的 0；係數可能超過 1，所以要寫。"), el("li", {}, "表 4 沒有信賴區間。這裡用係數和 t 值推算，讓讀者知道估計有多精確。"), el("li", {}, "H7 的係數是負的，t 值卻是正的。論文沒有說明原因，可能是只列出 t 值的絕對值。論文的內文也寫負向調節，所以方向要看係數。")), box, el("p", { className: "soft" }, "論文沒有列出 t 值的自由度，所以用常態分配計算。這是工具自己的做法。"), src);
  })();

  /* 2 結果段落 */
  const groups = () => { const n = HS().length; return [-1, ...(n ? HS().map((_, i) => i) : [-3]), -2]; };
  // 樣本的單位：問卷用「份」，實驗用「人」
  const U = () => S.unit ? "人" : "份", GOT = () => S.unit ? "招募" : "回收";
  function unit() {
    $("unit").replaceChildren(pills("樣本用什麼單位？", "unitR", ["份（問卷）", "人（實驗）"], S.unit || 0, j => { S.unit = j; edit(); msg("e1"); unit(); sum(); sync(); }));
    $("gotL").textContent = `${GOT()}幾${U()}？`; $("keptL").textContent = `保留幾${U()}？`; $("dropL").textContent = `為什麼刪除？各幾${U()}？（沒有刪除就空白）`; $("drop").placeholder = `例如：填答太快 5 ${U()}、未通過注意力檢核 9 ${U()}`;
  }
  const int = s => { const x = Stat.num(s); return x && Number.isInteger(x.v) && x.v >= 0 ? x.v : null; };
  function clash(i) {   // 結論選「支持」，但是檢定未達顯著
    if (S.con[i] !== 0) return ""; const L = TT().filter(x => whereOf(x) === i).map(x => Stat.check(x)).filter(r => r.done).map(r => r.sig), n = L.filter(s => s === false).length;
    return !n ? "" : n === L.length ? `H${i + 1} 的檢定沒有達到 .05 的顯著水準，結論卻選「支持」。` : `H${i + 1} 有 ${n} 個檢定沒有達到 .05 的顯著水準，請確認結論是「支持」還是「部分支持」。`;
  }
  // 初稿改過之後，前面的內容又變動，而且還沒有確認
  const old = () => { if (miss1() || S.para === S.auto) return false; const now = draft(); return now !== S.auto && now !== S.para && now !== S.seen; };
  function draw1() {
    $("sampN").hidden = !!S.skip; $("sampQ").hidden = !S.skip; if (V.length) $("rel").placeholder = V.slice(0, 3).map(v => v + " .88").join("\n");
    unit(); $("r2Box").hidden = !hasR2(); ["got", "kept", "drop", "rel", "desc", "r2", "how", "samp"].forEach(k => { $(k).value = S[k] == null ? "" : S[k]; $(k).oninput = () => { S[k] = $(k).value; edit(); msg("e1"); sum(); sync(); }; });
    const ta = (id, name, o, k, ph, more) => { const a = el("textarea", { className: "short", id, value: o[k] || "", placeholder: ph }); a.oninput = () => { o[k] = a.value; edit(); msg("e1"); if (more) more(); sync(); }; return [el("label", { className: "fld", htmlFor: id }, name), a]; };
    const con = i => { const w = el("p", { className: "note gap" }), f = () => { const m = clash(i); w.hidden = !m; w.textContent = m; }; f();
      return [pills(`H${i + 1} 的結論`, "con" + i, ["支持", "部分支持", "未獲支持"], S.con[i], j => { S.con[i] = j; edit(); msg("e1"); f(); sync(); }), w]; };
    $("finds").replaceChildren(...(S.skip ? ta("free", "主要發現，一行寫一個", S, "free", "例如：受訪者用三種線索判斷網紅是否真實") : groups().flatMap(g => {
      const L = TT().map((x, i) => [x, i]).filter(([x]) => whereOf(x) === g); if (!L.length && g < 0) return [];
      return [el("div", { className: "pair" }, el("h3", {}, g >= 0 ? `H${g + 1}　${HS()[g]}` : WN(g)), ...L.flatMap(([x, i]) => { const r = Stat.check(x), w = el("p", { className: "note gap", hidden: true }), chk = () => { const s = t(x.find), no = /(未|不|沒有|無)(達到?|具|有)?(統計)?(上的?)?顯著|顯著(性)?不足/.test(s), yes = !no && /顯著/.test(s), m = r.sig === false && yes ? "這個檢定沒有達到 .05 的顯著水準，句子卻寫「顯著」。" : r.sig === true && no ? "這個檢定達到 .05 的顯著水準，句子卻寫未達顯著。" : r.sig === false && NONE.test(s) ? `「${s.match(NONE)[0]}」：${NOT}` : ""; w.hidden = !m; w.textContent = m; };
          const A = ta("find" + i, "發現了什麼？寫一句話", x, "find", r.sig === false ? "例如：網紅內容的娛樂性與擬社會關係的關聯未達顯著" : "例如：網紅的真實性愈高，擬社會關係愈強", chk); chk(); return [el("p", { className: "soft" }, r.apa + (r.done ? "" : "　" + TODO)), ...A, w]; }),
        ...(g >= 0 && !L.length ? [el("p", { className: "soft" }, "這個假說沒有對應的檢定。如果是用信賴區間檢驗間接效果，請把數字寫在句子裡。"), ...ta("hf" + g, "發現了什麼？寫一句話", S.hf, g, "例如：間接效果的 95% 信賴區間沒有包含 0")] : []), ...(g >= 0 ? con(g) : []))];
    })));
    sum(); msg("e1"); msg("e4"); sync(!blank(S.para));
  }
  function sum() {   // 人數是否加得起來，以及自由度是否符合人數
    const g = int(S.got), k = int(S.kept), d = (t(S.drop).match(/\d+(?=\s*(份|人|位|筆))/g) || []).reduce((a, b) => a + +b, 0), m = [];
    if (g != null && k != null) { if (k > g) m.push(`保留的${U()}數比${GOT()}的多。`); else if (d !== g - k) m.push(`${GOT()} ${g} ${U()}，保留 ${k} ${U()}，應該刪除 ${g - k} ${U()}；刪除原因加起來是 ${d} ${U()}。`); }
    if (new RegExp(`\\d\\s*${S.unit ? "份" : "人"}`).test(t(S.drop))) m.push(`刪除原因寫「${S.unit ? "份" : "人"}」，和上面選的單位「${U()}」不同。`);
    if (k != null && !S.skip) TT().forEach((x, i) => { const r = Stat.check(x); if (r.err) return; const e = x.k === 0 && !x.pair || x.k === 2 ? k - 2 : null; if (x.k <= 3 && x.k !== 1 && r.df >= k) m.push(`${WN(whereOf(x))} 的自由度是 ${r.df}，不應該比人數多。`); else if (e != null && r.df !== e && Number.isInteger(r.df)) m.push(`${WN(whereOf(x))} 的自由度是 ${r.df}，${k} 人通常是 ${e}。請說明少掉的人數。`); });
    $("sumW").hidden = !m.length; $("sumW").textContent = m.join("");
  }
  function rel() {
    const L = t(S.rel).split(/[\n；;]+/).map(t).filter(Boolean).map(l => l.match(/^(.+?)\s*(?:[=＝:：]|為)?\s*(0?\.\d+)$/)); if (!L.length) return ""; if (L.some(x => !x)) return flat(S.rel) + "。";
    const c = a => a.length < 2 ? a.join("") : a.slice(0, -1).join("、") + "與" + a[a.length - 1]; return join(c(L.map(x => t(x[1]))), "的", `Cronbach's α ${L.length > 1 ? "分別" : ""}為 ` + c(L.map(x => " " + x[2].replace(/^0/, "") + " ")).trim()).replace(/ +/g, " ").replace(/ ?、 ?/g, "、") + "。";
  }
  // 平均數與標準差：只寫「表 1」時組成一句話，自己寫句子就照原文
  function desc() { const s = flat(S.desc).replace(/^(請)?(詳見|參見|見|在|如)\s*(?=[表圖附])/, ""); return !s ? "" : /^(表|圖|附錄)\s*[\dA-Za-z一二三四五六七八九十.\-–]*$/.test(s) ? `平均數與標準差見${s.replace(/^(表|圖|附錄)\s*(?=[\dA-Za-z])/, "$1 ")}。` : s + "。"; }
  // R² 屬於整個模型，不屬於單一檢定，所以和分析方法寫在一起
  const hasR2 = () => !S.skip && TT().some(x => x.k === 3 || x.k === 4 && x.zt), R2 = () => hasR2() ? t(S.r2).split(/[\n；;]+/).map(t).filter(Boolean).map(l => l.match(/^(.*?)\s*(?:R²|R2)?\s*(?:[=＝:：]|為)?\s*0?(\.\d+)$/i)) : [];
  const r2 = () => R2().map(m => join("模型解釋", end(m[1]).replace(/\s*[:：]$/, "") || "依變數", ` ${+(m[2] * 100).toFixed(4)}% 的變異`).replace(/ +/g, " ") + `（R² = ${m[2]}）。`).join("");
  function draft() {
    if (S.skip) return [flat(S.samp) + "。", ...t(S.free).split("\n").map(end).filter(Boolean).map(x => x + "。")].join("\n\n");
    const g = int(S.got), k = int(S.kept), out = [], one = x => { const r = Stat.check(x); return join(end(x.find), "，" + r.apa) + (!r.done ? TODO : !r.ok && x.why === 2 ? `（${end(x.note)}）` : ""); };
    out.push((g === k ? S.unit ? `本研究共招募 ${g} 人，全部納入分析。` : `本研究共回收 ${g} 份有效樣本。` : join(`本研究共${GOT()} ${g} ${U()}，刪除`, end(S.drop).replace(/^(因為|刪除)/, ""), "後，", `保留 ${k} ${S.unit ? "人" : "份有效樣本"}。`)) + rel() + desc() + (blank(S.how) ? "" : `${HS().length ? "為檢驗研究假說，" : ""}本研究${end(S.how).replace(/^本研究/, "")}。`) + r2());
    groups().forEach(w => {
      const L = TT().filter(x => whereOf(x) === w); if (!L.length && w < 0) return; const c = w >= 0 ? `，H${w + 1} ${["獲得支持", "獲得部分支持", "未獲支持"][S.con[w]]}。` : "。", s = L.length ? L.map(one) : [end(S.hf[w])];
      out.push({ "-1": "操弄檢核顯示，", "-2": "事後增加的補充分析顯示，" }[w] ? { "-1": "操弄檢核顯示，", "-2": "事後增加的補充分析顯示，" }[w] + s.join("。") + c : s.join("。") + c);
    });
    return out.join("\n\n");
  }
  function miss1() {
    if (S.skip) return blank(S.samp) ? ["請填寫「分析了哪些資料」。", "samp"] : blank(S.free) ? ["請填寫「主要發現」。", "free"] : null;
    if (int(S.got) == null) return [`${GOT()}的${U()}數請填整數。`, "got"]; if (int(S.kept) == null) return [`保留的${U()}數請填整數。`, "kept"]; if (int(S.kept) > int(S.got)) return [`保留的${U()}數比${GOT()}的多。`, "kept"]; if (int(S.got) !== int(S.kept) && blank(S.drop)) return [`請說明為什麼刪除，以及各幾${U()}。`, "drop"]; if (R2().some(m => !m)) return ["R² 請寫成「購買意願 .35」，一行寫一個，數字在 0 與 1 之間。", "r2"];
    for (const g of groups()) { const L = TT().map((x, i) => [x, i]).filter(([x]) => whereOf(x) === g), b = L.find(([x]) => blank(x.find)); if (b) return [`請填寫 ${WN(g)} 的發現。`, "find" + b[1]]; if (g >= 0 && !L.length && blank(S.hf[g])) return [`請填寫 H${g + 1} 的發現。`, "hf" + g]; if (g >= 0 && S.con[g] == null) return [`請選擇 H${g + 1} 的結論。`]; }
    return null;
  }
  // 遮住統計數字。符號後面要接等號、大於或小於
  const HIDE = "＿＿", SYM = "(?:Cramér's V|ΔR²|ηp²|η²|χ²|R²|Q²|f²|SD|SE|df|[tFrbBzpdMNnβ])", mask = s => s.replace(new RegExp(`[，,]?\\s*(?:平均數差異為 -?[\\d.]+|(?<![A-Za-z])${SYM}(?:\\([^)]*\\))?\\s*[=<>＝＜＞]\\s*-?[\\d.]+(?:（單尾）|（校正後）)?|\\d+% ?CI\\s*\\[[^\\]]*\\])`, "g"), "").replace(/[（(][\s，,、]*[)）]/g, "").replace(/ ?[\d.]+% ?(?=的變異)/g, "").replace(/，(?=[，。])/g, "").replace(/([\u4e00-\u9fff]) +(?=[，。])/g, "$1")
    // 寫在句子裡的數字（信度、間接效果、平均數等）換成空格。保留顯著水準、表和圖的編號、軟體版本
    .replace(/((?:CI|信賴區間)[^\[［。]{0,4})[\[［][^\]］]*[\]］]/g, "$1" + HIDE)
    .replace(/(?<![\dA-Za-z.])(?<![表圖錄]\s*)(?<!(?:SPSS|Stata|SmartPLS|AMOS|PROCESS|Mplus|LISREL|jamovi|JASP|\bR|版本?)(?: Statistics)?\s*)(?:(?<!\d)[-−])?(?:\d[\d,]*)?\.\d+(?![\d.]*\.\d)%?/gi, (m, i, a) => /^0?\.05$/.test(m) && (/^\s*的?(統計)?(顯著)?(水準|標準)/.test(a.slice(i + m.length)) || /(顯著水準|α)\s*(為|是|設為|設定為|=)?\s*$/.test(a.slice(0, i))) ? m : HIDE);
  // 未達顯著，卻寫成沒有影響。「沒有顯著影響」不算
  const NONE = /(沒有|沒|並無|無|不會|不|未)(?:產生|造成|存在|直接|明顯)?(影響|效果|效應|差異|差別|不同|關係|關聯|相關|關(?![於係聯])|作用|交互作用|調節|中介)/, NOT = "未達顯著，不表示沒有影響、差異或關聯。請寫成「未達顯著」，例如「兩者的關聯未達顯著」。";
  const BAD = [[/證明/, "一次研究不能證明，請改成「支持」。"], [/高達|低至|僅有|驚人|令人[\u4e00-\u9fff]{2}|可惜|遺憾/, "這是評價，請只寫出數字和方向。"], [/(邊緣|接近|趨近|略為|幾乎)顯著/, "依事先設定的 .05 標準，沒有顯著就寫「未達顯著」。"], [/可能是?因為|原因可能|建議|應該|可以優先/, "這是在解釋或建議，請移到討論。"], [/[pP]\s*[=＝]\s*0?\.000/, "p 值不會等於 0，請寫成 p < .001。"], [/(完全|沒有任何)(相同|沒有差異|差異|影響)/, "沒有顯著，不表示完全相同或沒有影響。"], [new RegExp(TODO), "還有 p 值和統計量不一致，請回到「1 核對數字」處理。"]];
  function hints() { const L = BAD.map(([r, m]) => { const x = t(S.para).match(r); return x && el("p", { className: "note" }, `「${x[0]}」：${m}`); }).filter(Boolean), z = !S.skip && TT().some(x => Stat.check(x).sig === false) && t(S.para).match(NONE); if (z) L.push(el("p", { className: "note" }, `「${z[0]}」：如果這個檢定未達顯著，${NOT.slice(5)}`)); $("words").replaceChildren(...L); $("mask").textContent = mask(t(S.para)); }
  function sync(open) {   // 沒有改過的初稿，跟著前面的內容更新
    if (open) $("draft").hidden = false; else if (open === false) $("draft").hidden = true; if ($("draft").hidden) return; if (miss1()) { $("para").value = S.para || ""; return hints(); }
    const now = draft(); if (blank(S.para) || S.para === S.auto) S.para = now; if (S.para === now) S.auto = now; save(); $("para").value = S.para; $("stale").hidden = S.auto === now; hints();
  }
  $("mk").onclick = () => { if (stop("e1", miss1())) return; sync(true); $("para").scrollIntoView({ block: "center" }); };
  $("para").oninput = () => { S.para = $("para").value; edit(); msg("e4"); hints(); };
  let armed = 0;
  $("re").onclick = () => { if (stop("e1", miss1())) return; const now = draft(); if (S.para !== now && S.para !== S.auto && !armed) { armed = setTimeout(() => { armed = 0; $("re").textContent = "重新組成"; }, 6000); $("re").textContent = "確定取代？再按一次"; return msg("e4", "您修改過的文字會被取代。"); }
    clearTimeout(armed); armed = 0; $("re").textContent = "重新組成"; S.para = S.auto = now; edit(); sync(); msg("e4", "已重新組成。", true); };
  // 複製時加上斜體：英文統計符號用斜體，希臘字母用正體
  const rich = s => s.split(/\n+/).map(p => "<p>" + p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/ηp²/g, "η<sub><i>p</i></sub><sup>2</sup>").replace(/(χ|η|R|Q|f)²/g, (_, a) => (/[a-zA-Z]/.test(a) ? `<i>${a}</i>` : a) + "<sup>2</sup>").replace(/(?<![A-Za-z<\/&])(SD|SE|[tFrbBzpdMNnV])(?=(?:\([^)]*\))?\s*(?:=|&lt;|&gt;))/g, "<i>$1</i>") + "</p>").join("");
  async function copyRich(s) { try { await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([rich(s)], { type: "text/html" }), "text/plain": new Blob([s], { type: "text/plain" }) })]); return true; } catch (e) { return AR.copy(s); } }
  $("cp").onclick = async () => { const ok = await copyRich(S.para); msg("e4", ok ? "已複製初稿。" : "無法自動複製，請選取文字後複製。", ok); };
  $("b1").onclick = () => go(0); $("x1").onclick = () => { if (stop("e1", miss1())) return; if ($("draft").hidden) sync(true); if (blank(S.para)) return msg("e4", "初稿是空白的，請按「重新組成」。"); go(2); };

  /* 3 表與圖 */
  const STAR = ["* p < .05", "** p < .01", "*** p < .001"], EB = ["沒有誤差線", "標準差", "標準誤", "95% 信賴區間"];
  const FC = f => [["title", "編號與標題", "標題寫出主要的變數。"], ["name", "變數名稱", "使用完整的名稱，不是程式裡的代號。"], ["unit", "單位或分數範圍", "寫出單位，或量表是 1 到幾分。"], ["n", "人數", "寫出總人數或每組人數。"], ["code", "編碼方式", "說明 1 和 0 代表什麼；沒有編碼的變數也可以勾選。"], ["abbr", "縮寫", "CI、SE 等縮寫都有說明；沒有縮寫也可以勾選。"], f.k === 1 && ["err", "誤差線", "寫明是標準差、標準誤或信賴區間；沒有誤差線也可以勾選。"], ["sig", "顯著性符號", "每一種星號都有說明，沒有用到的不寫；沒有星號也可以勾選。"]].filter(Boolean);
  const nm = f => (f.k ? "圖" : "表") + " " + (t(f.no) || "?"), head = f => `${nm(f)}　${end(f.title)}`;
  // 結果段落有沒有提到這張表或圖（「表 1」不會認成「表 10」）
  const told = f => new RegExp(nm(f).replace(/\s/g, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?!\\d|[-–.]\\d)").test(t(S.para).replace(/\s/g, ""));
  const noteOf = f => { const a = [f.n, f.range, f.code, f.abbr].map(flat).filter(Boolean).map((x, i) => i === 0 && !blank(f.n) && /^\d+$/.test(x) ? `N = ${x}` : x); if (f.k === 1 && f.eb) a.push(`誤差線是${EB[f.eb].replace(/^9/, " 9")}`); const s = (f.st || []).map(i => STAR[i]).join("，"); if (s) a.push(s); return a.length ? "註：" + a.join("。") + "。" : ""; };
  function draw2() { $("noFig").checked = !!S.noFig; $("figBox").hidden = !!S.noFig; if (!S.figs.length) S.figs.push({ k: 0 }); S.fi = Math.min(S.fi, S.figs.length - 1); fig(); msg("e2"); }
  $("noFig").onchange = () => { S.noFig = $("noFig").checked; edit(); $("figBox").hidden = S.noFig; msg("e2"); };
  function fig() {
    const f = S.figs[S.fi], out = el("div", { className: "live" }), warn = el("p", { className: "note gap", hidden: true }), seen = el("p", { className: "note gap", hidden: true }); f.chk = f.chk || []; if (f.no == null) f.no = String(S.figs.slice(0, S.fi).filter(x => x.k === f.k).length + 1);
    const upd = () => { msg("e2"); const s = end(f.title), bad = s && (/^(研究|分析|統計|實驗)*(結果|圖|表|數據)$/.test(s) ? "標題沒有寫出變數，讀者不知道這張在說什麼。" : /[A-Za-z]+\d*_|\b[a-z]{2,}\d\b/.test(s) ? "標題裡可能有程式的代號，請改成完整的名稱。" : ""); warn.hidden = !bad; warn.textContent = bad || "";
      seen.hidden = blank(f.no) || told(f); seen.textContent = `結果段落還沒有提到${nm(f)}。請回到「2 結果段落」加一句，例如「${f.k ? "交互作用的型態" : "平均數與標準差"}見${nm(f)}」。`;
      out.replaceChildren(el("p", {}, el("b", {}, head(f))), el("p", { className: "soft" }, f.k ? "（圖）" : "（表）"), el("p", {}, noteOf(f) || "註：")); flist(); };
    const box = (o, title, os, k) => el("fieldset", {}, el("legend", { className: "fld" }, title), ...os.map((x, i) => { const c = el("input", { type: "checkbox", checked: (o[k] || []).includes(i) }); c.onchange = () => { o[k] = (o[k] || []).filter(y => y !== i).concat(c.checked ? i : []).sort(); edit(); upd(); }; return el("label", { className: "chk" }, c, " " + x); }));
    $("fig").replaceChildren(el("h3", { style: "margin-top:20px" }, `第 ${S.fi + 1} 張`), pills("這是表還是圖？", "fk", ["表", "圖"], f.k, j => { f.k = j; f.no = null; edit(); fig(); }),
      el("div", { className: "names" }, fld("g_no", "編號", f, "no", "例如：4-1", upd), fld("g_n", "人數", f, "n", "例如：216", upd)), seen,
      fld("g_title", "標題，要寫出主要的變數", f, "title", f.k ? "例如：真實性與相似性對擬社會關係的影響" : "例如：研究變數的描述性統計與相關", upd), warn,
      fld("g_range", "分數範圍或單位（選填）", f, "range", "例如：各變數為 1 到 7 分", upd), fld("g_code", "編碼方式（選填）", f, "code", "例如：性別：女 = 1，男 = 0", upd), fld("g_abbr", "縮寫與符號（選填）", f, "abbr", "例如：CI 是信賴區間，SE 是標準誤", upd),
      ...(f.k ? [pills("誤差線是哪一種？", "eb", EB, f.eb || 0, j => { f.eb = j; edit(); upd(); })] : []), box(f, "用了哪些星號？沒有就不勾", STAR, "st"),
      el("h3", { style: "margin-top:20px" }, "標題和註解"), out, el("div", { className: "row gap" }, el("button", { type: "button", onclick: async () => { const ok = await copyRich([head(f), noteOf(f)].filter(Boolean).join("\n")); msg("e2", ok ? "已複製標題和註解。" : "無法自動複製，請選取文字後複製。", ok); } }, "複製標題和註解")),
      el("p", { className: "soft gap" }, f.k ? "APA 把圖的標題放在上方，《管理評論》放在下方。請依學校或期刊的規定，而且全文一致。註解放在圖的下方。" : "標題放在表的上方，註解放在下方。只用三條主要的橫線，不畫直線。"),
      el("h3", { style: "margin-top:20px" }, "對照您做好的表或圖，逐項檢查"), ...FC(f).map(([k, b, s]) => { const c = el("input", { type: "checkbox", checked: f.chk.includes(k) }); c.onchange = () => { f.chk = f.chk.filter(x => x !== k).concat(c.checked ? k : []); edit(); msg("e2"); flist(); }; return el("label", { className: "opt" }, c, el("b", {}, b), el("small", {}, s)); }),
      ...(f.k ? [el("p", { className: "soft" }, "另外請確認：不同組別除了顏色，也用形狀或線條區分；縱軸的範圍沒有放大差異。")] : []));
    upd();
  }
  const figErr = f => blank(f.no) ? ["請填寫編號。", "g_no"] : blank(f.title) ? ["請填寫標題。", "g_title"] : (c => c ? [`還沒有勾選「${c[1]}」。`] : null)(FC(f).find(([k]) => !(f.chk || []).includes(k)));
  function flist() { const L = S.figs; $("figList").hidden = L.length < 2; $("fl").replaceChildren(...L.map((f, i) => el("li", {}, el("div", {}, head(f), el("div", { className: "soft" }, (figErr(f) ? "還沒完成" : "已檢查") + (i === S.fi ? "（正在填寫）" : ""))), el("div", {}, el("button", { type: "button", className: "plain", disabled: i === S.fi, onclick: () => { S.fi = i; save(); msg("e2"); fig(); } }, "修改"), el("button", { type: "button", className: "plain", onclick: () => { S.figs.splice(i, 1); S.fi = Math.max(0, S.fi > i ? S.fi - 1 : Math.min(S.fi, S.figs.length - 1)); edit(); fig(); } }, "刪除"))))); }
  $("addF").onclick = () => { if (stop("e2", figErr(S.figs[S.fi]))) return; S.figs.push({ k: S.figs[S.fi].k }); S.fi = S.figs.length - 1; edit(); fig(); $("fig").scrollIntoView(); };
  function miss2() { if (S.noFig) return null; const b = S.figs.findIndex(figErr); if (b < 0) return null; if (S.fi !== b && S.stage === 2) { S.fi = b; fig(); } const e = figErr(S.figs[b]); return [`第 ${b + 1} 張：${e[0]}`, e[1]]; }
  $("b2").onclick = () => go(1); $("x2").onclick = () => { if (!stop("e2", miss2())) go(3); };

  /* 4 自我檢查 */
  let sure = false;   // 初稿可能有舊數字時，要按兩次「完成」
  const CHECKS = () => [["hyp", "假說", HS().length && !S.skip ? "每個假說都有明確的結論；選「支持」的假說，發現的方向和假說相同。" : "每個研究問題都有明確的結論。"], !S.skip && ["stat", "統計", "每個檢定都有統計量、自由度、p 值與效果量；沒有自由度的方法，說明計算的方式。"], ["same", "一致", "文字、表與圖的數字相同。"], !S.noFig && ["fig", "圖表", "依照出現的順序編號，而且正文都有提到。"], ["form", "格式", "符合學校或期刊的規定。"]].filter(Boolean);
  const OLD = "前面的內容改過，初稿裡可能還是舊的數字。請回到「2 結果段落」核對。";
  const bad = () => S.skip ? [] : TT().filter(x => !Stat.check(x).done);
  const lacks = () => S.skip ? "" : (L => L.length ? `這些檢定還沒有效果量，可以回到「1 核對數字」補上：${L.join("；")}。` : "")(TT().map((x, i) => { const r = Stat.check(x); return r.lack && `第 ${i + 1} 個檢定（${WN(whereOf(x))}，${Stat.K[x.k].n}）${r.lack}`; }).filter(Boolean));
  function draw3() {
    sure = false;
    const b = bad().length, m = S.noFig ? [] : S.figs.filter(f => !blank(f.title) && !told(f)).map(nm), n = [b ? `還有 ${b} 個檢定的 p 值和統計量不一致，請回到「1 核對數字」處理。` : "", m.length ? `結果段落沒有提到${m.join("、")}。請確認正文有請讀者看這些表或圖。` : "", ...(S.skip ? [] : HS().map((_, i) => clash(i))), lacks(), old() ? OLD : ""].filter(Boolean);
    $("left").hidden = !n.length; $("left").textContent = n.join("");
    $("checks").replaceChildren(...CHECKS().map(([k, q, s]) => { const c = el("input", { type: "checkbox", checked: S.chk.includes(k) }); c.onchange = () => { S.chk = S.chk.filter(x => x !== k).concat(c.checked ? k : []); edit(); msg("e3"); }; return el("label", { className: "opt" }, c, el("b", {}, q), el("small", {}, s)); }));
    AICheck.mount($("aiBox"), { S, save, prompt, where: ["結果段落"] }); msg("e3");
  }
  const prompt = () => `你是商業管理領域的教授。以下是研究生自己寫的研究結果初稿，請只指出問題，不要改寫，也不要提供修改後的句子。
${S.skip || !HS().length ? "" : `
研究假說：
${HS().map((h, i) => `H${i + 1}：${h}`).join("\n")}
`}
【結果段落】
${t(S.para)}
【初稿結束】

請檢查以下項目：
${["結論：每個假說或研究問題，是否都有明確的結論？", "看得懂：遮住統計數字之後，讀者是否還知道哪一組比較高，或關係的方向？", !S.skip && "一致：文字寫的方向和顯著與否，是否符合後面的數字？顯著水準是 .05。", "結果和討論：有沒有解釋原因或提出建議？這些要移到討論。", "語氣：有沒有「證明」「高達」「邊緣顯著」這類用詞？"].filter(Boolean).map((x, i) => `${i + 1}. ${x}`).join("\n")}
不要重新計算 p 值，也不要評論效果量是大或小。

${AICheck.rules(["結果段落"])}`;
  $("b3").onclick = () => go(2);
  const MISS = [miss0, miss1, miss2];
  function finish() {
    const b = MISS.findIndex(f => f()); if (b >= 0) { go(b); stop("e" + b, MISS[b]()); return false; }
    if (bad().length) { S.i = S.T.indexOf(bad()[0]); go(0); msg("e0", `第 ${S.i + 1} 個檢定的 p 值和統計量不一致。請改正數字，或選擇原因。`); $("fix").scrollIntoView({ block: "center" }); return false; }
    if (S.para === S.auto) { S.para = S.auto = draft(); save(); }
    if (blank(S.para) || t(S.para).includes(TODO)) { go(1); msg("e4", blank(S.para) ? "初稿是空白的，請按「重新組成」。" : `初稿裡還有「${TODO}」。請修改，或按「重新組成」。`); $("para").scrollIntoView({ block: "center" }); return false; }
    const c = CHECKS().find(([k]) => !S.chk.includes(k)); if (c) { msg("e3", `還沒有勾選「${c[1]}」。`); return false; }
    if (old()) { if (!sure) { sure = true; msg("e3", OLD + "核對過，確定不用再改，請再按一次「完成」。"); return false; } S.seen = draft(); }
    S.done = true; save(); return true;
  }
  // 研究紀錄用的整理：檢定清單與圖表說明
  const keep = () => { S.rows = S.skip ? [] : TT().filter(x => !errOf(x)).map(x => { const r = Stat.check(x); return [WN(whereOf(x)), t(x.find), r.apa, state(x) + (!r.ok && !blank(x.note) ? "：" + t(x.note) : "")]; }); S.caps = S.noFig ? [] : S.figs.filter(f => !blank(f.title)).map(f => [head(f), noteOf(f)]); };
  const save0 = AR.save; AR.save = d => { if (d === all) keep(); return save0(d); };
  $("done").onclick = () => { if (finish()) location.href = "../"; };
  $("dl").onclick = async () => { save(); try { await Record.download(); msg("e3", "已下載 Word 研究紀錄。", true); } catch (e) { msg("e3", "無法產生 Word 檔，請換一個瀏覽器再試。"); } };
  // 初次開啟不寫入進度，避免只看一眼就變成「進行中」
  const had = !!AR.load().result, b = MISS.findIndex(f => f()), n = Math.min(S.stage, b < 0 ? 3 : b);
  if (had) go(n, true); else { const s0 = AR.save; AR.save = () => true; go(0, true); AR.save = s0; }
})();
