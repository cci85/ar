// 找出文內引用與參考文獻，並互相比對（講義主題 21 第四節）。只比對第一位作者（有寫時加上第二位）與年份
const Cite = (() => {
  const YR = "(?:(?:1[89]|20)\\d{2}[a-z]?|n\\.d\\.|in press|付印中|無日期)", CJK = "\u4e00-\u9fff", t = s => String(s == null ? "" : s).trim();
  const norm = s => String(s || "").replace(/[\uff10-\uff19\uff21-\uff3a\uff41-\uff5a\uff06]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[\u00a0\u3000\t]/g, " ").replace(/[\u200b\ufeff\u00ad]/g, "").replace(/\r/g, "");
  const key = s => t(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[.’'‘`]/g, "").replace(/[-‐‑]/g, " ").replace(/\s+/g, " ").trim(), isC = s => new RegExp(`[${CJK}]`).test(s);
  const HEAD = /^\s*(?:第?[一二三四五六七八九十\d]+[章、.]?\s*)?(參考文獻|參考書目|references?|bibliography)\s*[：:]?\s*$/i;

  /* 作者：first 第一位、second 第二位（只有兩位作者或看得出來時） */
  function names(s) {   // 引用裡的作者字串
    let x = t(s).replace(/^(?:[，,、;；]|and\b|&)\s*/i, "").replace(/[，,、]\s*$/, ""); const al = /(?:\bet al\.?|等(?:人|學者)?)\s*$/.test(x); x = t(x.replace(/[，,]?\s*(?:\bet al\.?|等(?:人|學者)?)\s*$/, ""));
    if (isC(x) && !/[A-Za-z]/.test(x)) { const c = cjk(x); return { first: c[0], second: c[1] || "", al }; }
    const p = x.split(/\s*,\s*(?:&|and\b)?\s*|\s*(?:&|與|和|及)\s*|\s+and\s+/).map(t).filter(Boolean); return { first: p[0] || "", second: p[1] || "", al };
  }
  function cjk(x) { const p = x.replace(/\s+/g, "").split(/[、，,&]/).filter(Boolean), o = []; p.forEach(y => { const m = y.match(/^(.{2,4}?)[與和及](.{2,4})$/); m ? o.push(m[1], m[2]) : o.push(y.replace(/^[與和及](?=.{2})/, "")); }); return o; }

  /* 參考文獻 */
  const YP = new RegExp(`[（(]\\s*(${YR})(?:\\s*[,，][^（()）]*)?\\s*[)）]`, "i");
  function refs(raw) {
    const E = []; let cur = null; const has = s => { const m = YP.exec(s); return m && m.index < 400; };
    norm(raw).split("\n").forEach(l => {
      const blank = !t(l); l = t(l).replace(/^(?:\[\d+\]|\d{1,3}[.、)]\s|[•\-*]\s)\s*/, ""); if (blank) { if (cur && has(cur.s)) cur = null; return; }
      if (HEAD.test(l) || /^[（(]?[一二三四1-4]?[、.)）]?\s*(中文|英文|西文|外文|網路)(部分|文獻|參考文獻|資料)?\s*[：:]?$/.test(l)) { cur = null; return; }
      const m = YP.exec(l), start = (m && m.index > 0 && m.index < 400) || /^[A-ZÀ-Þ][\p{L}'’\- ]*,\s*(?:[A-ZÀ-Þ]\.|[A-ZÀ-Þ][a-z]+)/u.test(l);
      const full = cur && has(cur.s) && !m && ((isC(l[0]) && (!isC(cur.s[0]) || /。$/.test(cur.s))) || (/(?:\d\.|https?:\S+)$/.test(cur.s) && /^[A-ZÀ-Þ]/.test(l)));   // 前一筆已經結束，這一筆沒有年份
      if (!cur || full || (start && has(cur.s))) { cur = { s: l }; E.push(cur); } else cur.s += (isC(cur.s.slice(-1)) ? "" : " ") + l;
    });
    return E.map(({ s }) => {
      const m = YP.exec(s); if (!m || !m.index || m.index > 400) return { s, bad: true };
      const a = t(s.slice(0, m.index)).replace(/[.。，,]$/, ""); let first, second = "";
      if (isC(a) && !/^[A-Za-z]/.test(a)) { const c = cjk(a.replace(/[（(].*$/, "")); first = c[0]; second = c[1] || ""; }
      else { const p = a.split(/\s*,\s*/); first = p[0]; const r = a.slice(p[0].length).match(/^,\s*(?:[^,&]|\b[A-Z]\.)*?(?:,\s*(?:&|and\b)?|\s*&|\s+and\b)\s*([\p{L}][\p{L}'’\- ]+?)\s*,/u); if (r) second = r[1]; }
      return { s, first: t(first), second: t(second), y: m[1].toLowerCase(), many: isC(a) && !/^[A-Za-z]/.test(a) ? cjk(a).length : (a.match(/,\s*[A-Z]\./g) || []).length };
    });
  }

  const org = f => key(f).split(" ").filter(w => !/^(of|the|and|for|&)$/.test(w)).map(w => w[0]).join("");
  // 引用的作者是否為這筆文獻的第一位作者。中文可能連著前面的字（「根據王大明」），所以只比對結尾；英文比對完整的字
  const eq = (c, r) => { const a = key(c), b = key(r); if (!a || !b) return false; if (a === b) return true; if (isC(b)) return a.replace(/ /g, "").endsWith(b.replace(/ /g, "")); return (" " + a).endsWith(" " + b) || (" " + b).endsWith(" " + a) || (/^[A-Z]{2,8}$/.test(t(c)) && org(r) === a); };
  const same = (c, r) => eq(c.first, r.first) && (!c.second || c.al || !r.second || eq(c.second, r.second) || eq(r.second, c.second)), yr = (c, r) => c.y.replace(/無日期/, "n.d.") === r.y.replace(/無日期/, "n.d.");

  /* 文內引用 */
  const CAP = "(?:(?:van|von|de|der|den|la|le|di|da|del|dos|du|bin|al|el|ten|ter)\\s+)*[A-ZÀ-Þ][\\p{L}'’\\-]*", ORG = `${CAP}(?:\\s+(?:(?:of|for|the)\\s+)*${CAP}){0,6}`;
  const EN = new RegExp(`(?:(${CAP}(?:\\s*,\\s*${CAP})*\\s*,?\\s*(?:&|and|與|和|及)\\s*${CAP})|(${ORG})\\s*,?\\s*(?:et al\\.?|等(?:人|學者)?)|(${ORG}))(?:['’]s)?\\s*$`, "u");
  const LEAD = /^(?:In|As|The|See|By|While|Although|Though|Following|According to|According|Both|Like|Since|When|For|From|And|But|Thus|However|Recently|Similarly|To|With|Because|Also|Moreover|Furthermore|Finally|If|Unlike|After|Before|On|Then|Yet|Whereas)\s*,?\s+/;
  const CLEAD = /^.*(?:根據|依據|依照|依|參考|參照|例如|如|引用|採用|採|使用|學者|以及|研究|整理自|修改自|認為|指出|由|而|但|在|是|即|對|自|從|像|的|，|,|。|：|「|」)(?=.{2})/;
  function before(s, R) {   // 年份括號前面的作者
    const e = EN.exec(s); if (e) { let a = t(e[0]).replace(/['’]s$/, ""); while (LEAD.test(a)) a = a.replace(LEAD, ""); return a && !/^(Table|Figure|Study|Model|Note|Hypothesis|H\d*|Fig|Appendix|Chapter|Covid|COVID)$/.test(a) ? a : ""; }
    const m = s.match(new RegExp(`([${CJK}、，,\\s]{2,40}?)\\s*$`)); if (!m) return ""; const c = s.match(new RegExp(`[${CJK}、]{2,30}$`)); if (!c) return ""; const x = c[0], al = /等(?:人|學者)?$/.test(x), z = x.replace(/等(?:人|學者)?$/, "");
    // 先用參考文獻的中文作者認名字
    for (const r of R) { if (r.bad || !isC(r.first)) continue; const f = r.first.replace(/\s/g, ""), i = z.lastIndexOf(f); if (i < 0) continue; const q = z.slice(i + f.length); if (!q || /^[與和及、][^的]{2,14}$/.test(q)) return f + q + (al ? "等人" : ""); }
    const k = z.replace(CLEAD, ""), p = k.match(/([^與和及、]{2,})([與和及、].{2,12})$/); if (p) return p[1].slice(-3) + p[2] + (al ? "等人" : ""); return (k.length > 4 ? k.slice(-3) : k) + (al ? "等人" : "");
  }
  const SEC = /[，,]?\s*(?:轉?引自|as cited in|cited in)[：:\s]*/i, Y1 = new RegExp(`^\\s*(${YR})(?![\\d]|\\s*[年月/]|\\s*[-–—~～至]\\s*\\d)`, "i"), PART = new RegExp(`^(.*?)[,，]?\\s*(?<![\\d./-])(${YR})(?![\\d]|\\s*[年月/]|\\s*[-–—~～至]\\s*\\d{4})(.*)$`, "i"), MORE = new RegExp(`^\\s*[,，、]\\s*(${YR})(?!\\d)`, "i");
  function cites(raw, R) {
    let x = norm(raw), cut = false; const L = x.split("\n"), h = L.findIndex((l, i) => i > L.length * .3 && HEAD.test(l)); if (h > 0) { x = L.slice(0, h).join("\n"); cut = true; }
    x = x.replace(/[ \n]+/g, m => m.includes("\n") ? "\n" : " "); const out = [], sec = [];
    const flat = x.replace(/([A-Za-z,&.;])\n(?=[A-Za-z&(\d])/g, "$1 ").replace(/([。！？])\n/g, "$1").replace(/\n/g, "。"); const re = /[（(]([^（()）]*)[)）]/g; let m;
    const add = (a, y, i, to) => { const n = names(a); if (n.first) (to || out).push(Object.assign(n, { y: y.toLowerCase(), a: t(a), at: flat.slice(Math.max(0, i - 36), i + 24) })); return n; };
    const years = (s, a, i, to) => { let r; while ((r = MORE.exec(s))) { add(a, r[1], i, to); s = s.slice(r[0].length); } };
    const part = (p, i) => {   // 括號裡的一筆：作者, 年份
      p = t(p).replace(/^(?:參見|參閱|詳見|請見|見|例如|如|see also|see|e\.g\.|cf\.)[，,：:\s]*/i, ""); if (/personal communication|個人通訊/i.test(p)) return null; const r = PART.exec(p); if (!r) return null; const a = t(r[1]).replace(/[,，]$/, ""); if (!a || a.length > 90 || /[\d=<>]/.test(a) || !/^[\p{Lu}\u4e00-\u9fff]|^(?:van|von|de|der|den|la|le|di|da|del|al|el|ten|ter)\s/u.test(a) || (isC(a) && !/[A-Za-z]/.test(a) && a.replace(/等人?$/, "").length > 14)) return null; return { a, y: r[2], rest: r[3], i };
    };
    while ((m = re.exec(flat))) {
      const c = m[1], i = m.index, y = Y1.exec(c);
      if (y) {   // 敘述式：作者（年份）
        const a = before(flat.slice(Math.max(0, i - 120), i), R); if (!a) continue; const s = c.split(SEC);
        if (s.length > 1) { add(a, y[1], i, sec); const q = part(s[1], i); if (q) { add(q.a, q.y, i); sec[sec.length - 1] && (sec[sec.length - 1].by = `${q.a}, ${q.y}`); } } else { add(a, y[1], i); years(c.slice(y[0].length), a, i); }
        continue;
      }
      c.split(/[;；]/).forEach(p => {
        const s = p.split(SEC); if (s.length > 1) { const q = part(s[1], i), o = t(s[0]) && part(s[0], i); if (o) add(o.a, o.y, i, sec); if (q) { add(q.a, q.y, i); if (o) sec[sec.length - 1].by = `${q.a}, ${q.y}`; } return; }
        const q = part(p, i); if (q) { add(q.a, q.y, i); years(q.rest, q.a, i); }
      });
    }
    return { out, sec, cut };
  }
  const lab = c => { const a = c.a || (c.many > 2 ? c.first + (isC(c.first) ? "等人" : " et al.") : c.many === 2 && c.second ? c.first + (isC(c.first) ? "與" : " & ") + c.second : c.first); return `${a}（${c.y}）`; };

  function run(body, ref) {
    const R0 = refs(ref), R = R0.filter(r => !r.bad), C = cites(body, R), U = [];
    C.out.forEach(c => { const r = R.find(r => same(c, r) && yr(c, r)), id = r ? "r" + R.indexOf(r) : key(names(c.a).first) + "|" + key(c.second) + "|" + c.y, u = U.find(x => x.id === id); if (u) u.n++; else U.push(Object.assign({}, c, { id, n: 1, r })); });
    const used = new Set(U.map(u => u.r).filter(Boolean)), I = [], pair = new Set();
    U.filter(u => !u.r).forEach(u => {
      const free = R.filter(r => !used.has(r) && !pair.has(r)), d = free.find(r => same(u, r)), e = d ? null : free.find(r => yr(u, r) && eq(u.first, r.first)), sfx = d && R.filter(r => same(u, r) && r.y.replace(/[a-z]$/, "") === u.y.replace(/[a-z]$/, ""));
      if (d) { pair.add(d); I.push({ k: 0, a: lab(u), b: lab(d), s: d.s.slice(0, 160), m: sfx.length ? "年份後面的英文字母不同，請確認是哪一篇。" : "年份不同，請查原文確認哪一個正確。", at: u.at }); }
      else if (e) { pair.add(e); I.push({ k: 0, a: lab(u), b: lab(e), s: e.s.slice(0, 160), m: "第二位作者不同，請查原文確認。", at: u.at }); }
      else I.push({ k: 1, a: lab(u), m: "內文有引用，但是參考文獻沒有。請補上，或刪除這個引用。", at: u.at });
    });
    const same2 = r => C.sec.find(c => same(c, r) && yr(c, r));
    R.filter(r => !used.has(r) && !pair.has(r)).forEach(r => I.push({ k: 2, a: lab(r), s: r.s.slice(0, 160), m: same2(r) ? "內文只有二手引用這一篇。沒有讀過原文時，不要列在參考文獻。" : "參考文獻有，但是內文沒有引用。請刪除，或在內文補上引用。" }));
    R0.filter(r => r.bad).forEach(r => I.push({ k: 3, a: r.s.slice(0, 160), m: "讀不到這一筆的作者或年份，請自行核對。" }));
    const seen = new Set(), dup = R.filter(r => { const k = key(r.s).slice(0, 80); if (seen.has(k)) return true; seen.add(k); return false; }); dup.forEach(r => { const j = I.findIndex(x => x.k === 2 && x.s === r.s.slice(0, 160)); if (j >= 0) I[j].m = "這一筆重複了，請刪除其中一筆。"; });
    const S = []; C.sec.forEach(c => { const l = `${lab(c)}，引自 ${c.by || "？"}`; if (!S.includes(l)) S.push(l); });
    return { issues: I.sort((a, b) => a.k - b.k), sec: S, all: U.map(u => `${lab(u)}${u.n > 1 ? `，${u.n} 次` : ""}`).sort((a, b) => a.localeCompare(b)), nC: U.length, nR: R0.length, cut: C.cut };
  }
  return { run, refs, cites };
})();
if (typeof module !== "undefined") module.exports = Cite;
