// طلاب المعلّم: محفوظون لكل صف ولكل شعبة، على جهازه فقط وتحت حسابه (الأسماء لا تُرسل إلى الخادم)
// + قالب Excel للتعبئة والاستيراد. قراءة الملف تتم داخل المتصفح بلا مكتبات خارجية
(function () {
  const GN = { 7: "السابع", 8: "الثامن", 9: "التاسع", 10: "العاشر", 11: "الحادي عشر", 12: "الثاني عشر" };
  const MAX = 80, MAXSEC = 20;
  const norm = (s) => String(s == null ? "" : s).replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/[ىئ]/g, "ي").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\s+/g, " ").trim().toLowerCase();
  const cleanName = (s) => String(s == null ? "" : s).replace(/[<>{}\\]/g, "").replace(/\s+/g, " ").trim().slice(0, 80);
  const cleanSec = (s) => String(s == null ? "" : s).replace(/[<>{}\\"]/g, "").replace(/^\s*(ال)?شعب[ةه]\s*/, "").replace(/\s+/g, " ").trim().slice(0, 12);
  // «العاشر»، «10»، «الصف العاشر»، «الأول ثانوي»، «التوجيهي» → رقم الصف
  function gradeOf(v) {
    const t = norm(v).replace(/(^| )ال/g, "$1"); if (!t) return null;
    if (/حادي|اول ثانوي|(^|\D)11(\D|$)/.test(t)) return "11";
    if (/ثاني عشر|ثاني ثانوي|توجيهي|(^|\D)12(\D|$)/.test(t)) return "12";
    if (/عاشر|(^|\D)10(\D|$)/.test(t)) return "10";
    if (/سابع|(^|\D)7(\D|$)/.test(t)) return "7"; if (/ثامن|(^|\D)8(\D|$)/.test(t)) return "8"; if (/تاسع|(^|\D)9(\D|$)/.test(t)) return "9";
    return null;
  }

  // ---------- التخزين ----------
  let KEY = null;
  const read = () => { try { const d = JSON.parse(localStorage.getItem(KEY) || "null"); return d && d.g ? d : { v: 1, g: {} }; } catch (e) { return { v: 1, g: {} }; } };
  const write = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; } };
  async function init() { const s = window.NA ? await NA.session() : null; KEY = "nitajati_students_" + ((s && s.user && s.user.id) || "x"); }
  const sortS = (a, b) => a.localeCompare(b, "ar", { numeric: true });
  function grade(g) { const d = read(), x = d.g[g] || { cur: "", sec: {} }, names = Object.keys(x.sec).sort(sortS); return { cur: names.includes(x.cur) ? x.cur : names[0] || "", sec: x.sec, list: names }; }
  function mut(g, fn) { const d = read(), x = d.g[g] || (d.g[g] = { cur: "", sec: {} }); fn(x); return write(d); }
  const setNames = (g, s, names) => mut(g, (x) => { x.sec[s] = names.slice(0, MAX); x.cur = s; });
  const select = (g, s) => mut(g, (x) => { x.cur = s; });
  const rename = (g, a, b) => mut(g, (x) => { x.sec[b] = x.sec[a] || []; if (a !== b) delete x.sec[a]; x.cur = b; });
  const remove = (g, s) => mut(g, (x) => { delete x.sec[s]; if (x.cur === s) x.cur = ""; });

  // ---------- قراءة xlsx / csv ----------
  async function unzip(buf) {
    const v = new DataView(buf), n = buf.byteLength; let e = -1;
    for (let i = n - 22; i >= Math.max(0, n - 65600); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error("bad"); const cnt = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true); const files = {}, td = new TextDecoder();
    for (let i = 0; i < cnt && p + 46 <= n && v.getUint32(p, true) === 0x02014b50; i++) {
      const nl = v.getUint16(p + 28, true), name = td.decode(new Uint8Array(buf, p + 46, nl));
      files[name] = { m: v.getUint16(p + 10, true), cs: v.getUint32(p + 20, true), us: v.getUint32(p + 24, true), o: v.getUint32(p + 42, true) };
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return { names: Object.keys(files), async text(name) {
      const f = files[name]; if (!f) return ""; if (f.us > 3e7) throw new Error("big");
      const st = f.o + 30 + v.getUint16(f.o + 26, true) + v.getUint16(f.o + 28, true), b = new Uint8Array(buf, st, f.cs); if (f.m === 0) return td.decode(b);
      if (typeof DecompressionStream === "undefined") throw new Error("old");
      const rd = new Blob([b]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), parts = []; let len = 0;
      for (;;) { const r = await rd.read(); if (r.done) break; len += r.value.length; if (len > 3e7) { rd.cancel(); throw new Error("big"); } parts.push(r.value); }
      return new Blob(parts).text(); } };
  }
  const els = (n, t) => [...n.getElementsByTagNameNS("*", t)];
  const txt = (n) => els(n, "t").filter((x) => !(x.parentNode && x.parentNode.localName === "rPh")).map((x) => x.textContent).join("");
  async function readXlsx(buf) {
    const z = await unzip(buf), xml = (t) => new DOMParser().parseFromString(t, "application/xml");
    const ss = z.names.includes("xl/sharedStrings.xml") ? els(xml(await z.text("xl/sharedStrings.xml")), "si").map(txt) : [], out = [];
    for (const nm of z.names.filter((x) => /^xl\/worksheets\/[^/]+\.xml$/.test(x)).sort((a, b) => a.localeCompare(b, "en", { numeric: true })).slice(0, 12)) {
      out.push(els(xml(await z.text(nm)), "row").slice(0, 5000).map((r) => { const row = []; els(r, "c").forEach((c, k) => {
        const ref = /^([A-Z]+)/.exec(c.getAttribute("r") || ""), col = ref ? [...ref[1]].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1 : k; if (col > 60) return;
        const t = c.getAttribute("t"), val = els(c, "v")[0]; row[col] = t === "inlineStr" ? txt(c) : t === "s" ? ss[+(val && val.textContent)] || "" : val ? val.textContent : ""; }); return Array.from(row, (x) => x || ""); }));
    }
    return out;
  }
  function readCsv(buf) {
    let t = new TextDecoder("utf-8").decode(buf); if (t.includes("\uFFFD")) t = new TextDecoder("windows-1256").decode(buf);
    return [t.replace(/^\uFEFF/, "").split(/\r?\n/).slice(0, 5000).map((l) => (l.match(/("([^"]|"")*"|[^,;\t]*)([,;\t]|$)/g) || []).map((c) => c.replace(/[,;\t]$/, "").replace(/^"|"$/g, "").replace(/""/g, '"').trim()))];
  }

  // ---------- فهم الجدول ----------
  // يتعرّف على أعمدة الصف والشعبة والاسم من العناوين. ملف بلا عمود صف أو شعبة يُعتمد له الصف والشعبة المفتوحان الآن
  function parse(rows, def) {
    let hi = -1, cN = [], cG = -1, cS = -1;
    for (let i = 0; i < Math.min(rows.length, 20); i++) {
      const h = rows[i].map(norm), full = h.findIndex((x) => /^(ال)?اسم( (ال)?(طالب|طالبه|كامل|رباعي|طلبه).*)?$|^اسماء (ال)?طلبه$/.test(x));
      const parts = h.map((x, k) => (/اسم (ال)?(اول|اب|جد|عايله|اخير)|^(ال)?(اب|جد|عايله|كنيه)$/.test(x) ? k : -1)).filter((k) => k >= 0);
      if (full >= 0 || parts.length > 1) { hi = i; cN = parts.length > 1 ? parts : [full]; cG = h.findIndex((x) => /^(ال)?(صف|مرحله)/.test(x)); cS = h.findIndex((x) => /^(ال)?شعبه/.test(x)); break; }
    }
    if (hi < 0) {   // بلا عناوين: العمود الأكثر أسماءً عربية
      const sc = []; rows.forEach((r) => r.forEach((c, k) => { if (/^[\u0621-\u064A][\u0621-\u0652 .'-]+ [\u0621-\u0652 .'-]+$/.test(String(c).trim()) && !gradeOf(c)) sc[k] = (sc[k] || 0) + 1; }));
      const best = sc.reduce((b, n, k) => (n > (sc[b] || 0) ? k : b), 0); if (!sc[best]) return { items: [], bad: 0, err: 0 }; cN = [best];
    }
    // قالبنا: الصف والشعبة مختاران فوق العناوين. نعتمدهما لأي سطر فيه اسم وخانة صفّه أو شعبته فارغة
    let tg = "", ts = ""; if (hi > 0 && cG >= 0) rows.slice(0, hi).forEach((r) => { if (gradeOf(r[cG]) && !/اختر/.test(String(r[cG]))) { tg = String(r[cG]); ts = cS >= 0 ? cleanSec(r[cS]) : ""; } });
    const items = []; let bad = 0, err = 0;
    rows.slice(hi + 1).forEach((r) => {
      if (cN.some((k) => /^#(REF|N\/A|VALUE|NAME|DIV)/i.test(String(r[k] || "").trim()))) { err++; return; }   // معادلة مكسورة من اللصق
      const name = cleanName(cN.map((k) => r[k] || "").join(" ")); if (name.length < 3 || /^\d+$/.test(name)) return;
      const gv = cG >= 0 ? String(r[cG] || "").trim() || tg : "", g = gv ? gradeOf(gv) : def.g; if (!g) { bad++; return; }
      let s = cS >= 0 ? cleanSec(r[cS]) || ts : ""; if (!s) s = cS < 0 && g === def.g ? def.s || "أ" : "أ";
      items.push({ g, s, name });
    });
    return { items, bad, err, full: hi >= 0 && cG >= 0 && cS >= 0 };
  }
  async function readFile(file, def) {
    if (file.size > 5 * 1024 * 1024) throw new Error("الملف كبير — الحد 5 ميجا.");
    if (/\.xls$/i.test(file.name)) throw new Error("هذه صيغة Excel قديمة. افتح الملف واحفظه بصيغة xlsx، أو انسخ عمود الأسماء والصقه.");
    const buf = await file.arrayBuffer(); let sheets;
    try { sheets = /\.csv$/i.test(file.name) ? readCsv(buf) : await readXlsx(buf); }
    catch (e) { throw new Error(e.message === "old" ? "متصفحك قديم ولا يقرأ ملفات Excel — انسخ الأسماء والصقها." : "تعذّر قراءة الملف — تأكّد أنه ملف Excel بصيغة xlsx."); }
    // ملف فيه ورقة لكل شعبة (قالبنا): نجمع أوراقه كلها. غير ذلك: الورقة الأكثر أسماءً
    const all = sheets.map((rows) => parse(rows, def)), full = all.filter((r) => r.full && r.items.length); let best = { items: [], bad: 0 };
    if (full.length > 1) best = { items: full.flatMap((r) => r.items), bad: full.reduce((a, r) => a + r.bad, 0) }; else all.forEach((r) => { if (r.items.length > best.items.length) best = r; });
    const err = all.reduce((a, r) => a + (r.err || 0), 0), one = best.items.filter((x) => !/\s/.test(x.name)).length;
    if (err && err >= best.items.length) throw new Error("الأسماء في ملفك ظهرت ‎#REF!‎ لأنها نُسخت كمعادلات. انسخ عمود الأسماء من جديد، ثم في القالب: كبسة يمين ← لصق القيم.");
    if (best.items.length > 2 && one > best.items.length * 0.6) throw new Error("عمود «اسم الطالب» فيه كلمات مفردة مثل الجنسية، وليس أسماء. تأكّد أنك لصقت عمود الأسماء.");
    if (!best.items.length) throw new Error("لم نجد أسماء في الملف. استعمل القالب، أو تأكّد أن عمود الأسماء عنوانه «اسم الطالب».");
    return best;
  }
  // تجميع حسب الصف والشعبة، وفصل الصفوف التي ليست من صفوف المعلّم
  function group(items, mine) {
    const m = {}, skip = {}; items.forEach((x) => { if (!mine.includes(x.g)) { skip[x.g] = (skip[x.g] || 0) + 1; return; } const k = x.g + "|" + x.s, a = m[k] || (m[k] = { g: x.g, s: x.s, names: [], seen: {} }); const n = norm(x.name); if (!a.seen[n]) { a.seen[n] = 1; a.names.push(x.name); } });
    return { groups: Object.values(m).sort((a, b) => a.g - b.g || sortS(a.s, b.s)), skip };
  }
  function apply(groups, replace) {
    let cut = 0; const d = read();
    groups.forEach(({ g, s, names }) => { const x = d.g[g] || (d.g[g] = { cur: "", sec: {} }); if (!x.sec[s] && Object.keys(x.sec).length >= MAXSEC) { cut += names.length; return; }
      const old = replace ? [] : x.sec[s] || [], have = new Set(old.map(norm)), all = old.concat(names.filter((n) => !have.has(norm(n)))); cut += Math.max(0, all.length - MAX); x.sec[s] = all.slice(0, MAX); if (!x.cur) x.cur = s; });
    return { ok: write(d), cut };
  }

  // ---------- القالب ----------
  // القالب ملف جاهز: يختار الصف والشعبة والعدد من قوائم فوق العناوين، فيمتلئ عمودا الصف والشعبة وحدهما (ورقة لكل شعبة)
  function template() { const a = document.createElement("a"); a.href = "assets/students-template.xlsx?v=1"; a.download = "قالب الطلاب - نتاجاتي.xlsx"; document.body.appendChild(a); a.click(); a.remove(); }
  // نسخة احتياطية من طلابه المحفوظين، تُستورد على جهاز آخر
  const XU = "https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js", XI = "sha384-OUW9euuUyxyHcAhTqbhI+Iyb8LMssXt/cpz0yXhs9UWG2/R/uaWdakx/4cfww7Vb";
  const lib = () => window.XLSX ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = XU; s.integrity = XI; s.crossOrigin = "anonymous"; s.onload = ok; s.onerror = () => no(new Error("تعذّر تجهيز القالب — تحقّق من الإنترنت.")); document.head.appendChild(s); });
  async function exportAll(mine) {
    await lib(); const X = window.XLSX, rows = [["الصف", "الشعبة", "اسم الطالب"]];
    mine.forEach((g) => { const x = grade(g); x.list.forEach((s) => x.sec[s].forEach((nm) => rows.push([GN[g], s, nm]))); });
    const ws = X.utils.aoa_to_sheet(rows); ws["!cols"] = [{ wch: 16 }, { wch: 10 }, { wch: 44 }]; ws["!views"] = [{ RTL: true }];
    ["A1", "B1", "C1"].forEach((c) => { ws[c].s = { font: { bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "06402A" } }, alignment: { horizontal: "center" } }; });
    const wb = X.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] }; X.utils.book_append_sheet(wb, ws, "الطلاب"); X.writeFile(wb, "طلابي - نتاجاتي.xlsx");
  }
  window.Roster = { init, grade, setNames, select, rename, remove, readFile, group, apply, template, exportAll, gradeOf, cleanSec, cleanName, parse, GN, MAX, MAXSEC };
})();
