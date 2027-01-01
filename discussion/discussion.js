// 討論寫作（講義主題 22）：發現與解釋 → 理論意涵 → 管理意涵 → 限制與範圍 → 初稿與檢查。可以單獨使用；AI 檢查為選用
// 各種提醒是工具自己的設計，依講義的寫法寫成，只提醒、不阻擋完成
(() => {
  const $ = id => document.getElementById(id), t = s => String(s == null ? "" : s).trim(), blank = s => !t(s);
  const all = AR.load(), S = all.disc = Object.assign({ stage: 0, H: [], C: [{}], M: [{}], L: [{}], gone: [], chk: [], from: {}, uid: 0 }, all.disc);
  const save = () => AR.save(all), msg = (id, x, ok) => { $(id).textContent = x || ""; $(id).classList.toggle("ok", !!ok); };
  const el = (n, p, ...k) => { const e = Object.assign(document.createElement(n), p); e.append(...k); return e; };
  const edit = () => { S.done = false; save(); };
  const end = s => t(s).replace(/[。．.；;，,、]+$/, ""), flat = s => end(t(s).split(/\s*\n+\s*/).map(end).filter(Boolean).join("。"));
  const cat = (a, b) => a + (/[A-Za-z0-9]$/.test(a) !== /^[A-Za-z0-9]/.test(b) && /[A-Za-z0-9\u4e00-\u9fff]$/.test(a) && /^[A-Za-z0-9\u4e00-\u9fff]/.test(b) ? " " : "") + b, join = (...a) => a.reduce(cat, "");
  const lead = (s, re, w) => re.test(s) ? s : join(w, s), cut = (s, re) => flat(s).replace(re, "");

  /* 自動帶入：學生沒有改過的欄位，跟著前面的步驟更新 */
  const I = all.intro || {}, C0 = all.conc || {}, T0 = (all.topic || {}).result || {}, P = all.sampling || {}, R = all.result || {};
  const who = blank(P.who) ? "" : [end(P.where), end(P.who)].filter(Boolean).join("、");
  const tests = h => R.skip ? [] : (R.T || []).filter(x => x.h === h), finds = L => L.map(x => end(x.find)).filter(Boolean).join("；");
  const toWho = blank(P.who) ? "" : join(end(P.where), end(P.who)), pre = { aim: t(I.rq) || t(C0.done && C0.rq) || t(T0.rq), to: toWho, more: finds(tests(-2)) };
  Object.entries(pre).forEach(([k, v]) => { if (S[k] == null || (S[k] === S.from[k] && v)) { S[k] = v; S.from[k] = v; } });
  const CON = ["支持", "部分支持", "未獲支持", "沒有假說"], SIG = ["達到 .05", "部分達到", "未達 .05", "沒有做檢定"], BAS = ["理論", "過去的文獻", "邏輯推理"];
  const ITEM = ["h", "find", "con", "sig"];
  function source() {   // 結果寫作的假說、發現、結論與是否顯著
    if (R.skip) return t(R.free).split("\n").map(end).filter(Boolean).map(f => ({ h: "", find: f, con: 3, sig: 3 }));
    const hs = t(R.hs).split("\n").map(x => end(x).replace(/^H\s*\d+[a-z]?\s*[：:.．、]?\s*/i, "")).filter(Boolean);
    const sig = L => { const a = L.map(x => Stat.check(x)).filter(r => !r.err).map(r => r.sig); return !a.length ? null : a.every(Boolean) ? 0 : a.some(Boolean) ? 1 : 2; };
    if (!hs.length) return tests(-3).filter(x => !blank(x.find)).map(x => ({ h: "", find: end(x.find), con: 3, sig: sig([x]) }));
    return hs.map((h, i) => { const L = tests(i); return { h, find: L.length ? finds(L) : end((R.hf || [])[i]), con: (R.con || [])[i] == null ? null : R.con[i], sig: sig(L) }; });
  }
  const key = x => x.h || x.find, newItem = o => Object.assign({ id: ++S.uid, h: "", find: "", con: null, sig: null }, o);
  (() => {
    const src = source().filter(x => key(x) && !S.gone.includes(key(x))); if (!src.length) return;
    const mine = S.H.filter(x => x.from), left = new Set(mine), hit = src.map(s => { const m = mine.find(x => left.has(x) && key(x.from) === key(s)); if (m) left.delete(m); return m; });
    if (mine.length === src.length) hit.forEach((m, i) => { if (!m && left.has(mine[i])) { hit[i] = mine[i]; left.delete(mine[i]); } });   // 個數相同，當作只改了文字
    const L = src.map((s, i) => { const m = hit[i] || newItem({}), f = m.from || {}; ITEM.forEach(k => { if (!m.from || m[k] === f[k] && s[k] != null && s[k] !== "") m[k] = s[k]; }); m.from = s; return m; });
    // 結果寫作已經刪除的假說：寫過原因的保留，由學生決定
    S.H = L.concat([...left].filter(x => !blank(x.why)).map(x => { delete x.from; return x; }), S.H.filter(x => !x.from && !L.includes(x) && !left.has(x) && !(blank(x.h) && blank(x.find) && blank(x.why))));
  })();
  if (!S.H.length) S.H.push(newItem({}));

  const hid = x => { const n = S.H.filter(y => y.con !== 3).indexOf(x); return n < 0 ? "" : `H${n + 1}`; }, nameOf = x => hid(x) || `發現 ${S.H.filter(y => y.con === 3).indexOf(x) + 1}`;
  const MORE = "more", resOf = m => m.res === MORE ? (S.noMore || blank(S.more) ? null : MORE) : S.H.find(x => x.id === m.res) || null;
  const mediate = () => S.H.some(x => /中介|間接效果|透過/.test(t(x.h) + t(x.find) + t(x.why)));

  /* 提醒 */
  // 未達顯著，卻寫成沒有影響。「沒有顯著影響」不算
  const NONE = /(沒有|沒|並無|無|不會|不|未)(?:產生|造成|存在|直接|明顯)?(影響|效果|效應|差異|差別|不同|關係|關聯|相關|關(?![於係聯])|作用|交互作用|調節|中介)/;
  const WARN = {
    H: x => { const a = x.sig === 2 && (t(x.find).match(NONE) || t(x.why).match(NONE)), b = /中介|間接效果|透過/.test(t(x.h) + t(x.find));
      return [a && `「${a[0]}」：未達顯著，不等於沒有效果。請寫成「未達顯著」。`, b && "中介變數沒有經過操弄時，不能寫成確定的因果。請寫「結果和……是其中一個原因一致」。"]; },
    C: x => [/(沒有人|無人|沒有|很少|較少|尚未|缺乏|少有|首次|第一個)[^，。]{0,6}(研究|探討|檢驗)/.test(t(x.chg)) && "「沒有人研究過」不等於貢獻。請寫出知道這件事之後，理解有什麼改變。"],
    M: x => { const r = resOf(x), s = r && r !== MORE ? r.sig : null, try1 = /測試|試驗|試行|小規模/.test(t(x.what)); return [s === 2 && !try1 && "這項結果未達顯著，還不能確定有沒有效果。請改成「先用小規模測試，再決定」。", s === 1 && !try1 && "這項結果只有一部分達到顯著，請確認建議根據的是達到顯著的部分。", r === MORE && "這是看到資料之後的發現，請說明還需要檢驗。"]; },
    L: x => [/樣本(數|量)?[^，。]{0,4}(不足|不夠|小|少|有限)/.test(t(x.is)) && "請確認和研究方法的樣本數說明一致。已經達到規劃的人數，就不要寫樣本數不足，改寫真正會影響結論的限制。"]
  };

  /* 畫面 */
  function go(n, quiet) {
    S.stage = n; save();
    document.querySelectorAll("[data-stage]").forEach(e => { e.hidden = +e.dataset.stage !== n; });
    [...$("stages").children].forEach((li, k) => { li.className = k < n ? "done" : k === n ? "now" : ""; });
    [draw0, () => draw("C"), () => draw("M"), draw3, draw4][n]();
    if (!quiet) { scrollTo(0, 0); document.querySelector(`[data-stage="${n}"] [tabindex="-1"]`).focus({ preventScroll: true }); }
  }
  const stop = (id, x) => { if (!x) return false; msg(id, x[0]); if (x[1] && $(x[1])) $(x[1]).focus(); return true; };
  const pills = (title, name, os, cur, set) => el("fieldset", { className: "pills" }, el("legend", { className: "fld" }, title), ...os.map((o, j) => el("label", {}, el("input", { type: "radio", name, checked: cur === j, onchange: () => set(j) }), el("span", {}, o))));
  const bind = (ids, e) => ids.forEach(k => { $(k).value = S[k] == null ? "" : S[k]; $(k).oninput = () => { S[k] = $(k).value; edit(); msg(e); }; });

  // 可以重複增加的項目：欄位代號、名稱、例子
  const F = {
    C: [["known", "過去知道什麼？寫出文獻", "例如：過去的統合分析發現，自我揭露與購買意願有正向關係（Pan et al., 2025）"], ["gap", "還不清楚什麼？", "例如：這個效果會不會因產品類型而不同，仍然需要檢驗"], ["find", "本研究發現什麼？", "例如：自我揭露的效果在美妝產品比在 3C 產品大"], ["chg", "理解有什麼改變？", "例如：解釋自我揭露的效果時，也要考慮消費者購買的是哪一種產品"]],
    M: [["who", "誰來做？", "例如：美妝品牌的行銷人員"], ["when", "在什麼情況下做？", "例如：挑選網紅時"], ["what", "做什麼？", "例如：優先考慮願意分享使用經歷的網紅"]],
    L: [["is", "限制是什麼？", "例如：每一種情境只使用一則貼文"], ["eff", "怎麼影響結論？", "例如：結果可能來自這則貼文的特色"], ["fut", "未來可以怎麼做？", "例如：在每種情境使用多則貼文，檢驗結果是否相同"]]
  }, TITLE = { H: "", C: "貢獻", M: "建議", L: "限制" }, ERR = { H: "e0", C: "e1", M: "e2", L: "e3" };
  function area(k, i, o, f, name, ph, upd) { const id = `${k}_${i}_${f}`, a = el("textarea", { className: "short", id, value: o[f] || "", placeholder: ph }); a.oninput = () => { o[f] = a.value; edit(); msg(ERR[k]); upd(); }; return [el("label", { className: "fld", htmlFor: id }, name), a]; }
  function draw(k) {
    const A = S[k]; if (!A.length) A.push({});
    $(k).replaceChildren(...A.map((x, i) => {
      const w = el("div", { ariaLive: "polite" }), upd = () => w.replaceChildren(...WARN[k](x).filter(Boolean).map(m => el("p", { className: "note gap" }, m))), body = k === "H" ? itemH(x, i, upd) : F[k].flatMap(([f, n, ph]) => area(k, i, x, f, n, ph, upd));
      if (k === "M") body.push(...pickRes(x, i, upd)); upd();
      const del = el("button", { type: "button", className: "plain", onclick: () => { if (k === "H" && x.from) S.gone.push(key(x.from)); A.splice(i, 1); edit(); msg(ERR[k]); draw(k); } }, "刪除這一項");
      return el("div", { className: "pair" }, el("h3", {}, k === "H" ? nameOf(x) : `${TITLE[k]} ${i + 1}`), ...body, w, ...(A.length > 1 ? [el("div", { className: "row gap" }, del)] : []));
    }));
    msg(ERR[k]);
  }
  function itemH(x, i, upd) {
    const set = f => j => { x[f] = j; edit(); const y = scrollY; draw("H"); scrollTo(0, y); const c = document.querySelector(`input[name="${f}${i}"]:checked`); if (c) c.focus({ preventScroll: true }); };
    return [pills("結論", "con" + i, CON, x.con, set("con")), ...area("H", i, x, "h", x.con === 3 ? "研究問題是什麼？" : "假說是什麼？", x.con === 3 ? "例如：消費者怎麼判斷網紅是否真實" : "例如：網紅的真實性正向影響購買意願", upd),
      ...area("H", i, x, "find", "發現了什麼？不寫統計數字", x.sig === 2 ? "例如：在 3C 產品中，兩組的差異未達顯著" : "例如：網紅的真實性愈高，購買意願愈高", upd),
      pills("有沒有達到顯著水準？", "sig" + i, SIG, x.sig, set("sig")), ...area("H", i, x, "why", "可能的原因是什麼？", x.sig === 2 ? "例如：貼文不夠生動，受測者沒有注意到自我揭露" : "例如：真實的經歷讓消費者覺得網紅比較可信", upd),
      pills("這個原因的依據是？", "bas" + i, BAS, x.bas, set("bas")),
      ...(x.bas === 0 ? area("H", i, x, "ref", "哪一個理論？", "例如：擬社會互動理論", upd) : x.bas === 1 ? area("H", i, x, "ref", "哪一篇文獻？", "例如：Pan et al. (2025)", upd) : x.bas === 2 ? [el("p", { className: "soft" }, "初稿會加上「本研究沒有直接檢驗這個解釋」。")] : [])];
  }
  function pickRes(x, i, upd) {
    const id = `M_${i}_res`, c = resOf(x), s = el("select", { id }, el("option", { value: "" }, "請選擇"), ...S.H.map(h => el("option", { value: h.id, selected: c === h }, `${nameOf(h)}　${end(h.find)}${h.sig === 2 ? "（未達顯著）" : ""}`)), ...(S.noMore || blank(S.more) ? [] : [el("option", { value: MORE, selected: c === MORE }, `補充分析　${flat(S.more)}`)]));
    s.onchange = () => { x.res = s.value === "" ? null : s.value === MORE ? MORE : +s.value; edit(); msg("e2"); upd(); }; return [el("label", { className: "fld", htmlFor: id }, "根據哪一個結果？"), s];
  }
  const add = (k, o) => { const m = MISS_ONE[k](); if (stop(ERR[k], m)) return; S[k].push(k === "H" ? newItem(o) : {}); edit(); draw(k); $(k).lastElementChild.scrollIntoView({ block: "start" }); };
  ["H", "C", "M", "L"].forEach(k => { $("add" + k).onclick = () => add(k, { con: S.H.every(x => x.con === 3) ? 3 : null }); });

  function draw0() {
    $("auto").hidden = !(S.H.some(x => x.from) || !blank(S.from.aim)); bind(["aim", "more"], "e0"); draw("H");
    const f = () => { $("moreBox").hidden = !!S.noMore; }; $("noMore").checked = !!S.noMore; f(); $("noMore").onchange = () => { S.noMore = $("noMore").checked; edit(); msg("e0"); f(); };
  }
  function draw3() { draw("L"); bind(["to", "toWhy", "not", "next"], "e3"); $("who").hidden = !who; $("who").textContent = `「抽樣說明」的研究對象：${who}。可以推論的對象不一定相同，請自己判斷。`; }

  /* 沒有填完的地方 */
  const lack = (k, name) => () => { for (const [i, x] of S[k].entries()) { const b = F[k].find(([f]) => blank(x[f])); if (b) return [`${name} ${i + 1}：請填寫「${b[1].replace(/？.*$/, "")}」。`, `${k}_${i}_${b[0]}`]; if (k === "M" && !resOf(x)) return [`${name} ${i + 1}：請選擇根據哪一個結果。`, `M_${i}_res`]; } return null; };
  function lackH() {
    for (const [i, x] of S.H.entries()) { const n = nameOf(x) + "：", a = f => `H_${i}_${f}`;
      if (x.con == null) return [n + "請選擇結論。"]; if (blank(x.h)) return [n + (x.con === 3 ? "請填寫研究問題。" : "請填寫假說。"), a("h")]; if (blank(x.find)) return [n + "請填寫發現。", a("find")]; if (x.sig == null) return [n + "請選擇有沒有達到顯著水準。"];
      if (blank(x.why)) return [n + "請填寫可能的原因。", a("why")]; if (x.bas == null) return [n + "請選擇原因的依據。"]; if (x.bas < 2 && blank(x.ref)) return [n + (x.bas ? "請填寫文獻。" : "請填寫理論。"), a("ref")]; }
    return null;
  }
  const MISS_ONE = { H: lackH, C: lack("C", "貢獻"), M: lack("M", "建議"), L: lack("L", "限制") };
  const need = (k, n) => blank(S[k]) ? [`請填寫「${n}」。`, k] : null;
  const MISS = [() => need("aim", "研究目的") || lackH() || (S.noMore || !blank(S.more) ? null : ["請填寫補充分析的發現，或勾選「沒有做補充分析」。", "more"]), MISS_ONE.C, MISS_ONE.M,
    () => MISS_ONE.L() || need("to", "預期可以推論到誰") || need("toWhy", "理由是什麼") || need("not", "哪些對象或情況還沒有證據") || need("next", "未來研究方向")];
  [0, 1, 2, 3].forEach(n => { $("x" + n).onclick = () => { if (!stop("e" + n, MISS[n]())) go(n + 1); }; $("b" + (n + 1)).onclick = () => go(n); });

  /* 初稿 */
  const HEAD = ["研究發現與討論", "理論意涵", "管理意涵", "研究限制與未來研究方向"];
  const BECAUSE = /^(可能的?原因(是|為)|可能是?(因為|由於)?|原因是|是?因為|由於)\s*/, FUT = /^(未來|後續)(的)?(研究)?(可以|可)?\s*/, CITE = s => { const x = end(s).replace(/^[（(]([\s\S]*)[)）]$/, "$1").split(/[；;\n]+/).map(t).filter(Boolean).map(a => { const k = a.match(/^(.+?)\s*[,，]?\s*[（(]\s*(\d{4}[a-z]?)\s*[)）]$/); return k ? k[1] + (/[\u4e00-\u9fff]/.test(k[1]) ? "，" : ", ") + k[2] : a; }); return `（${x.join("；")}）`; };
  function draft() {
    const q = end(S.aim).replace(/[？?]+$/, ""), sum = S.H.map(x => { const n = hid(x), f = flat(x.find); return f + (x.con === 0 ? `，支持 ${n}` : x.con === 1 ? `，部分支持 ${n}` : x.con === 2 ? `，${n} 未獲支持` : ""); });
    const exp = S.H.map(x => { const w = cut(x.why, BECAUSE), n = nameOf(x);
      return (x.sig === 2 ? `${x.con === 3 ? "這項" : n + " 的"}檢定未達顯著，目前的資料還不能確定有沒有效果。` : "") + join(x.sig === 2 ? "" : x.con === 3 ? `關於「${flat(x.find)}」這項發現，` : join("關於", n, "，"), x.bas === 0 ? join("從", end(x.ref), "來看，可能是因為") : "可能的原因是", w) + (x.bas === 1 ? CITE(x.ref) : "") + "。" + (x.bas === 2 ? "本研究沒有直接檢驗這個解釋，未來研究可以進一步確認。" : ""); });
    const a = [join("", lead(q, /^(因此，?)?本研究/, "本研究想知道，")) + "。" + "結果顯示，" + sum.join("；") + "。", ...exp];
    if (!S.noMore) a.push(lead(flat(S.more), /^(事後增加的)?補充分析/, "補充分析發現，") + "。這是看到資料之後的發現，未來研究可以事先提出假說，再用新的資料檢驗。");
    const c = S.C.map(x => lead(flat(x.known), /^(過去|目前|現有|既有|先前|前人|多數|許多|文獻|研究)/, "過去的研究發現，") + "。" + lead(flat(x.gap), /^(但|然而|不過|可是)/, "但是，") + "。" + lead(flat(x.find), /^本研究/, "本研究發現，") + "。" + lead(flat(x.chg), /^(因此|所以)/, "因此，") + "。");
    const m = S.M.map(x => { const r = resOf(x), w = flat(x.when), d = cut(x.what, /^(建議|可以|應該|應)\s*/); return join(end(x.who), /^(在|當|如果|若)/.test(w) ? w : join("在", w), "，可以", d) + "。" + (r === MORE ? `這項建議根據補充分析的結果：${flat(S.more)}。` : r ? (r.con === 3 ? "這項建議根據的結果是：" : join("這項建議根據", nameOf(r), "的結果：")) + flat(r.find) + "。" : ""); });
    const N = "一二三四五六七八九十", lim = S.L.map(x => cut(x.is, S.L.length > 1 ? /^本研究(的)?(主要)?限制(是|為)[，,\s]*/ : /^(本研究(的)?(主要)?限制(是|為)|本研究)[，,\s]*/) + "，" + flat(x.eff) + "。" + join("未來研究可以", cut(x.fut, FUT)) + "。");
    const l = [S.L.length === 1 ? "本研究的主要限制是，" + lim[0] : `本研究有${N[S.L.length - 1] && S.L.length !== 2 ? N[S.L.length - 1] : S.L.length === 2 ? "兩" : S.L.length}個主要的限制。` + lim.map((x, i) => `第${N[i] || i + 1}，${x}`).join(""),
      join("本研究的結果，預期可以推論到", flat(S.to), "，因為", cut(S.toWhy, /^(是?因為|由於)\s*/)) + "。" + join("至於", flat(S.not).replace(/(還|尚|目前)*(沒有|無)證據$/, ""), "，目前還沒有證據，需要另外檢驗") + "。",
      join("此外，未來研究可以", cut(S.next, FUT)) + "。"];
    return [HEAD[0], ...a, HEAD[1], ...c, HEAD[2], ...m, HEAD[3], ...l].join("\n\n");
  }
  function sync() {   // 沒有改過的初稿，跟著前面的內容更新
    const now = draft(); if (blank(S.para) || S.para === S.auto) S.para = now; if (S.para === now) S.auto = now; save(); $("para").value = S.para; $("stale").hidden = S.auto === now;
  }
  const old = () => S.para !== S.auto && (n => n !== S.auto && n !== S.para && n !== S.seen)(draft());
  $("para").oninput = () => { S.para = $("para").value; edit(); msg("e5"); msg("e4"); };
  let armed = 0;
  $("re").onclick = () => { const now = draft(); if (S.para !== now && S.para !== S.auto && !armed) { armed = setTimeout(() => { armed = 0; $("re").textContent = "重新組成"; }, 6000); $("re").textContent = "確定取代？再按一次"; return msg("e5", "您修改過的文字會被取代。"); }
    clearTimeout(armed); armed = 0; $("re").textContent = "重新組成"; S.para = S.auto = now; edit(); sync(); msg("e5", "已重新組成。", true); };
  $("cp").onclick = async () => { const ok = await AR.copy(S.para); msg("e5", ok ? "已複製初稿。" : "無法自動複製，請選取文字後複製。", ok); };

  /* 寫法總結：不好的寫法與改成，依講義整理；標明 Liu & Zheng 的是真實論文 */
  const LZ = "Liu & Zheng (2024)";
  function rows() {
    const ns = S.H.some(x => x.sig === 1 || x.sig === 2), un = S.H.some(x => x.con === 1 || x.con === 2), md = mediate(), po = !S.noMore;
    return [["發現與解釋", [
      ["先寫目的，再寫發現", "一開頭就列出 F 值和 p 值。", "本研究想知道……。結果顯示……，支持 H1。"],
      ns && ["未達顯著，不等於沒有效果", "娛樂價值沒有影響擬社會關係。", "娛樂價值與擬社會關係的關聯未達顯著，目前的資料還不能確定有沒有影響。", `不好的寫法來自 ${LZ} 的討論（H2，p = .089），由網站翻譯。同一篇論文的結果寫「沒有顯著關係」，就比較準確。`],
      ["推測要寫明是推測", "這是因為消費者重視規格。", "可能是因為消費者重視規格。本研究沒有直接檢驗這個解釋。"],
      md && ["中介效果不寫成確定的因果", "因為提高了真實性，才讓消費者想買。", "結果和「真實性是其中一個原因」的說法一致，但是真實性沒有經過操弄，還不能確定因果。"],
      un && ["沒有獲得支持的假說也要寫", "只寫獲得支持的假說。", "每個假說都寫出結果和可能的原因。"]]],
    ["理論意涵", [
      ["說明理解有什麼改變", "過去很少有人研究，因此有理論貢獻。", "效果因產品類型而不同，所以解釋這個效果的理論，也要考慮產品類型。"],
      ["和過去比較，要說明異同代表什麼", "本研究結果與過去一致。", "方向和過去相同。過去多為橫斷面資料，本研究用實驗補充了因果的證據。"],
      ["測量方式不同，不直接比大小", "本研究的相關比較小，所以效果比較弱。", "方向相同，但是測量方式不同，不能直接比較大小。"],
      po && ["事後的發現要說明", "本研究預測好感度會調節效果，結果獲得支持。", "補充分析發現效果可能和好感度有關。這是看到資料之後的發現，需要用新的資料檢驗。"]]],
    ["管理意涵", [
      ["寫出誰來做、做什麼", "建議業者加強網紅行銷。", "美妝品牌的行銷人員挑選網紅時，可以優先考慮願意分享使用經歷的網紅。"],
      ns && ["未達顯著時，先測試", "建議 3C 品牌不要使用自我揭露。", "3C 品牌可以先用少量貼文測試，再決定是否增加預算。"],
      ["不超過研究檢驗的內容", "建議提升消費者對網紅的好感度。", "可以先找目標消費者原本就喜歡的網紅合作。好感度沒有經過操弄，還需要檢驗。"],
      ["購買意願不等於銷售量", "這個做法可以提高銷售量。", "這個做法可以提高購買意願，銷售量還需要測試。"],
      ["注意倫理", "請網紅編造感人的故事。", "網紅分享的內容，必須是自己的真實經歷。"]]],
    ["限制與範圍", [
      ["寫出限制、影響與改善方法", "受限於時間與經費，樣本數不足。", "每種情境只用一則貼文，結果可能來自這則貼文的特色。未來可以使用多則貼文。"],
      ["和研究方法一致", "研究方法寫 216 份樣本符合需求，研究限制又寫樣本數較小。", "樣本數符合規劃時，改寫其他會影響結論的限制，例如樣本能不能代表想推論的人。", `不好的寫法整理自 ${LZ}。`],
      ["寫出可以推論到誰，以及理由", "研究結果可以推論到全體台灣消費者。", "可以推論到常看網紅貼文的年輕成人，因為受測者大多屬於這個族群；年長者還不確定。", `${LZ} 是好的示範：受測者都是中國人，所以提醒推論要謹慎，並建議未來納入不同文化或國家的人。`],
      ["未來研究要具體", "未來可以探討其他變數。", "未來可以事先提出假說，操弄好感度，再檢驗效果是否不同。"]]],
    ["前後一致", [["回答緒論的研究目的", "討論的內容和研究目的沒有關係。", "對照這一頁最上方的研究目的，每一個目的都有回答。"]]]].map(([n, L]) => [n, L.filter(Boolean)]);
  }
  function sumUp() {
    const B = rows(); $("sum").replaceChildren(...B.map(([n, L]) => el("details", { open: true }, el("summary", {}, `${n}（${L.length} 項）`), ...L.map(([h, x, y, more]) => el("div", { className: "pair" }, el("h3", {}, h), el("div", { className: "two" }, el("div", {}, el("b", {}, "不好的寫法"), x), el("div", {}, el("b", {}, "改成"), y)), ...(more ? [el("p", { className: "soft" }, more)] : []))))));
    const a = (h, x) => el("a", { href: h, target: "_blank", rel: "noopener" }, x);
    $("src").replaceChildren("其他例子整理自講義主題 22，研究是假想的。真實論文的例子來自 ", a("https://doi.org/10.1057/s41599-023-02512-1", LZ), "，論文採 ", a("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0"), " 授權。這裡只討論這幾句的寫法，不是評論整篇論文。");
  }

  /* 自我檢查 */
  const CHECKS = [["sum", "摘要", "沒有重抄結果章的數字。"], ["exp", "解釋", "每個假說的結果都有解釋，推測也有寫明是推測。"], ["the", "理論", "每一項貢獻都說明理解有什麼改變。"], ["man", "管理", "每一項建議都能對應到一個結果。"], ["lim", "限制", "每一項限制都說明影響和改善方法。"], ["cog", "範圍", "有說明結論可以推論到誰。"], ["aim", "前後一致", "討論有回答緒論提出的研究目的。"]];
  let sure = false;   // 初稿可能有舊內容時，要按兩次「完成」
  function draw4() {
    sure = false; $("aimNow").textContent = t(S.aim); sync(); sumUp();
    $("checks").replaceChildren(...CHECKS.map(([k, q, s]) => { const c = el("input", { type: "checkbox", checked: S.chk.includes(k) }); c.onchange = () => { S.chk = S.chk.filter(x => x !== k).concat(c.checked ? k : []); edit(); msg("e4"); }; return el("label", { className: "opt" }, c, el("b", {}, q), el("small", {}, s)); }));
    AICheck.mount($("aiBox"), { S, save, prompt, where: HEAD }); msg("e4"); msg("e5");
  }
  const prompt = () => `你是商業管理領域的教授。以下是研究生自己寫的討論初稿，請只指出問題，不要改寫，也不要提供修改後的句子。

研究目的：${t(S.aim)}

研究結果：
${S.H.map(x => `${nameOf(x)}：${t(x.h)}。發現：${flat(x.find)}。結論：${CON[x.con]}。顯著水準：${SIG[x.sig]}。`).join("\n")}${S.noMore ? "" : `\n補充分析（看到資料之後才增加）：${flat(S.more)}。`}

【討論初稿】
${t(S.para)}
【初稿結束】

請檢查以下項目：
${["摘要：有沒有重抄統計數字？", "解釋：每個假說的結果是否都有解釋？推測有沒有寫成事實？未達顯著有沒有寫成沒有效果？", mediate() && "中介效果：有沒有寫成確定的因果？", "理論：每一項貢獻是否說明理解有什麼改變，而不是只寫沒有人研究過？", "管理：每一項建議是否寫出誰來做、做什麼，並且對應到一個結果？有沒有超過研究檢驗的內容？", "限制：每一項限制是否說明對結論的影響和改善方法？", "範圍：是否說明結論可以推論到誰，以及理由？", !S.noMore && "補充分析：有沒有寫成事先提出的假說？", "前後一致：討論是否回答研究目的？"].filter(Boolean).map((x, i) => `${i + 1}. ${x}`).join("\n")}
不要評論效果量是大或小，也不要建議新的文獻。

${AICheck.rules(HEAD)}`;
  const OLD = "前面的內容改過，初稿裡可能還是舊的內容。";
  function finish() {
    const b = MISS.findIndex(f => f()); if (b >= 0) { go(b); stop("e" + b, MISS[b]()); return false; }
    if (blank(S.para)) { msg("e5", "初稿是空白的，請按「重新組成」。"); $("para").focus(); return false; }
    const c = CHECKS.find(([k]) => !S.chk.includes(k)); if (c) { msg("e4", `還沒有勾選「${c[1]}」。`); return false; }
    if (old()) { if (!sure) { sure = true; msg("e4", OLD + "核對過，確定不用再改，請再按一次「完成」。"); return false; } S.seen = draft(); }
    S.done = true; save(); return true;
  }
  $("done").onclick = () => { if (finish()) location.href = "../"; };
  $("dl").onclick = async () => { save(); try { await Record.download(); msg("e4", "已下載 Word 研究紀錄。", true); } catch (e) { msg("e4", "無法產生 Word 檔，請換一個瀏覽器再試。"); } };
  // 初次開啟不寫入進度，避免只看一眼就變成「進行中」
  const had = !!AR.load().disc, b = MISS.findIndex(f => f()), n = Math.min(S.stage, b < 0 ? 4 : b);
  if (had) { if (S.done && (b >= 0 || old())) S.done = false;   /* 前面的頁面改過，要重新確認 */ go(n, true); } else { const s0 = AR.save; AR.save = () => true; go(0, true); AR.save = s0; }
})();
