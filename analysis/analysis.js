// 選擇分析方法（講義主題 10–20）：研究問題 → 資料的樣子 → 產生 Stata、R 指令檔 → 分析方法初稿與自我檢查。可以單獨使用；AI 檢查為選用
(() => {
  const $ = id => document.getElementById(id), t = s => String(s == null ? "" : s).trim(), blank = s => !t(s);
  const all = AR.load(), S = all.plan = Object.assign({ stage: 0, a: {}, f: {}, soft: 1, chk: [], list: [] }, all.plan), I = Info.I;
  if (!S.sw) { S.sw = 1; if (blank(S.para) && !Object.values(S.f).some(f => f.made)) S.soft = 1; }   // 預設 R；已經產生過指令檔的人，保留原本的選擇
  const save = () => AR.save(all), msg = (id, x, ok) => { $(id).textContent = x || ""; $(id).classList.toggle("ok", !!ok); };
  const el = (n, p, ...k) => { const e = Object.assign(document.createElement(n), p); e.append(...k); return e; };
  let uid = 0;
  const pills = (title, os, cur, set) => { const name = "p" + ++uid; return el("fieldset", { className: "pills" }, el("legend", { className: "fld" }, title), ...os.map((o, j) => el("label", {}, el("input", { type: "radio", name, checked: cur === j, onchange: () => set(j) }), el("span", {}, o)))); };
  const edit = () => { S.done = false; save(); };
  const C = all.conc || {}, rq0 = t(C.done && C.rq) || t(((all.topic || {}).result || {}).rq) || t((all.method || {}).rqN), fr = C.done && C.frame || (all.topic || {}).frame;

  // 要做的事：名稱、說明、要問的問題
  const G = [["比較組別的差異", "例如：有、沒有自我揭露的購買意願是否不同？", ["yt", "gr", "pair", "cov", "nest"]], ["看關聯或預測", "例如：真實性高的人，購買意願是不是也比較高？", ["yp", "rel", "xc", "nest"]], ["檢驗中介效果", "例如：自我揭露是否透過知覺真實性影響購買意願？", ["meas", "nest"]], ["檢驗調節效果", "例如：自我揭露的效果，是否因好感度而不同？", ["nest"]], ["檢驗有多條路徑的模型", "例如：同時檢驗好幾個假說，並處理測量誤差。", ["nest"]], ["檢查量表的品質", "例如：題項是不是真的分成三個構念？", ["fa"]], ["整合很多篇研究的結果", "例如：過去 12 篇研究合起來，效果有多大？", []], ["分析訪談或網路文字", "例如：粉絲怎麼判斷網紅是否真實？", ["tx"]]];
  const Q = {
    yt: ["依變數是哪一種？", ["分數，可以計算平均數", "順序，或有嚴重偏態、極端值", "次數，例如購買幾次", "類別，例如有沒有購買"]], gr: ["要比較幾組？", ["兩組", "三組以上", "兩個自變數，例如揭露 × 產品"]], pair: ["比較的是同一批人嗎？", ["不同的人", "同一批人測量好幾次"]], cov: ["有沒有要控制的變數？", ["沒有", "有，在操弄之前測量"]],
    nest: ["資料有沒有分群？例如同一位網紅的粉絲、同一個班級的學生", ["沒有", "有，同一群的人可能比較相似"]], yp: ["依變數是哪一種？", ["分數，可以計算平均數", "次數，例如購買幾次", "類別，只有兩種，例如有沒有購買"]], rel: ["想知道什麼？", ["兩個分數有沒有關係", "用一個或多個自變數預測依變數"]], xc: ["自變數是哪一種？", ["只有一個，而且是類別", "有分數，或有好幾個"]],
    meas: ["變數怎麼放進分析？", ["用題項的平均分數", "同時處理每一題的測量誤差（結構方程模型）"]], fa: ["知道每一題屬於哪一個構念嗎？", ["還不確定，想找出分組", "知道，要確認結構"]], tx: ["是哪一種文字？", ["訪談或焦點團體的逐字稿", "網路貼文、留言或評論"]] };
  const A = k => S.a[k];
  const asks = () => { if (S.g == null) return []; const q = G[S.g][2].slice(); return q.filter(k => k === "gr" ? A("yt") !== 3 : k === "cov" ? A("yt") === 0 && A("pair") === 0 : k === "nest" ? S.g !== 0 || A("pair") === 0 : k === "rel" ? A("yp") === 0 && A("nest") !== 1 : k === "xc" ? A("yp") === 2 : true); };
  // 依作答選出方法：{ id } 可以產生指令，{ out } 講義沒有涵蓋，{ link } 連到練習資料
  function pick() {
    const no = x => ({ out: x }), y = A("yt"), g = A("gr"), n = A("nest") === 1;
    if (S.g === 0) {
      if (y === 3) return A("pair") ? no("同一批人的類別資料，例如前後兩次有沒有購買") : n ? no("有分群、依變數又是類別的資料") : { id: "chi", why: "依變數和分組都是類別，要比較的是各組的比例。" };
      if (y === 2) return A("pair") ? no("同一批人的次數資料") : n ? no("有分群、依變數又是次數的資料") : { id: "cnt", why: "依變數是次數，不適合直接比較平均數。分組變數當作自變數放入計數模型。" };
      if (A("pair")) return g === 2 ? no("有兩個自變數、又重複測量的設計") : y === 1 ? (g ? { id: "fr", why: "同一批人測量三次以上，而且資料是順序或嚴重偏態。" } : { id: "ws", why: "同一批人測量兩次，而且資料是順序或嚴重偏態。" }) : g ? { id: "rm", why: "同一批人測量三次以上，要考慮同一個人的分數彼此相關。" } : { id: "tp", why: "同一批人測量兩次，每個人和自己比較。" };
      if (n) return y ? no("有分群、依變數又是順序或嚴重偏態的資料") : { id: "mlm", why: "同一群的人比較相似，不能當成互相獨立。組別如果由群體決定，放在群體層次。" };
      if (y === 1) return g === 2 ? no("有兩個自變數、又不適合計算平均數的資料") : g ? { id: "kw", why: "三組以上、不同的人，而且資料是順序或嚴重偏態。" } : { id: "mw", why: "兩組、不同的人，而且資料是順序或嚴重偏態。" };
      if (A("cov")) return { id: "anc", why: "控制操弄之前就有的差異，再比較各組。" };
      return [{ id: "t2", why: "兩組、不同的人，依變數是分數。" }, { id: "a1", why: "三組以上時，一直做 t 檢定會增加判斷錯誤的機會。" }, { id: "a2", why: "有兩個自變數，要同時看主效果和交互作用。" }][g];
    }
    if (S.g === 1) { const p = A("yp"); if (n) return p ? no("有分群、依變數又是次數或類別的資料") : { id: "mlm", why: "同一群的人比較相似，不能當成互相獨立。" }; if (p === 1) return { id: "cnt", why: "依變數是次數，只有 0 和正整數，不適合線性迴歸。" }; if (p === 2) return A("xc") ? { id: "logit", why: "依變數只有兩類，線性迴歸不適合。" } : { id: "chi", why: "自變數和依變數都是類別。" }; return A("rel") ? { id: "reg", why: "依變數是分數，想知道控制其他變數之後的關係。" } : { id: "cor", why: "兩個變數都是分數，只想知道有沒有一起變動。" }; }
    if (S.g === 2) return n ? no("有分群的中介分析") : A("meas") ? { id: "sem", why: "把測量和路徑放在同一個模型，分開估計測量誤差。" } : { id: "med", why: "把總效果拆成直接效果和間接效果，並用拔靴法檢定間接效果。" };
    if (S.g === 3) return n ? { id: "mlm", why: "資料有分群。調節變數在群體層次時，檢驗跨層次交互作用。" } : { id: "mod", why: "直接檢定交互作用，不要分開比較兩組的 p 值。" };
    if (S.g === 4) return n ? no("有分群的結構方程模型") : { id: "sem", why: "把測量和多條路徑放在同一個模型。" };
    if (S.g === 5) return A("fa") ? { id: "cfa", why: "先指定每一題屬於哪一個構念，再檢查是否符合資料。" } : { id: "efa", why: "還不知道題項的分組，先用探索的方式尋找。" };
    if (S.g === 6) return { link: 18, n: "統合分析" }; return A("tx") ? { link: 20, n: "次級資料的文本分析" } : { link: 19, n: "質化資料編碼與主題分析" };
  }
  const left = () => asks().find(k => A(k) == null), P = () => (S.g == null || left() ? {} : pick()), F = id => S.f[id] || (S.f[id] = {}), COMMON = ["dir", "file", "sheet", "mean", "rev", "pt", "cats", "lab"];
  const fv = id => Object.assign({}, S.c, F(id)); S.c = S.c || {};   // c 是每個分析共用的欄位（路徑、檔名等）
  const lec = n => `講義主題 ${n}〈${Info.LEC[n]}〉`;

  /* 畫面 */
  function go(n, quiet) {
    S.stage = n; save();
    document.querySelectorAll("[data-stage]").forEach(e => { e.hidden = +e.dataset.stage !== n; });
    [...$("stages").children].forEach((li, k) => { li.className = k < n ? "done" : k === n ? "now" : ""; });
    [draw0, draw1, draw2, draw3][n]();
    if (!quiet) { scrollTo(0, 0); document.querySelector(`[data-stage="${n}"] [tabindex="-1"]`).focus({ preventScroll: true }); }
  }
  function draw0() {
    const K = []; if (rq0) K.push(el("p", {}, el("span", { className: "soft" }, "我的研究問題"), el("br"), el("b", {}, rq0)));
    if (fr && Frame.NEED[fr.type] && Frame.NEED[fr.type].every(k => !blank(fr[k]))) K.push(el("p", { className: "soft" }, `您的研究架構圖是「${Frame.TYPES.find(x => x[0] === fr.type)[1]}」，可以選「${{ dir: "看關聯或預測」或「比較組別的差異", med: "檢驗中介效果", mod: "檢驗調節效果", both: "檢驗中介效果」和「檢驗調節效果", diff: "比較組別的差異" }[fr.type]}」。`));
    $("rqBox").hidden = !K.length; $("rqBox").replaceChildren(...K);
    $("goals").replaceChildren(el("fieldset", { className: "mini" }, el("legend", { className: "sr" }, "這次分析要做什麼"), ...G.map((g, i) => el("label", { className: "opt" }, el("input", { type: "radio", name: "goal", checked: S.g === i, onchange: () => { if (S.g !== i) S.a = {}; S.g = i; edit(); msg("e0"); } }), el("b", {}, g[0]), el("small", {}, g[1]))))); msg("e0");
  }
  $("x0").onclick = () => S.g == null ? msg("e0", "請選擇這次分析要做什麼。") : go(1);

  function draw1() {
    const q = asks(); $("qs").replaceChildren(...(q.length ? q.map(k => pills(Q[k][0], Q[k][1], A(k), j => { S.a[k] = j; edit(); msg("e1"); draw1(); })) : [el("p", {}, "這一種分析不需要回答其他問題，請按「下一步」。")])); msg("e1");
    const p = P(), T = $("tip"); T.hidden = left() || S.g == null; if (T.hidden) return;
    T.replaceChildren(...(p.id ? [el("p", {}, "建議使用：", el("b", {}, I[p.id].n)), el("p", { className: "soft" }, p.why)] : p.link ? [el("p", {}, "建議使用：", el("b", {}, p.n)), el("p", { className: "soft" }, lec(p.link))] : [el("p", {}, `講義沒有涵蓋這種情況：${p.out}。`), el("p", { className: "soft" }, "請和指導教授討論適合的方法。")]));
  }
  $("b1").onclick = () => go(0); $("x1").onclick = () => { const k = left(); k ? msg("e1", `請回答「${Q[k][0]}」`) : go(2); };

  let id = "";
  function draw2() {
    const p = P(); id = p.id || ""; const m = I[id]; $("mName").textContent = m ? m.n : p.n || "講義沒有涵蓋這種情況"; $("app").hidden = !m; $("x2").textContent = m ? "下一步" : "完成"; msg("e2"); msg("e4");
    if (!m) { $("intro").replaceChildren(...(p.link ? [el("p", {}, `${lec(p.link)}有完整的步驟。這種分析的資料格式比較特殊，請先用練習資料和 R、Stata 指令檔練習。`), el("a", { className: "btn", href: "../data/" }, `到「練習資料」找主題 ${p.link}`)] : [el("p", {}, `您的資料是：${p.out}。`), el("p", {}, "請帶著研究問題和資料的樣子，和指導教授討論適合的方法。")])); return; }
    $("intro").replaceChildren(el("p", {}, p.why), ...(m.tp ? [el("p", { className: "soft" }, lec(m.tp))] : [el("p", { className: "note" }, "講義沒有教這個方法，請先和指導教授討論，再使用下面的指令。")]), el("p", { className: "soft" }, "使用前確認：" + m.pre));
    fill();
  }
  function fill() {
    const m = I[id], f = F(id), chg = (o, k) => e => { o[k] = e.type === "checkbox" ? e.checked : e.value; edit(); msg("e2"); $("out").hidden = true; f.made = false; };
    COMMON.forEach(k => { const o = f.demo ? f : S.c; $(k).value = o[k] || ""; const h = chg(o, k); $(k).oninput = () => h($(k)); });
    $("more").open = ["mean", "rev", "cats"].some(k => !blank((f.demo ? f : S.c)[k]));
    $("fields").replaceChildren(...m.F.flatMap(([k, l, ph, ty, opt]) => { const hid = "f_" + k; if (ty === "check") { const c = el("input", { type: "checkbox", id: hid, checked: !!f[k] }); c.onchange = () => chg(f, k)(c); return [el("label", { className: "chk" }, c, " " + l)]; } const i = el(ty === "cons" || ty === "paths" ? "textarea" : "input", { id: hid, value: f[k] || "", placeholder: ph || "" }); if (i.tagName === "INPUT") { i.type = "text"; i.autocomplete = "off"; } else i.className = "short"; i.oninput = () => chg(f, k)(i); return [el("label", { className: "fld", htmlFor: hid }, l + (opt && !/空白時/.test(l) ? "（選填）" : "")), i]; }));
    const D = $("demoDl"), N = $("demoNote"); $("demo").textContent = f.demo ? "改用自己的資料" : "用練習資料試一次"; D.hidden = N.hidden = !f.demo; D.href = "../data/" + m.ex.dl; D.download = m.ex.dl; D.textContent = "下載 " + m.ex.dl;
    N.textContent = /liu/.test(m.ex.dl) ? "已填入練習資料的變數，請下載資料檔並填資料夾路徑。這是依 Liu & Zheng (2024) 公布的數字產生的模擬資料，不是論文的原始資料。" : "已填入練習資料的變數，請下載資料檔並填資料夾路徑。這是講義使用的假想資料。";
    $("out").hidden = !f.made; if (f.made) show();
  }
  $("demo").onclick = () => {   // 練習時另存自己原本填的內容，切回來時還原
    const f = F(id); if (f.demo) S.f[id] = f.mine || {}; else { const mine = f, e = I[id].ex; S.f[id] = Object.assign({ demo: true, mine, dir: S.c.dir || "" }, Object.fromEntries(COMMON.slice(1).map(k => [k, ""])), e); }
    edit(); fill(); msg("e2");
  };
  const miss2 = () => Info.check(id, fv(id));
  function stop2() { const x = miss2(); if (!x) return false; msg("e2", x[0]); if (x[1]) { if (["mean", "rev", "pt", "cats"].includes(x[1])) $("more").open = true; const e = $(COMMON.includes(x[1]) ? x[1] : "f_" + x[1]); if (e) e.focus(); } return true; }
  $("make").onclick = () => { if (stop2()) return; F(id).made = true; edit(); $("out").hidden = false; show(); $("out").scrollIntoView({ block: "start" }); };
  const code = () => { const v = Info.build(id, fv(id)); return { v, txt: S.soft ? Gen.r(id, v) : Gen.stata(id, v), name: Gen.NAME[id] + (S.soft ? ".R" : ".do"), cmd: Info.run(id, v)[S.soft ? "r" : "st"] }; };
  function show() {
    const c = code(), pk = Gen.pkgs(id, c.v), base = Gen.NAME[id]; $("soft").replaceChildren(pills("用哪一個軟體？", ["R", "Stata"], 1 - S.soft, j => { S.soft = 1 - j; save(); show(); }));
    const L = S.soft ? [...(pk.length ? [`第一次使用時，先在 R 的 Console 安裝套件：install.packages(c(${pk.map(x => `"${x}"`).join(", ")}))`] : []), `下載 ${c.name}，和資料檔放在同一個資料夾。`, "把下面兩行整段貼到 R 的 Console，按 Enter。", `結果會存成 ${base}_R.txt。`] : [`下載 ${c.name}，和資料檔放在同一個資料夾。`, "把下面兩行整段貼到 Stata 的 Command 視窗，按 Enter。", `結果會存成 ${base}_Stata.log。`];
    $("how").replaceChildren(...L.map(x => el("li", {}, x))); $("cmd").textContent = c.cmd; $("code").textContent = c.txt; $("see").replaceChildren(...I[id].see.map(x => el("li", {}, x))); msg("e4");
  }
  $("dlS").onclick = () => { const c = code(), a = el("a", { href: URL.createObjectURL(new Blob([c.txt], { type: "text/plain" })), download: c.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); msg("e4", `已下載 ${c.name}。`, true); };
  $("cpC").onclick = async () => { const ok = await AR.copy(code().cmd); msg("e4", ok ? "已複製執行指令。" : "無法自動複製，請選取文字後複製。", ok); };
  $("cpS").onclick = async () => { const ok = await AR.copy(code().txt); msg("e4", ok ? "已複製整個指令檔。" : "無法自動複製，請打開「查看指令檔」後複製。", ok); };
  $("b2").onclick = () => go(1);
  $("x2").onclick = () => { if (!id) { S.done = true; save(); location.href = "../"; return; } if (stop2()) return; go(3); };

  /* 初稿與檢查 */
  function draft() {
    const v = Info.build(id, fv(id)), n = x => v.lab[x] || x, used = v.mean.filter(m => m.items.length > 1);
    return (used.length ? `${used.map(m => n(m.n)).join("、")}以題項的平均數作為分數，並以 Cronbach's α 檢查信度。` : "") + (v.rev.length ? "反向題在計分前先反轉。" : "") + `本研究${I[id].sent(v)}。` + (used.length ? "題項有部分缺漏時，以有作答的題項計算平均；無法計算分數，或其他變數有缺漏者，不列入分析。" : "有缺漏的資料不列入分析。") + `顯著水準設為 .05，並採雙尾檢定。使用 ${S.soft ? "R" : "Stata"} 進行分析。`;
  }
  const ck = () => I[id].ck.map(([k, b, s, later]) => [id + "_" + k, b, s, later]);
  function draw3() {
    id = P().id; const now = draft(); if (blank(S.para) || S.para === S.auto) S.para = now; if (S.para === now) S.auto = now; S.now = I[id].n; S.id = id; save();
    $("para").value = S.para; $("stale").hidden = S.auto === now; $("ckNote").textContent = (I[id].tp ? `項目取自${lec(I[id].tp)}。` : "講義沒有教這個方法，這些項目是網站自己整理的。") + "看過分析結果之後再逐項確認，全部勾選才算完成。" + (ck().some(x => x[3]) ? "「結果段落」可以等寫完「結果寫作」再勾，不影響這一頁完成。" : "");
    $("checks").replaceChildren(...ck().map(([k, b, s]) => { const c = el("input", { type: "checkbox", checked: S.chk.includes(k) }); c.onchange = () => { S.chk = S.chk.filter(x => x !== k).concat(c.checked ? k : []); edit(); msg("e3"); }; return el("label", { className: "opt" }, c, el("b", {}, b), el("small", {}, s)); }));
    AICheck.mount($("aiBox"), { S, save, prompt, where: ["分析方法", "變數", "段落"] }); lst(); msg("e3");
  }
  function lst() { $("listBox").hidden = !S.list.length; $("list").replaceChildren(...S.list.map((x, i) => el("li", {}, el("div", {}, x.n, el("div", { className: "soft" }, x.para)), el("button", { type: "button", className: "plain", onclick: () => { S.list.splice(i, 1); save(); lst(); } }, "刪除")))); }
  $("para").oninput = () => { S.para = $("para").value; edit(); msg("e3"); };
  let armed = 0;
  $("re").onclick = () => { const now = draft(); if (S.para !== now && S.para !== S.auto && !armed) { armed = setTimeout(() => { armed = 0; $("re").textContent = "重新組成"; }, 6000); $("re").textContent = "確定取代？再按一次"; return msg("e3", "您修改過的文字會被取代。"); }
    clearTimeout(armed); armed = 0; $("re").textContent = "重新組成"; S.para = S.auto = now; edit(); draw3(); msg("e3", "已重新組成。", true); };
  $("cp").onclick = async () => { const ok = await AR.copy(S.para); msg("e3", ok ? "已複製初稿。" : "無法自動複製，請選取文字後複製。", ok); };
  const prompt = () => { const v = Info.build(id, fv(id)); return `你是商業管理領域的教授。以下是研究生的研究問題與分析計畫，請只指出問題，不要改寫，也不要替我分析資料。

研究問題：${rq0 || "（請自行補上）"}
要做的事：${G[S.g][0]}
資料的樣子：${asks().map(k => Q[k][0].replace(/？.*$/, "") + "：" + Q[k][1][A(k)]).join("；") || "無"}
選用的方法：${I[id].n}
變數：${I[id].F.filter(x => x[3] !== "check" && !blank(fv(id)[x[0]])).map(x => x[1].split("？")[0].split("，")[0] + "：" + t(fv(id)[x[0]]).replace(/\s*\n\s*/g, " / ")).join("；")}${Object.keys(v.lab).length ? "\n變數的意思：" + Object.entries(v.lab).map(([a, b]) => `${a} = ${b}`).join("；") : ""}

【資料分析方法】
${t(S.para)}
【初稿結束】

請檢查以下項目：
1. 分析方法：能不能回答研究問題，並符合依變數與資料的樣子？
2. 變數：每個變數的角色是否合理？有沒有漏掉應該考慮的變數？
3. 段落：方法、變數、判斷標準是否寫清楚？有沒有把關聯寫成因果？

${AICheck.rules(["分析方法", "變數", "段落"])}`; };
  $("b3").onclick = () => go(2);
  function finish() {
    if (left() || !P().id) { go(left() ? 1 : 2); return false; } if (miss2()) { go(2); stop2(); return false; }
    if (F(id).demo) { msg("e3", "目前填的是練習資料。要完成這一頁，請回上一步，按「改用自己的資料」。"); return false; }
    if (blank(S.para)) { msg("e3", "初稿是空白的，請按「重新組成」。"); return false; } const m = ck().find(([k, , , later]) => !later && !S.chk.includes(k)); if (m) { msg("e3", `還沒有勾選「${m[1]}」。`); return false; } return true;
  }
  $("done").onclick = () => { if (!finish()) return; S.done = true; save(); location.href = "../"; };
  $("next").onclick = () => { const demo = P().id && F(P().id).demo; if (!demo) { if (!finish()) return; S.list.push({ n: I[id].n, para: S.para }); }   // 練習資料可以直接做下一個，不列入已經完成的分析
    Object.assign(S, { g: null, a: {}, chk: [], para: "", auto: "", raw: "", ai: null, now: "", done: false }); go(0); };
  $("dl").onclick = async () => { try { await Record.download(); msg("e3", "已下載 Word 研究紀錄。", true); } catch (e) { msg("e3", "無法產生 Word 檔，請換一個瀏覽器再試。"); } };
  // 初次開啟不寫入進度，避免只看一眼就變成「進行中」
  const had = !!AR.load().plan, p0 = P(); id = p0.id || ""; const max = S.g == null ? 0 : left() ? 1 : !id || miss2() ? 2 : 3;
  if (had) go(Math.min(S.stage, max), true); else { const s0 = AR.save; AR.save = () => true; go(0, true); AR.save = s0; }
})();
