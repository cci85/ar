// 第3步 文獻與 Zotero：Zotero 教學（一次一步）→ 逐篇判斷、記錄新關鍵字
(() => {
  const $ = id => document.getElementById(id), blank = t => !String(t || "").trim();
  const all = AR.load(), T = all.topic || {}, K = all.keywords || {}, F = T.frame || {};
  const S = all.lit = Object.assign({ stage: 0, zi: 0, items: [], kws: [] }, all.lit), save = () => AR.save(all);
  const msg = (id, t, ok) => { $(id).textContent = t || ""; $(id).classList.toggle("ok", !!ok); };
  const el = (n, p, ...k) => { const e = Object.assign(document.createElement(n), p); e.append(...k); return e; };
  const a = (t, u) => el("a", { href: u, target: "_blank", rel: "noopener" }, t);
  const short = s => String(s || "").replace(/\s*[（(].*?[)）]\s*/g, "").trim();
  const name = (K.topic || T.topic || "").trim() || "我的研究主題";

  const Z = [
    ["安裝 Zotero", [["到 ", a("zotero.org/download", "https://www.zotero.org/download/"), "，下載電腦版並安裝。"], ["安裝好之後打開 Zotero。"]], "完成後應該看到：Zotero 的視窗，左邊有「我的文獻庫」。"],
    ["安裝瀏覽器的 Zotero Connector", [["回到同一個下載頁，按「Zotero Connector」的安裝按鈕。"], ["裝好之後，把它固定在瀏覽器的工具列上。"]], "完成後應該看到：瀏覽器右上方有 Zotero 的圖示。"],
    ["建立這個研究的資料夾", [["在 Zotero 左邊的「我的文獻庫」按右鍵，選「新增文獻集」（New Collection）。"], ["資料夾命名為「" + name + "」。"], ["點一下這個資料夾，之後存的文獻就會放在裡面。"]], "完成後應該看到：「我的文獻庫」底下多了這個資料夾。"],
    ["存入第一篇文獻", [["保持 Zotero 開著。"], ["在 Google Scholar 點文獻標題，進入期刊的文獻頁面。"], ["按瀏覽器右上方的 Zotero 圖示。"]], "完成後應該看到：文獻出現在剛才建立的資料夾裡。"],
    ["檢查書目資料", [["在 Zotero 點選剛存的文獻，看右邊的資料欄。"], ["對照期刊頁面，檢查作者、年份、篇名、期刊名稱、卷期與頁碼。"], ["有錯或缺漏，直接在欄位上修改。"]], "書目資料有錯，之後在 Word 產生的引用也會跟著錯。"]
  ];
  function go(n, quiet) {
    S.stage = n; save();
    document.querySelectorAll("[data-stage]").forEach(e => { e.hidden = +e.dataset.stage !== n; });
    [...$("stages").children].forEach((li, k) => { li.className = k < n ? "done" : k === n ? "now" : ""; });
    n ? draw1() : draw0();
    if (!quiet) { scrollTo(0, 0); document.querySelector(`[data-stage="${n}"] [tabindex="-1"]`).focus({ preventScroll: true }); }
  }
  function draw0() {
    const [t, L, c] = Z[S.zi]; $("zn").textContent = `Zotero 教學 ${S.zi + 1}／${Z.length}`; $("zt").textContent = t;
    $("zl").replaceChildren(...L.map(x => el("li", {}, ...x))); $("zc").textContent = c;
    $("zp").style.visibility = S.zi ? "visible" : "hidden"; $("zx").textContent = S.zi === Z.length - 1 ? "完成，開始挑選文獻" : "完成，下一步";
  }
  $("zp").onclick = () => { S.zi--; go(0); };
  $("zx").onclick = () => { if (S.zi < Z.length - 1) { S.zi++; return go(0); } go(1); };
  $("zs").onclick = () => go(1);
  $("backZ").onclick = () => { S.zi = 0; go(0); };

  const x = short(F.X || K.X), y = short(F.Y || K.dv), vars = [x, y].filter(Boolean).map(v => `「${v}」`).join("或");
  const QS = [["rel", "研究主題或對象和我的研究相關嗎？", ["相關", "部分相關", "不相關"]], ["vr", vars ? `有沒有研究${vars}？` : "有沒有研究我的自變數或依變數？", ["有", "沒有"]], ["keep", "這篇要留下嗎？", ["留下", "待確認", "不要"]]];
  const IN = { au: "第一作者", yr: "年份", ti: "篇名" };
  let D = {}, edit = -1;
  function form() {
    Object.keys(IN).forEach(k => { $(k).value = D[k] || ""; }); $("wy").value = D.wy || "";
    $("qs").replaceChildren(...QS.map(([k, q, os], n) => el("fieldset", { className: "pills" }, el("legend", { className: "fld" }, `${n + 1}. ${q}`), ...os.map((o, j) => el("label", {}, el("input", { type: "radio", name: k, checked: D[k] === j, onchange: () => { D[k] = j; msg("e1"); } }), el("span", {}, o))))));
    $("ft").textContent = edit < 0 ? "判斷一篇文獻" : "修改這篇文獻"; $("add").textContent = edit < 0 ? "加入清單" : "儲存修改"; $("cancel").hidden = edit < 0; msg("e1");
  }
  [...Object.keys(IN), "wy"].forEach(k => { $(k).oninput = () => { D[k] = $(k).value; msg("e1"); }; });
  $("cancel").onclick = () => { D = {}; edit = -1; form(); };
  $("add").onclick = () => {
    for (const k in IN) if (blank(D[k])) { msg("e1", `請填寫${IN[k]}。`); return $(k).focus(); }
    if (!/^(19|20)\d\d$/.test(D.yr.trim())) { msg("e1", "年份請填四位數字，例如 2019。"); return $("yr").focus(); }
    const q = QS.findIndex(z => D[z[0]] == null); if (q >= 0) return msg("e1", `請回答第 ${q + 1} 題。`);
    if (blank(D.wy)) { msg("e1", "請寫一句話說明原因。"); return $("wy").focus(); }
    if (S.items.some((z, i) => i !== edit && z.ti.trim().toLowerCase() === D.ti.trim().toLowerCase())) return msg("e1", "這篇已經在清單裡。");
    const it = Object.assign({}, D, { au: D.au.trim(), yr: D.yr.trim(), ti: D.ti.trim(), wy: D.wy.trim() });
    edit < 0 ? S.items.push(it) : S.items[edit] = it; S.done = false; D = {}; edit = -1; save(); form(); list();
    msg("e1", it.keep === 0 ? "已加入。記得也存進 Zotero。" : "已加入。", true); $("au").focus();
  };
  const kept = () => S.items.filter(i => i.keep === 0).length;
  function list() {
    $("sum").textContent = S.items.length ? `共 ${S.items.length} 篇：留下 ${kept()}、待確認 ${S.items.filter(i => i.keep === 1).length}、不要 ${S.items.filter(i => i.keep === 2).length}。` : "還沒有文獻。";
    const order = S.items.map((it, i) => [it, i]).sort((p, q) => p[0].keep - q[0].keep || p[0].au.localeCompare(q[0].au));
    $("list").replaceChildren(...order.map(([it, i]) => {
      const main = el("div", {}, el("span", { className: "dec k" + it.keep }, QS[2][2][it.keep]), `${it.au}（${it.yr}）　${it.ti}`, el("div", { className: "soft" }, it.wy));
      if (it.keep === 0) main.append(el("label", { className: "chk" }, el("input", { type: "checkbox", checked: !!it.z, onchange: e => { it.z = e.target.checked; save(); msg("e2"); } }), " 已存進 Zotero"));
      const del = el("button", { type: "button", className: "plain", onclick: () => { if (del.dataset.sure) { S.items.splice(i, 1); D = {}; edit = -1; save(); form(); return list(); } del.dataset.sure = 1; del.textContent = "確定刪除？"; setTimeout(() => { delete del.dataset.sure; del.textContent = "刪除"; }, 4000); } }, "刪除");
      return el("li", {}, main, el("div", {}, el("button", { type: "button", className: "plain", onclick: () => { D = Object.assign({}, it); edit = i; form(); $("ft").focus(); $("ft").scrollIntoView(); } }, "修改"), del));
    }));
  }
  function kws() {
    $("kl").replaceChildren(...S.kws.map((k, i) => el("li", {}, k, el("button", { type: "button", ariaLabel: "刪除 " + k, onclick: () => { S.kws.splice(i, 1); save(); kws(); } }, "×")))); $("kgo").hidden = !S.kws.length;
  }
  $("kf").onsubmit = e => { e.preventDefault(); const v = $("kw").value.trim(); if (v && !S.kws.includes(v)) S.kws.push(v); $("kw").value = ""; save(); kws(); };
  function draw1() { form(); list(); kws(); msg("e2"); }
  $("done").onclick = () => {
    const n = kept(), z = S.items.filter(i => i.keep === 0 && !i.z).length;
    if (n < 2) return msg("e2", `目前留下 ${n} 篇。第4步要比較文獻，至少需要 2 篇。`);
    if (z) return msg("e2", `還有 ${z} 篇留下的文獻沒有勾選「已存進 Zotero」。`);
    S.done = true; save(); location.href = "../compare/";
  };
  go(S.stage ? 1 : 0, true);
})();
