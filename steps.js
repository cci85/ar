// 步驟導覽（第1到6步共用）：頁面上方列出全部步驟，下方固定「上一步」「下一步」。沒做完只提醒，不阻擋
// 各頁可以設定 Steps.check：都完成時標記完成並傳回空字串，否則傳回還缺什麼
const Steps = (() => {
  const L = [["topic", "選題", "topic"], ["keywords", "關鍵字", "keywords"], ["literature", "文獻與 Zotero", "lit"], ["compare", "文獻分析表", "cmp"], ["conclusion", "文獻結論", "conc"], ["hypothesis", "假說推導", "hyp"]];
  const at = L.findIndex(x => location.pathname.includes(`/${x[0]}/`)), api = { check: null }; if (at < 0) return api;
  const el = (n, p, ...k) => { const e = Object.assign(document.createElement(n), p); e.append(...k); return e; };
  const list = el("ol", {}), top = el("nav", { className: "path", ariaLabel: "全部步驟" }, list), main = document.querySelector("main"); main.prepend(top);
  const draw = () => { const d = AR.load(); list.replaceChildren(...L.map(([dir, name, key], i) => { const ok = (d[key] || {}).done, a = el("a", { href: `../${dir}/`, className: (i === at ? "now" : "") + (ok ? " ok" : "") }, el("span", {}, ok ? "✓" : String(i + 1)), name, ...(ok ? [el("span", { className: "sr" }, "（已完成）")] : [])); if (i === at) a.setAttribute("aria-current", "step"); return el("li", {}, a); })); };
  const note = el("p", { className: "err" }); note.setAttribute("aria-live", "polite");
  const to = (i, t) => i < 0 || i >= L.length ? el("a", { className: "btn", href: "../" }, t === "prev" ? "← 回首頁" : "回首頁 →") : el("a", { className: "btn" + (t === "next" ? " main" : ""), href: `../${L[i][0]}/` }, t === "prev" ? `← 第${i + 1}步：${L[i][1]}` : `第${i + 1}步：${L[i][1]} →`);
  const next = to(at + 1, "next"); let sure = false;
  next.onclick = e => {
    if (sure || (AR.load()[L[at][2]] || {}).done) return; const m = api.check ? api.check() : "還沒做完。"; draw(); if (!m) return;
    e.preventDefault(); sure = true; note.textContent = `這一步還沒完成：${m.replace(/。$/, "")}。可以之後再回來；要先往下走，請再按一次。`; };
  // 改了內容就重新提醒
  main.addEventListener("input", () => { sure = false; note.textContent = ""; });
  main.append(el("nav", { className: "foot", ariaLabel: "上一步與下一步" }, note, el("div", { className: "row between" }, to(at - 1, "prev"), next)));
  draw(); window.addEventListener("pageshow", draw); main.addEventListener("click", () => setTimeout(draw, 0)); return api;
})();
