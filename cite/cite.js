// 引用核對（講義主題 21 第四節）：貼上內文與參考文獻 → 逐筆處理不一致的地方。內文與參考文獻的全文都不存檔
(() => {
  const $ = id => document.getElementById(id), t = s => String(s == null ? "" : s).trim();
  const all = AR.load(), S = all.cite = Object.assign({ chk: false }, all.cite), save = () => AR.save(all), msg = (id, x, ok) => { $(id).textContent = x || ""; $(id).classList.toggle("ok", !!ok); };
  const el = (n, p, ...k) => { const e = Object.assign(document.createElement(n), p); e.append(...k); return e; };
  const KIND = ["內文和參考文獻不一致", "參考文獻缺少", "內文沒有引用", "讀不到的參考文獻"], DEC = ["已經修正", "沒有問題"];
  let at = {};   // 引用前後的文字，只留在畫面上，不存檔
  const id = x => [x.k, x.a, x.b || "", x.s || ""].join("|");

  function go(n, quiet) {
    document.querySelectorAll("[data-stage]").forEach(e => { e.hidden = +e.dataset.stage !== n; }); [...$("stages").children].forEach((li, k) => { li.className = k < n ? "done" : k === n ? "now" : ""; });
    if (n) draw(); else $("see").hidden = !S.res; if (!quiet) { scrollTo(0, 0); document.querySelector(`[data-stage="${n}"] [tabindex="-1"]`).focus({ preventScroll: true }); }
  }
  ["body", "refs"].forEach(k => { $(k).oninput = () => msg("e0"); });
  $("go").onclick = () => {
    const b = $("body").value, r = $("refs").value; if (!t(b)) { msg("e0", "請貼上論文內文。"); return $("body").focus(); } if (!t(r)) { msg("e0", "請貼上參考文獻。"); return $("refs").focus(); }
    const R = Cite.run(b, r); if (!R.nC && !R.sec.length) return msg("e0", "內文找不到「作者（年份）」形式的引用。請確認貼上的是論文內文。"); if (!R.nR) return msg("e0", "讀不到參考文獻。請確認一筆一行。");
    const old = new Map(((S.res || {}).issues || []).filter(x => x.dec === 1).map(x => [id(x), 1])); at = {};   // 標示過「沒有問題」的，再核對一次時保留
    R.issues.forEach(x => { const k = id(x); if (x.at) at[k] = x.at; delete x.at; if (old.has(k)) x.dec = 1; }); S.res = R; S.chk = false; S.done = false; save(); go(1);
  };
  $("see").onclick = () => go(1); $("b1").onclick = () => go(0);
  function draw() {
    const R = S.res, I = R.issues, n = k => I.filter(x => x.k === k).length;
    $("sum").replaceChildren(el("p", {}, `內文找到 ${R.nC} 篇引用，參考文獻有 ${R.nR} 筆。`), el("p", {}, el("b", {}, I.length ? `有 ${I.length} 個地方要確認：${KIND.map((q, k) => n(k) ? `${q} ${n(k)} 筆` : "").filter(Boolean).join("、")}。` : "文內引用和參考文獻都對得起來。")), ...(R.cut ? [el("p", { className: "soft" }, "內文裡有「參考文獻」的標題，標題之後的文字沒有列入核對。")] : []));
    $("tip").hidden = !I.length;
    $("issues").replaceChildren(...KIND.flatMap((q, k) => n(k) ? [el("h3", { style: "margin-top:24px" }, `${q}（${n(k)} 筆）`), ...I.map((x, i) => [x, i]).filter(([x]) => x.k === k).map(([x, i]) => el("div", { className: "pair" },
      ...(k === 0 ? [el("div", { className: "two" }, el("div", {}, el("b", {}, "內文"), x.a), el("div", {}, el("b", {}, "參考文獻"), x.b))] : [el("p", {}, k === 3 ? x.a : el("b", {}, x.a))]), ...(at[id(x)] ? [el("p", { className: "soft" }, `內文：……${at[id(x)]}……`)] : []), ...(x.s && k ? [el("p", { className: "soft" }, x.s)] : []), el("p", {}, x.m),
      el("fieldset", { className: "pills" }, el("legend", { className: "sr" }, `${x.a} 的處理結果`), ...DEC.map((o, j) => el("label", {}, el("input", { type: "radio", name: "d" + i, checked: x.dec === j, onchange: () => { x.dec = j; S.done = false; save(); msg("e1"); } }), el("span", {}, o))))))] : []));
    $("secBox").hidden = !R.sec.length; $("sec").replaceChildren(...R.sec.map(x => el("li", {}, x))); $("all").replaceChildren(...R.all.map(x => el("li", {}, x)));
    const c = el("input", { type: "checkbox", id: "ck", checked: !!S.chk }); c.onchange = () => { S.chk = c.checked; S.done = false; save(); msg("e1"); }; $("checks").replaceChildren(el("label", { className: "opt" }, c, el("b", {}, "引用"), el("small", {}, "文內引用和參考文獻一對一對應，作者和年份完全相同。"))); msg("e1");
  }
  $("done").onclick = () => {
    const b = S.res.issues.filter(x => x.dec == null).length; if (b) return msg("e1", `還有 ${b} 筆沒有處理。請修正論文後選「已經修正」，或選「沒有問題」。`); if (!S.chk) return msg("e1", "還沒有勾選「引用」。");
    S.done = true; save(); location.href = "../";
  };
  $("dl").onclick = async () => { try { await Record.download(); msg("e1", "已下載 Word 研究紀錄。", true); } catch (e) { msg("e1", "無法產生 Word 檔，請換一個瀏覽器再試。"); } };
  go(S.res ? 1 : 0, true);
})();
