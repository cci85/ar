// 問卷設計（講義主題 8）：變數與定義 → 題項 → 其他題目與說明 → 對應表、變數測量初稿與自我檢查。可以單獨使用；AI 檢查為選用
// 例子：Liu & Zheng (2024)，CC BY 4.0，寫在 index.html
(() => {
  const $ = id => document.getElementById(id), t = s => String(s == null ? "" : s).trim(), blank = s => !t(s);
  const all = AR.load(), S = all.survey = Object.assign({ stage: 0, pt: 2, lo: "非常不同意", hi: "非常同意", score: 0, chk: [] }, all.survey);
  const save = () => AR.save(all), msg = (id, x, ok) => { $(id).textContent = x || ""; $(id).classList.toggle("ok", !!ok); };
  const el = (n, p, ...k) => { const e = Object.assign(document.createElement(n), p); e.append(...k); return e; };
  let uid = 0;
  const pills = (title, os, cur, set) => { const name = "p" + ++uid; return el("fieldset", { className: "pills" }, el("legend", { className: "fld" }, title), ...os.map((o, j) => el("label", {}, el("input", { type: "radio", name, checked: cur === j, onchange: () => set(j) }), el("span", {}, o)))); };
  const edit = () => { S.done = S.ready = false; save(); };
  const end = s => t(s).replace(/[。．.；;，,、]+$/, ""), lines = s => t(s).split(/\s*\n+\s*/).map(t).filter(Boolean);
  // 中文與英文、數字之間留一格；全形標點旁不留
  const cat = (a, b) => a + (/[A-Za-z0-9)]$/.test(a) !== /^[A-Za-z0-9]/.test(b) && /[A-Za-z0-9)\u4e00-\u9fff]$/.test(a) && /^[A-Za-z0-9\u4e00-\u9fff]/.test(b) ? " " : "") + b;
  const join = (...a) => a.reduce(cat, "");
  const C = all.conc || {}, rq0 = t(C.done && C.rq) || t(((all.topic || {}).result || {}).rq) || t((all.method || {}).rqN) || t((all.intro || {}).rq);

  /* 變數 V：n 名稱、k 0 用題目測量／1 由研究者操弄／2 直接詢問事實、def 定義、ref 出處、P 定義的重點、I 題項 {t, p 重點的序號, r 反向題}、src 量表出處、tr 翻譯、mod 修改、how 操弄或問法、sc 尺度 */
  const KIND = ["用題目測量", "由研究者操弄", "直接詢問事實"], SCALE = ["名義", "順序", "等距", "比率"], PT = [4, 5, 7, 6], ZH = { 4: "四", 5: "五", 6: "六", 7: "七" }, OSET = [1, 2, 0, 3], TODO = "【待補出處】";
  const fr = C.done && C.frame || (all.topic || {}).frame, ROLE = { X: "自變數", Me: "中介變數", Mo: "調節變數", Y: "依變數" };
  const newV = (n, role) => ({ n: n || "", role: role || "", k: null, def: "", ref: "", P: [""], I: [], src: "", tr: null, mod: "", how: "", sc: null });
  if (!S.V) { S.V = fr && Frame.NEED[fr.type] ? Frame.NEED[fr.type].filter(k => ROLE[k] && !blank(fr[k])).map(k => newV(t(fr[k]).replace(/\s*[（(][^（）()]*[A-Za-z][^（）()]*[)）]$/, ""), ROLE[k])) : []; if (!S.V.length) S.V = [newV()]; }
  const Q = () => S.V.filter(v => v.k === 0), pts = v => v.P.map((x, i) => [t(x), i]).filter(x => x[0]), items = v => v.I.filter(x => !blank(x.t)).sort((a, b) => (a.p == null ? 99 : a.p) - (b.p == null ? 99 : b.p)), names = () => S.V.map(v => t(v.n)).filter(x => x.length > 1);
  const pt = () => PT[S.pt];

  /* 題目的提醒：只提醒，由學生判斷 */
  function warn(x, rev) {
    const a = [], s = t(x), m = s.match(/以及|並且|和|又/), z = s.match(/經常|常常|偶爾|有時|很少/), neg = (s.replace(/不同|不錯|不只|不僅/g, "").match(/不|沒有|無法|未曾/g) || []).length, n = names().find(k => s.includes(k)), l = s.match(/難道|是不是也|應該|大家都/);
    if (m) a.push(`有「${m[0]}」，請確認是不是一題問了兩件事。`); if (neg > 1) a.push("有兩個否定詞，受測者容易看錯。"); else if (neg && rev) a.push("反向題盡量用意思相反的詞，不要只加上「不」。");
    if (z) a.push(`「${z[0]}」每個人的想法不同，請改成具體的次數或時間。`); if (n) a.push(`直接寫出變數名稱「${n}」，受測者可能看不懂，或猜到研究目的。`); if (l) a.push(`「${l[0]}」可能暗示答案。`);
    return a.join("");
  }
  const holes = () => Q().flatMap(v => pts(v).filter(([, i]) => !items(v).some(x => x.p === i)).map(([x]) => `${t(v.n)}的「${x}」`)), loose = () => Q().flatMap(v => items(v).filter(x => x.p == null || !pts(v).some(([, i]) => i === x.p)).map(x => `「${t(x.t)}」`));

  /* 初稿、對應表與問卷 */
  const paren = s => { const a = t(s).split(/[；;\n]|(?<=[)）])\s*[、,，]/).map(t).filter(Boolean).map(x => { const k = x.match(/^(.+?)\s*[,，]?\s*[（(]\s*(\d{4}[a-z]?)\s*[)）]$/); return k ? k[1] + (/[\u4e00-\u9fff]/.test(k[1]) ? "，" : ", ") + k[2] : x; }); return a.length ? `（${a.join("；")}）` : TODO; };
  function draft() {
    return S.V.map(v => {
      const n = t(v.n); if (v.k === 1) return join(n, "由研究者操弄") + (blank(v.how) ? "。" : `：${end(v.how)}。`); if (v.k === 2) return join(n, "直接詢問受測者") + `「${t(v.how)}」，屬於${SCALE[v.sc]}尺度。`;
      const I = items(v), k = I.length, r = I.map((x, i) => x.r ? i + 1 : 0).filter(Boolean);
      return join(n, "是指", end(v.def).replace(new RegExp("^" + n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(是指|指|是)"), "")) + paren(v.ref) + "。" + join("本研究採用", blank(v.src) ? TODO : end(v.src), "的", String(k), `個題項，以李克特${ZH[pt()]}點量表測量（1 = ${end(S.lo)}，${pt()} = ${end(S.hi)}）。`)
        + ["", "題項由英文翻譯為中文，並經過回譯確認意思相同。", "題項由英文翻譯為中文。"][v.tr || 0] + (blank(v.mod) ? "" : join("為了符合本研究的情境，", end(v.mod), "。")) + (r.length ? `其中第 ${r.join("、")} 題為反向題，計分前先反轉。` : "")
        + (k === 1 ? join("以這一題的分數作為", n, "的分數。") : join(`以 ${k} 題的${S.score ? "總和" : "平均數"}作為`, n, "的分數。"));
    }).join("\n\n");
  }
  const HEAD = ["變數", "定義的重點", "題項", "反向題", "量表出處"];
  function rows() {
    return Q().flatMap(v => { const I = items(v), src = blank(v.src) ? TODO : t(v.src), a = pts(v).flatMap(([x, i]) => { const y = I.filter(k => k.p === i); return y.length ? y.map(k => [t(v.n), x, t(k.t), k.r ? "是" : "", src]) : [[t(v.n), x, "（沒有題項）", "", src]]; });
      return a.concat(I.filter(k => k.p == null || !pts(v).some(([, i]) => i === k.p)).map(k => [t(v.n), "（沒有對應的重點）", t(k.t), k.r ? "是" : "", src])); });
  }
  function quiz() {
    const o = [t(S.title)], N = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二", "十三", "十四", "十五"]; let p = 0, q = 0; const part = x => o.push("", `第${N[p++] || p}部分${x ? "　" + x : ""}`), ask = x => o.push(`${++q}. ${x}`);
    if (lines(S.filter).length) { part("過濾題（請設定：不符合條件時，結束填答）"); lines(S.filter).forEach(ask); }
    Q().forEach(v => { part(`請選擇您同意的程度（1 = ${end(S.lo)}，${pt()} = ${end(S.hi)}）`); items(v).forEach(x => ask(t(x.t))); });
    const f = S.V.filter(v => v.k === 2).map(v => t(v.how)).concat(lines(S.basic)); if (f.length) { part("基本資料"); f.forEach(ask); }
    return o.join("\n");
  }
  const rev = () => Q().some(v => items(v).some(x => x.r));
  const checks = () => [["def", "定義", "每個構念都有概念性定義和操作型定義。"], ["map", "對應", "每個題項都能對應到概念性定義的重點。"], ["src", "出處", "量表有註明來源，也說明修改了哪些地方。"], ["scale", "尺度", "知道每個變數屬於哪一種尺度，可以使用後續需要的分析。"], ["opt", "選項", "選項互斥、周延，兩端的文字對稱。"], ["item", "題目", "一題只問一件事，沒有雙重否定、暗示或專業術語。"],
    rev() && ["rev", "反向題", "已經標記，計分前會先反轉。"], ["title", "標題", "問卷標題和說明沒有透露假說。"], ["pilot", "預試", "已經檢查題意和 Cronbach's α，並完成修改。"]].filter(Boolean);

  /* 畫面 */
  function go(n, quiet) {
    S.stage = n; save();
    document.querySelectorAll("[data-stage]").forEach(e => { e.hidden = +e.dataset.stage !== n; });
    [...$("stages").children].forEach((li, k) => { li.className = k < n ? "done" : k === n ? "now" : ""; });
    [draw0, draw1, draw2, draw3][n]();
    if (!quiet) { scrollTo(0, $("stages").offsetTop - 10); document.querySelector(`[data-stage="${n}"] [tabindex="-1"]`).focus({ preventScroll: true }); }
  }
  // 一個文字欄位；o 是資料所在的物件，k 是欄位
  function field(o, k, label, ph, { area, id, more, e } = {}) {
    id = id || "f" + ++uid; const i = el(area ? "textarea" : "input", { id, value: o[k] || "", placeholder: ph || "" }); if (area) i.className = "short"; else { i.type = "text"; i.autocomplete = "off"; }
    i.oninput = () => { o[k] = i.value; edit(); msg(e || "e" + S.stage); if (more) more(); }; return [el("label", { className: "fld", htmlFor: id }, label), i];
  }
  const small = (x, f) => el("button", { type: "button", className: "plain", onclick: f }, x);
  // 刪除有內容的東西，要按兩次
  function del(x, has, f) { let a = 0; const b = small(x, () => { if (has() && !a) { a = setTimeout(() => { a = 0; b.textContent = x; }, 5000); b.textContent = "確定刪除？再按一次"; return; } clearTimeout(a); f(); edit(); }); return b; }

  function draw0() {
    $("rqBox").hidden = !rq0; $("rqNow").textContent = rq0; msg("e0");
    $("vars").replaceChildren(...S.V.map((v, i) => {
      const id = "v" + i, K = [el("h3", {}, `變數 ${i + 1}${v.role ? `（${v.role}）` : ""}`), ...field(v, "n", "變數名稱", "例如：知覺真實性", { id: id + "n" }), pills("怎麼取得資料？", KIND, v.k, j => { v.k = j; edit(); draw0(); })];
      if (v.k === 0) {
        K.push(...field(v, "def", "概念性定義：誰的感受？對什麼的感受？", "例如：消費者認為網紅的言行與推薦內容真誠、自然，並且符合他真實自我的程度", { area: true, id: id + "def" }), ...field(v, "ref", "定義的出處", "作者（年份）", { id: id + "ref" }), el("p", { className: "fld" }, "定義有哪些重點？一格寫一個，之後每個重點都要有題項"));
        v.P.forEach((p, j) => { const x = el("input", { type: "text", id: `${id}p${j}`, value: p, autocomplete: "off", ariaLabel: `${t(v.n) || "變數 " + (i + 1)}的重點 ${j + 1}`, placeholder: ["例如：真誠", "例如：自然", "例如：真實自我"][j] || "" }); x.style.cssText = "flex:1 1 200px;width:auto"; x.oninput = () => { v.P[j] = x.value; edit(); msg("e0"); };
          const r = el("div", { className: "row" }, x); r.style.marginBottom = "8px"; if (v.P.length > 1) r.append(del("刪除", () => !blank(v.P[j]), () => { v.P.splice(j, 1); v.I.forEach(k => { if (k.p === j) k.p = null; else if (k.p > j) k.p--; }); draw0(); })); K.push(r); });
        K.push(small("＋ 增加重點", () => { v.P.push(""); edit(); draw0(); $(`${id}p${v.P.length - 1}`).focus(); }));
      }
      if (v.k === 1) K.push(...field(v, "how", "怎麼操弄？（選填）", "例如：讓受測者看有自我揭露或沒有自我揭露的貼文"), el("p", { className: "soft gap" }, "由研究者安排，不需要用量表測量。"));
      if (v.k === 2) K.push(...field(v, "how", "問卷上怎麼問？", "例如：過去一個月，您購買網紅推薦產品的金額是多少元？", { id: id + "how" }), pills("屬於哪一種測量尺度？", SCALE, v.sc, j => { v.sc = j; edit(); msg("e0"); }), el("p", { className: "soft gap" }, "名義：只是分類。順序：有先後，差距不一定相等。等距：差距相等，0 不代表沒有。比率：0 代表完全沒有。能問實際數字時，不要太早分組。"));
      if (S.V.length > 1) K.push(el("div", { className: "row gap" }, del("刪除這個變數", () => !blank(v.n) || !blank(v.def), () => { S.V.splice(i, 1); draw0(); })));
      return el("div", { className: "pair" }, ...K);
    }));
  }
  $("addV").onclick = () => { S.V.push(newV()); edit(); draw0(); $(`v${S.V.length - 1}n`).focus(); };
  const stop = (id, x) => { if (!x) return false; msg(id, x[0]); if (x[1] && $(x[1])) $(x[1]).focus(); return true; };
  function miss0() {
    for (const [i, v] of S.V.entries()) {
      const id = "v" + i; if (blank(v.n)) return [`請填寫變數 ${i + 1} 的名稱。`, id + "n"]; if (v.k == null) return [`請選擇「${t(v.n)}」怎麼取得資料。`];
      if (v.k === 0 && blank(v.def)) return [`請填寫「${t(v.n)}」的概念性定義。`, id + "def"]; if (v.k === 0 && !pts(v).length) return [`請寫出「${t(v.n)}」定義的重點。`, id + "p0"];
      if (v.k === 2 && blank(v.how)) return [`請填寫「${t(v.n)}」在問卷上怎麼問。`, id + "how"]; if (v.k === 2 && v.sc == null) return [`請選擇「${t(v.n)}」的測量尺度。`];
    }
    const a = S.V.map(v => t(v.n)), d = a.find((x, i) => a.indexOf(x) !== i); if (d) return [`有兩個變數都叫「${d}」，請修改名稱。`]; return Q().length ? null : ["至少要有一個「用題目測量」的變數，才需要這一頁。"];
  }
  $("x0").onclick = () => { if (!stop("e0", miss0())) go(1); };

  function draw1() {
    msg("e1"); $("pts").replaceChildren(pills("量表用幾點？", ["五點", "七點", "四點", "六點"], OSET.indexOf(S.pt), j => { S.pt = OSET[j]; edit(); draw1(); }));
    if (S.pt === 0 || S.pt === 3) $("pts").append(el("p", { className: "soft gap" }, "四點和六點沒有中立點，沒有意見的人會被迫選一邊。"));
    ["lo", "hi"].forEach(k => { $(k).value = S[k]; $(k).oninput = () => { S[k] = $(k).value; edit(); msg("e1"); }; });
    $("score").replaceChildren(pills("一個變數有多題時，怎麼合成一個分數？", ["計算平均數", "計算總和"], S.score, j => { S.score = j; edit(); }));
    $("scales").replaceChildren(...S.V.map((v, i) => {
      if (v.k !== 0) return ""; const id = "s" + i, K = [el("h3", {}, t(v.n)), el("p", { className: "soft" }, end(v.def) + "。"), ...field(v, "src", "量表出處", "作者（年份）", { id: id + "src" }), pills("題項的語言", ["原本就是中文", "英文翻譯，做過回譯", "英文翻譯，還沒回譯"], v.tr, j => { v.tr = j; edit(); draw1(); })];
      if (v.tr === 2) K.push(el("p", { className: "soft gap" }, "回譯：請另一位懂雙語的人把中文翻回英文，比較意思有沒有改變。"));
      K.push(...field(v, "mod", "修改了哪些地方？（選填）", "例如：將原題的「品牌」改為「網紅」"));
      const item = x => {
        const w = el("p", { className: "note" }), show = () => { const m = warn(x.t, x.r); w.hidden = !m; w.textContent = m; }, a = el("input", { type: "text", value: x.t, autocomplete: "off", ariaLabel: `${t(v.n)}的題項`, placeholder: "例如：我認為這位網紅分享心得的態度很真誠。" }); a.dataset.item = id; a.style.cssText = "flex:1 1 320px;width:auto";
        a.oninput = () => { x.t = a.value; edit(); msg("e1"); show(); }; const c = el("input", { type: "checkbox", checked: !!x.r, onchange: () => { x.r = c.checked; edit(); show(); } }), l = el("label", { className: "chk" }, c, " 反向題"); l.style.margin = "0"; show(); w.style.marginTop = "8px";
        const d = el("div", {}, el("div", { className: "row" }, a, l, del("刪除", () => !blank(x.t), () => { v.I.splice(v.I.indexOf(x), 1); draw1(); })), w); d.style.marginBottom = "10px"; return d;
      };
      const group = (title, p) => { const I = v.I.filter(x => p == null ? x.p == null || !pts(v).some(([, k]) => k === x.p) : x.p === p); if (p == null && !I.length) return []; return [el("p", { className: "fld" }, title), ...I.map(item), ...(p == null ? [] : [small("＋ 加一題", () => { const x = { t: "", p, r: false }; v.I.push(x); edit(); draw1(); const e = [...document.querySelectorAll(`[data-item="${id}"]`)].filter(e => !e.value); if (e.length) (e.find(z => z.closest("[data-p]").dataset.p === String(p)) || e[0]).focus(); })])]; };
      pts(v).forEach(([x, p]) => { const g = el("div", {}, ...group(`重點「${x}」的題項`, p)); g.dataset.p = p; K.push(g); }); const g = el("div", {}, ...group("沒有對應重點的題項：請刪除，或回上一步補上重點", null)); g.dataset.p = "x"; K.push(g);
      return el("div", { className: "pair" }, ...K);
    }).filter(Boolean));
  }
  function miss1() {
    if (blank(S.lo)) return ["請填寫最低分的文字。", "lo"]; if (blank(S.hi)) return ["請填寫最高分的文字。", "hi"];
    for (const [i, v] of S.V.entries()) if (v.k === 0) { if (!items(v).length) return [`「${t(v.n)}」還沒有題項。`]; if (v.tr == null) return [`請選擇「${t(v.n)}」題項的語言。`]; } return null;
  }
  $("b1").onclick = () => go(0); $("x1").onclick = () => { if (!stop("e1", miss1())) go(2); };

  function draw2() {
    const w = () => { const s = t(S.title), n = names().find(k => s.includes(k)), m = s.match(/影響|效果|關係/), x = n || (m && m[0]); $("wT").hidden = !x; if (x) $("wT").textContent = `標題有「${x}」，受測者可能猜到研究目的。請改成比較中性的標題，例如「社群貼文閱讀經驗調查」。`; };
    ["title", "filter", "basic"].forEach(k => { $(k).value = S[k] || ""; $(k).oninput = () => { S[k] = $(k).value; edit(); msg("e2"); w(); }; }); w(); msg("e2");
  }
  const miss2 = () => blank(S.title) ? ["請填寫問卷標題。", "title"] : null;
  $("b2").onclick = () => go(1); $("x2").onclick = () => { if (!stop("e2", miss2())) go(3); };

  function draw3() {
    const now = draft(); if (blank(S.para) || S.para === S.auto) S.para = now; if (S.para === now) S.auto = now; S.map = rows(); S.quiz = quiz(); save();
    const h = holes(), l = loose(), a = []; if (h.length) a.push(`沒有題項：${h.join("、")}。`); if (l.length) a.push(`沒有對應的重點：${l.join("、")}。`); $("gapNote").hidden = !a.length; $("gapNote").textContent = a.join("") + (a.length ? "請補上題項、修改定義，或刪除題項。" : "");
    $("map").innerHTML = AR.tableHtml(HEAD, S.map); $("para").value = S.para; $("stale").hidden = S.auto === now; $("quiz").textContent = S.quiz;
    $("checks").replaceChildren(...checks().map(([k, b, s]) => { const c = el("input", { type: "checkbox", checked: S.chk.includes(k) }); c.onchange = () => { S.chk = S.chk.filter(x => x !== k).concat(c.checked ? k : []); edit(); msg("e3"); }; return el("label", { className: "opt" }, c, el("b", {}, b), el("small", {}, s)); }));
    AICheck.mount($("aiBox"), { S, save, prompt, where: ["定義", "題項", "標題", "變數測量"] }); msg("e3");
  }
  $("para").oninput = () => { S.para = $("para").value; edit(); msg("e3"); };
  let armed = 0;
  $("re").onclick = () => { const now = draft(); if (S.para !== now && S.para !== S.auto && !armed) { armed = setTimeout(() => { armed = 0; $("re").textContent = "重新組成"; }, 6000); $("re").textContent = "確定取代？再按一次"; return msg("e3", "您修改過的文字會被取代。"); }
    clearTimeout(armed); armed = 0; $("re").textContent = "重新組成"; S.para = S.auto = now; edit(); draw3(); msg("e3", "已重新組成。", true); };
  [["cpP", "para", "變數測量"], ["cpQ", "quiz", "問卷題目"]].forEach(([b, k, n]) => { $(b).onclick = async () => { const ok = await AR.copy(S[k]); msg("e3", ok ? `已複製「${n}」。` : "無法自動複製，請選取文字後複製。", ok); }; });
  const prompt = () => `你是商業管理領域的教授。以下是研究生自己寫的變數定義與問卷題項，請只指出問題，不要改寫，也不要提供修改後的句子。

【問卷標題】
${t(S.title)}

【定義與題項】
${Q().map(v => `變數：${t(v.n)}\n定義：${end(v.def)}\n${rows().filter(r => r[0] === t(v.n)).map(r => `- 重點「${r[1].replace(/^（|）$/g, "")}」：${r[2]}${r[3] ? "（反向題）" : ""}`).join("\n")}`).join("\n\n")}

【變數測量】
${t(S.para)}
【初稿結束】

請檢查以下項目：
1. 定義：是否說清楚誰的感受、對什麼的感受，並和相近的構念分開？
2. 對應：每個題項是否真的在問它對應的重點？有沒有題項測到別的構念？
3. 題目：有沒有一題問兩件事、雙重否定、暗示答案、模糊字眼或專業術語？
4. 標題：有沒有透露研究假說？
5. 變數測量：定義、題數、點數與計分方式是否寫清楚，並和題項一致？
「【待補出處】」是學生還沒填的地方，不必指出。

${AICheck.rules(["定義", "題項", "標題", "變數測量"])}`;

  $("b3").onclick = () => go(2);
  const MISS = [miss0, miss1, miss2];
  $("done").onclick = () => {
    const bad = MISS.findIndex(f => f()); if (bad >= 0) { const x = MISS[bad](); go(bad); return stop("e" + bad, x); }
    if (blank(S.para)) return msg("e3", "初稿是空白的，請按「重新組成」。"); if (S.para.includes(TODO)) return msg("e3", `初稿裡還有「${TODO}」。請回到前面填寫定義或量表的出處，或直接在初稿補上。`);
    const m = checks().find(([k]) => k !== "pilot" && !S.chk.includes(k)); if (m) return msg("e3", `還沒有勾選「${m[1]}」。`);
    S.ready = true; S.done = S.chk.includes("pilot"); save(); location.href = "../";
  };
  $("dl").onclick = async () => { try { await Record.download(); msg("e3", "已下載 Word 研究紀錄。", true); } catch (e) { msg("e3", "無法產生 Word 檔，請換一個瀏覽器再試。"); } };
  // 初次開啟不寫入進度，避免只看一眼就變成「進行中」
  const had = !!AR.load().survey, b = MISS.findIndex(f => f()), n = Math.min(S.stage, b < 0 ? 3 : b);
  if (had) go(n, true); else { const s0 = AR.save; AR.save = () => true; go(0, true); AR.save = s0; }
})();
