/* نتاجاتي — مشاهد الأيقونات المتحركة. Scenes.html(name[, n]) → نص HTML، وScenes.mount(root) → يشغّلها عند ظهورها. بلا مكتبات. */
(function () {
  "use strict";
  var N = 0;
  // صورة حقيقية من صفحات المنصة
  function I(f, w, h, eager) { return '<img src="assets/scenes/' + f + '.webp?v=1" width="' + w + '" height="' + h + '" alt="" ' + (eager ? "" : 'loading="lazy" ') + 'decoding="async" draggable="false">'; }
  // وسم خاص بالمشاهد حتى لا تصيبه أنماط الصفحة (span أو b داخل البطاقة)
  function E(c, x, st) { return '<sc-n class="' + c + '"' + (st ? ' style="' + st + '"' : "") + ">" + (x || "") + "</sc-n>"; }
  function M(a, f) { return a.map(f).join(""); }
  // أرقام بخط اليد (مستويات 1–4)
  var DG = { 1: "M3.2 4.2C4.2 3.6 5 2.7 5.7 1.6 5.5 5.2 5.2 8.7 4.8 12.3", 2: "M2.2 4.1C2.7 1.5 7.3 .9 7.4 3.9 7.4 6.6 3.9 9.1 2 12.1 4 11.4 6.2 12.2 8.6 11.5", 3: "M2.4 2.9C4.2 1 7.7 1.5 7.1 4 6.7 5.7 5.2 6.2 4 6.4 6.4 6.2 8 7.6 7.4 9.8 6.7 12.3 3.4 12.8 1.8 11", 4: "M5.6 1.5C4.7 4.2 3.3 6.5 1.7 8.7 4 8.3 6.3 8.4 8.8 8.1M6.9 5.2C6.7 7.7 6.4 10.1 6.1 12.7" };

  var CK = '<svg viewBox="0 0 10 10"><path d="M2 5.4 4.2 7.6 8.2 2.9"/></svg>';
  function num(n) { return typeof n === "number"; }
  function S(x) { return E("_s", x); }   // جزء من النص يُخفى على الهاتف
  // الخريطة الذهنية من درس «الاقتصاد»
  function MM() { return E("_d _u _mm", E("_o", "<sc-n>" + S("عناصر ") + "الموارد الاقتصادية</sc-n>", "--i:0") + M([["العمل", "#3d5a1e"], ["الأرض", "#bf902a"], ["رأس المال", "#1f6f6b"], ["الإدارة", "#9a4a1c"]], function (n, i) { return E("_n", n[0], "--c:" + n[1] + ";--i:" + (i + 1) + ";" + (i < 2 ? "right" : "left") + ":3.5%;top:" + (i % 2 ? 54 : 16) + "%"); })); }

  // بطاقة سؤال حقيقي بخياراته: ok الصحيح، no الخطأ السابق
  function Q(q, o, ok, no) { return q + E("_os", M(o, function (t, i) { var c = i === ok ? "_ok" : i === no ? "_no" : "", l = "أبجد"[i]; return E(c, (c ? E("_z") : "") + E("_i", l + (c ? E("_i _j", l) : "")) + E("_l", t)); })); }

  // t: زمن كل مرحلة بالملّي ثانية
  var SC = {
    plan: { t: [350, 1500, 1750, 1750, 900], h: function () {
      return M(["a", "b", "c"], function (c) { return E("_p _" + c, I("plan-" + c, 800, 566, 1)); }) + E("_d", I("plan-n", 560, 114, 1) + E("_n")); } },
    build: { t: [800, 1400, 1600], h: function () {
      return M([0, 1, 2, 3], function (i) { return E("_p", I("ex-" + "abcd"[i], 460, 478) + E("_t", S("نموذج ") + "أبجد"[i]), "--i:" + i); }) +
        E("_d", M(["د", "ج", "د", "ب", "د"], function (k, i) { return E("_k", (i + 1) + E("_y", k), "--i:" + i); })); } },
    records: { t: [600, 3000], h: function () {
      return E("_p", I("rec", 740, 493)) + E("_d", M([["أحمد خالد", " العمري", "344434"], ["آدم يوسف", " الخطيب", "434344"], ["إبراهيم سامي", " الزعبي", "332332"]], function (r, i) {
        return E("_r", E("_o", i + 1) + E("_m", E("", r[0] + S(r[1]))) + M(r[2].split(""), function (n, k) { return E("_q", '<svg viewBox="0 0 10 14" style="--n:' + (i * 7 + k) + '"><path d="' + DG[n] + '"/></svg>'); })); })); } },
    lessons: { t: [1500, 1150, 1500], h: function () {
      return E("_k", E("_p", I("bk-c", 320, 440)) + E("_p _cv", E("", I("bk-a", 300, 413)) + E("", I("bk-b", 320, 440)))) + MM(); } },
    diag: { t: [600, 1500, 1200], h: function () {
      return E("_p _u", I("dg", 500, 371)) + E("_d _u", M([["الحاجات", 100, 3], ["الرغبات", 67, 2], ["الاقتصاد", 100, 3], ["المشكلة الاقتصادية", 33, 1]], function (r, i) {
        return E("_r" + (i > 2 ? " _k" : ""), E("_m", r[0]) + E("_g", E("_v")) + E("_o", r[2] + "/3") + (i > 2 ? E("_t", "ابدأ به أولًا") : ""), "--v:" + r[1] + ";--i:" + i); })); } },
    plans: { t: [600, 1500, 1500], h: function () {
      return E("_p _u", E("_q", "شو صفوفك؟") + E("_c", M(["السابع", "الثامن", "التاسع", "العاشر", "الحادي عشر", "الثاني عشر"], function (n, i) { var f = E("_f", i + 7 + E("_l", n)); return E("_x" + (i > 4 ? " _z" : ""), f + f + CK, "--i:" + (i > 4 ? 0 : i)); }))) +
        E("_d _u", M(["الصف الثاني عشر", "لكل الصفوف 7–12"], function (x) { return E("", "<sc-n>" + x + S(" · حتى نهاية الفصل") + "</sc-n>"); })); } },
    saas: { t: [900, 900, 1600], h: function () {
      return E("_p _u", I("tp-a", 600, 411)) + E("_h", E("", E("", I("ph-a", 400, 650) + E("_a", I("ph-b", 330, 81))))) + E("_d _u", E("", "سارة أحمد" + S(" الزعبي")) + E("", "18/20") + E("_t", "90%")); } },
    "s-lessons": { t: [900, 1700, 1500], h: function () { return E("_h", E("", E("", I("ls", 360, 890)))) + MM(); } },
    "s-smart": { t: [1000, 900, 2000], h: function () {
      return E("_p _u _qc", Q("إحدى الآتية لا يمكن شراؤها بالمال:", ["السيارات", "الوقت", "الملابس", "المواصلات"], 1)) + E("_d _u", E("_m", "إجابة صحيحة، أحسنت!") + S("لا يمكن لأي مبلغ مالي أن يعيد دقيقة واحدة مضت")); } },
    "s-diag": { t: [500, 1100, 1700], h: function () { return E("_p _u", I("dl", 500, 421)) + E("_d _u", E("_c", E("_a", E("")) + E("_a _b", E("")) + E("_m", "9/12") + "75%")); } },
    "s-mistakes": { t: [1100, 900, 1700], h: function (n) {
      return E("_p _u") + E("_p _u _qc", Q("ينتمي علم الاقتصاد إلى فروع العلوم:", ["الطبيعية", "الاجتماعية", "الطبية", "الهندسية"], 1, 0)) + (num(n) ? E("_d _u _k", E("_ro", E("", n + 1 + "<br>" + n, "--k:1")) + "في دفتر أخطائي") : E("_d _u _k _tb", "دفتر أخطائي")); } },
    "s-progress": { t: [500, 700, 2200], h: function (n) {
      if (!num(n)) n = 8; for (var a = [], j = Math.max(0, n - 3); j <= n; j++) a.push(j);
      return E("_p _u", I("pg", 640, 352) + M([["مفهوم المال وأشكاله", 92], ["استخدامات المال", 83], ["أهمية المال", 50], ["وظائف المال", 83]], function (r, i) { return E("_r", E("_m", r[0]) + E("_g", E("_v")) + E("_o", r[1] + "%"), "--v:" + r[1] + ";--i:" + i); })) + E("_d _u _k", E("_ro", E("", a.join("<br>"), "--k:" + (a.length - 1))) + (n === 1 ? "يوم" : n === 2 ? "يومان" : n > 10 ? "يومًا متتاليًا" : "أيام متتالية")); } },
    "s-print": { t: [700, 1100, 1800], h: function () {
      return M([["bk-b", 2, 440], ["bk-c", 1, 440], ["bk-a", 0, 413]], function (x) { return E("_p", I(x[0], x[1] ? 320 : 300, x[2]), "--i:" + x[1]); }) + E("_d", "هذه النسخة لـ: " + E("_m", "اسمك هنا")); } }
  };

  // n اختياري: رقم الطالب الحقيقي لمشهدي s-mistakes (عدد أخطائه) وs-progress (أيامه المتتالية)
  function html(name, n) { var s = SC[name]; return s ? '<span class="scn scn-' + name + '" data-scene="' + name + '" aria-hidden="true">' + E("_w", s.h(n)) + "</span>" : ""; }

  // ---------- المحرّك: أول عرض مشهدان معًا على الأكثر، ثم الإعادة مشهدًا مشهدًا مع استراحة ----------
  var L = new Map(), io = null, tm = 0, hov = null, GAP = 3600, MAX = 2, CQ = window.CSS && CSS.supports && CSS.supports("width:1cqw"), rm = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  function clear(s) { clearTimeout(s.to); s.to = 0; }
  function stop(s) { clear(s); s.on = false; s.last = performance.now(); s.el.className = s.base + (hov === s ? " hv" : ""); }
  function step(s) {
    if (!s.el.isConnected) { drop(s); return next(); }
    var k = s.k++; if (k > 0) s.el.classList.add("s" + k);
    if (k < s.t.length) s.to = setTimeout(function () { step(s); }, s.t[k]); else { stop(s); clearTimeout(tm); tm = setTimeout(next, s.n > 1 ? 1500 : 700); }
  }
  function play(s) { if (s.on || rm.matches || document.hidden) return; s.on = true; s.n++; s.k = 0; s.st = performance.now(); s.el.classList.add("run"); step(s); }
  function ready(s) { return [].every.call(s.im, function (i) { return i.complete; }); }   // لا تبدأ القصة قبل وصول صورها
  function live() { var n = 0; L.forEach(function (s) { if (s.on) n++; }); return n; }
  function sweep() { L.forEach(function (s, el) { if (!el.isConnected) drop(s); }); }
  function drop(s) { clear(s); if (io) io.unobserve(s.el); L.delete(s.el); if (hov === s) hov = null; }
  function next() {
    clearTimeout(tm); tm = 0; sweep(); if (rm.matches || document.hidden || !L.size) return;
    var now = performance.now(), best = null, wait = Infinity;
    L.forEach(function (s) { if (!s.vis || s.on) return; var w = ready(s) ? s.last + GAP - now : 400; if (w <= 0) { if (!best || s.last < best.last) best = s; } else wait = Math.min(wait, w); });
    if (best && live() < (best.n ? 1 : MAX)) { play(best); tm = setTimeout(next, 1400); }
    else if (wait < Infinity && live() < MAX) tm = setTimeout(next, wait + 30);
  }
  function seen(es) {
    es.forEach(function (e) { var s = L.get(e.target); if (!s) return; if (!e.target.isConnected) return drop(s); s.vis = e.isIntersecting && e.intersectionRatio >= .5; if (!s.vis && s.on) stop(s); });
    clearTimeout(tm); tm = setTimeout(next, 500);
  }
  function host(t) { var h = t && t.closest ? t.closest("button,a,[data-scene-host]") : null, el = h && h.querySelector(".scn"); return el ? L.get(el) : null; }
  function tilt(s, x, y) { s.w.style.transform = x || y ? "perspective(900px) rotateX(" + (-y * 3).toFixed(2) + "deg) rotateY(" + (x * 4).toFixed(2) + "deg)" : ""; }
  function enter(s) {
    if (hov === s) return; if (hov) leave(); hov = s; if (!s) return; s.el.classList.add("hv");
    if (!s.on) { var o = null; if (live() >= MAX) L.forEach(function (z) { if (z.on && (!o || z.st < o.st)) o = z; }); if (o) stop(o); play(s); }
  }
  function leave() { if (hov) { tilt(hov, 0, 0); hov.el.classList.remove("hv"); hov = null; } }
  function wire() {
    var raf = 0, ev = null;
    document.addEventListener("pointerover", function (e) { if (e.pointerType === "touch") return; var s = host(e.target); if (s !== hov) { if (s) enter(s); else leave(); } });
    document.addEventListener("pointermove", function (e) {
      if (!hov || e.pointerType === "touch" || rm.matches) return; ev = e; if (raf) return;
      raf = requestAnimationFrame(function () { raf = 0; if (!hov) return; var r = hov.el.getBoundingClientRect(), f = function (v) { return Math.max(-1, Math.min(1, v)); }; tilt(hov, f((ev.clientX - r.left) / r.width * 2 - 1), f((ev.clientY - r.top) / r.height * 2 - 1)); });
    }, { passive: true });
    document.addEventListener("focusin", function (e) { var s = host(e.target); if (s && e.target.matches && e.target.matches(":focus-visible")) enter(s); });
    document.addEventListener("focusout", function () { leave(); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) { clearTimeout(tm); L.forEach(function (s) { if (s.on) stop(s); }); } else { clearTimeout(tm); tm = setTimeout(next, 700); } });
    if (rm.addEventListener) rm.addEventListener("change", function () { L.forEach(function (s) { if (s.on) stop(s); }); next(); });
  }
  function mount(root) {
    if (!N++) wire();
    sweep();
    if (!io && window.IntersectionObserver) io = new IntersectionObserver(seen, { threshold: [0, .5] });
    [].forEach.call((root || document).querySelectorAll(".scn"), function (el) {
      if (L.has(el) || !SC[el.dataset.scene]) return;
      var s = { el: el, w: el.firstElementChild, im: el.getElementsByTagName("img"), base: el.className, t: SC[el.dataset.scene].t, on: false, n: 0, vis: !io, last: -1e6 + L.size, to: 0 };
      L.set(el, s); if (!CQ) el.style.setProperty("--fu", el.clientWidth / 100 + "px"); if (io) io.observe(el);
    });
    if (!io) next();
  }
  window.Scenes = { html: html, mount: mount, _: { L: L, play: play, stop: stop, SC: SC } };
})();
