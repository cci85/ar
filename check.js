// 請 AI 檢查（選用）：複製 Prompt → 貼回「位置；有問題的原句；問題是什麼；」→ 逐項決定要不要修改
// 用法：AICheck.mount($("aiBox"), { S, save, prompt, where: ["研究設計", "同意書"] })；結果存在 S.raw 與 S.ai（n 位置、s 原句、q 問題、dec 決定）
const AICheck = (() => {
  const t = s => String(s == null ? "" : s).trim(), el = (n, p, ...k) => { const e = Object.assign(document.createElement(n), p); e.append(...k); return e; };
  function parse(raw, where) {
    const x = String(raw).replace(/\r/g, "").replace(/\*\*|`/g, ""), L = []; if (/輸出規則：/.test(x)) return { isPrompt: true };
    x.split("\n").forEach(l => { const c = l.split(/[；;]/).map(t); while (c.length && !c[c.length - 1]) c.pop(); const w = where.find(w => (c[0] || "").replace(/^[\s\-*•\d.、]+/, "") === w); if (w && c.length >= 3) L.push({ n: w, s: c.slice(1, -1).join("；"), q: c[c.length - 1] }); });
    const k = [...x.matchAll(/共\s*(\d+)\s*筆/g)].pop(); return { L, tot: k ? +k[1] : null };
  }
  function mount(box, { S, save, prompt, where }) {
    const m1 = el("p", { className: "err" }), m2 = el("p", { className: "err" }), links = el("p", { className: "soft" }), found = el("div", {}), pre = el("pre", {}), paste = el("textarea", { className: "short", id: "aiPaste", placeholder: `${where[0]}；…；…；`, value: S.raw || "" });
    [m1, m2].forEach(m => m.setAttribute("aria-live", "polite")); const msg = (e, x, ok) => { e.textContent = x; e.classList.toggle("ok", !!ok); };
    AR.aiLinks(links);
    const list = () => found.replaceChildren(...(S.ai || []).map((x, i) => el("div", { className: "pair" }, el("h3", {}, x.n), el("p", {}, `「${x.s.replace(/^「|」$/g, "")}」`), el("p", {}, x.q),
      el("fieldset", { className: "pills" }, el("legend", { className: "sr" }, "我的決定"), ...["要修改", "不修改"].map((o, j) => el("label", {}, el("input", { type: "radio", name: "ai" + i, checked: x.dec === j, onchange: () => { x.dec = j; save(); } }), el("span", {}, o)))))));
    const copy = async () => { const ok = await AR.copy(prompt()); msg(m1, ok ? "已複製，請到 AI 對話貼上。" : "無法自動複製，請從下方「查看 Prompt」手動複製。", ok); };
    const read = () => {
      const raw = paste.value; if (!t(raw)) return msg(m2, "請先貼上 AI 的回覆。"); if (S.ai && raw === S.raw) return msg(m2, "這份回覆已經讀取過了。", true);
      const r = parse(raw, where); if (r.isPrompt) return msg(m2, "這是 Prompt，不是 AI 的回覆。"); if (!r.L.length && r.tot !== 0) return msg(m2, "讀不到檢查結果。請確認是否整段複製，或請 AI 照格式重寫。");
      S.raw = raw; S.ai = r.L; save(); list(); const same = r.tot == null || r.tot === r.L.length;
      msg(m2, !r.L.length ? "AI 沒有指出問題。請仍然完成上面的自我檢查。" : same ? `讀到 ${r.L.length} 筆，請逐項決定要不要修改。` : `讀到 ${r.L.length} 筆，但是 AI 寫共 ${r.tot} 筆，請確認有沒有漏掉。`, same);
    };
    paste.oninput = () => msg(m2, "");
    const see = el("details", { ontoggle: () => { pre.textContent = prompt(); } }, el("summary", {}, "查看 Prompt"), pre);
    box.replaceChildren(el("summary", {}, "請 AI 檢查（選用，不做也可以完成）"), el("p", { className: "soft gap" }, "AI 只指出問題，不會替您改寫。AI 也可能出錯，要不要修改由您決定。"),
      el("h3", {}, "① 複製 Prompt"), el("button", { type: "button", onclick: copy }, "複製 Prompt"), m1, el("h3", {}, "② 貼到 AI 對話"), links,
      el("h3", {}, el("label", { htmlFor: "aiPaste" }, "③ 把整段回覆貼回來")), paste, el("div", { className: "row gap" }, el("button", { type: "button", onclick: read }, "查看檢查結果")), m2, found, see);
    list(); if (S.ai) box.open = true;
  }
  // Prompt 共用的輸出規則
  const rules = where => `輸出規則：
- 純文字，一行一個問題，用分號隔開，每行最後加「；」，格式為：位置；有問題的原句；問題是什麼；
- 位置只能寫${where.map(w => `「${w}」`).join("或")}。原句照抄，太長時只抄最關鍵的部分。
- 最後一行寫「共 N 筆」；沒有問題時只寫「共 0 筆」。
- 不要使用表格，不要加開頭或結尾；不要列出文獻、作者或年份。
- 使用繁體中文與「變數」一詞。`;
  return { mount, rules };
})();
