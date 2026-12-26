// تنزيل ملفات الخطة والتحليل والتحضير PDF بضغطة واحدة: قالب جاهز (خانات المعلم فيه فارغة) + بيانات المعلم تُكتب فوقه في المتصفح.
// المتصفح يرسم النص بخط الملفات نفسه (وصل الحروف العربية صحيح) كصورة شفافة دقيقة. مكتبة pdf-lib تُحمَّل عند طلب التنزيل فقط.
// pdf-lib 1.17.1 — Copyright (c) 2019 Andrew Dillon, MIT License
(function () {
  const url = (f) => new URL("assets/" + f, location.href).href, FAM = "DocPdfNaskh";
  const EM = 80;         // دقة الرسم: 80 بكسل لكل مقاس خط، فخط 10 يُطبع بدقة 576 نقطة في الإنش وخط 15 بدقة 384
  const MID = 0.2175;    // السطر الأساس ينزل عن منتصف السطر بهذه النسبة من مقاس الخط (نفس الرقم في build.py)
  const INK = 1.46;      // أقصى ارتفاع لحبر سطر واحد بالنسبة لمقاسه: من همزة الألف إلى نقطتي الياء
  const say = (t) => { throw new Error(t); };

  // ---------- التحميل عند الحاجة ----------
  const once = (f) => { let p = null; return () => p || (p = f().catch((e) => { p = null; throw e; })); };   // لو فشل التحميل نحاول من جديد في المرة القادمة
  const limit = (p, t) => { let h; return Promise.race([p, new Promise((_, no) => { h = setTimeout(no, 45000); })]).then((v) => { clearTimeout(h); return v; }, () => { clearTimeout(h); say(t); }); };
  const lib = once(() => limit(window.PDFLib ? Promise.resolve() : new Promise((ok, no) => {
    const s = document.createElement("script"); s.src = url("pdf-lib.min.js?v=1"); s.onload = () => (window.PDFLib ? ok() : no()); s.onerror = () => { s.remove(); no(); }; document.head.append(s);
  }), "تعذّر تحميل أداة PDF. تأكد من الإنترنت وحاول مرة ثانية."));
  const font = once(() => limit(Promise.all([["naskh-r.woff?v=1", "400"], ["naskh-b.woff?v=1", "700"]].map(([f, w]) => new FontFace(FAM, `url("${url(f)}") format("woff")`, { weight: w }).load().then((x) => document.fonts.add(x)))),
    "تعذّر تحميل خط الملفات. تأكد من الإنترنت وحاول مرة ثانية."));
  const warm = () => Promise.all([lib(), font()]).then(() => {});

  // ---------- النص ----------
  const tidy = (v) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f§]/g, " ").replace(/\s+/g, " ").trim();
  // §PN:16§ اسم المدير أو 16 نقطة، §S3§ الشعبة الثالثة أو ست نقاط، والباقي نص جاهز من الخادم
  const fill = (t, w) => tidy(t.replace(/§([A-Z]+)(\d?)(?::(\d+))?§/g, (_, k, i, n) => (k === "S" ? tidy((w.S || [])[i - 1]) || "......" : tidy(w[k]) || ".".repeat(+n || 0))));
  let C, X; const wide = new Map();   // لوحة الرسم، وعرض كل نص بمقاس خط 1
  const pen = (b, c) => { if (!C) { C = document.createElement("canvas"); X = C.getContext("2d", { willReadFrequently: true }); } X.font = `${b ? 700 : 400} ${EM}px ${FAM}`; X.direction = "rtl"; X.textAlign = "right"; X.textBaseline = "alphabetic"; X.fillStyle = c || "#000"; };
  function size(t, b) { const k = b + t; if (!wide.has(k)) { pen(b); const m = X.measureText(t); wide.set(k, Math.max(m.width, m.actualBoundingBoxLeft + m.actualBoundingBoxRight) / EM); } return wide.get(k); }
  // سطر واحد بمقاسه، ثم يصغر حتى 70%، ثم سطران إن اتسعت الخانة. وفي كل الأحوال لا يخرج عن حدودها
  function lay(t, q) {
    const f = Math.min(q.s, q.w / size(t, q.b)); if (f >= q.s * 0.7) return [[t, f, 0]];
    let m = null; const W = t.split(" ");
    for (let i = 1; i < W.length; i++) { const a = W.slice(0, i).join(" "), z = W.slice(i).join(" "), w = Math.max(size(a, q.b), size(z, q.b)); if (!m || w < m.w) m = { a, z, w }; }
    const g = m ? Math.min(q.s, q.w / m.w, q.h / (INK + 1.25)) : 0; if (g <= f) return [[t, f, 0]];
    const d = Math.min(g * q.lh / q.s, q.h - g * INK) / 2; return [[m.a, g, -d], [m.z, g, d]];
  }
  function ink(t, b, c) {   // يرسم السطر مرة واحدة على لوحة شفافة، والأبعاد حول نهايته اليمنى وسطره الأساس (نسبة من مقاس الخط)
    pen(b, c); const m = X.measureText(t), up = (v) => Math.ceil(v) + 2, l = up(m.actualBoundingBoxLeft), r = up(m.actualBoundingBoxRight), u = up(m.actualBoundingBoxAscent), d = up(m.actualBoundingBoxDescent);
    C.width = l + r; C.height = u + d; pen(b, c); X.fillText(t, l, u); if (X.getImageData(0, 0, 1, 1).data[3] > 9) say("متصفحك يمنع كتابة الأسماء على الملف. افتح الموقع في Chrome أو Edge أو Safari وحاول مرة ثانية.");   // متصفحات منع التتبع تعيد صورة عشوائية بدل الرسم
    return { png: C.toDataURL("image/png"), n: m.width / EM, l: l / EM, r: r / EM, u: u / EM, d: d / EM };
  }

  // ---------- الملف ----------
  const raw = (p) => { if (typeof p !== "string") return p instanceof Uint8Array ? p : new Uint8Array(p); const s = atob(p), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return b; };
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const rest = () => new Promise((r) => { if (!document.hidden) return setTimeout(r); const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });   // نترك المتصفح يرسم شريط التقدم. المؤقّت بطيء جدًا في التبويب المخفي
  // d.over: {رقم الصفحة: صورة JPEG} لصفحات عدّلها المعلم في نافذة العرض. who.wm: اسمه خفيفًا خلف كل صفحة
  async function make(docs, who, onProgress) {
    if (!docs || !docs.length) say("اختر ملفًا واحدًا على الأقل."); const step = (i) => { if (onProgress) onProgress(i, docs.length); };
    step(0); await warm();
    const L = window.PDFLib, out = await L.PDFDocument.create({ updateMetadata: false }), cx = out.context, pics = new Map(), seen = new Map(), N = L.PDFName.of("XObject");
    for (let i = 0; i < docs.length; i++) {
      const d = docs[i], w = Object.assign({}, who, d.who), over = d.over || {}; let P;
      try { const src = await L.PDFDocument.load(raw(d.pdf), { updateMetadata: false, parseSpeed: Infinity }), all = src.getPageIndices(), got = await out.copyPages(src, all.filter((k) => !over[k])); P = all.map((k) => (over[k] ? null : got.shift()));
        for (const k of all) if (over[k]) { const { width, height } = src.getPage(k).getSize(), im = await out.embedJpg(over[k]); P[k] = L.PDFPage.create(out); P[k].setSize(width, height); P[k].drawImage(im, { x: 0, y: 0, width, height }); P[k].shot = true; } } catch (e) { say("تعذّر فتح الملف" + (d.title ? " «" + d.title + "»" : "") + ". حدّث الصفحة وحاول مرة ثانية."); }
      P.forEach((p) => { out.addPage(p); const R = p.node.Resources(), O = R && R.lookup(N); if (p.shot || !O || !O.entries) return;   // شعار الوزارة نفسه في كل قالب: نبقي نسخة واحدة في الملف المدموج
        O.entries().forEach(([k, ref]) => { const o = cx.lookup(ref); if (!(o instanceof L.PDFRawStream)) return; const id = o.dict.toString() + crc(o.contents), was = seen.get(id); if (!was) seen.set(id, ref); else if (was !== ref) { O.set(k, was); cx.delete(ref); } }); });
      const names = P.map(() => new Map());
      for (const q of typeof d.fields === "string" ? JSON.parse(d.fields) : d.fields) {
        const t = fill(q.t, w), at = q.p === "all" ? P.map((_, k) => k) : [].concat(q.p); if (!t) continue;
        for (const [s, f, dy] of lay(t, q)) {
          const key = q.b + q.c + s; let g = pics.get(key); if (!g) { g = ink(s, q.b, q.c); g.im = await out.embedPng(g.png); g.png = null; pics.set(key, g); }
          const x = (q.a === "c" ? q.x + (q.w + g.n * f) / 2 : q.x + q.w) - g.l * f, y = q.y + q.h / 2 + dy + MID * f + g.d * f;   // حافة الصورة اليسرى والسفلى من أعلى يسار الورقة
          for (const k of at) { const p = P[k]; if (!p) say("خانات الملف لا تطابق صفحاته. حدّث الصفحة وحاول مرة ثانية."); if (p.shot) continue;   // صورتها فيها بياناته أصلًا
            let n = names[k].get(key); if (!n) names[k].set(key, (n = p.node.newXObject("N", g.im.ref)));
            p.pushOperators(L.pushGraphicsState(), L.concatTransformationMatrix(r3((g.l + g.r) * f), 0, 0, r3((g.u + g.d) * f), r3(x), r3(p.getHeight() - y)), L.drawObject(n), L.popGraphicsState()); }
        }
      }
      if (w.wm) { const g = pics.get("wm") || Object.assign(mark(w.TN, w.CD), { n: null }); if (!g.im) { g.im = await out.embedPng(g.toDataURL("image/png")); pics.set("wm", g); }
        P.forEach((p) => { if (p.shot) return; const { width: W, height: H } = p.getSize(), k = (W * 0.72) / g.width; p.drawImage(g.im, { x: (W - g.width * k) / 2, y: (H - g.height * k) / 2, width: g.width * k, height: g.height * k }); }); }
      step(i + 1); await rest();
    }
    const T = [...new Set(docs.map((d) => tidy(d.title)).filter(Boolean))]; if (T.length) out.setTitle(T.length > 4 ? T.slice(0, 4).join("، ") + "…" : T.join("، "), { showInWindowTitleBar: true });
    out.setLanguage("ar"); return out.save({ addDefaultPage: false, objectsPerTick: 2000 });
  }

  // اسم المعلم ورقم نسخته مائلًا خفيفًا، يُرسم فوق وسط الصفحة
  function mark(name, code) {
    const c = document.createElement("canvas"), x = c.getContext("2d"), a = -0.42; c.width = 1500; c.height = 900; x.translate(750, 450); x.rotate(a); x.direction = "rtl"; x.textAlign = "center"; x.fillStyle = "rgba(20,40,30,.07)";
    let f = 170; x.font = `700 ${f}px ${FAM}`; f = Math.min(f, (f * 1380) / x.measureText(name).width); x.font = `700 ${f}px ${FAM}`; x.fillText(name, 0, 0); x.font = `700 64px ${FAM}`; x.fillText("نسخة " + code, 0, 120); return c;
  }

  // ---------- صورة صفحة من نافذة العرض ----------
  // تُرسم كما هي على الشاشة: خلفيات الخلايا وحدودها والشعار، ثم كل كلمة في مكانها بالخط نفسه. الناتج صورة بلا نص يُنسخ أو يُحوَّل.
  // w: النافذة، ومقياسها 1 وقت الرسم. base: موضع السطر الأساس من ارتفاع السطر لكل سماكة (يقيسه lines)
  function lines(w) {
    const d = w.document, one = (b) => { const e = d.createElement("div"), i = d.createElement("i"), t = d.createTextNode("ا"), r = d.createRange(); e.style.cssText = `position:absolute;top:0;visibility:hidden;white-space:nowrap;font-size:100px;font-weight:${b}`; i.style.cssText = "display:inline-block;width:0;height:0"; e.append(i, t); d.body.append(e); r.selectNodeContents(t);
      const a = r.getBoundingClientRect(), v = (i.getBoundingClientRect().bottom - a.top) / a.height; e.remove(); return v; };
    return { 400: one(400), 700: one(700) };
  }
  // ترتيب «1914-1918» و«15%» والأقواس على الشاشة يتبع أقرب حرف قبلها وبعدها في السطر، والكلمة هنا تُرسم وحدها. نعيد لها هذا السياق بعلامات اتجاه بلا عرض
  const LAT = "A-Za-z\u00c0-\u024f", ARB = "\u0620-\u064a\u066e-\u06d3\u06fa-\u06ff\ufb50-\ufdff\ufe70-\ufefc", NUM = "0-9\u0660-\u0669";
  const LAST = new RegExp(`[${LAT}${ARB}](?=[^${LAT}${ARB}]*$)`), NEXT = new RegExp(`[${LAT}${ARB}${NUM}]`), MIX = new RegExp(`[^${ARB}\u064b-\u065f\u0640]`), DIG = new RegExp(`[${NUM}]`), LTR = new RegExp(`[${LAT}]`);
  const kind = (c) => (DIG.test(c) ? "0" : LTR.test(c) ? "\u200e" : "\u061c");
  function near(t, u, back, css) {   // أقرب حرف (أو رقم بعد الكلمة) في السطر نفسه، ولو كان في عنصر مجاور
    const to = back ? "previousSibling" : "nextSibling", first = back ? "lastChild" : "firstChild", stop = (e) => e.tagName === "BR" || css(e).display !== "inline"; let e = t;
    for (;;) {
      const m = u.match(back ? LAST : NEXT); if (m) return kind(m[0]);
      do {
        while (!e[to]) { e = e.parentNode; if (!e || e.tagName === "BDI" || stop(e)) return ""; }
        e = e[to]; while (e.nodeType === 1 && e.tagName !== "BDI") { if (stop(e)) return ""; if (!e[first]) break; e = e[first]; }
      } while (e.nodeType !== 3);
      u = e.data;
    }
  }
  function context(t, s, o, m, css) {
    const p = s.slice(o, m); if (p.length < 2 || !MIX.test(p)) return p;
    const a = near(t, s.slice(0, o), true, css), z = near(t, s.slice(m), false, css), l = p.match(LAST); return a + p + (z === "0" ? (l ? kind(l[0]) : a) : z);   // الرقم يتبع آخر حرف قبله
  }
  function snap(pg, w, base, dpi) {
    const d = w.document, k = (dpi || 220) / 96, B = pg.getBoundingClientRect(), bd = pg.querySelector(".bd"), inn = bd.firstElementChild, css = (e) => w.getComputedStyle(e);
    const z = parseFloat(inn.style.zoom) || 1, q = bd.getBoundingClientRect().width / inn.getBoundingClientRect().width;   // متصفحات تعيد الأبعاد قبل التصغير، وأخرى بعده
    const c = document.createElement("canvas"), x = c.getContext("2d"); c.width = Math.round(B.width * k); c.height = Math.round(B.height * k); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    const at = (r, i) => { const a = i ? q : 1; return { l: (r.left * a - B.left) * k, t: (r.top * a - B.top) * k, r: (r.right * a - B.left) * k, b: (r.bottom * a - B.top) * k }; };
    const cells = [...bd.querySelectorAll("td,p,span")].map((e) => ({ g: at(e.getBoundingClientRect(), 1), c: css(e).backgroundColor, td: e.tagName === "TD" }));
    cells.forEach(({ g, c: v }) => { if (!/^(transparent|rgba\(0, 0, 0, 0\))$/.test(v)) { x.fillStyle = v; x.fillRect(g.l, g.t, g.r - g.l, g.b - g.t); } });
    const lw = Math.max(1, Math.round(k * z)), line = (l, t, r, b, n) => { const h = (n || lw) / 2, X0 = Math.round(l - h), Y0 = Math.round(t - h); x.fillRect(X0, Y0, Math.round(r + h) - X0 || 1, Math.round(b + h) - Y0 || 1); };
    x.fillStyle = "#000"; cells.forEach(({ g, td }) => { if (!td) return; line(g.l, g.t, g.r, g.t); line(g.l, g.b, g.r, g.b); line(g.l, g.t, g.l, g.b); line(g.r, g.t, g.r, g.b); });
    [[".hd", "Bottom"], [".ft", "Top"]].forEach(([s, v]) => { const e = pg.querySelector(s), y = css(e), n = parseFloat(y["border" + v + "Width"]) * k, g = at(e.getBoundingClientRect(), 0); x.fillStyle = y["border" + v + "Color"]; x.fillRect(g.l, v === "Top" ? g.t : g.b - n, g.r - g.l, n); });
    x.imageSmoothingQuality = "high"; pg.querySelectorAll("img").forEach((e) => { const g = at(e.getBoundingClientRect(), bd.contains(e)); x.drawImage(e, g.l, g.t, g.r - g.l, g.b - g.t); });
    x.textBaseline = "alphabetic"; const T = d.createTreeWalker(pg, 4), R = d.createRange(); let n;
    while ((n = T.nextNode())) {
      const s = n.data; if (!s.trim()) continue; const e = n.parentElement, y = css(e), i = bd.contains(e), b = +y.fontWeight >= 600 ? 700 : 400, rtl = y.direction !== "ltr"; if (y.visibility === "hidden") continue;
      x.font = `${b} ${parseFloat(y.fontSize) * (i ? z : 1) * k}px ${FAM},"Noto Naskh Arabic","Traditional Arabic",serif`; x.fillStyle = y.color; x.direction = rtl ? "rtl" : "ltr"; x.textAlign = rtl ? "right" : "left";
      const put = (o, m) => { R.setStart(n, o); R.setEnd(n, m); const L = [...R.getClientRects()].filter((r) => r.width > 0); if (!L.length) return;
        if (m - o > 1 && L.some((r) => Math.abs(r.top - L[0].top) > 2)) {   // كلمة طويلة انقسمت على سطرين: كل جزء في سطره
          const top = (a) => { R.setStart(n, a); R.setEnd(n, a + 1); return R.getBoundingClientRect().top; }; let a = o; for (let v = o + 1; v <= m; v++) if (v === m || Math.abs(top(v) - top(a)) > 2) { put(a, v); a = v; } return; }
        const g = at({ left: Math.min(...L.map((r) => r.left)), right: Math.max(...L.map((r) => r.right)), top: L[0].top, bottom: L[0].bottom }, i); x.fillText(context(n, s, o, m, css), rtl ? g.r : g.l, g.t + (g.b - g.t) * base[b]); };
      for (const m of s.matchAll(/\S+/g)) put(m.index, m.index + m[0].length);
    }
    if (x.getImageData(1, 1, 1, 1).data[1] < 240) say("متصفحك يمنع تجهيز الصفحة. افتح الموقع في Chrome أو Edge أو Safari وحاول مرة ثانية.");
    return new Promise((ok, no) => c.toBlob((v) => { c.width = 0; v ? ok(v) : no(new Error("تعذّر تجهيز الصفحة. أغلق نوافذ أخرى وحاول مرة ثانية.")); }, "image/jpeg", 0.9));
  }

  // أي خطأ غير متوقع يصل للمستخدم برسالة عربية، وتفصيله في سجل المتصفح
  const build = (docs, who, onProgress) => make(docs, who, onProgress).catch((e) => { if (/[\u0600-\u06ff]/.test(e && e.message)) throw e; console.error(e); say("تعذّر تجهيز الملف. حدّث الصفحة وحاول مرة ثانية."); });

  // ---------- الحفظ على الجهاز ----------
  const clean = (n) => String(n || "").replace(/[\\/:*?"<>|\u0000-\u001f\u007f]+/g, "-").replace(/\s+/g, " ").replace(/^[\s.]+|[\s.]+$/g, "") || "ملف.pdf";
  function save(bytes, name, D) {   // D: صفحة النافذة التي ضُغط فيها الزر
    D = D || document; const n = clean(name), u = URL.createObjectURL(new Blob([bytes], { type: /\.zip$/i.test(n) ? "application/zip" : "application/pdf" })), a = D.createElement("a");
    a.href = u; a.download = n; a.style.display = "none"; D.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 120000);   // Safari في الآيفون يقرأ الملف بعد موافقة المستخدم، فلا نحذف الرابط فورًا
  }
  let tab; function crc(b) { if (!tab) tab = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; }); let c = -1; for (let i = 0; i < b.length; i++) c = tab[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
  // ZIP بلا ضغط (ملفات PDF مضغوطة أصلًا)، والأسماء بترميز UTF-8 حتى تظهر العربية صحيحة
  function zip(files) {
    const d = new Date(), tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), used = new Set(), body = [], dir = []; let at = 0, len = 0;
    const rec = (A) => { const b = new Uint8Array(A.reduce((s, [n]) => s + n, 0)), v = new DataView(b.buffer); let o = 0; A.forEach(([n, x]) => { n === 4 ? v.setUint32(o, x, true) : v.setUint16(o, x, true); o += n; }); return b; };
    files.forEach((f) => { let n = clean(f.name), k = 1; while (used.has(n)) n = clean(f.name).replace(/(\.\w+)?$/, (e) => ` (${++k})` + e); used.add(n);
      const N = new TextEncoder().encode(n), b = f.bytes, h = [[2, 20], [2, 0x800], [2, 0], [2, tm], [2, dt], [4, crc(b)], [4, b.length], [4, b.length], [2, N.length], [2, 0]];
      body.push(rec([[4, 0x04034b50], ...h]), N, b); dir.push(rec([[4, 0x02014b50], [2, 20], ...h, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]), N); at += 30 + N.length + b.length; len += 46 + N.length; });
    const all = [...body, ...dir, rec([[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, len], [4, at], [2, 0]])], z = new Uint8Array(at + len + 22); let o = 0;
    all.forEach((b) => { z.set(b, o); o += b.length; }); return z;
  }

  window.DocPdf = { build, save, zip, warm, snap, lines, mark };
})();
