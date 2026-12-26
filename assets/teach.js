// مباحث المعلم وصفوف كل مبحث: مبحث ثم صفوفه، ثم مبحث ثانٍ ثم صفوفه.
// تُستعمل في أسئلة البداية وفي لوحة الإدارة. الحد الحقيقي في الخادم (_teach_parse).
(function () {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const svg = (p) => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const I = {
    "الثقافة المالية": svg('<ellipse cx="9" cy="6.8" rx="5.5" ry="2.8"/><path d="M3.5 6.8v4.4c0 1.3 1.8 2.4 4.2 2.7M3.5 11.2v4.4c0 1.3 1.8 2.4 4.2 2.7M14.5 6.8v2.4"/><ellipse cx="15.5" cy="13.2" rx="5" ry="2.5"/><path d="M10.5 13.2v4.6c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-4.6"/>'),
    "التربية الإسلامية": svg('<path d="M4.5 20.5v-6.8h15v6.8zM6.3 13.7c0-3.4 3.7-4 5.7-6.7 2 2.7 5.7 3.3 5.7 6.7"/><path d="M12 7V4M10.2 20.5v-2.6a1.8 1.8 0 0 1 3.6 0v2.6"/>'),
    "الرياضيات": svg('<path d="M4.3 7.3h6M7.3 4.3v6M13.8 7.3h6M5.2 14.2l4.3 4.3M9.5 14.2l-4.3 4.3M13.8 14.7h6M13.8 18.2h6"/>'),
    "رياضيات الأعمال": svg('<path d="M18.5 5.5l-13 13"/><circle cx="7.3" cy="7.3" r="2.6"/><circle cx="16.7" cy="16.7" r="2.6"/>'),
    "العلوم": svg('<path d="M5.5 20.5h13M8.5 17h6M9.3 4.6l3.2-1.3 3 7.3-3.2 1.3zM14.5 11.8a4.8 4.8 0 0 1 1 8.7M11 12.8l.7 1.7"/>'),
    "الفيزياء": svg('<circle cx="12" cy="12" r="1.3" fill="currentColor"/><ellipse cx="12" cy="12" rx="9" ry="3.7"/><ellipse cx="12" cy="12" rx="9" ry="3.7" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.7" transform="rotate(120 12 12)"/>'),
    "الكيمياء": svg('<path d="M9.3 3.5h5.4M10.3 3.5v6L5 18.3a1.5 1.5 0 0 0 1.3 2.2h11.4a1.5 1.5 0 0 0 1.3-2.2L13.7 9.5v-6M7.4 14.7h9.2"/>'),
    "العلوم الحياتية": svg('<path d="M5.5 17.5C4 9.5 10 4.8 19.7 4.5c.6 9-4 14.6-10.4 14.2-1.6-.1-2.9-.5-3.8-1.2Z"/><path d="M3.8 20.7c1.8-4.8 5-8.2 10-10.4"/>'),
    "علوم الأرض والبيئة": svg('<path d="M2.8 19.5 9 8.2l3.7 6.6 2.4-3.6 6.1 8.3z"/><circle cx="17.6" cy="5.8" r="2.1"/>'),
    "الاجتماعيات": svg('<path d="M3.5 6.6 9 4.4l6 2.2 5.5-2.2v13L15 19.6l-6-2.2-5.5 2.2zM9 4.4v13M15 6.6v13"/>'),
    "التاريخ": svg('<path d="M6.3 3.5h11.4M6.3 20.5h11.4M7.5 3.5c0 5 4.5 5.4 4.5 8.5s-4.5 3.5-4.5 8.5M16.5 3.5c0 5-4.5 5.4-4.5 8.5s4.5 3.5 4.5 8.5"/>'),
    "الجغرافيا": svg('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.6 5.2 3.6 8.5s-1.2 6.1-3.6 8.5c-2.4-2.4-3.6-5.2-3.6-8.5S9.6 5.9 12 3.5Z"/>'),
    "التربية الوطنية والمدنية": svg('<path d="M5 21V3.8M5 4.3h14.5l-3.2 4.2 3.2 4.2H5"/>'),
    "المهارات الرقمية": svg('<rect x="4.3" y="4.8" width="15.4" height="10.8" rx="1.8"/><path d="M2.5 19.2h19M10 8.2l-1.9 2 1.9 2M14 8.2l1.9 2-1.9 2"/>'),
    "التربية المهنية": svg('<path d="M14.6 6.6a4.4 4.4 0 0 1 5.7-1.4l-2.9 2.9.5 2 2 .5 2.9-2.9M20.8 9.6a4.4 4.4 0 0 1-6 4.6l-7 7a2 2 0 0 1-2.9-2.9l7-7a4.4 4.4 0 0 1 2.7-5.7" transform="translate(-1.4 -.6)"/>'),
    "التربية الفنية": svg('<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 1.8-1 1.4-2-.5-1.3.3-2.5 1.7-2.5H17a3.5 3.5 0 0 0 3.5-3.5c0-5-3.8-9-8.5-9Z"/><circle cx="7.6" cy="11" r="1" fill="currentColor"/><circle cx="10.5" cy="7.6" r="1" fill="currentColor"/><circle cx="15" cy="8" r="1" fill="currentColor"/>'),
    "التربية الرياضية": svg('<circle cx="12" cy="12" r="8.5"/><path d="m12 8.3 3.5 2.6-1.3 4.1H9.8l-1.3-4.1zM12 8.3V3.6M15.5 10.9l4.5-1.4M14.2 15l2.7 3.8M9.8 15l-2.7 3.8M8.5 10.9 4 9.5"/>'),
    "التربية الموسيقية": svg('<path d="M9 17.5V5.8l10.5-2v11.7"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="17" cy="15.5" r="2.5"/>'),
    "الفلسفة": svg('<path d="M9.3 17.3h5.4M10.2 20.5h3.6M8.6 14.2a6 6 0 1 1 6.8 0c-.7.6-1 1.2-1 2H9.6c0-.8-.3-1.4-1-2Z"/>'),
    "علوم النفس والاجتماع": svg('<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 19.5c.9-3 3.3-4.8 6.5-4.8s5.6 1.8 6.5 4.8M15.5 5.2a3.5 3.5 0 0 1 0 6.6M17.5 14.9c2 .6 3.4 2.2 4 4.6"/>')
  };
  const CH = { "اللغة العربية": "ض", "اللغة الإنجليزية": "En", "اللغة الفرنسية": "Fr" };
  const BOOK = svg('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v14.5H6.5A2.5 2.5 0 0 0 4 20z"/><path d="M4 20a1.5 1.5 0 0 0 1.5 1.5H20v-4"/>');
  const icon = (s) => (CH[s] ? `<b class="te-ch" aria-hidden="true">${CH[s]}</b>` : I[s] || BOOK);
  const TICK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

  const GR = [["7", "السابع"], ["8", "الثامن"], ["9", "التاسع"], ["10", "العاشر"], ["11", "الحادي عشر"], ["12", "الثاني عشر"]];
  const ALL = GR.map((x) => x[0]);
  // مواد الاجتماعيات يدرّسها غالبًا المعلم نفسه، فتُختار معًا
  const FAM = ["التاريخ", "الجغرافيا", "التربية الوطنية والمدنية", "الاجتماعيات"], MAX = 2, TOP = 4;
  const ORD = ["الأول", "الثاني", "الثالث", "الرابع"];

  // مباحث كل صف: من إعدادات المنصة، وهذه نسخة احتياط
  let LIST = (() => {
    const c = ["الثقافة المالية", "التربية الإسلامية", "اللغة العربية", "اللغة الإنجليزية", "الرياضيات"], d = "المهارات الرقمية", a = ["العلوم", "الاجتماعيات", d, "التربية المهنية", "التربية الفنية", "التربية الرياضية"],
      s = ["الفيزياء", "الكيمياء", "العلوم الحياتية", "علوم الأرض والبيئة"], n = "التربية الوطنية والمدنية";
    return { "7": c.concat(a), "8": c.concat(a), "9": c.concat(s, "التاريخ", "الجغرافيا", n, d), "10": c.concat(s, "التاريخ", "الجغرافيا", n, d), "11": c.concat(s, "التاريخ", d), "12": c.concat(s, "التاريخ", d, "الجغرافيا", "الفلسفة", "علوم النفس والاجتماع") };
  })();
  function set(cfg) { if (cfg && cfg.subjects && ALL.every((g) => Array.isArray(cfg.subjects[g]) && cfg.subjects[g].length)) LIST = cfg.subjects; }
  set(window.SETTINGS_CACHED); if (window.SETTINGS && window.SETTINGS.then) window.SETTINGS.then(set).catch(() => {});
  const subjects = () => { const o = []; ALL.forEach((g) => LIST[g].forEach((s) => { if (!o.includes(s)) o.push(s); })); return o; };
  const gradesOf = (s) => ALL.filter((g) => LIST[g].includes(s));

  const sortG = (a) => a.slice().sort((x, y) => x - y);
  // {مبحث: [صفوف]} ↔ [{s, g}]
  const toList = (o, order) => Object.keys(o || {}).sort((a, b) => ((order || []).indexOf(a) + 99) % 99 - ((order || []).indexOf(b) + 99) % 99).map((s) => ({ s, g: sortG(o[s] || []) }));
  const gText = (g) => (g.length === 6 ? "كل الصفوف" : (g.length === 1 ? "الصف " : "الصفوف ") + sortG(g).join("، "));
  // ما يُسمح بإضافته الآن: مبحثان، أو مواد الاجتماعيات معًا
  function canAdd(v, free) {
    const left = subjects().filter((s) => !v.some((x) => x.s === s));
    if (v.length >= TOP) return [];
    if (free || v.length < MAX) return left;
    return v.every((x) => FAM.includes(x.s)) ? left.filter((s) => FAM.includes(s)) : [];
  }

  // o: { value: [{s, g}], free (لوحة الإدارة: بلا حد المبحثين), onChange(v) }
  function editor(el, o) {
    let v = (o.value || []).map((x) => ({ s: x.s, g: sortG(x.g) })), pick = v.length ? -1 : 0, wide = {};   // pick: رقم المبحث الذي يُختار الآن، و-1 لا شيء
    const change = () => o.onChange && o.onChange(get()), mine = !o.free;   // mine: المعلم نفسه يختار، فالكلام موجّه له
    const get = () => v.map((x) => ({ s: x.s, g: x.g.slice() }));
    const tiles = (L) => `<div class="te-t" role="group" aria-label="المباحث">${L.map((s) => `<button type="button" class="te-s" data-s="${esc(s)}"><span class="te-i">${icon(s)}</span><span>${esc(s)}</span></button>`).join("")}</div>`;
    function picker(k) {
      const rest = v.filter((_, i) => i !== k), L = canAdd(rest, o.free), sib = rest.length && rest.every((x) => FAM.includes(x.s)) ? L.filter((s) => FAM.includes(s)) : [], other = L.filter((s) => !sib.includes(s));
      return `<section class="te-p" data-pick><div class="te-ph"><b>${!mine ? "اختر المبحث" : k === 0 ? "ما مبحثك؟" : "ما مبحثك " + ORD[k] + "؟"}</b>${v.length ? '<button type="button" class="te-l" data-cancel>إلغاء</button>' : ""}</div>` +
        (sib.length && other.length ? `<p class="te-n">مواد الاجتماعيات تُختار معًا</p>${tiles(sib)}<p class="te-n">أو مبحث آخر</p>` : "") + tiles(sib.length && !other.length ? sib : other) + "</section>";
    }
    function block(x, k) {
      const own = gradesOf(x.s), all = wide[x.s] || !own.length || own.length === 6 || x.g.some((g) => !own.includes(g)), gs = GR.filter(([g]) => all || own.includes(g));
      return `<section class="te-b"><div class="te-h"><span class="te-i">${icon(x.s)}</span><span class="te-w"><b>${esc(x.s)}</b>${v.length > 1 ? `<small>المبحث ${ORD[k]}</small>` : ""}</span>
          <button type="button" class="te-l" data-ch="${k}" aria-label="تغيير مبحث ${esc(x.s)}">تغيير</button>${v.length > 1 ? `<button type="button" class="te-l" data-rm="${k}" aria-label="حذف مبحث ${esc(x.s)}">حذف</button>` : ""}</div>
        <p class="te-n" id="teq${k}">${mine ? "في أيّ صفوف تدرّس " + esc(x.s) + "؟" : "صفوف " + esc(x.s)}</p>
        <div class="te-g" role="group" aria-labelledby="teq${k}">${gs.map(([g, n]) => `<button type="button" class="te-x" data-k="${k}" data-g="${g}" aria-pressed="${x.g.includes(g)}" aria-label="الصف ${n}"><b>${g}</b><span>${n}</span></button>`).join("")}</div>
        ${all ? "" : `<button type="button" class="te-l" data-wide="${esc(x.s)}">${mine ? "أدرّسه لصف آخر" : "صفوف أخرى"}</button>`}</section>`;
    }
    function draw(focus) {
      const L = canAdd(v, o.free), full = v.length && v.every((x) => x.g.length), fam = v.length >= MAX && !o.free;
      el.innerHTML = `<div class="te">` + v.map((x, k) => (k === pick ? picker(k) : block(x, k))).join("") + (pick === v.length ? picker(pick) : "") +
        (pick < 0 && L.length && full ? `<button type="button" class="te-add" data-add><span aria-hidden="true">+</span><span><b>${fam ? "أضف مادة أخرى من الاجتماعيات" : v.length === 1 && mine ? "أدرّس مبحثًا ثانيًا" : "أضف مبحثًا آخر"}</b><small>${fam ? esc(L.join("، ")) : !mine ? (v.length >= MAX ? "استثناء منك: أكثر من مبحثين" : "") : v.length === 1 && FAM.includes(v[0].s) ? "ومواد الاجتماعيات تُختار معًا" : "اختياري"}</small></span></button>` : "") +
        (pick < 0 && !L.length && v.length >= MAX && !o.free ? '<p class="te-n">مبحثان على الأكثر لكل حساب.</p>' : "") + "</div>";
      el.querySelectorAll("[data-s]").forEach((b) => (b.onclick = () => {
        const s = b.dataset.s, own = gradesOf(s), k = pick; v[k] = { s, g: own.length === 1 ? own.slice() : [] }; pick = -1; draw(`[data-k="${k}"]`); change();
        const h = el.querySelectorAll(".te-b")[k]; if (h && h.getBoundingClientRect().top < 0) h.scrollIntoView({ block: "start" });
      }));
      el.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => {
        const x = v[+b.dataset.k], g = b.dataset.g, was = v.every((y) => y.g.length); x.g = x.g.includes(g) ? x.g.filter((y) => y !== g) : sortG(x.g.concat(g));
        b.setAttribute("aria-pressed", x.g.includes(g)); if (was !== v.every((y) => y.g.length)) draw(`[data-k="${b.dataset.k}"][data-g="${g}"]`); change();
      }));
      const on = (q, f) => el.querySelectorAll(q).forEach((b) => (b.onclick = () => f(b)));
      on("[data-ch]", (b) => { pick = +b.dataset.ch; draw(".te-s"); });
      on("[data-rm]", (b) => { v.splice(+b.dataset.rm, 1); pick = -1; draw("[data-add],[data-k]"); change(); });
      on("[data-cancel]", () => { pick = -1; draw("[data-add],[data-ch]"); });
      on("[data-wide]", (b) => { wide[b.dataset.wide] = 1; draw(`[data-k="${v.findIndex((x) => x.s === b.dataset.wide)}"]`); });
      on("[data-add]", () => { pick = v.length; draw(".te-s"); const p = el.querySelector("[data-pick]"); if (p) p.scrollIntoView({ block: "nearest", behavior: "smooth" }); });
      if (focus) { const f = el.querySelector(focus); if (f) f.focus({ preventScroll: true }); }
    }
    draw();
    return { get, error: () => missing(v) };
  }
  function missing(v) { if (!v.length) return "اختر مبحثك."; const x = v.find((y) => !y.g.length); return x ? "اختر صفوف " + x.s + "." : ""; }

  window.Teach = { icon, editor, missing, subjects, gradesOf, canAdd, toList, gText, set, FAM, MAX, TICK };
})();
