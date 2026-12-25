// حقول التوجيهي الأربعة وشعب الصفوف: أيقونات تُضغط بدل خانات تُكتب.
// تُستعمل في أسئلة البداية وصفحة الطالب (الحقل ومواده)، وفي صفحات المعلم (الشعب)، وفي لوحة الإدارة.
(function () {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const svg = (p) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const TICK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  // s: الاسم القصير الذي يُكتب مع الشعبة على الورق، n: اسم البطاقة، f: الاسم داخل جملة، d: تتمة اسمه الرسمي
  const META = {
    biz: { id: "biz", s: "أعمال", n: "الأعمال", f: "حقل الأعمال", d: "", i: svg('<rect x="3" y="7.5" width="18" height="12.5" rx="2.5"/><path d="M8.5 7.5V6A2.5 2.5 0 0 1 11 3.5h2A2.5 2.5 0 0 1 15.5 6v1.5"/><path d="M3 12.3c2.7 1.5 5.7 2.2 9 2.2s6.3-.7 9-2.2M12 13.2v2.6"/>') },
    health: { id: "health", s: "صحي", n: "الصحي", f: "الحقل الصحي", d: "", i: svg('<path d="M5.5 3.5H5a2 2 0 0 0-2 2V9a5 5 0 0 0 10 0V5.5a2 2 0 0 0-2-2h-.5"/><path d="M8 14v1.8a4.7 4.7 0 0 0 9.4 0V13"/><circle cx="18.6" cy="10.8" r="2.2"/>') },
    eng: { id: "eng", s: "هندسي", n: "الهندسي", f: "الحقل الهندسي", d: "العلوم والتكنولوجيا والهندسة", i: svg('<circle cx="12" cy="5" r="2"/><path d="m11 6.8-7 13.7M13 6.8l7 13.7"/><path d="M4.8 13.2a10.4 10.4 0 0 0 14.4 0"/>') },
    lang: { id: "lang", s: "لغات", n: "اللغات", f: "حقل اللغات", d: "والعلوم الإنسانية والاجتماعية", i: svg('<path d="M12.7 19H6v-6.7l7.4-7.4a4.8 4.8 0 0 1 6.8 6.8Z"/><path d="M16 8.5 3 21.5M16.8 15H10"/>') }
  };
  const VOC = { id: "voc", s: "مهني", n: "المهني", d: "", i: svg('<path d="M14.6 6.6a4.4 4.4 0 0 1 5.7-1.4l-2.9 2.9.5 2 2 .5 2.9-2.9"/><path d="M20.8 9.6a4.4 4.4 0 0 1-6 4.6l-7 7a2 2 0 0 1-2.9-2.9l7-7a4.4 4.4 0 0 1 2.7-5.7"/>') };
  const IDS = Object.keys(META);

  // مواد كل حقل: من إعدادات المنصة، وهذه نسخة احتياط مطابقة للخادم
  let LIST = [
    { id: "biz", core: ["الثقافة المالية", "رياضيات الأعمال", "اللغة الإنجليزية", "المهارات الرقمية"], pick: ["التربية الإسلامية", "اللغة العربية", "علوم النفس والاجتماع", "التاريخ", "الجغرافيا", "الفلسفة"] },
    { id: "health", core: ["العلوم الحياتية", "الكيمياء", "اللغة الإنجليزية", "المهارات الرقمية"], pick: ["الرياضيات", "الفيزياء", "علوم الأرض والبيئة"] },
    { id: "eng", core: ["الرياضيات", "الفيزياء", "اللغة الإنجليزية", "المهارات الرقمية"], pick: ["الكيمياء", "العلوم الحياتية", "علوم الأرض والبيئة"] },
    { id: "lang", core: ["التربية الإسلامية", "اللغة العربية", "اللغة الإنجليزية", "المهارات الرقمية"], pick: ["التاريخ", "الجغرافيا", "علوم النفس والاجتماع", "الثقافة المالية", "الفلسفة"] }
  ];
  function set(cfg) { if (cfg && Array.isArray(cfg.tracks)) { const l = cfg.tracks.filter((t) => t && META[t.id] && Array.isArray(t.core) && Array.isArray(t.pick)); if (l.length === 4) LIST = l; } }
  set(window.SETTINGS_CACHED); if (window.SETTINGS && window.SETTINGS.then) window.SETTINGS.then(set).catch(() => {});
  const get = (id) => LIST.find((t) => t.id === id) || null;
  const full = (id) => (META[id] ? META[id].n + (META[id].d ? (id === "lang" ? " " : ": ") + META[id].d : "") : "");
  // حقول المادة: أين تُدرَّس هذه المادة (لترتيب أيقونات الشعب ولافتات الملفات)
  const of = (subject) => LIST.filter((t) => t.core.includes(subject) || t.pick.includes(subject)).map((t) => t.id);

  // ---------- الطالب: حقله ومادته الاختيارية ----------
  // st: {track, pick} حيث pick = null لم يجب بعد، و"" لم يقرر، أو اسم المادة
  function chooser(el, st, onChange) {
    const draw = (focus) => {
      const t = st.track && get(st.track);
      el.innerHTML = `<div class="tk-g" role="group" aria-label="حقل التوجيهي">${IDS.map((k) => `<button type="button" class="tk-c" data-tk="${k}" aria-pressed="${st.track === k}"><span class="tk-i">${META[k].i}</span><b>${META[k].n}</b>${META[k].d ? `<small>${META[k].d}</small>` : ""}</button>`).join("")}</div>` +
        (t ? `<div class="tk-m"><p class="tk-l">موادك في ${META[t.id].f}</p><div class="tk-s">${t.core.map((s) => `<span class="tk-o">${TICK}${esc(s)}</span>`).join("")}</div>
          ${t.pick.length ? `<p class="tk-l">مادتك الاختيارية <small>اختر واحدة</small></p><div class="tk-s" role="group" aria-label="المادة الاختيارية">${t.pick.concat("").map((s) => `<button type="button" class="tk-p" data-pk="${esc(s)}" aria-pressed="${st.pick === s}">${st.pick === s ? TICK : ""}${s ? esc(s) : "لم أقرر بعد"}</button>`).join("")}</div>` : ""}</div>` : "");
      el.querySelectorAll("[data-tk]").forEach((b) => (b.onclick = () => { if (st.track !== b.dataset.tk) { st.track = b.dataset.tk; st.pick = null; } draw(`[data-tk="${st.track}"]`); onChange && onChange(st); }));
      el.querySelectorAll("[data-pk]").forEach((b) => (b.onclick = () => { st.pick = b.dataset.pk; draw(`[data-pk="${CSS.escape(st.pick)}"]`); onChange && onChange(st); }));
      if (focus) { const f = el.querySelector(focus); if (f) f.focus({ preventScroll: true }); }
    };
    draw();
  }
  const missing = (st) => (!st.track || !get(st.track) ? "اختر حقلك في التوجيهي." : st.pick === null && get(st.track).pick.length ? "اختر مادتك الاختيارية، أو «لم أقرر بعد»." : "");

  // ---------- المعلم: الشعب ----------
  const LET = ["أ", "ب", "ج", "د"], MORE = ["هـ", "و", "ز", "ح", "ط", "ي"], NMAX = 12;
  const clean = (s) => String(s == null ? "" : s).replace(/^\s*(ال)?شعب[ةه]\s*/, "").replace(/[^\u0621-\u0652a-zA-Z0-9\u0660-\u0669 ./-]/g, "").replace(/\s+/g, " ").trim().slice(0, NMAX).trim();
  // o: { grade, value: [], multi, max, used: [شعب موجودة], voc, onChange(vals), toast }
  function sections(el, o) {
    let vals = (o.value || []).slice(), more = false;
    const used = o.used || [], rows = String(o.grade) === "12" ? IDS.map((k) => META[k]).concat(o.voc ? [VOC] : []) : [null];
    const nm = (r, l) => (r ? r.s + " " + l : l), all = rows.flatMap((r) => LET.concat(MORE).map((l) => nm(r, l))), far = rows.flatMap((r) => MORE.map((l) => nm(r, l)));
    const say = (t) => (o.toast ? o.toast(t) : 0), change = () => o.onChange && o.onChange(vals.slice());
    function pick(v) {
      if (o.multi) { if (vals.includes(v)) vals = vals.filter((x) => x !== v); else if (vals.length >= (o.max || 8)) return say(`${o.max || 8} شعب على الأكثر`); else vals = vals.concat(v); }
      else vals = [v];
      change(); return true;
    }
    function draw() {
      const open = more || vals.concat(used).some((v) => far.includes(v)), L = open ? LET.concat(MORE) : LET, extra = vals.filter((v) => !all.includes(v));
      el.innerHTML = `<div class="sc ${rows[0] ? "tr" : ""}">` + rows.map((r) => `<div class="sc-r" data-r>${r ? `<span class="sc-h">${r.i}<span><b>${r.n}</b>${r.d ? `<small>${r.d}</small>` : ""}</span></span>` : ""}<div class="sc-l" role="group" aria-label="${r ? "شعب " + (r.f || r.n) : "الشعب"}">` +
          L.map((l) => { const v = nm(r, l), u = used.includes(v); return `<button type="button" class="sc-x" data-v="${v}" aria-label="شعبة ${v}${u ? "، مضافة من قبل" : ""}" aria-pressed="${vals.includes(v)}" ${u ? "disabled" : ""}>${l}</button>`; }).join("") + "</div></div>").join("") +
        (extra.length ? `<div class="sc-l sc-e" role="group" aria-label="شعب بأسماء أخرى">${extra.map((v) => `<button type="button" class="sc-x w" data-v="${esc(v)}" aria-pressed="true">${esc(v)}</button>`).join("")}</div>` : "") +
        (open ? `<div class="sc-n"><input class="input" maxlength="${NMAX}" placeholder="اسم آخر، مثل: 1" aria-label="اسم شعبة آخر"><button type="button" class="btn outline sm" data-add>أضفها</button></div>` : `<button type="button" class="sc-m" data-more>شعب أكثر أو اسم آخر</button>`) + "</div>";
      mark();
      el.querySelectorAll("[data-v]").forEach((b) => (b.onclick = () => { const v = b.dataset.v, w = b.classList.contains("w"); if (pick(v) !== true) return; if (w || extra.some((x) => !vals.includes(x))) return draw(); el.querySelectorAll("[data-v]").forEach((x) => x.setAttribute("aria-pressed", vals.includes(x.dataset.v))); mark(); }));
      const m = el.querySelector("[data-more]"); if (m) m.onclick = () => { more = true; draw(); const n = el.querySelectorAll(".sc-x")[LET.length]; if (n) n.focus(); };
      const a = el.querySelector("[data-add]"), i = el.querySelector(".sc-n input");
      if (a) { a.onclick = () => { const v = clean(i.value); if (!v) return say("اكتب اسم الشعبة"); if (used.includes(v)) return say("هذه الشعبة موجودة"); if (vals.includes(v)) { i.value = ""; return; } if (pick(v) === true) draw(); }; i.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); a.click(); } }; }
    }
    const mark = () => el.querySelectorAll("[data-r]").forEach((r) => r.classList.toggle("on", !!r.querySelector('[aria-pressed="true"]')));
    draw();
    return { get: () => vals.slice() };
  }
  // نافذة اختيار الشعب: تعيد القائمة المختارة، أو null عند الإلغاء
  function ask(o) {
    return new Promise((done) => {
      let ok = false, cur = (o.value || []).slice();
      const b = U.openSheet(`<h3>${esc(o.title)}</h3>${o.note ? `<p class="tiny" style="margin:4px 0 0">${esc(o.note)}</p>` : ""}<div class="sc-w"></div><div class="row wrap" style="gap:8px;margin-top:16px"><button class="btn primary grow" data-ok>${esc(o.ok || "حفظ")}</button>${o.del ? `<button class="btn danger" data-del>${esc(o.del)}</button>` : ""}<button class="btn ghost" data-no>إلغاء</button></div>`);
      const end = (v) => { if (ok) return; ok = true; U.closeSheet(); done(v); };
      sections(b.querySelector(".sc-w"), Object.assign({}, o, { toast: (t) => U.toast(t, true), onChange: (v) => { cur = v; } }));
      b.querySelector("[data-ok]").onclick = () => (cur.length ? end(cur) : U.toast("اختر الشعبة", true));
      b.querySelector("[data-no]").onclick = () => end(null); if (o.del) b.querySelector("[data-del]").onclick = () => end("del");
    });
  }

  window.Tracks = { META, IDS, set, get, list: () => LIST, full, of, chooser, missing, sections, ask, clean, LET, MORE };
})();
