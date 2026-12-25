// 抽樣說明（講義主題 9）：研究對象 → 抽樣方法 → 問卷的防範與樣本數（選填）→ 初稿與自我檢查。不用 AI，可以單獨使用
(() => {
  const $ = id => document.getElementById(id), t = s => String(s == null ? "" : s).trim(), blank = s => !t(s);
  const all = AR.load(), S = all.sampling = Object.assign({ stage: 0, cmv: [], chk: [], al: ".05", pw: ".80", q: "1", mode: 0 }, all.sampling);
  const save = () => AR.save(all), msg = (id, x, ok) => { $(id).textContent = x || ""; $(id).classList.toggle("ok", !!ok); };
  const el = (n, p, ...k) => { const e = Object.assign(document.createElement(n), p); e.append(...k); return e; };
  const pills = (title, name, os, cur, set) => el("fieldset", { className: "pills" }, el("legend", { className: "fld" }, title), ...os.map((o, j) => el("label", {}, el("input", { type: "radio", name, checked: cur === j, onchange: () => set(j) }), el("span", {}, o))));
  const edit = () => { S.done = false; save(); };
  const rq0 = t((all.conc || {}).done && all.conc.rq) || t(((all.topic || {}).result || {}).rq);

  // 抽樣方法：名稱、做法、限制；前 4 種為機率抽樣
  const M = [["簡單隨機抽樣", "將名單編號，用電腦隨機抽出", "需要完整的名單"], ["系統抽樣", "隨機決定起點，之後每隔固定人數抽一人", "名單的排列有規律時，容易產生偏差"], ["分層抽樣", "先依特徵分成幾層，每一層再隨機抽樣", "事前要知道每個人屬於哪一層"], ["部落抽樣", "先隨機抽出群體，再調查群體內的人", "同一群體的人比較相似，誤差通常較大"],
    ["便利抽樣", "找最容易接觸到的人，例如在社群平台張貼問卷", "樣本可能集中在某一種人"], ["立意抽樣", "依研究目的，挑選符合條件的人", "受研究者的判斷影響"], ["滾雪球抽樣", "請受測者介紹其他符合條件的人", "介紹來的人可能很相似"], ["配額抽樣", "先設定各類人數，再用方便的方式找滿", "每一類裡面的人不是隨機選出"]];
  // 共同方法變異的防範：名稱、說明、寫進初稿的文字
  const C = [["分開版面", "把主要變數放在不同頁面，中間加入其他題目", "將主要變數放在不同頁面，並在中間加入其他題目"], ["改變題目格式", "不同變數使用不同的量表選項", "讓不同變數使用不同的選項格式"], ["保護匿名", "說明資料匿名，也沒有標準答案", "在問卷說明中告知資料匿名，且沒有標準答案"], ["寫清楚的題目", "避免模糊或帶有暗示的用詞，並使用預試修改過的題項", "避免模糊或帶有暗示的用詞，並以預試修改題項"], ["分開測量的時間", "過一段時間再測量另一個變數", "在不同時間測量不同變數"], ["使用不同的資料來源", "不全部由受測者自己評分", "使用受測者自評以外的資料來源"]];
  const NOQ = 9;   // 沒有使用問卷

  /* 樣本數 */
  const num = s => { const x = t(s).replace(/[０-９．]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248)).replace(/%$/, ""); return /^\d*\.?\d+$/.test(x) ? +x : NaN; };
  const int = s => { const x = num(s); return Number.isInteger(x) ? x : NaN; };
  function calc() {   // 回傳 { err } 或結果；不計算時回傳 null
    if (!S.mode) return null; let d1, k, g = 1, name;
    if (S.mode === 1) {
      const raw = [S.k1, S.k2, S.k3].filter(x => !blank(x)), L = raw.map(int); if (!L.length) return { err: "請填寫因子有幾種狀態。", at: "k1" };
      if (L.some(x => !(x >= 2 && x <= 20))) return { err: "每個因子的狀態要填 2 到 20 的整數，沒有的因子請空白。", at: "k1" };
      g = k = L.reduce((a, b) => a * b, 1); d1 = L.reduce((a, b) => a * (b - 1), 1); name = L.length === 1 ? `${L[0]} 組的單因子組間設計` : `${L.join(" × ")} 組間設計`;
    } else {
      const p = int(S.p), q = int(S.q); if (!(p >= 1 && p <= 100)) return { err: "請填寫自變數的個數，1 到 100 的整數。", at: "p" };
      if (!(q >= 1 && q <= p)) return { err: "要檢驗的個數，不能超過自變數的個數。", at: "q" }; d1 = q; k = p + 1; name = `包含 ${p} 個自變數的多元迴歸分析`;
    }
    const e = num(S.es), al = num(S.al), pw = num(S.pw), dr = blank(S.drop) ? 0 : num(S.drop), sym = S.mode === 1 ? "f" : "f²";
    if (!(e > 0)) return { err: `請填寫效果量 ${sym}，要大於 0。`, at: "es" }; if (e > 5) return { err: `效果量 ${sym} 太大，請確認是否填錯。`, at: "es" };
    if (!(al > 0 && al < .5)) return { err: "顯著水準要大於 0、小於 .5，例如 .05。", at: "al" }; if (!(pw >= .5 && pw < 1)) return { err: "檢定力要在 .50 到 1 之間，例如 .80。", at: "pw" };
    if (!(dr >= 0 && dr < 90)) return { err: "預計排除的比例要填 0 到 90 之間的數字，例如 10。", at: "drop" };
    const n0 = Power.size(S.mode === 1 ? e * e : e, d1, k, al, pw); if (!n0) return { err: "效果量太小，需要的人數超過 100 萬人，請確認是否填錯。", at: "es" };
    const up = x => Math.ceil(x / g - 1e-9) * g, n = up(n0), rec = dr ? up(Math.ceil(n / (1 - dr / 100) - 1e-9)) : 0;
    return { n0, n, rec, g, d1, name, sym, dr, e: String(e), al: String(al).replace(/^0/, ""), pw: pw.toFixed(Math.max(2, (String(pw).split(".")[1] || "").length)).replace(/^0/, "") };
  }

  /* 初稿 */
  const end = s => t(s).replace(/[。．.；;，,、]+$/, ""), prob = () => S.m < 4;
  // 中文與英文、數字之間留一格；全形標點旁不留
  const cat = (a, b) => a + (/[A-Za-z0-9]$/.test(a) !== /^[A-Za-z0-9]/.test(b) && /[A-Za-z0-9\u4e00-\u9fff]$/.test(a) && /^[A-Za-z0-9\u4e00-\u9fff]/.test(b) ? " " : "") + b;
  const join = (...a) => a.reduce(cat, "");
  function draft() {
    const m = M[S.m][0], out = [], r = calc(), src = end(S.src);
    out.push(join("本研究的目標母體為", end(S.time), end(S.where), "、", end(S.who), "。")
      + (S.list === 0 ? join("研究者以", src, "作為抽樣架構") : join("由於無法取得完整的母體名單，本研究透過", src, "招募受測者")) + join("，這個" + (S.list === 0 ? "名單" : "管道") + "可能漏掉", end(S.miss), "。")
      + (prob() ? `在抽樣方法上，本研究採用${m}，屬於機率抽樣，研究結果可以推論到抽樣架構所涵蓋的對象。` : `在抽樣方法上，本研究採用${m}，屬於非機率抽樣，因此研究結果適用於與樣本特徵相近的對象，不用來估計母體的比例或平均數。`));
    if (S.cmv.length && !S.cmv.includes(NOQ)) out.push("由於主要變數可能在同一份問卷中測量，為了降低共同方法變異，本研究在問卷設計時採取以下做法：" + C.filter((x, i) => S.cmv.includes(i)).map(x => x[2]).join("；") + "。");
    if (r && !r.err) out.push(join("在樣本數方面，本研究於蒐集資料前進行事前檢定力分析。", blank(S.esrc) ? "" : join("參考", end(S.esrc), "，"), `效果量設定為 ${r.sym} = ${r.e}，顯著水準為 ${r.al}，檢定力為 ${r.pw}。`)
      + (S.mode === 1 ? join(r.name, `至少需要 ${r.n} 位受測者`) : `採用${r.name}，並檢驗其中 ${r.d1} 個自變數時，至少需要 ${r.n} 位受測者`) + (r.rec ? `；考量約有 ${r.dr}% 的樣本可能無效，預計招募 ${r.rec} 位。` : "。"));
    return out.join("\n\n");
  }
  const checks = () => {
    const quiz = !S.cmv.includes(NOQ);
    return [["pop", "目標母體", "寫清楚研究什麼樣的人、範圍與時間。"], ["frame", "抽樣架構", "知道名單或招募管道漏掉哪些人。"], ["method", "抽樣方法", "如實寫出方法，沒有把便利抽樣寫成隨機抽樣。"], ["scope", "結論範圍", "知道結果可以推論到誰。"],
      S.mode && ["n", "樣本數", "在收資料前決定，設定的數字都寫進初稿。"], S.mode && ["rec", "招募人數", "已經考慮無效樣本，也決定什麼時候停止收資料。"],
      quiz && ["page", "問卷安排", "檢查過主要變數有沒有放在同一頁，能分開的已經分開。"], quiz && ["note", "問卷說明", "說明匿名，也沒有標準答案。"], quiz && ["marker", "標記變數", "需要使用時，已經放進問卷。"]].filter(Boolean);
  };

  /* 畫面 */
  function go(n, quiet) {
    S.stage = n; save();
    document.querySelectorAll("[data-stage]").forEach(e => { e.hidden = +e.dataset.stage !== n; });
    [...$("stages").children].forEach((li, k) => { li.className = k < n ? "done" : k === n ? "now" : ""; });
    [draw0, draw1, draw2, draw3][n]();
    if (!quiet) { scrollTo(0, 0); document.querySelector(`[data-stage="${n}"] [tabindex="-1"]`).focus({ preventScroll: true }); }
  }
  const bind = (ids, e, more) => ids.forEach(k => { $(k).value = S[k] == null ? "" : S[k]; $(k).oninput = () => { S[k] = $(k).value; edit(); msg(e); if (more) more(); }; });

  function draw0() {
    $("rqBox").hidden = !rq0; $("rqNow").textContent = rq0; $("rqIn").hidden = !!rq0; bind(["rq", "who", "where", "time", "src", "miss"], "e0");
    const lab = () => { $("srcL").textContent = S.list === 0 ? "使用哪一份名單？" : "用什麼管道招募？寫出平台、社團或地點"; $("src").placeholder = S.list === 0 ? "例如：某品牌 2026 年的會員名單" : "例如：Facebook 的美妝討論社團與 Dcard 美妝版"; };
    $("listBox").replaceChildren(pills("有沒有名單？", "list", ["有名單", "沒有名單，由管道招募"], S.list, j => { S.list = j; edit(); lab(); msg("e0"); })); lab(); msg("e0");
  }
  function miss0() {
    const m = [["who", "研究什麼樣的人"], ["where", "在哪裡"], ["time", "什麼時候"]].find(([k]) => blank(S[k])); if (m) return [`請填寫「${m[1]}」。`, m[0]];
    if (S.list == null) return ["請選擇有沒有名單。"]; if (blank(S.src)) return [S.list ? "請填寫招募的管道。" : "請填寫使用的名單。", "src"]; if (blank(S.miss)) return ["請填寫可能漏掉哪些人。", "miss"]; return null;
  }
  const stop = (id, m) => { if (!m) return false; msg(id, m[0]); if (m[1]) $(m[1]).focus(); return true; };
  $("x0").onclick = () => { if (!stop("e0", miss0())) go(1); };

  function draw1() {
    const grp = (title, a, b) => el("fieldset", { className: "mini" }, el("legend", {}, title), ...M.slice(a, b).map((m, i) => el("label", { className: "opt" }, el("input", { type: "radio", name: "method", checked: S.m === a + i, onchange: () => { S.m = a + i; edit(); info(); msg("e1"); } }), el("b", {}, m[0]), el("small", {}, `${m[1]}。限制：${m[2]}。`))));
    $("methods").replaceChildren(grp("非機率抽樣：不知道每個人被選中的機會", 4, 8), grp("機率抽樣：每個人被選中的機會都是已知的", 0, 4)); info(); msg("e1");
  }
  function info() {
    const has = S.m != null; $("scope").hidden = !has; $("warn").hidden = !(has && prob() && S.list === 1); if (!has) return;
    $("warn").textContent = S.m === 3 ? "您在前一步選了「沒有名單」。部落抽樣不需要所有人的名單，但是需要群體的名單，例如所有門市或班級，才能隨機抽出群體。" : `您在前一步選了「沒有名單」，但是${M[S.m][0]}需要名單。把問卷貼到社團讓人自己填答，屬於便利抽樣。`;
    $("scope").replaceChildren(...(prob() ? ["結論可以推論到名單涵蓋的對象。名單漏掉的人，要在論文中說明。"] : ["不能寫成「隨機抽樣」，也不能推論到所有消費者或估計母體的比例。", "可以檢驗變數之間的關係，並說明結果適用於和樣本相近的對象。"]).map(x => el("p", {}, x)));
  }
  const miss1 = () => S.m == null ? ["請選擇一種抽樣方法。"] : null;
  $("b1").onclick = () => go(0); $("x1").onclick = () => { if (!stop("e1", miss1())) go(2); };

  function draw2() {
    const box = (i, b, s) => { const c = el("input", { type: "checkbox", checked: S.cmv.includes(i) }); c.onchange = () => { S.cmv = i === NOQ ? (c.checked ? [NOQ] : []) : (c.checked ? S.cmv.filter(x => x !== NOQ).concat(i) : S.cmv.filter(x => x !== i)); edit(); msg("e2"); boxes.forEach(([j, k]) => { k.checked = S.cmv.includes(j); }); }; boxes.push([i, c]); return el("label", { className: "opt" }, c, el("b", {}, b), el("small", {}, s)); }, boxes = [];
    $("cmv").replaceChildren(el("fieldset", { className: "mini" }, el("legend", { className: "sr" }, "問卷的防範"), ...C.map((x, i) => box(i, x[0], x[1] + "。")), box(NOQ, "沒有使用問卷", "例如只使用次級資料。")));
    $("modeBox").replaceChildren(pills("我的研究方法", "mode", ["不計算", "我做實驗", "我做問卷調查"], S.mode, j => { if (j !== S.mode) S.es = ""; S.mode = j; edit(); $("es").value = S.es || ""; form(); msg("e2"); }));
    bind(["k1", "k2", "k3", "p", "q", "es", "esrc", "al", "pw", "drop"], "e2", result); if (S.mode) $("nBox").open = true; form(); msg("e2");
  }
  function form() {
    const x = S.mode === 1; $("nForm").hidden = !S.mode; $("fExp").hidden = !x; $("fReg").hidden = x;
    $("esL").textContent = `效果量 ${x ? "f" : "f²"}`;
    $("esHint").textContent = x ? "文獻只報告 η² 時，f = √[η² ÷ (1 − η²)]；兩組比較只報告 d 時，f = d ÷ 2。" : "檢驗全部自變數時，f² = R² ÷ (1 − R²)；只檢驗其中幾個時，f² = 增加的 R² ÷ (1 − 整個模型的 R²)。";
    $("nNote").textContent = (x ? "適用於組間設計，也就是每個人只看一種情境。有兩個以上因子時，以交互作用計算。" : "適用於多元迴歸。") + "研究重點是中介效果時，需要的人數要另外計算，不能使用這個結果。"; result();
  }
  function result() {
    const r = calc(); if (!r) return; if (r.err) return $("nOut").replaceChildren(el("p", { className: "soft" }, blank(S.es) ? "填寫之後，這裡會顯示需要的人數。" : r.err));
    const k = [el("p", {}, el("b", {}, `至少需要 ${r.n.toLocaleString("en-US")} 人`), r.g > 1 ? `，每組 ${(r.n / r.g).toLocaleString("en-US")} 人。` : "。")];
    if (r.n !== r.n0) k.push(el("p", { className: "soft" }, `計算結果是 ${r.n0.toLocaleString("en-US")} 人，為了讓各組人數相同，往上調整。`));
    if (r.rec) k.push(el("p", {}, `預計排除 ${r.dr}%，要招募 `, el("b", {}, `${r.rec.toLocaleString("en-US")} 人`), r.g > 1 ? `，每組 ${(r.rec / r.g).toLocaleString("en-US")} 人。` : "。")); $("nOut").replaceChildren(...k);
  }
  function miss2() { if (!S.cmv.length) return ["請勾選問卷做了哪些防範；沒有使用問卷，請勾選最後一項。"]; const r = calc(); if (r && r.err) { $("nBox").open = true; return [r.err + "不想計算樣本數，請選「不計算」。", r.at]; } return null; }
  $("b2").onclick = () => go(1); $("x2").onclick = () => { if (!stop("e2", miss2())) go(3); };

  function draw3() {
    const now = draft(); if (blank(S.para) || S.para === S.auto) S.para = now;   // 沒有改過的初稿，跟著前面的內容更新
    if (S.para === now) S.auto = now; save();
    $("para").value = S.para; $("stale").hidden = S.auto === now;
    $("cite").textContent = S.cmv.includes(NOQ) ? "" : "共同方法變異的防範可以參考 Podsakoff et al.（2003, 2012），讀過原文之後再加入引用。"; $("cite").hidden = S.cmv.includes(NOQ);
    $("checks").replaceChildren(...checks().map(([k, b, s]) => { const c = el("input", { type: "checkbox", checked: S.chk.includes(k) }); c.onchange = () => { S.chk = S.chk.filter(x => x !== k).concat(c.checked ? k : []); edit(); msg("e3"); }; return el("label", { className: "opt" }, c, el("b", {}, b), el("small", {}, s)); })); msg("e3");
  }
  $("para").oninput = () => { S.para = $("para").value; edit(); msg("e3"); };
  let armed = 0;
  $("re").onclick = () => { const now = draft(); if (S.para !== now && S.para !== S.auto && !armed) { armed = setTimeout(() => { armed = 0; $("re").textContent = "重新組成"; }, 6000); $("re").textContent = "確定取代？再按一次"; return msg("e3", "您修改過的文字會被取代。"); }
    clearTimeout(armed); armed = 0; $("re").textContent = "重新組成"; S.para = S.auto = now; edit(); draw3(); msg("e3", "已重新組成。", true); };
  $("cp").onclick = async () => { const ok = await AR.copy(S.para); msg("e3", ok ? "已複製初稿。" : "無法自動複製，請選取文字後複製。", ok); };
  $("b3").onclick = () => go(2);
  function finish() {
    const bad = [miss0, miss1, miss2].findIndex(f => f()); if (bad >= 0) { const m = [miss0, miss1, miss2][bad](); go(bad); stop("e" + bad, m); return false; }
    if (blank(S.para)) { msg("e3", "初稿是空白的，請按「重新組成」。"); return false; }
    const m = checks().find(([k]) => !S.chk.includes(k)); if (m) { msg("e3", `還沒有勾選「${m[1]}」。`); return false; }
    S.done = true; save(); return true;
  }
  $("done").onclick = () => { if (finish()) location.href = "../"; };
  $("dl").onclick = async () => { if (!finish()) return; try { await Record.download(); msg("e3", "已下載 Word 研究紀錄。", true); } catch (e) { msg("e3", "無法產生 Word 檔，請換一個瀏覽器再試。"); } };
  // 初次開啟不寫入進度，避免只看一眼就變成「進行中」
  const had = !!AR.load().sampling, n = Math.min(S.stage, [miss0, miss1, miss2].findIndex(f => f()) + 1 ? [miss0, miss1, miss2].findIndex(f => f()) : 3);
  if (had) go(n, true); else { const s0 = AR.save; AR.save = () => true; go(0, true); AR.save = s0; }
})();
