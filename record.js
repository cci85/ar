// Word 研究紀錄：把各步驟的結果整理成一份 .docx（用 docx-report.js 產生檔案）
const Record = (() => {
  const L = "ABCDEF", t = s => String(s == null ? "" : s).trim();
  // 各步驟的內容：B 段落與標題、T 表格、F 圖；pic 為 false 時只留圖的說明文字（給 .md 研究紀錄用）
  async function blocks(d, pic) {
    const B = [], T = {}, F = {}; let nt = 0, nf = 0;
    const h = x => B.push({ t: "h1", x }), p = (...a) => a.forEach(x => t(x).split("\n").map(t).filter(Boolean).forEach(y => B.push({ t: "p", x: y }))), kv = (k, v) => t(v) && p(k + "：" + t(v));
    const tab = (cap, H, R) => { T[++nt] = { cap: `表${nt}　${cap}`, html: AR.tableHtml(H, R), H, R }; B.push({ t: "table", n: nt }); };
    const fig = async (st, cap) => { if (!st || Frame.NEED[st.type].some(k => !t(st[k]))) return; if (!pic) { F[++nf] = { cap: `圖${nf}　${cap}`, alt: Frame.describe(st) }; B.push({ t: "fig", n: nf }); return; } const s = Frame.svg(st), b = await Frame.png(st); F[++nf] = { png: new Uint8Array(await b.arrayBuffer()), w: s.w, h: s.h, cap: `圖${nf}　${cap}` }; B.push({ t: "fig", n: nf }); };
    const S = d.topic || {}, r = S.result || {}, k = d.keywords || {}, l = d.lit || {}, m = d.cmp || {}, c = d.conc || {};
    B.push({ t: "h0", x: "研究紀錄" }); p("姓名：　　　　　　　　學號：");
    if (c.done) { h("（一）確認後的研究問題"); p(c.rq); kv("決定", ["維持原本的問題", "修改原本的問題", "改做新的問題"][c.dec]); kv("根據的文獻", c.based); await fig(c.frame, "研究架構圖"); }
    let nh = c.done ? 1 : 0; const no = () => `（${["一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八"][nh++]}）`;
    if (d.topic || !(d.sampling || d.intro || d.method || d.exp || d.survey || d.plan || d.result || d.disc || d.cite)) { h(no() + "選題"); kv("感興趣的主題", S.topic);
    if (S.qs && S.ans) tab("選題的作答與理由", ["題目", "我的選擇", "理由"], S.qs.map((q, i) => { const a = S.ans[i] || {}; return [q.q, a.p === 4 ? "我不確定" : a.p === 5 ? a.own : a.p == null ? "" : `${L[a.p]} ${q.opts[a.p].t}`, a.why]; }));
    kv("暫定的研究問題", r.rq); kv("研究問題（英文）", r.rqEn); kv("研究情境", r.ctx); kv("值得做的理由", r.why); if (!c.done) await fig(S.frame, "暫定的研究架構圖"); }
    if (k.res) { h(no() + "關鍵字"); kv("英文關鍵字", k.res.en); kv("中文關鍵字", k.res.zh); kv("Google Scholar 檢索字串", k.res.gs); kv("加上自變數的檢索字串", k.res.gsx); kv("中文資料庫", k.res.db); if ((l.kws || []).length) kv("搜尋時發現的關鍵字", l.kws.join("；")); }
    if ((l.items || []).length) { h(no() + "文獻的挑選"); tab("文獻清單", ["文獻", "篇名", "決定", "理由"], l.items.slice().sort((a, b) => a.keep - b.keep || a.au.localeCompare(b.au)).map(x => [`${x.au}（${x.yr}）`, x.ti, ["留下", "待確認", "不要"][x.keep], x.wy])); }
    if ((m.rows || []).length) {
      const ok = m.rows.filter(x => x.ok), H = AR.colsOf(m.rows), G = (m.key || []).filter(x => x.on === 0 && !x.gone);
      h(no() + "文獻分析表"); p(`共 ${m.rows.length} 篇，由 NotebookLM 整理。${ok.length ? `其中 ${ok.length} 篇由我對照原文核實：${ok.map(x => x.ref).join("、")}。` : "尚未核實。"}${G.length ? "★ 是 key paper。" : ""}`);
      tab("文獻分析表", H.map(x => x[1]), m.rows.map(x => H.map(([f]) => AR.valOf(x, f))));
      if (G.length) tab("Key paper 與挑選原因", ["文獻", "篇名", "依據", "原因"], G.map(x => [x.ref, x.ti || "", x.b, x.r]));
    }
    if (c.mine && c.res) { const a = c.mine, z = ["已經被充分回答", "還沒有被充分回答"]; h(no() + "文獻結論"); tab("我的判斷與 NotebookLM 的查證", ["項目", "我的判斷", "NotebookLM"], [["共識", a.agree, c.res.known], ["矛盾與不足", `${a.conf} ${a.gap}`, c.res.open], ["是否已被回答", `${z[a.ans]}。${a.why}`, `${z[c.res.ans]}。${c.res.why}`]]); kv("對照之後的改變", c.reflect); }
    const y = d.hyp || {};
    if (y.done && y.fin && y.res) {
      const f = y.h.map((x, i) => y.fin[i].dec === 1 ? y.fin[i] : x), li = x => x.none ? "還沒有找到" : x.lit.join("、"); h(no() + "假說推導");
      tab("假說與理由", ["假說", "理論", "文獻", "推論"], f.map((x, i) => [`H${i + 1}：${x.t}`, x.th, li(x), x.rs]));
      tab("NotebookLM 的檢查與我的決定", ["假說", "文獻是否支持", "依據", "不一致的結果", "可用的理論", "推論還缺什麼", "決定"], y.res.map((x, i) => [`H${i + 1}`, x.v, x.b, x.c, x.t, x.g, y.fin[i].dec === 1 ? "修改" : "維持"]));
      const ch = y.h.map((x, i) => y.fin[i].dec === 1 && x.t.trim() !== f[i].t.trim() ? `H${i + 1} 原本寫的是：${x.t}` : "").filter(Boolean); p(...ch);
      p(`H${y.pi + 1} 的推導段落：`, y.para, `H${y.pi + 1}：${f[y.pi].t}`);
    }
    const g = d.method || {}, ai = (x, cap, f) => { if ((x.ai || []).length) tab(cap, ["位置", "原句", "問題", "決定"], x.ai.map(i => [f ? f(i.n) : i.n, i.s, i.q, ["要修改", "不修改"][i.dec] || "尚未決定"])); };   // 研究方法設計
    if (t(g.para) || t(g.why)) {
      h(no() + "研究方法設計");
      if (t(g.para)) p(g.para); else { kv("使用的方法", ["量化研究", "質化研究", "混合方法"][g.kind]); kv("選擇的理由", g.why); kv("量化研究問題", g.kind === 1 ? "" : g.rqN); kv("質化研究問題", g.kind ? g.rqL : ""); }
      if (t(g.con) && (g.tools || []).some(x => x !== 4)) { h(no() + "同意書初稿"); p(g.con); }
      if (t(g.para)) ai(g, "AI 對研究方法設計的檢查與我的決定");
    }
    const e = d.exp || {};   // 實驗設計
    if (t(e.para) || t(e.ctl)) {
      h(no() + "實驗設計"); if (t(e.para)) p(e.para); else kv("因子與水準", (e.F || []).filter(f => t(f.n)).map(f => `${t(f.n)}（${f.L.map(t).filter(Boolean).join("、")}）`).join("；"));
      kv("控制組看到的內容", e.ctl); kv("主動對照看到的內容", e.act); kv("還不能推論到的人、情境或時間", e.lim); if (t(e.para)) ai(e, "AI 對實驗設計的檢查與我的決定");
    }
    const u = d.survey || {};   // 問卷設計
    if (t(u.para) || (u.V || []).some(v => t(v.def))) {
      h(no() + "問卷設計"); if ((u.map || []).length) tab("構念與題項對應表", ["變數", "定義的重點", "題項", "反向題", "量表出處"], u.map); else u.V.forEach(v => { if (t(v.n)) kv(t(v.n), v.def); });
      if (t(u.para)) { p("變數測量", u.para); ai(u, "AI 對問卷設計的檢查與我的決定"); }
      if (t(u.quiz)) { h(no() + "問卷題目"); p(u.quiz); }
    }
    const a = d.sampling || {};   // 抽樣說明
    if (t(a.who) || t(a.para)) {
      h(no() + "抽樣說明"); if (!c.done && !t(r.rq)) kv("研究問題", a.rq);
      if (t(a.para)) p(a.para); else { kv("研究什麼樣的人", a.who); kv("在哪裡", a.where); kv("什麼時候", a.time); kv(a.list === 0 ? "使用的名單" : "招募的管道", a.src); kv("可能漏掉的人", a.miss); }
    }
    const an = d.plan || {}, al = (an.list || []).concat(t(an.para) && !((an.f || {})[an.id] || {}).demo ? [{ n: an.now, para: an.para }] : []);   // 選擇分析方法
    if (al.length) { h(no() + "資料分析方法"); al.forEach(x => p(`${t(x.n)}：${t(x.para)}`)); ai(an, "AI 對分析方法的檢查與我的決定"); }
    const w = d.intro || {};   // 緒論寫作
    if (t(w.para) || t(w.scope) || t(w.now)) {
      h(no() + "緒論初稿"); if (!c.done && !t(r.rq) && !t(a.rq)) kv("研究問題", w.rq);
      if (t(w.para)) p(w.para); else { kv("研究對象", w.who); kv("研究範圍", w.scope); kv("不包含", w.out); kv("已經知道的", w.known); kv("文獻", w.knownRef); kv("不一致或較少研究的", w.gap); kv("文獻", w.gapRef); kv("研究背景", w.now); kv("理論上的幫助", w.th); kv("實務上的幫助", w.pr); }
      if (t(w.para)) ai(w, "AI 對緒論的檢查與我的決定", n => `第${n}段`);
    }
    const z = d.result || {};   // 結果寫作
    if (t(z.para) || (z.rows || []).length) {
      h(no() + "研究結果初稿"); p(z.para); if ((z.rows || []).length) tab("統計數字的核對", ["假說", "發現", "統計結果", "核對"], z.rows);
      if ((z.caps || []).length) tab("表與圖的標題和註解", ["標題", "註解"], z.caps); if (t(z.para)) ai(z, "AI 對研究結果的檢查與我的決定");
    }
    const o = d.disc || {};   // 討論寫作
    if (t(o.para) || (o.H || []).some(x => t(x.why))) {
      h(no() + "討論初稿"); if (t(o.para)) { p(o.para); ai(o, "AI 對討論的檢查與我的決定"); }
      else { kv("研究目的", o.aim); o.H.forEach(x => { kv("發現", x.find); kv("可能的原因", x.why); }); if (!o.noMore) kv("補充分析", o.more); }
    }
    const q = (d.cite || {}).res;   // 引用核對
    if (q) {
      h(no() + "引用核對"); p(`內文找到 ${q.nC} 篇引用，參考文獻有 ${q.nR} 筆，${q.issues.length ? `有 ${q.issues.length} 個地方需要確認。` : "全部對得起來。"}`);
      if (q.issues.length) tab("引用核對的結果與我的處理", ["文獻", "問題", "處理"], q.issues.map(x => [x.b ? `內文 ${x.a}；參考文獻 ${x.b}` : x.a, x.m, ["已經修正", "沒有問題"][x.dec] || "尚未處理"])); if (q.sec.length) kv("二手引用", q.sec.join("；"));
    }
    return { B, T, F };
  }
  const build = async d => { const { B, T, F } = await blocks(d, true); return DocxReport.docx(B, T, F); };
  async function download() {
    const b = await build(AR.load()), a = document.createElement("a"), d = new Date(), z = n => String(n).padStart(2, "0");
    a.href = URL.createObjectURL(b); a.download = `研究紀錄_${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}.docx`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  return { download, blocks };
})();
