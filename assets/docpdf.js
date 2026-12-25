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
  async function make(docs, who, onProgress) {
    if (!docs || !docs.length) say("اختر ملفًا واحدًا على الأقل."); const step = (i) => { if (onProgress) onProgress(i, docs.length); };
    step(0); await warm();
    const L = window.PDFLib, out = await L.PDFDocument.create({ updateMetadata: false }), cx = out.context, pics = new Map(), seen = new Map(), N = L.PDFName.of("XObject");
    for (let i = 0; i < docs.length; i++) {
      const d = docs[i], w = Object.assign({}, who, d.who); let P;
      try { const src = await L.PDFDocument.load(raw(d.pdf), { updateMetadata: false, parseSpeed: Infinity }); P = await out.copyPages(src, src.getPageIndices()); } catch (e) { say("تعذّر فتح الملف" + (d.title ? " «" + d.title + "»" : "") + ". حدّث الصفحة وحاول مرة ثانية."); }
      P.forEach((p) => { out.addPage(p); const R = p.node.Resources(), O = R && R.lookup(N); if (!O || !O.entries) return;   // شعار الوزارة نفسه في كل قالب: نبقي نسخة واحدة في الملف المدموج
        O.entries().forEach(([k, ref]) => { const o = cx.lookup(ref); if (!(o instanceof L.PDFRawStream)) return; const id = o.dict.toString() + crc(o.contents), was = seen.get(id); if (!was) seen.set(id, ref); else if (was !== ref) { O.set(k, was); cx.delete(ref); } }); });
      const names = P.map(() => new Map());
      for (const q of typeof d.fields === "string" ? JSON.parse(d.fields) : d.fields) {
        const t = fill(q.t, w), at = q.p === "all" ? P.map((_, k) => k) : [].concat(q.p); if (!t) continue;
        for (const [s, f, dy] of lay(t, q)) {
          const key = q.b + q.c + s; let g = pics.get(key); if (!g) { g = ink(s, q.b, q.c); g.im = await out.embedPng(g.png); g.png = null; pics.set(key, g); }
          const x = (q.a === "c" ? q.x + (q.w + g.n * f) / 2 : q.x + q.w) - g.l * f, y = q.y + q.h / 2 + dy + MID * f + g.d * f;   // حافة الصورة اليسرى والسفلى من أعلى يسار الورقة
          for (const k of at) { const p = P[k]; if (!p) say("خانات الملف لا تطابق صفحاته. حدّث الصفحة وحاول مرة ثانية.");
            let n = names[k].get(key); if (!n) names[k].set(key, (n = p.node.newXObject("N", g.im.ref)));
            p.pushOperators(L.pushGraphicsState(), L.concatTransformationMatrix(r3((g.l + g.r) * f), 0, 0, r3((g.u + g.d) * f), r3(x), r3(p.getHeight() - y)), L.drawObject(n), L.popGraphicsState()); }
        }
      }
      step(i + 1); await rest();
    }
    const T = [...new Set(docs.map((d) => tidy(d.title)).filter(Boolean))]; if (T.length) out.setTitle(T.length > 4 ? T.slice(0, 4).join("، ") + "…" : T.join("، "), { showInWindowTitleBar: true });
    out.setLanguage("ar"); return out.save({ addDefaultPage: false, objectsPerTick: 2000 });
  }

  // أي خطأ غير متوقع يصل للمستخدم برسالة عربية، وتفصيله في سجل المتصفح
  const build = (docs, who, onProgress) => make(docs, who, onProgress).catch((e) => { if (/[\u0600-\u06ff]/.test(e && e.message)) throw e; console.error(e); say("تعذّر تجهيز الملف. حدّث الصفحة وحاول مرة ثانية."); });

  // ---------- الحفظ على الجهاز ----------
  const clean = (n) => String(n || "").replace(/[\\/:*?"<>|\u0000-\u001f\u007f]+/g, "-").replace(/\s+/g, " ").replace(/^[\s.]+|[\s.]+$/g, "") || "ملف.pdf";
  function save(bytes, name) {
    const n = clean(name), u = URL.createObjectURL(new Blob([bytes], { type: /\.zip$/i.test(n) ? "application/zip" : "application/pdf" })), a = document.createElement("a");
    a.href = u; a.download = n; a.style.display = "none"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 120000);   // Safari في الآيفون يقرأ الملف بعد موافقة المستخدم، فلا نحذف الرابط فورًا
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

  window.DocPdf = { build, save, zip, warm };
})();
