// 學術研究工具箱共用程式：進度存取、進度檔、複製、解析 AI 回覆
const AR = (() => {
  const KEY = "ar-progress-v1";   // 與行銷研究工具箱同一網域，鍵名要分開
  let mem = {};
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return mem; } };
  const save = d => { mem = d; try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; } };
  const clear = () => { mem = {}; try { localStorage.removeItem(KEY); } catch (e) {} };

  function download() {
    const a = document.createElement("a"), d = new Date(), p = n => String(n).padStart(2, "0");
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: "ar", v: 1, data: load() }, null, 1)], { type: "application/json" }));
    a.download = `學術研究工具箱進度_${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.json`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  async function read(file) {
    let o; try { o = JSON.parse(await file.text()); } catch (e) { return false; }
    if (!o || o.app !== "ar" || !o.data || typeof o.data !== "object") return false;
    save(o.data); return true;
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
    const t = document.createElement("textarea"); t.value = text; t.style.cssText = "position:fixed;opacity:0";
    document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (e) {} t.remove(); return ok;
  }

  const clean = t => String(t || "").replace(/\r/g, "").replace(/\*\*|__|`/g, "").replace(/\u00a0/g, " ");
  // 5 題選擇題：有沒有換行都能讀。回傳 { qs:[{q,opts:[{t,eg}]}|null ×5], isPrompt }
  function parseQuiz(raw) {
    const txt = clean(raw), qs = [null, null, null, null, null];
    if (/\[題目\]|輸出格式（題與題/.test(txt)) return { qs, isPrompt: true };
    const num = { "１": 1, "２": 2, "３": 3, "４": 4, "５": 5, "一": 1, "二": 2, "三": 3, "四": 4, "五": 5 };
    const re = /第\s*([1-5１-５一二三四五])\s*題\s*[：:]/g, hits = []; let m;
    while ((m = re.exec(txt))) hits.push({ n: +m[1] || num[m[1]], a: m.index, b: re.lastIndex });
    hits.forEach((h, i) => {
      const s = " " + txt.slice(h.b, hits[i + 1] ? hits[i + 1].a : txt.length).replace(/[#>\s]+$/, "");
      const pos = []; let from = 0;
      for (const L of "ABCD") {
        const r = new RegExp("(^|[^A-Za-z0-9])" + L + "\\s*[：:]\\s*", "g"); r.lastIndex = from;
        const k = r.exec(s); if (!k) break;
        pos.push([k.index + k[1].length, r.lastIndex]); from = r.lastIndex;
      }
      if (pos.length < 4) return;
      const tidy = x => x.replace(/^[\s\-*•#]+|[\s\-*•#]+$/g, "").replace(/\s*\n\s*/g, " ");
      const opts = pos.map((p, j) => {
        let x = s.slice(p[1], j < 3 ? pos[j + 1][0] : s.length);
        if (j === 3) x = x.split(/\n\s*\n/)[0];
        const cut = x.search(/[｜|]/);
        return cut < 0 ? { t: tidy(x), eg: "" } : { t: tidy(x.slice(0, cut)), eg: tidy(x.slice(cut + 1)) };
      });
      const q = tidy(s.slice(0, pos[0][0]));
      if (q && opts.every(o => o.t)) qs[h.n - 1] = { q, opts };
    });
    return { qs, isPrompt: false };
  }
  // 補問後的結果：同一項出現多次時取最後一次（學生可能貼上整段對話）
  function parseResult(raw) {
    const txt = clean(raw), out = {}, KEYS = { "研究情境": "ctx", "研究問題": "rq", "研究問題（英文）": "rqEn", "依變數": "dv", "值得做的理由": "why", "問題類型": "type", "自變數": "X", "中介變數": "Me", "調節變數": "Mo", "群體1": "G1", "群體2": "G2" };
    const re = /(研究情境|研究問題\s*[（(]\s*英文\s*[)）]|研究問題|依變數|值得做的理由|問題類型|自變數|中介變數|調節變數|群體\s*[12])\s*[：:]/g, hits = []; let m;
    while ((m = re.exec(txt))) hits.push({ k: KEYS[/英文/.test(m[1]) ? "研究問題（英文）" : m[1].replace(/\s/g, "")], a: m.index, b: re.lastIndex });
    hits.forEach((h, i) => {
      const v = txt.slice(h.b, hits[i + 1] ? hits[i + 1].a : txt.length).trim().split("\n")[0].replace(/[\s\-*•]+$/, "").trim();
      if (v && !/^[…\.]+$/.test(v)) out[h.k] = v;
    });
    return out;
  }
  // 第2步關鍵字：以【名稱】分項，有沒有換行都能讀
  function parseKw(raw) {
    const txt = clean(raw).replace(/[“”]/g, '"'), out = {}, KEYS = [[/^英文關鍵字/, "en"], [/^中文關鍵字/, "zh"], [/^Google\s*Scholar\s*Labs/i, "labs"], [/^Google\s*Scholar\s*加/i, "gsx"], [/^Google\s*Scholar/i, "gs"], [/^中文資料庫/, "db"]];
    if (/只輸出以下各行/.test(txt)) return { isPrompt: true };
    const hits = [...txt.matchAll(/【([^】]+)】/g)];
    hits.forEach((h, i) => { const f = KEYS.find(x => x[0].test(h[1].trim())); if (!f) return;
      const v = txt.slice(h.index + h[0].length, hits[i + 1] ? hits[i + 1].index : txt.length).trim().split(/\n\s*\n/)[0].replace(/\s*\n\s*/g, " ").replace(/^[：:\s]+|[\s\-*•#]+$/g, ""); if (v && !/^…+$/.test(v)) out[f[1]] = v; });
    return out;
  }
  function aiLinks(p) {
    p.append("開啟：");
    [["ChatGPT", "https://chatgpt.com/"], ["Gemini", "https://gemini.google.com/app"], ["Claude", "https://claude.ai/new"]].forEach(([n, u], i) => { const a = Object.assign(document.createElement("a"), { href: u, target: "_blank", rel: "noopener", textContent: n }); if (i) p.append("、"); p.append(a); });
  }
  return { parseKw, aiLinks, load, save, clear, download, read, copy, parseQuiz, parseResult };
})();
