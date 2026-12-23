// 研究架構圖：選類型、填變數名稱，自動畫好；可複製圖片或下載 PNG（研究架構圖頁與第1步共用）
const Frame = (() => {
  const TYPES = [["dir", "直接影響"], ["med", "中介"], ["mod", "調節"], ["both", "中介＋調節"], ["diff", "差異比較"]];
  const NAMES = { X: ["X 自變數", "來源可信度"], Me: ["Me 中介變數", "品牌信任"], Mo: ["Mo 調節變數", "產品涉入度"], G1: ["群體 1", "微型網紅的追蹤者"], G2: ["群體 2", "大型網紅的追蹤者"], Y: ["Y 依變數", "購買意願"] };
  const NEED = { dir: ["X", "Y"], med: ["X", "Me", "Y"], mod: ["X", "Mo", "Y"], both: ["X", "Me", "Mo", "Y"], diff: ["G1", "G2", "Y"] };
  const PATHS = [["xm", "X → Me"], ["my", "Me → Y"], ["xy", "X → Y"]];
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const FONT = "'Noto Sans TC','Microsoft JhengHei','PingFang TC',sans-serif";
  const width = (t, z) => { let n = 0; for (const c of t) n += c.charCodeAt(0) > 0x2e7f ? 1 : 0.56; return n * z; };
  function wrap(t, z, max) {   // 中文逐字、英文逐詞換行
    const out = []; let cur = "";
    for (const k of t.match(/[\u2e80-\uffff]|[^\s\u2e80-\uffff]+|\s+/g) || []) { if (cur.trim() && width(cur + k, z) > max) { out.push(cur.trim()); cur = ""; } cur += k; }
    if (cur.trim()) out.push(cur.trim()); return out;
  }
  function node(key, st) {   // 「中文（English）」分成兩行
    const raw = String(st[key] || "").trim(), m = raw.match(/^(.+?)\s*[（(]([^（）()]*[A-Za-z][^（）()]*)[)）]$/), L = [];
    if (st.sym !== false && !/^G/.test(key)) L.push([key, 15, 700]);
    if (raw) { wrap(m ? m[1] : raw, 17, 160).forEach(t => L.push([t, 17, 400])); if (m) wrap(m[2], 13, 160).forEach(t => L.push([t, 13, 400])); }
    else if (/^G/.test(key) || st.sym === false) L.push([NAMES[key][0], 15, 400]);
    return { key, L, w: Math.max(110, ...L.map(l => width(l[0], l[1]) + 28)), h: Math.max(48, L.reduce((a, l) => a + l[1] * 1.45, 0) + 16) };
  }
  function layout(st) {
    const t = st.type, N = {}, E = []; NEED[t].forEach(k => { N[k] = node(k, st); });
    const all = Object.values(N), W = Math.max(...all.map(n => n.w)), H = Math.max(...all.map(n => n.h)), put = (k, x, y) => { N[k].x = x; N[k].y = y; };
    const has = t === "med" || t === "both", path = t === "both" ? st.path || "xm" : "", tri = has && (!!st.direct || path === "xy");
    all.forEach(n => { n.w = W; n.h = H; });
    const dx = W + 80, dy = H + 60; let mo = null;
    if (t === "dir") { put("X", 0, 0); put("Y", dx * 1.4, 0); E.push(["X", "Y"]); }
    if (t === "mod") { put("X", 0, dy); put("Y", dx * 1.7, dy); put("Mo", dx * 0.85, 0); E.push(["X", "Y"]); mo = 0; }
    if (t === "diff") { put("G1", 0, 0); put("G2", 0, H + 30); put("Y", dx * 1.4, (H + 30) / 2); E.push(["G1", "Y"], ["G2", "Y"]); }
    if (has && !tri) { put("X", 0, 0); put("Me", dx, 0); put("Y", dx * 2, 0); E.push(["X", "Me"], ["Me", "Y"]); if (path) { mo = path === "xm" ? 0 : 1; put("Mo", dx * (mo + 0.5), -dy); } }
    if (tri) { put("X", 0, dy * 1.3); put("Me", dx, 0); put("Y", dx * 2, dy * 1.3); E.push(["X", "Me"], ["Me", "Y"], ["X", "Y"]);
      if (path === "xy") { mo = 2; put("Mo", dx, dy * 2.3); } else if (path) { mo = path === "xm" ? 0 : 1; put("Mo", mo ? dx * 2 : 0, 0); } }
    return { all, N, E, mo, W, H };
  }
  function clip(n, tx, ty) { const a = tx - n.x, b = ty - n.y, k = Math.min(a ? n.w / 2 / Math.abs(a) : 1e9, b ? n.h / 2 / Math.abs(b) : 1e9); return [n.x + a * k, n.y + b * k]; }
  function describe(st) {
    const v = k => String(st[k] || "").trim() || NAMES[k][0], t = st.type;
    const s = t === "dir" ? `${v("X")}影響${v("Y")}` : t === "mod" ? `${v("Mo")}調節${v("X")}對${v("Y")}的影響` : t === "diff" ? `比較${v("G1")}與${v("G2")}的${v("Y")}` : `${v("X")}透過${v("Me")}影響${v("Y")}`;
    return "研究架構圖：" + s + (t === "both" ? `，${v("Mo")}調節 ${PATHS.find(p => p[0] === (st.path || "xm"))[1]}` : "");
  }
  function svg(st) {
    const { all, N, E, mo } = layout(st), P = 16, x0 = Math.min(...all.map(n => n.x - n.w / 2)) - P, y0 = Math.min(...all.map(n => n.y - n.h / 2)) - P;
    const w = Math.ceil(Math.max(...all.map(n => n.x + n.w / 2)) + P - x0), h = Math.ceil(Math.max(...all.map(n => n.y + n.h / 2)) + P - y0), f = n => n.toFixed(1);
    const line = ([a, b], [c, d]) => { const g = Math.atan2(d - b, c - a), q = (r, s) => `${f(c - r * Math.cos(g) - s * Math.sin(g))} ${f(d - r * Math.sin(g) + s * Math.cos(g))}`;
      return `<path d="M${f(a)} ${f(b)}L${q(9, 0)}" stroke="#222" stroke-width="1.8" fill="none"/><path d="M${f(c)} ${f(d)}L${q(12, 5.5)}L${q(12, -5.5)}Z" fill="#222"/>`; };
    const ends = E.map(([a, b]) => [clip(N[a], N[b].x, N[b].y), clip(N[b], N[a].x, N[a].y)]);
    let s = ends.map(e => line(...e)).join("");
    if (mo != null) { const [a, b] = ends[mo], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; s += line(clip(N.Mo, m[0], m[1]), m); }
    all.forEach(n => {
      s += `<rect x="${f(n.x - n.w / 2)}" y="${f(n.y - n.h / 2)}" width="${f(n.w)}" height="${f(n.h)}" fill="#fff" stroke="#222" stroke-width="1.6"/>`;
      let y = n.y - n.L.reduce((a, l) => a + l[1] * 1.45, 0) / 2;
      n.L.forEach(([t, z, b]) => { s += `<text x="${f(n.x)}" y="${f(y + z * 1.08)}" font-size="${z}" font-weight="${b}" text-anchor="middle" fill="#111">${esc(t)}</text>`; y += z * 1.45; });
    });
    return { w, h, code: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(x0)} ${f(y0)} ${w} ${h}" width="${w}" height="${h}" font-family="${FONT}" role="img" aria-label="${esc(describe(st))}"><rect x="${f(x0)}" y="${f(y0)}" width="${w}" height="${h}" fill="#fff"/>${s}</svg>` };
  }
  const png = st => new Promise((ok, no) => { const { w, h, code } = svg(st), i = new Image();
    i.onload = () => { const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = w * 3; c.height = h * 3; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); c.toBlob(b => b ? ok(b) : no(new Error("png")), "image/png"); };
    i.onerror = no; i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(code); });

  let uid = 0;
  // 編輯區：box 容器、st 狀態（直接改寫）、onChange 儲存
  function editor(box, st, onChange) {
    const id = "fr" + ++uid, el = (n, p, ...k) => { const e = Object.assign(document.createElement(n), p); e.append(...k); return e; };
    const choices = (title, name, list, cur, set) => { const f = el("fieldset", { className: "pills" }, el("legend", { className: "fld" }, title));
      list.forEach(([v, t]) => { const r = el("input", { type: "radio", name: id + name, checked: cur() === v, onchange: () => { set(v); draw(); onChange(); } }); f.append(el("label", {}, r, el("span", {}, t))); }); return f; };
    const check = (t, k, on) => { const r = el("input", { type: "checkbox", checked: on, onchange: () => { st[k] = r.checked; draw(); onChange(); } }); return el("label", { className: "chk" }, r, " " + t); };
    const fields = el("div", { className: "names" }), extra = el("div"), view = el("div", { className: "canvas" }), msg = el("p", { className: "err" }); msg.setAttribute("aria-live", "polite");
    const say = (t, ok) => { msg.textContent = t; msg.classList.toggle("ok", !!ok); };
    const paint = () => { view.innerHTML = svg(st).code; say(""); };
    function draw() {
      fields.textContent = ""; extra.textContent = "";
      NEED[st.type].forEach(k => { const i = el("input", { type: "text", id: id + k, value: st[k] || "", placeholder: "例如：" + NAMES[k][1], autocomplete: "off", oninput: () => { st[k] = i.value; paint(); onChange(); } }); fields.append(el("div", {}, el("label", { className: "fld", htmlFor: id + k }, NAMES[k][0]), i)); });
      if (st.type === "both") extra.append(choices("Mo 調節哪一條路徑", "p", PATHS, () => st.path || "xm", v => { st.path = v; }));
      if (st.type === "med" || (st.type === "both" && (st.path || "xm") !== "xy")) extra.append(check("同時畫出 X → Y 的直接影響", "direct", !!st.direct));
      extra.append(check("顯示 X、Y、Me、Mo 代號", "sym", st.sym !== false)); paint();
    }
    const ready = () => { const m = NEED[st.type].find(k => !String(st[k] || "").trim()); if (!m) return true; say(`請先填寫「${NAMES[m][0]}」。`); box.querySelector("#" + id + m).focus(); return false; };
    const cp = el("button", { type: "button", className: "main", onclick: async () => { if (!ready()) return;
      try { await navigator.clipboard.write([new ClipboardItem({ "image/png": png(st) })]); say("已複製圖片，可在 Word 或講義按 Ctrl+V 貼上。", true); } catch (e) { say("這個瀏覽器無法複製圖片，請改用「下載圖片」。"); } } }, "複製圖片");
    const dl = el("button", { type: "button", onclick: async () => { if (!ready()) return; try { const a = el("a", { href: URL.createObjectURL(await png(st)), download: "研究架構圖.png" }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say("已下載圖片。", true); } catch (e) { say("無法產生圖片，請換一個瀏覽器再試。"); } } }, "下載圖片");
    box.replaceChildren(choices("研究架構的類型", "t", TYPES, () => st.type, v => { st.type = v; }), fields, extra, view, el("div", { className: "row" }, cp, dl), msg); draw();
  }
  return { editor, svg, png, describe, NEED, TYPES };
})();
