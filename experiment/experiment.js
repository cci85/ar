// 實驗設計（講義主題 7）：分組 → 組數與情境 → 刺激物與檢核 → 其他原因 → 初稿、自我檢查。可以單獨使用；AI 檢查為選用
// 例子：Lafreniere et al. (2022)，寫在 index.html
(() => {
  const $ = id => document.getElementById(id), t = s => String(s == null ? "" : s).trim(), blank = s => !t(s);
  const all = AR.load(), S = all.exp = Object.assign({ stage: 0, thr: [], dem: [], chk: [], mc: [] }, all.exp);
  const save = () => AR.save(all), msg = (id, x, ok) => { $(id).textContent = x || ""; $(id).classList.toggle("ok", !!ok); };
  const el = (n, p, ...k) => { const e = Object.assign(document.createElement(n), p); e.append(...k); return e; };
  let uid = 0;
  const pills = (title, os, cur, set) => { const name = "p" + ++uid; return el("fieldset", { className: "pills" }, el("legend", { className: "fld" }, title), ...os.map((o, j) => el("label", {}, el("input", { type: "radio", name, checked: cur === j, onchange: () => set(j) }), el("span", {}, o)))); };
  const edit = () => { S.done = S.ready = false; save(); };
  const end = s => t(s).replace(/[。．.；;，,、]+$/, ""), flat = s => end(t(s).split(/\s*\n+\s*/).map(end).filter(Boolean).join("；"));
  // 中文與英文、數字之間留一格；全形標點旁不留
  const cat = (a, b) => a + (/[A-Za-z0-9)]$/.test(a) !== /^[A-Za-z0-9]/.test(b) && /[A-Za-z0-9)\u4e00-\u9fff]$/.test(a) && /^[A-Za-z0-9\u4e00-\u9fff]/.test(b) ? " " : "") + b;
  const join = (...a) => a.reduce(cat, ""), quote = s => `「${t(s).replace(/^「([^「」]*)」$/, "$1").replace(/。$/, "").replace(/「/g, "『").replace(/」/g, "』")}」`;
  const and = a => a.length < 2 ? a.join("") : join(a.slice(0, -1).join("、"), "與", a[a.length - 1]);
  const ZH = ["零", "一", "兩", "三", "四", "五", "六", "七", "八", "九", "十"], cnt = (n, u) => ZH[n] ? ZH[n] + u : ` ${n} ${u}`;
  const C = all.conc || {}, rq0 = t(C.done && C.rq) || t(((all.topic || {}).result || {}).rq) || t((all.method || {}).rqN) || t((all.intro || {}).rq) || t((all.sampling || {}).rq), TODO = "【待補人數】";

  /* 自動帶入：問卷設計中由研究者操弄的變數；沒有時用研究架構圖的 X。因子 F：{n 名稱, L 水準, S 各水準的內容, w 0 組間／1 組內} */
  const noEn = s => t(s).replace(/\s*[（(][^（）()]*[A-Za-z][^（）()]*[)）]$/, ""), fr = C.done && C.frame || (all.topic || {}).frame || {}, has = k => fr.type && (Frame.NEED[fr.type] || []).includes(k) ? noEn(fr[k]) : "";
  const newF = n => ({ n: n || "", L: ["", ""], S: ["", ""], w: 0 });
  if (!S.F) { const v = ((all.survey || {}).V || []).filter(x => x.k === 1 && !blank(x.n)).slice(0, 3).map(x => newF(t(x.n))); S.F = v.length ? v : [newF(has("X"))]; }
  if (S.me == null) S.me = has("Me"); if (S.dv == null) S.dv = has("Y"); if (S.who == null) S.who = t((all.sampling || {}).who);

  const rand = () => S.rand === 0, B = () => S.F.filter(f => !f.w), W = () => S.F.filter(f => f.w), prod = a => a.reduce((x, f) => x * f.L.length, 1), allW = () => !B().length;
  const before = () => rand() && !allW() ? "分組前" : "看刺激物前";
  const combos = () => S.F.reduce((a, f) => a.flatMap(x => f.L.map(l => x.concat(t(l)))), [[]]);
  const kindOf = () => rand() ? (S.pre ? "前測後測控制組設計" : "僅後測控制組設計") : (S.pre ? "非對等控制組設計" : "沒有前測的準實驗");

  // 威脅：代號、名稱、做法、寫進初稿的句子、什麼時候出現
  const THR = [["his", "歷史", "各組在同一段時間進行，避免中間發生的事件只影響某一組。", "各組在同一段時間進行", () => !allW()], ["mat", "成熟", "縮短實驗時間，避免受測者疲勞。", "縮短實驗時間，以減少疲勞", () => S.pre === 1 || W().length > 0],
    ["mor", "流失", "縮短問卷，並比較各組中途退出的人數。", "比較各組中途退出的人數", () => !allW()], ["tes", "測驗", "拉開前測和後測的時間，避免前測影響後測的回答。", "拉開前測和後測的時間，以減少前測的影響", () => S.pre === 1],
    ["ins", "工具", "各組和每次測量都使用相同的題目和流程。", "使用相同的題目與流程", () => true]].map(([k, n, s, d, on]) => ({ k, n, s, d, on }));
  const DEM = [["ttl", "標題寫得一般", "例如「社群貼文閱讀調查」，不寫出變數和假說。"], ["fil", "加入其他題目", "放幾題和研究重點無關的問題。"], ["tel", "請受測者不要討論", "避免做過的人把內容告訴還沒做的人。"], ["ask", "最後詢問", "「你覺得這個研究想了解什麼？」看看有多少人猜到。"], ["dbl", "雙盲", "面對面的實驗中，受測者和現場人員都不知道分組。"]];
  const thr = () => THR.filter(x => x.on() && S.thr.includes(x.k)), dem = k => S.dem.includes(k);

  /* 人數 */
  const int = s => { const x = t(s).replace(/[,，]/g, "").replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248)); return /^\d+$/.test(x) ? +x : null; };
  function nums() {
    const useX = !blank(S.att), a = [["n0", "招募人數"], ...(useX ? [["nx", "排除人數"]] : []), ["nd", "中途退出人數"]], bad = a.find(([k]) => !blank(S[k]) && int(S[k]) == null); if (bad) return { err: [`${bad[1]}要填整數。`, bad[0]] };
    const n0 = int(S.n0), nx = useX ? int(S.nx) : 0, nd = int(S.nd); if (n0 != null && (nx || 0) + (nd || 0) >= n0) return { err: ["排除和退出的人數，不能大於或等於招募人數。", "n0"] };
    const n1 = n0 == null || nx == null ? null : n0 - nx; return { n0, nx, n1, nd, n2: n1 == null || nd == null ? null : n1 - nd };
  }

  /* 初稿：設計 → 受測者與分組 → 刺激物 → 流程與測量 → 排除標準 */
  function draft() {
    const F = S.F, b = B(), w = W(), z = nums(), N = x => x == null ? TODO : ` ${x} `, n = x => and(x.map(f => t(f.n))), lv = f => f.L.map(t).join("、"), k = prod(F), kb = prod(b), kw = prod(w), dv = end(S.dv), me = end(S.me), out = [];
    const type = b.length && w.length ? "混合設計" : w.length ? "組內設計" : "組間設計", tidy = s => s.replace(/ +/g, " ").replace(/ ?([，。；：、（）「」【】]) ?/g, "$1");
    let s = F.length === 1 ? join("本研究採用單因子", type, "，操弄", t(F[0].n), `（${lv(F[0])}）。`) : `本研究採用 ${F.map(f => `${f.L.length}（${t(f.n)}：${lv(f)}）`).join(" × ")} 的${type}。`;
    if (b.length && w.length) s += join(n(b), `${b.length > 1 ? "都" : ""}是組間因子，`, n(w), `${w.length > 1 ? "都" : ""}是組內因子。`);
    if (!allW() && !rand()) s += S.pre ? "因為無法隨機分配，本研究屬於準實驗，採用非對等控制組設計。" : "因為無法隨機分配，本研究屬於準實驗，各組在實驗前可能已經不同。"; else if (S.pre) s += allW() ? "" : "分組方式為前測後測控制組設計。";
    out.push("設計：" + s);

    s = `本研究招募${N(z.n0)}位${end(S.who)}。`; const rest = `其餘${N(z.n1)}位`, sub = blank(S.att) ? "受測者" : rest;
    if (!blank(S.att)) s += `${N(z.nx)}位沒有通過${before()}的注意力檢核，因此排除；`;
    s += allW() ? join(sub, "都看", cnt(k, "種情境"), "。") : rand() ? join(sub, w.length ? `依${n(b)}隨機分配到` : "隨機分配到", w.length ? cnt(kb, "組") : cnt(k, "種情境"), "之一", w.length ? `，每個人看${cnt(kw, "種情境")}。` : "。") : join(sub, "依現成的群體分成", cnt(kb, "組"), w.length ? `，每個人看${cnt(kw, "種情境")}。` : "。");
    if (!allW()) s += rand() ? join("隨機分配的方式為：", end(S.how), "。") : join("群體的選擇方式為：", end(S.how), "。");
    if (w.length) s += join("觀看的順序以對抗平衡安排：", end(S.ord), "。");
    s += z.nd === 0 ? `沒有人中途退出，最後分析${N(z.n2)}位。` : `${N(z.nd)}位中途退出，最後分析${N(z.n2)}位。`; out.push("受測者與分組：" + s);

    s = join("受測者看到的是", end(S.what), "。") + F.map(f => f.L.map((l, i) => join("在", t(f.n), `為「${t(l)}」的情境中，`, end(f.S[i]))).join("；") + "。").join("") + join("各情境的", end(S.same), "都相近。");
    const C2 = S.conf && !blank(S.conf); if (!blank(S.pilot)) s += join("正式實驗前先進行預試：", flat(S.pilot), "。"); if (C2 && !S.confT) s += `預試時以${quote(S.conf)}檢查操弄是否也改變了其他感受。`; out.push("刺激物：" + s);

    const mc = F.map((f, i) => [t(f.n), S.mc[i]]).filter(x => !blank(x[1])), q = [me, dv, !blank(S.alt) && end(S.alt), C2 && S.confT && "混淆檢核", "操弄檢核", !blank(S.recall) && "回想題"].filter(Boolean);
    s = (S.pre ? join("受測者先填答", dv, "的前測。") : "") + join(w.length ? "每看完一種情境，受測者依序填答" : "看完刺激物後，受測者依序填答", w.length ? and(q) + "，最後填答基本資料。" : and(q.concat("基本資料")) + "。");
    s += mc.length === 1 ? `操弄檢核的題目是${quote(mc[0][1])}。` : `操弄檢核的題目分別是${mc.map(x => join(x[0], quote(x[1]))).join("；")}。`;
    if (C2 && S.confT) s += `混淆檢核的題目是${quote(S.conf)}。`; if (!blank(S.alt)) s += join("測量", end(S.alt), "，是為了檢查替代解釋。");
    const T = thr().map(x => x.d); if (dem("fil")) T.push("加入和研究重點無關的題目"); if (dem("tel")) T.push("請受測者不要和其他人討論內容"); if (dem("dbl")) T.push("受測者和現場人員都不知道分組");
    if (T.length) s += `為了避免其他原因影響結果，本研究${T.join("；")}。`; if (dem("ask")) s += "最後詢問受測者認為研究想了解什麼，以檢查有多少人猜到研究目的。"; out.push("流程與測量：" + s);

    s = blank(S.att) ? "蒐集資料前就決定，不依作答內容排除受測者。" : `蒐集資料前就決定，只排除沒有通過${before()}注意力檢核的人，題目是${quote(S.att)}。`;
    if (!blank(S.recall)) s += `回想題${quote(S.recall)}只用來報告有多少人記得內容，不用來排除人。`; out.push("排除標準：" + s);
    return out.map(tidy).join("\n\n");
  }
  const checks = () => [["grp", "分組", rand() || allW() ? "確實由機率決定，不是由受測者或研究者選擇。" : "已經說明是準實驗，也寫出限制。"], ["fac", "組數", "每個因子都是研究問題需要的。"], ["sti", "刺激物", "各組只有自變數不同。"], ["pil", "預試", "受測者看得懂，也感受得到差異。"], ["mc", "檢核題", "操弄檢核問自變數，沒有和中介變數混在一起。"], ["exc", "排除標準", "蒐集資料前就寫下來，而且只用看刺激物之前的題目排除。"], ["aim", "研究目的", "問卷標題和說明沒有透露假說。"]];

  /* 畫面 */
  function go(n, quiet) {
    S.stage = n; save();
    document.querySelectorAll("[data-stage]").forEach(e => { e.hidden = +e.dataset.stage !== n; });
    [...$("stages").children].forEach((li, k) => { li.className = k < n ? "done" : k === n ? "now" : ""; });
    [draw0, draw1, draw2, draw3, draw4][n]();
    if (!quiet) { scrollTo(0, $("stages").offsetTop - 10); document.querySelector(`[data-stage="${n}"] [tabindex="-1"]`).focus({ preventScroll: true }); }
  }
  const bind = (ids, e, more) => ids.forEach(k => { $(k).value = S[k] == null ? "" : S[k]; $(k).oninput = () => { S[k] = $(k).value; edit(); msg(e); if (more) more(); }; });
  const stop = (id, x) => { if (!x) return false; msg(id, x[0]); if (x[1] && $(x[1])) $(x[1]).focus(); return true; };
  const need = a => { const x = a.find(([k]) => blank(S[k])); return x ? [`請填寫「${x[1]}」。`, x[0]] : null; };
  const put = (o, k, id, label, ph, e, more) => { const i = el("input", { type: "text", id, value: o[k] || "", placeholder: ph || "", autocomplete: "off" }); i.oninput = () => { o[k] = i.value; edit(); msg(e); if (more) more(); }; return [el("label", { className: "fld", htmlFor: id }, label), i]; };
  const multi = (box, k, os) => $(box).replaceChildren(...os.map(([c, b, s]) => { const i = el("input", { type: "checkbox", checked: S[k].includes(c) }); i.onchange = () => { S[k] = S[k].filter(x => x !== c).concat(i.checked ? c : []); edit(); msg("e" + S.stage); }; return el("label", { className: "opt" }, i, el("b", {}, b), el("small", {}, s)); }));
  // 刪除有內容的東西，要按兩次
  function del(x, filled, f) { let a = 0; const b = el("button", { type: "button", className: "plain" }, x); b.onclick = () => { if (filled() && !a) { a = setTimeout(() => { a = 0; b.textContent = x; }, 5000); b.textContent = "確定刪除？再按一次"; return; } clearTimeout(a); f(); edit(); }; return b; }

  function draw0() {
    $("rqBox").hidden = !rq0; $("rqNow").textContent = rq0;
    $("rand").replaceChildren(pills("能不能由機率決定每個人進入哪一組？", ["可以隨機分配", "不行，只能用現成的群體"], S.rand, j => { S.rand = j; edit(); msg("e0"); tip(); }));
    $("pre").replaceChildren(pills("什麼時候測量依變數？", ["只在看完之後", "看之前和看之後都測量"], S.pre, j => { S.pre = j; edit(); msg("e0"); tip(); }));
    bind(["how", "ctl", "act"], "e0"); tip(); msg("e0");
  }
  function tip() {
    const q = S.rand === 1; $("how").hidden = $("howL").hidden = S.rand == null; $("howL").textContent = q ? "使用哪些群體？為什麼條件相近？" : "怎麼隨機分配？"; $("how").placeholder = q ? "例如：同一個城市的兩家門市，坪數與客層相近" : "例如：由問卷平台的隨機分派功能分組";
    $("tip").hidden = S.rand == null || S.pre == null; if ($("tip").hidden) return;
    $("tip").replaceChildren(el("p", {}, el("b", {}, kindOf())), el("p", {}, !q ? S.pre ? "有隨機分配，屬於真實驗，可以說明因果，也看得出前後改變多少。但是受測者可能從前測猜到研究目的。" : "有隨機分配，屬於真實驗，可以說明因果。做法簡單，也不會因為前測透露研究目的。"
      : S.pre ? "沒有隨機分配，屬於準實驗。兩組可能本來就不同，要先比較前測的結果，並在論文說明這個限制。" : "沒有隨機分配，也沒有前測，無法知道兩組是不是本來就不同，很難說明因果。建議加上前測。"));
  }
  const miss0 = () => S.rand == null ? ["請選擇能不能隨機分配。"] : blank(S.how) ? [`請填寫「${S.rand ? "使用哪些群體" : "怎麼隨機分配"}」。`, "how"] : S.pre == null ? ["請選擇什麼時候測量依變數。"] : need([["ctl", "控制組看到什麼"]]);

  const EXN = ["自我揭露", "產品類型", ""], EXL = [["有", "無"], ["美妝", "3C"], []];
  function draw1() {
    msg("e1"); $("facs").replaceChildren(...S.F.map((f, i) => {
      const K = [el("h3", {}, `因子 ${i + 1}`), ...put(f, "n", `f${i}n`, "因子名稱", EXN[i] && "例如：" + EXN[i], "e1", conds), el("p", { className: "fld" }, "有哪些水準？一格寫一個")];
      f.L.forEach((l, j) => { const x = el("input", { type: "text", id: `f${i}l${j}`, value: l, autocomplete: "off", ariaLabel: `因子 ${i + 1} 的水準 ${j + 1}`, placeholder: EXL[i][j] ? "例如：" + EXL[i][j] : "" }); x.style.cssText = "flex:1 1 200px;width:auto"; x.oninput = () => { f.L[j] = x.value; edit(); msg("e1"); conds(); };
        const r = el("div", { className: "row" }, x); r.style.marginBottom = "8px"; if (f.L.length > 2) r.append(del("刪除", () => !blank(f.L[j]), () => { f.L.splice(j, 1); f.S.splice(j, 1); draw1(); })); K.push(r); });
      if (f.L.length < 6) K.push(el("button", { type: "button", className: "plain", onclick: () => { f.L.push(""); f.S.push(""); edit(); draw1(); $(`f${i}l${f.L.length - 1}`).focus(); } }, "＋ 增加水準"));
      K.push(pills("每個人看幾種？", ["只看一種（組間）", "全部都看（組內）"], f.w, j => { f.w = j; edit(); msg("e1"); conds(); }));
      if (S.F.length > 1) K.push(el("div", { className: "row gap" }, del("刪除這個因子", () => !blank(f.n), () => { S.F.splice(i, 1); S.mc.splice(i, 1); draw1(); })));
      return el("div", { className: "pair" }, ...K);
    }));
    $("addF").hidden = S.F.length > 2; bind(["ord"], "e1"); conds();
  }
  $("addF").onclick = () => { S.F.push(newF()); edit(); draw1(); $(`f${S.F.length - 1}n`).focus(); };
  function conds() {
    const k = prod(S.F), kb = prod(B()), kw = prod(W()), w = W().length, full = S.F.every(f => !blank(f.n) && f.L.every(l => !blank(l))), a = [];
    $("ordBox").hidden = !w; $("condBox").hidden = !full;
    if (full) { $("sum").textContent = `共有${cnt(k, "種情境")}。` + (!w ? `每個人只看一種，需要${cnt(k, "組")}受測者，屬於組間設計。` : allW() ? "每個人都看全部，只需要一組受測者，屬於組內設計。" : `需要${cnt(kb, "組")}受測者，每個人看${cnt(kw, "種")}，屬於混合設計。`);
      $("conds").innerHTML = AR.tableHtml(["情境", ...S.F.map(f => `${t(f.n)}（${f.w ? "組內" : "組間"}）`)], combos().map((c, i) => [i + 1, ...c])); $("conds").querySelector("table").style.minWidth = "0"; }
    if (w) a.push("容易讓人猜到研究目的的因子，請放在組間。例如兩則貼文只差有沒有分享缺點，受測者很容易看出研究重點。"); if (k > 8) a.push(`有 ${k} 種情境，需要的人數會很多。請確認每個因子都是研究問題需要的。`);
    if (!blank(S.act) && !S.F.some(f => f.L.length > 2)) a.push("您填了主動對照，請把它加成一個水準。例如自我揭露分成：有、無、負面但沒有談到自己。");
    $("wF").hidden = !a.length; $("wF").textContent = a.join("");
  }
  function miss1() {
    for (const [i, f] of S.F.entries()) { if (blank(f.n)) return [`請填寫因子 ${i + 1} 的名稱。`, `f${i}n`]; const j = f.L.findIndex(blank); if (j >= 0) return [`請填寫「${t(f.n)}」的水準 ${j + 1}。`, `f${i}l${j}`]; const d = f.L.findIndex((x, m) => f.L.findIndex(y => t(y) === t(x)) !== m); if (d >= 0) return [`「${t(f.n)}」有兩個相同的水準。`, `f${i}l${d}`]; }
    const n = S.F.map(f => t(f.n)), d = n.findIndex((x, i) => n.indexOf(x) !== i); return d >= 0 ? [`有兩個因子都叫「${n[d]}」。`, `f${d}n`] : W().length ? need([["ord", "怎麼安排觀看的順序"]]) : null;
  }

  const EXS = [["網紅分享自己的缺點", "網紅沒有提到個人的事"], ["網紅推薦一瓶精華液", "網紅推薦一副耳機"], []];
  function draw2() {
    $("stims").replaceChildren(...S.F.flatMap((f, i) => f.L.flatMap((l, j) => put(f.S, j, `s${i}x${j}`, `${t(f.n)}為「${t(l)}」時，內容是什麼？`, (EXS[i] || [])[j] ? "例如：" + EXS[i][j] : "", "e2"))));
    $("mcs").replaceChildren(...S.F.flatMap((f, i) => { const w = el("p", { className: "note gap" }), show = () => { const m = t(S.me), x = t(S.mc[i]); w.hidden = !(m.length > 1 && x.includes(m.replace(/^知覺(?=.{2})/, "").replace(/(..)[性度感]$/, "$1"))); w.textContent = w.hidden ? "" : `題目裡有中介變數「${m}」。操弄檢核要問的是「${t(f.n)}」本身。`; }; const p = put(S.mc, i, `mc${i}`, `檢核「${t(f.n)}」的題目`, i ? "" : "例如：這位網紅在貼文中，分享了多少關於自己的事？", "e2", show); p[1].addEventListener("blur", show); show(); return [...p, w]; }));
    $("confT").replaceChildren(pills("什麼時候做混淆檢核？", ["預試", "正式實驗"], S.confT || 0, j => { S.confT = j; edit(); }));
    $("attL").textContent = `${before()}的題目：可以用來排除人（選填）`;
    const w = () => { const m = t(S.att).match(/剛才|剛剛|看到的|貼文介紹|內容是/); $("wA").hidden = !m; $("wA").textContent = m ? `題目裡有「${m[0]}」，看起來是回想內容的題目。請放到下面一格，不要用來排除人。` : ""; };
    bind(["what", "same", "pilot", "me", "dv", "conf", "att", "recall"], "e2", w); w(); msg("e2");
  }
  function miss2() {
    if (blank(S.what)) return ["請填寫受測者看到什麼。", "what"];
    for (const [i, f] of S.F.entries()) { const j = f.L.findIndex((l, j) => blank(f.S[j])); if (j >= 0) return [`請填寫「${t(f.n)}」為「${t(f.L[j])}」時的內容。`, `s${i}x${j}`]; }
    const m = need([["same", "各組有哪些地方相同"], ["dv", "依變數"]]); if (m) return m; return S.F.some((f, i) => !blank(S.mc[i])) ? null : ["請至少寫一題操弄檢核。", "mc0"];
  }

  function draw3() {
    $("selNote").textContent = (allW() ? "每個人都看所有情境，是自己和自己比，沒有兩組的人本來就不同的問題。" : rand() ? "「選擇」是指兩組的人本來就不同。您已經使用隨機分配來預防。" : `「選擇」是指兩組的人本來就不同。您沒有隨機分配，${S.pre ? "請比較前測的結果，並寫進研究限制。" : "也沒有前測，請寫進研究限制。"}`) + "勾選已經做、或確定會做的項目，不必每一項都做。";
    multi("thr", "thr", THR.filter(x => x.on()).map(x => [x.k, x.n, x.s])); multi("dem", "dem", DEM); bind(["alt", "who", "lim"], "e3"); msg("e3");
  }
  const miss3 = () => need([["who", "受測者是誰"]]);

  function draw4() {
    $("nxBox").hidden = blank(S.att); bind(["n0", "nx", "nd"], "e4", () => { const z = nums(); if (z.err) return msg("e4", z.err[0]); fill(); }); fill();
    multi("checks", "chk", checks()); AICheck.mount($("aiBox"), { S, save, prompt, where: ["設計", "受測者與分組", "刺激物", "流程與測量", "排除標準"] }); msg("e4");
  }
  function fill() { const now = draft(); if (blank(S.para) || S.para === S.auto) S.para = now; if (S.para === now) S.auto = now; $("para").value = S.para; $("stale").hidden = S.auto === now; save(); }
  $("para").oninput = () => { S.para = $("para").value; edit(); msg("e4"); };
  let armed = 0;
  $("re").onclick = () => { const now = draft(); if (S.para !== now && S.para !== S.auto && !armed) { armed = setTimeout(() => { armed = 0; $("re").textContent = "重新組成"; }, 6000); $("re").textContent = "確定取代？再按一次"; return msg("e4", "您修改過的文字會被取代。"); }
    clearTimeout(armed); armed = 0; $("re").textContent = "重新組成"; S.para = S.auto = now; edit(); fill(); msg("e4", "已重新組成。", true); };
  $("cp").onclick = async () => { const ok = await AR.copy(S.para); msg("e4", ok ? "已複製初稿。" : "無法自動複製，請選取文字後複製。", ok); };
  const prompt = () => `你是商業管理領域的教授。以下是研究生自己寫的實驗設計初稿，請只指出問題，不要改寫，也不要提供修改後的句子。
${rq0 ? `
【研究問題】
${rq0}
` : ""}
【控制組看到的內容】
${end(S.ctl)}
${blank(S.act) ? "" : `
【主動對照看到的內容】
${end(S.act)}
`}
【實驗設計】
${t(S.para)}
【初稿結束】

請檢查以下項目：
1. 設計：因子、水準與組間或組內的安排，能不能回答研究問題？
2. 受測者與分組：是否寫清楚怎麼分組？沒有隨機分配時，有沒有過度宣稱因果？
3. 刺激物：各情境除了自變數之外，還有沒有其他地方不同？
4. 流程與測量：操弄檢核問的是自變數，還是中介變數？題目的順序會不會讓受測者猜到研究目的？
5. 排除標準：是否只用看刺激物之前的題目排除人？
「${TODO}」是學生還沒收完資料的地方，不必指出。

${AICheck.rules(["設計", "受測者與分組", "刺激物", "流程與測量", "排除標準"])}`;

  const MISS = [miss0, miss1, miss2, miss3];
  MISS.forEach((f, i) => { $("x" + i).onclick = () => { if (!stop("e" + i, f())) go(i + 1); }; $("b" + (i + 1)).onclick = () => go(i); });
  $("done").onclick = () => {
    const bad = MISS.findIndex(f => f()); if (bad >= 0) { const x = MISS[bad](); go(bad); return stop("e" + bad, x); }
    const z = nums(); if (z.err) return stop("e4", z.err); if (blank(S.para)) return msg("e4", "初稿是空白的，請按「重新組成」。");
    const m = checks().find(([k]) => !S.chk.includes(k)); if (m) return msg("e4", `還沒有勾選「${m[1]}」。`);
    if (z.n2 != null && S.para.includes(TODO)) return msg("e4", `人數已經填好，但是初稿裡還有「${TODO}」。請按「重新組成」，或直接在初稿補上。`);
    S.ready = true; S.done = !S.para.includes(TODO); save(); location.href = "../";
  };
  $("dl").onclick = async () => { try { await Record.download(); msg("e4", "已下載 Word 研究紀錄。", true); } catch (e) { msg("e4", "無法產生 Word 檔，請換一個瀏覽器再試。"); } };
  // 初次開啟不寫入進度，避免只看一眼就變成「進行中」
  const had = !!AR.load().exp, b = MISS.findIndex(f => f()), n = Math.min(S.stage, b < 0 ? 4 : b);
  if (had) go(n, true); else { const s0 = AR.save; AR.save = () => true; go(0, true); AR.save = s0; }
})();
