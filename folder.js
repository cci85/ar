// 資料夾：連結電腦上的一個資料夾，進度自動寫入「學術研究紀錄.md」（做法比照行銷研究工具箱）。
// 1. Chrome／Edge 可選資料夾；其他瀏覽器照舊使用首頁的「下載進度檔」「讀取進度檔」。
// 2. 一個資料夾放一份研究。.md 前半是可閱讀的內容，檔尾的資料區塊供網站讀回進度。
// 3. 資料夾與瀏覽器的進度不同時，先問使用者要用哪一份；沒有選用的那一份存成備份檔，不直接覆蓋。
// 4. 下載的 Word 研究紀錄與研究架構圖，連結資料夾後同時存一份進去。
// 用法：<script src="../folder.js"></script>，放在頁面程式之後、newver.js 之前。
const Folder = (() => {
  const NAME = "學術研究紀錄.md", SYNC = "ar-folder-v1", V = "202701020100";
  const HAS = typeof window.showDirectoryPicker === "function";
  const base = new URL(".", document.currentScript.src).href, HOME = !document.querySelector("nav.back");
  let dir = null, state = HAS ? "load" : "no", rec = null, note = "", timer = 0, first = true, chain = Promise.resolve();
  // state：no 不支援、load 讀取中、none 未連結、ask 需要重新連線、ok 已連線、diff 兩份進度不同、err 無法讀寫

  /* 資料夾的連結存在 IndexedDB（與行銷研究工具箱同一網域，名稱要分開） */
  const db = () => new Promise((ok, no) => { const r = indexedDB.open("ar-store", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const kv = async (mode, fn) => { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction("kv", mode), r = fn(t.objectStore("kv")); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };

  /* 上次同步的狀態：stamp 是 .md 的存檔時間，sig 是當時的進度內容 */
  const hash = s => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; } return s.length + "." + (a >>> 0) + "." + (b >>> 0); };
  const sig = d => hash(JSON.stringify(d)), empty = d => !d || !Object.keys(d).length;
  const getSync = () => { try { return JSON.parse(localStorage.getItem(SYNC)); } catch (e) { return null; } };
  const setSync = o => { try { o ? localStorage.setItem(SYNC, JSON.stringify(o)) : localStorage.removeItem(SYNC); } catch (e) {} };
  const dirty = () => { const s = getSync(), d = AR.load(); return s ? s.sig !== sig(d) : !empty(d); };

  /* 讀寫檔案 */
  const DATA = /<!-- ar-data\r?\n([\s\S]*?)\r?\n-->\s*$/;
  async function readRec() {   // null：沒有紀錄；bad：有檔案但讀不到進度
    let h; try { h = await dir.getFileHandle(NAME); } catch (e) { if (e.name === "NotFoundError") return null; throw e; }
    const text = await (await h.getFile()).text(), m = DATA.exec(text);
    try { const o = JSON.parse(m[1]); if (o.app === "ar" && o.data && typeof o.data === "object") return { text, data: o.data, stamp: o.stamp }; } catch (e) {}
    return { text, bad: true };
  }
  async function put(name, body) { const w = await (await dir.getFileHandle(name, { create: true })).createWritable(); await w.write(body); await w.close(); }
  const p2 = n => String(n).padStart(2, "0");
  const when = t => { const d = new Date(t); return isNaN(d) ? "時間不明" : `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
  const bakName = () => { const d = new Date(); return `學術研究紀錄_備份_${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}.md`; };

  /* 產生 .md：各步驟的內容與 Word 研究紀錄相同，另加進度與 AI 回覆原文 */
  const script = (f, has) => has() ? null : new Promise((ok, no) => { const s = document.createElement("script"); s.src = base + f + "?v=" + V; s.onload = ok; s.onerror = no; document.head.append(s); });
  async function compose(d, stamp) {
    await script("frame.js", () => typeof Frame !== "undefined"); await script("record.js", () => typeof Record !== "undefined");
    const cell = x => String(x == null ? "" : x).replace(/\|/g, "\\|").replace(/\s*\n\s*/g, "<br>").trim(), out = [];
    const { B, T, F } = await Record.blocks(d, false);
    const st = [["選題", "topic", ["raw", "raw2"]], ["關鍵字", "keywords", ["raw"]], ["文獻與 Zotero", "lit", []], ["文獻比較表", "cmp", ["raw"]], ["文獻結論", "conc", ["raw"]], ["假說推導", "hyp", ["raw"]]];
    B.forEach(b => {
      if (b.t === "h0") out.push("# 學術研究紀錄", "最後更新：" + when(stamp), "本檔由學術研究工具箱自動產生，內容會隨進度更新，請不要直接修改。自己的筆記請另外存檔。", "## 進度", st.map(([n, k], i) => `- 第${i + 1}步 ${n}：${(d[k] || {}).done ? "已完成" : d[k] ? "進行中" : "未開始"}`).concat([["研究方法設計", "method"], ["實驗設計", "exp"], ["問卷設計", "survey"], ["抽樣說明", "sampling"], ["選擇分析方法", "plan"], ["緒論寫作", "intro"], ["結果寫作", "result"], ["討論寫作", "disc"], ["引用核對", "cite"]].filter(x => d[x[1]]).map(([n, k]) => `- ${n}：${d[k].done ? "已完成" : d[k].ready ? (k === "exp" ? "待補人數" : "待預試") : "進行中"}`)).join("\n"));
      else if (b.t === "h1") out.push("## " + b.x);
      else if (b.t === "p") { if (!/^姓名：/.test(b.x)) out.push(b.x); }
      else if (b.t === "table") { const t = T[b.n], row = r => "| " + r.map(cell).join(" | ") + " |"; out.push(t.cap, [row(t.H), row(t.H.map(() => "---")), ...t.R.map(row)].join("\n")); }
      else if (b.t === "fig") out.push(`${F[b.n].cap}（${F[b.n].alt}）`);
    });
    const g = d.diagram; if (g && Frame.NEED[g.type] && Frame.NEED[g.type].every(k => String(g[k] || "").trim())) out.push("## 研究架構圖（隨時可用）", Frame.describe(g));
    const raws = []; st.forEach(([n, k, ks], i) => ks.forEach(r => { const x = String((d[k] || {})[r] || "").trim(); if (x) raws.push(`### 第${i + 1}步 ${n}${r === "raw2" ? "（補問後）" : ""}`, x.split("\n").map(l => "> " + l).join("\n")); }));
    [["研究方法設計", "method"], ["實驗設計", "exp"], ["問卷設計", "survey"], ["選擇分析方法", "plan"], ["緒論寫作", "intro"], ["結果寫作", "result"], ["討論寫作", "disc"]].forEach(([n, k]) => { const x = String((d[k] || {}).raw || "").trim(); if (x) raws.push("### " + n, x.split("\n").map(l => "> " + l).join("\n")); });
    if (raws.length) out.push("## AI 回覆原文", ...raws);
    const txt = out.join("\n\n").replace(/<!-- ar-data/g, "<!- ar-data");
    return txt + "\n\n<!-- ar-data\n" + JSON.stringify({ app: "ar", v: 1, stamp, data: d }).replace(/-->/g, "--\\u003e") + "\n-->\n";
  }
  async function write() {
    const d = AR.load(), stamp = new Date().toISOString(); if (empty(d)) return;
    await put(NAME, await compose(d, stamp)); setSync({ stamp, sig: sig(d) });
  }

  /* 同步：比較資料夾與瀏覽器的進度 */
  async function sync() {
    if (!dir || !["ok", "load"].includes(state)) return;
    try {
      const r = await readRec(), s = getSync(), d = AR.load();
      if (!r) { state = "ok"; if (!empty(d)) { await write(); note = when(Date.now()); } }
      else if (r.bad) { rec = r; state = "diff"; }
      else if (sig(r.data) === sig(d)) { setSync({ stamp: r.stamp, sig: sig(d) }); state = "ok"; note = when(r.stamp); }
      else if (s && s.stamp === r.stamp) { state = "ok"; await write(); note = when(Date.now()); }   // 資料夾沒有變動，寫入新的進度
      else if (first && (empty(d) || !dirty())) return take(r);                                     // 其他電腦有新的進度；只在剛開啟頁面時自動換上，避免蓋掉正在輸入的文字
      else { rec = r; state = "diff"; }
    } catch (e) { state = "err"; }
    first = false; draw();
    if (state === "ok" && !empty(AR.load()) && dirty()) { clearTimeout(timer); timer = setTimeout(run, 800); }   // 寫入期間又有新的進度
  }
  const run = () => (chain = chain.then(sync, sync));
  function take(r) { AR.save(r.data); setSync({ stamp: r.stamp, sig: sig(r.data) }); location.reload(); }
  async function useFolder() {
    try { const d = AR.load(); if (!empty(d)) await put(bakName(), await compose(d, new Date().toISOString())); take(rec); } catch (e) { state = "err"; draw(); }
  }
  async function useBrowser() {
    try { const r = await readRec(); if (r) await put(bakName(), r.text); await write(); rec = null; state = "ok"; note = when(Date.now()); } catch (e) { state = "err"; } draw();
  }

  /* 連結 */
  async function pick() {
    let h; try { h = await window.showDirectoryPicker({ id: "ar-folder", mode: "readwrite" }); } catch (e) { return; }
    await chain.catch(() => {}); dir = h; rec = null; note = ""; setSync(null); first = true; state = "load"; draw();
    try { await kv("readwrite", s => s.put(h, "folder")); } catch (e) {}
    run();
  }
  async function connect() {
    let ok = false; try { ok = await dir.requestPermission({ mode: "readwrite" }) === "granted"; } catch (e) {}
    if (ok) { state = "load"; draw(); run(); }
  }
  async function unlink() { await chain.catch(() => {}); clearTimeout(timer); dir = null; rec = null; note = ""; setSync(null); state = HAS ? "none" : "no"; try { await kv("readwrite", s => s.delete("folder")); } catch (e) {} draw(); }
  // 讀取進度檔之後：把原本的 .md 存成備份，再寫入讀進來的進度
  const replace = () => state === "ok" || state === "diff" ? (chain = chain.then(useBrowser)) : Promise.resolve();
  // 清除進度之前：先把還沒寫入的內容存好
  const flush = () => { clearTimeout(timer); return state === "ok" ? run() : Promise.resolve(); };

  /* 畫面 */
  const box = document.createElement(HOME ? "section" : "div"); box.className = "folder" + (HOME ? " home" : ""); box.setAttribute("aria-label", "資料夾"); box.setAttribute("aria-live", "polite");
  const el = (n, t, c, f) => { const e = document.createElement(n); e.textContent = t; if (c) e.className = c; if (f) { e.type = "button"; e.onclick = f; } return e; };
  function draw() {
    const k = [el("b", "資料夾")], q = (t, c) => k.push(el("span", t, c)), b = (t, f, c) => k.push(el("button", t, c, f)), n = dir ? `「${dir.name}」` : "", say = t => k.push(el("p", t));
    box.hidden = !HOME && state === "no";
    if (state === "no") say("這個瀏覽器不能連結資料夾，請使用本頁下方的「下載進度檔」保存進度。電腦版的 Chrome 或 Edge 可以連結資料夾，自動存檔。");
    if (state === "load") q("讀取中…");
    if (state === "none") { q("尚未連結"); b("選擇資料夾", pick, "main"); if (HOME) say("選一個電腦上的資料夾，一份研究用一個資料夾。之後的進度會自動寫入「" + NAME + "」，換電腦也能接著做。不連結也可以使用，請自行下載進度檔。"); }
    if (state === "ask") { q(n + "尚未連線，新的進度只存在瀏覽器", "warn"); b("連線資料夾", connect, "main"); b("更換資料夾", pick); if (HOME) say("瀏覽器重新開啟後，需要按一次「連線資料夾」，才能繼續自動存檔。"); }
    if (state === "ok") { q(n); q(note ? "已存檔 " + note : "有進度之後會自動存檔", "soft"); if (HOME) { b("更換資料夾", pick); say("進度會自動寫入這個資料夾的「" + NAME + "」，下載的 Word 研究紀錄與研究架構圖也會存一份。"); } }
    if (state === "err") { q("無法讀寫" + n + "，新的進度只存在瀏覽器", "warn"); b("再試一次", () => { state = "load"; draw(); run(); }, "main"); b("更換資料夾", pick); }
    if (state === "diff") {
      q(rec.bad ? n + `裡的「${NAME}」讀不到進度` : n + "和這個瀏覽器的進度不同", "warn");
      say(rec.bad ? "這個檔案可能被修改過。可以改用瀏覽器的進度重新寫入，原本的檔案會另存成備份。" : `資料夾的進度存於 ${when(rec.stamp)}。請選擇要繼續使用哪一份，另一份會存成備份檔，不會刪除。選擇之前，新的進度不會寫入資料夾。`);
      if (!rec.bad) b("使用資料夾的進度", useFolder, "main");
      if (!empty(AR.load())) b("使用瀏覽器的進度", () => { chain = chain.then(useBrowser); }, rec.bad ? "main" : ""); b("更換資料夾", pick);
    }
    box.replaceChildren(...k);
  }
  const at = document.querySelector(HOME ? "main .lede" : "nav.back"); at.after(box);

  /* 每次儲存進度後，稍等一下再寫入資料夾；離開頁面前補寫 */
  const save0 = AR.save; AR.save = d => { const ok = save0(d); if (state === "ok") { clearTimeout(timer); timer = setTimeout(run, 800); } return ok; };
  document.addEventListener("visibilitychange", () => { if (state !== "ok") return; clearTimeout(timer); run(); });
  // 網站產生的 Word、圖片與 Stata、R 指令檔：照常下載，同時存一份
  const blobs = new Map(), mk = URL.createObjectURL, ck = HTMLAnchorElement.prototype.click;
  URL.createObjectURL = function (o) { const u = mk.apply(URL, arguments); if (o instanceof Blob) { blobs.set(u, o); if (blobs.size > 20) blobs.delete(blobs.keys().next().value); } return u; };
  HTMLAnchorElement.prototype.click = function () { if (state === "ok" && /\.(docx|png|do|r)$/i.test(this.download || "") && blobs.has(this.href)) put(this.download, blobs.get(this.href)).catch(() => {}); return ck.apply(this, arguments); };

  draw();
  if (HAS) (async () => {
    try { dir = await kv("readonly", s => s.get("folder")) || null; } catch (e) {}
    if (!dir) { state = "none"; return draw(); }
    let p = ""; try { p = await dir.queryPermission({ mode: "readwrite" }); } catch (e) {}
    if (p !== "granted") { state = "ask"; return draw(); }
    run();
  })();
  return { replace, flush, unlink, linked: () => !!dir, ok: () => state === "ok" };
})();
