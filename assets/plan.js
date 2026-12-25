// الخطة الفصلية وتحليل المحتوى ودفتر التحضير: ملفات كاملة محفوظة في الخادم.
// الخادم يفحص الاشتراك ويكتب اسم المعلم ومدرسته وأسماء المدير والمشرف في خاناتها (doc_get)، والعرض والطباعة هنا.
(function () {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const KINDS = {
    term: ["الخطة الدراسية الفصلية", "النتاجات والاستراتيجيات والتقويم لكل وحدة، موزّعة على الأسابيع", "الخطة الفصلية"],
    analysis: ["تحليل المحتوى", "المفاهيم والحقائق والقيم والمهارات والأنشطة لكل وحدة", "تحليل المحتوى"],
    prep: ["دفتر تحضير الدروس", "تحضير كل درس: التهيئة والشرح والتطبيق والغلق، مع زمن كل مرحلة", "دفتر التحضير"]
  };
  const TERM = { 1: "الفصل الأول", 2: "الفصل الثاني" };
  const pgs = (n) => (n === 1 ? "صفحة واحدة" : n === 2 ? "صفحتان" : n + (n % 100 >= 3 && n % 100 <= 10 ? "\u00a0صفحات" : "\u00a0صفحة"));

  // ---------- المتاح لهذا المعلم (صفوفه ومواده فقط) ----------
  let M = null, P = null;   // M: {docs, me}
  function load(force) {
    if (M && !force) return Promise.resolve(M);
    if (!P) P = U.rpcFetch("docs_mine", {}).then((r) => { if (r && r.ok) M = r; }).catch(() => {}).then(() => { P = null; return M; });
    return P;
  }
  const docs = () => (M ? M.docs : []), uniq = (a) => [...new Set(a)];
  const grades = () => uniq(docs().map((d) => d.grade)).sort((a, b) => a - b);
  const ready = () => uniq(docs().filter((d) => d.mine !== false).map((d) => d.grade)).sort((a, b) => a - b);   // صفوف جهزت ملفاتها لمواد هذا المعلم
  const subjects = (g) => uniq(docs().filter((d) => d.grade === String(g)).map((d) => d.subject));
  const covers = (s) => { const L = docs().filter((d) => d.subject === s && d.mine !== false), M2 = L.length ? L : docs(), t = M2[0] && M2[0].title; return ["prep", "analysis", "term"].map((k) => (M2.find((d) => d.title === t && d.kind === k) || {}).id).filter(Boolean); };   // أغلفة ملفات مبحثه
  const has = (g, s) => docs().some((d) => d.grade === String(g) && (!s || d.subject === s));

  // ---------- الصفحة ----------
  const V = { s: "", open: false };   // المادة المعروضة، وهل بطاقة البيانات مفتوحة
  // حقول التوجيهي التي تدرس هذا الملف: لافتات صغيرة بجانب اسمه
  const fields = (d) => (d.grade !== "12" || !window.Tracks ? [] : /مهني/.test(d.track) ? ["المسار المهني"] : /حقل الأعمال/.test(d.title + d.track) ? ["الأعمال"] : Tracks.of(d.subject).map((k) => Tracks.META[k].n));
  const terms = () => uniq(docs().filter((d) => d.mine !== false).map((d) => String(d.term))).sort();
  async function page(A) {   // A: ما تحتاجه من learn.js. البيانات حُمّلت قبلها، والتنقل بين المواد لا ينتظر الخادم
    const { $, G, GN, ls, crumb, gradeChips, wire, toast, buy, jb, PR } = A;
    if (!M) await load(); if (!M) throw new Error("load");
    const forG = (g) => GN(g).replace(/^الصف/, "للصف");
    const mineS = uniq(docs().filter((d) => d.grade === G && d.mine !== false).map((d) => d.subject)), subs = mineS.concat(subjects(G).filter((x) => !mineS.includes(x))), S = subs.includes(V.s) ? V.s : subs.includes(A.subj) ? A.subj : subs[0], me = M.me;
    const top = crumb("الخطة وتحليل المحتوى ودفتر التحضير", "ملفات كاملة عليها اسمك ومدرستك. نزّلها PDF، أو عدّلها ثم اطبعها") + gradeChips();
    if (!S) { const g = ready();
      $("ln").innerHTML = top + `<div class="card pad soon">${ic("clock", "lg")}<div><h3>ملفات ${GN(G)} قيد التجهيز</h3><p>${g.length ? "الجاهز الآن من صفوفك: " + g.map(GN).join("، ") + "." : "نجهّز ملفات موادك الآن، وستظهر هنا فور جاهزيتها."}</p>
        ${g.length ? `<div class="row wrap" style="gap:8px">${g.map((x) => `<button class="btn primary" data-grade="${x}">افتح ملفات ${GN(x)}</button>`).join("")}</div>` : ""}</div></div>`;
      return wire(); }
    const list = docs().filter((d) => d.grade === G && d.subject === S), pro = A.own || list.every((d) => d.open), sup = me.sup[S] || { n: "", g: "m" }, saved = me.sec[G];
    // F: ما في البطاقة الآن. الجنس يُقترح من اسم المدرسة حتى يؤكده المعلم
    const key = G + "|" + S, dr = V.draft && V.draft.key === key ? V.draft.F : null, F = dr || { gender: me.gender || me.auto || "", principal: me.principal, principal_g: me.principal_g || me.auto || "m", supervisor: sup.n, supervisor_g: sup.g, sec: (saved || (A.sections ? A.sections(G).map((x) => Tracks.clean(x)) : [])).slice(0, 8) };
    let dirty = !!dr || !me.gender || !saved && F.sec.length > 0;
    const touch = () => { dirty = true; V.draft = { key, F }; };   // ما كتبه ولم يحفظه بعد يبقى لو أُعيد رسم الصفحة
    const shut = !V.open && me.gender && me.principal && sup.n;
    const two = (k, a, b) => `<div class="seg pn-g" role="group" data-k="${k}">${[["m", a], ["f", b]].map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${F[k] === v}">${t}</button>`).join("")}</div>`;
    const lock = (t, v, x) => `<div class="pn-r"><div class="pn-n"><span>${t}</span><b>${ic("lock", "sm")}${esc(v || "—")}</b></div>${x || ""}</div>`;
    const inp = (id, t, v, x) => `<div class="pn-r"><label class="field grow"><span>${t}</span><input class="input" id="${id}" maxlength="60" value="${esc(v)}" placeholder="اكتب الاسم" autocomplete="off"></label>${x || ""}</div>`;
    const card = shut
      ? `<section class="card pad pn-me shut"><span class="pn-ok">${ic("check", "sm")}</span><div class="grow"><b>بياناتك مكتوبة على كل الملفات</b><span class="tiny">${me.gender === "f" ? "المعلّمة" : "المعلّم"} ${esc(me.name)} · ${me.principal_g === "f" ? "المديرة" : "المدير"} ${esc(me.principal)} · ${sup.g === "f" ? "المشرفة" : "المشرف"} ${esc(sup.n)}${F.sec.length ? " · الشعب: " + esc(F.sec.join("، ")) : ""}</span></div><button class="btn outline sm" id="pnEd">تعديل</button></section>`
      : `<section class="card pad pn-me"><h3 class="pl-h">${ic("user", "sm")} بياناتك على الملفات</h3><p class="tiny" style="margin:-4px 0 10px">تكتبها مرة واحدة، وتنزل على كل ملفاتك. الخانة التي تتركها فارغة تبقى منقّطة لتكتبها بيدك.</p>
          <div class="pn-2">${lock("المعلّم/ة", me.name, two("gender", "معلّم", "معلّمة"))}
          ${lock("المدرسة", [me.school, me.directorate].filter(Boolean).join(" — "))}
          ${inp("pnP", "مدير المدرسة أو مديرتها", F.principal, two("principal_g", "مدير", "مديرة"))}
          ${inp("pnS", "المشرف التربوي لمبحث " + esc(S), F.supervisor, two("supervisor_g", "مشرف", "مشرفة"))}</div>
          ${!me.gender && !me.auto ? `<p class="tiny pn-hint">اختر معلّم أو معلّمة حتى نكتبها صحيحة على الملفات.</p>` : ""}
          <div class="pn-sc"><span class="pn-l">شعبك في ${GN(G)} <small>اختياري</small></span><div id="pnC"></div></div>
          <button class="btn primary" id="pnSv" style="margin-top:14px">حفظ البيانات</button></section>`;
    const sets = uniq(list.map((d) => d.term + "|" + d.title)).map((k) => list.filter((d) => d.term + "|" + d.title === k)), others = subs.filter((x) => !mineS.includes(x)), n3 = (L) => (L.length === 3 ? "الثلاثة" : L.length === 2 ? "الملفين" : "الملف");
    $("ln").innerHTML = top + (mineS.length > 1 || others.length ? `<div class="pn-sb"><div class="row wrap" style="gap:8px" role="tablist" aria-label="المادة">${(mineS.length ? mineS : subs).map((s) => `<button class="chip ${s === S ? "on" : ""}" role="tab" aria-selected="${s === S}" data-s="${esc(s)}">${esc(s)}</button>`).join("")}</div>${mineS.length && others.length ? `<select class="input sm" id="pnO" aria-label="مواد أخرى مفتوحة لك"><option value="">مواد أخرى مفتوحة لك</option>${others.map((s) => `<option ${s === S ? "selected" : ""}>${esc(s)}</option>`).join("")}</select>` : ""}</div>` : "") +
      (pro ? "" : !A.known() ? A.unknown() : A.pend() || `<div class="fl-buy"><div class="grow"><b>كل ملفات مبحثك ${forG(G)} ${jb(PR.docs)}</b><span>عاين الصفحات الأولى مجانًا وشاهد اسمك عليها. وإن أردت كل خدمات الصف فهي ${jb(PR.capGrade)}.</span></div><div class="row wrap" style="gap:8px"><button class="btn gold" id="pnBuy">افتح الملفات ${jb(PR.docs)}</button><button class="btn ghost" data-go="plans">كل الباقات</button></div></div>`) + (pro ? card : "") +
      (pro && sets.length > 1 ? `<div class="fl-all"><span class="grow"><b>${list.length} ملفات لمبحث ${esc(S)}</b><span class="tiny">كلها ببياناتك، في ملف PDF واحد جاهز للطباعة.</span></span><button class="btn primary" data-get="${list.map((d) => d.id)}" data-n="ملفات ${esc(S)}">${ic("down", "sm")}<span>نزّلها كلها</span></button></div>` : "") +
      sets.map((L) => { const a = L[0], ids = L.map((d) => d.id);
        return `<section class="card fl-set"><header><div class="grow"><h3>${esc(a.title)}</h3><p class="fl-m"><span class="pill gold">${TERM[a.term]}</span><span>${esc(a.units)}</span>${fields(a).map((x) => `<span class="fl-tk">${x}</span>`).join("")}</p></div>
            ${pro ? `<div class="fl-go"><button class="btn primary" data-get="${ids}" data-n="${esc(a.title)}">${ic("down", "sm")}<span>نزّل ${n3(L)} بضغطة</span></button><button class="fl-z" data-zip="${ids}" data-n="${esc(a.title)}">أو كل ملف لوحده</button></div>` : ""}</header>
          <div class="fl-g">${L.map((d) => { const x = KINDS[d.kind]; return `<article class="fl-d"><button class="fl-c" data-doc="${d.id}" aria-label="${pro ? "افتح" : "عاين"} ${x[0]}"><img src="assets/covers/${d.id}.webp?v=1" width="420" height="297" alt="" loading="lazy" decoding="async"></button>
            <div class="fl-t"><b>${x[0]}</b><span class="tiny">${pgs(d.n)}. ${x[1]}</span><div class="fl-b"><button class="btn outline sm" data-doc="${d.id}">${ic("eye", "sm")}${pro ? "افتح وعدّل" : "عاين مجانًا"}</button>${pro ? `<button class="btn primary sm" data-get="${d.id}" data-n="${esc(a.title)}">${ic("down", "sm")}<span>PDF</span></button>` : ""}</div></div></article>`; }).join("")}</div></section>`; }).join("") + (pro ? "" : card);   // غير المشترك يرى الملفات أولًا، وبياناته بعدها
    wire(); A.wireRe();
    // إعادة رسم مع إبقاء التركيز على الزر نفسه، أو على بطاقة البيانات إن كان فيها
    const qa = (q) => [...document.querySelectorAll(q)], again = () => { const a = document.activeElement, s = a && a.dataset && a.dataset.s, me = a && a.closest && a.closest(".pn-me");
      return page(A).then(() => { const n = (s && qa("[data-s]").find((x) => x.dataset.s === s)) || (a && a.id && $(a.id)) || (me && document.querySelector(".pn-me")); if (n) { if (n.matches(".pn-me")) n.tabIndex = -1; n.focus({ preventScroll: true }); } }); };
    qa("[data-s]").forEach((b) => (b.onclick = () => { V.s = b.dataset.s; V.open = false; again(); }));
    if ($("pnO")) $("pnO").onchange = (e) => { if (e.target.value) { V.s = e.target.value; V.open = false; again(); } };
    if ($("pnEd")) $("pnEd").onclick = () => { V.open = true; again(); };
    if ($("pnC")) Tracks.sections($("pnC"), { grade: G, value: F.sec, multi: true, max: 8, voc: list.some((d) => /مهني/.test(d.track)), toast: (t) => toast(t, true), onChange: (v) => { F.sec = v; touch(); } });
    qa(".pn-g button").forEach((b) => (b.onclick = () => { const g = b.parentNode; F[g.dataset.k] = b.dataset.v; touch(); g.classList.remove("bad"); g.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); }));
    [["pnP", "principal"], ["pnS", "supervisor"]].forEach(([id, k]) => { if ($(id)) $(id).oninput = (e) => { F[k] = e.target.value; touch(); }; });
    const need = () => { if (F.gender) return true; const g = document.querySelector('.pn-g[data-k="gender"]'); if (g) { g.classList.add("bad"); g.scrollIntoView({ block: "center" }); } toast("اختر أولًا: معلّم أم معلّمة", true); return false; };
    async function saveMe() {
      const r = await U.rpcFetch("doc_people_set", { p: { gender: F.gender, principal: F.principal, principal_g: F.principal_g, subject: S, supervisor: F.supervisor, supervisor_g: F.supervisor_g, grade: G, sections: F.sec } });
      if (!r || !r.ok) throw new Error((r && r.error) || "تعذّر الحفظ، حاول مرة ثانية"); M.me = r.me; dirty = false; V.draft = null; }
    if ($("pnSv")) $("pnSv").onclick = async () => { if (!need()) return; const b = $("pnSv"); U.spin(b, true, "جارٍ الحفظ…"); try { await saveMe(); V.open = false; toast("حُفظت بياناتك، وستُكتب على كل ملفاتك"); again(); } catch (e) { U.spin(b, false); toast(e.message, true); } };
    const sub = async () => { if (dirty && F.gender && !shut) { try { await saveMe(); } catch (e) {} } buy([G], ["docs"], () => { if (location.hash === "#/plan") A.redraw(); }); }, go = (id) => (!pro || need()) && show({ id, ls, toast, uid: A.uid, sub, price: A.known() && !A.pend() ? jb(PR.docs) : "", before: () => (dirty && F.gender ? saveMe() : null) });
    if ($("pnBuy")) $("pnBuy").onclick = sub;
    qa("[data-doc]").forEach((b) => (b.onclick = () => go(+b.dataset.doc)));
    const get = (b, sep) => { if (need()) download(b, b.dataset[sep ? "zip" : "get"].split(",").map(Number), { sep, name: b.dataset.n, toast, uid: A.uid, open: go, before: () => (dirty ? saveMe() : null), after: () => { if (!shut && F.principal && F.supervisor) { V.open = false; again(); } } }); };
    qa("[data-get]").forEach((b) => (b.onclick = () => get(b, false))); qa("[data-zip]").forEach((b) => (b.onclick = () => get(b, true)));
    if (pro && window.DocPdf && list.length) (window.requestIdleCallback || setTimeout)(() => DocPdf.warm().catch(() => {}), { timeout: 4000 });   // نجهّز الأداة والخط حتى يكون التنزيل فوريًّا
  }

  // ---------- التنزيل PDF بضغطة: ملف، أو ملفات المبحث كلها في ملف واحد، أو كل ملف لوحده ----------
  const edited = (uid, id) => { try { return Object.keys(localStorage).some((k) => k.startsWith("nitajati_doc_" + uid + "_" + id + "_") && localStorage.getItem(k) !== "{}"); } catch (e) { return false; } };
  const fname = (d) => `${KINDS[d.kind][2]} - ${d.title} - الصف ${d.grade} - ${TERM[d.term]}`;
  let busy = false;
  async function download(b, ids, o) {
    if (busy) return o.toast("جارٍ تجهيز ملف آخر…"); if (!window.DocPdf) return o.toast("حدّث الصفحة ثم حاول مرة ثانية", true);
    // عدّل على ملف بيده: النسخة الجاهزة لا تحمل تعديله، فنخيّره
    const ed = ids.filter((id) => edited(o.uid, id)), D = (id) => docs().find((d) => d.id === id);
    if (ed.length) { const w = await askEdited(ed.map((id) => KINDS[D(id).kind][0]), ed.length === 1); if (w === "open") return o.open(ed[0]); if (w !== "ok") return; }
    const t = b.querySelector("span") || b, was = t.textContent, say = (x) => { t.textContent = x; };
    busy = true; b.disabled = true; b.setAttribute("aria-busy", "true"); say("جارٍ التجهيز…");
    try {
      await o.before(); const got = [], step = 6; let who = null;
      for (let i = 0; i < ids.length; i += step) { const r = await U.rpcFetch("docs_pdf", { p_ids: ids.slice(i, i + step) }); if (!r || !r.ok) throw new Error((r && r.error) || "تعذّر تجهيز الملف، حاول مرة ثانية"); who = r.who; got.push(...r.docs); if (ids.length > step) say(`${Math.min(i + step, ids.length)} من ${ids.length}`); }
      const d0 = got[0], base = `${o.name} - الصف ${d0.grade} - ${TERM[d0.term]}`;
      if (o.sep && got.length > 1) { const files = []; for (const d of got) { say(`${files.length + 1} من ${got.length}`); files.push({ name: fname(d) + ".pdf", bytes: await DocPdf.build([d], who) }); } DocPdf.save(DocPdf.zip(files), base + ".zip"); }
      else DocPdf.save(await DocPdf.build(got, who, (i, n) => n > 1 && say(`${i} من ${n}`)), (got.length > 1 ? base : fname(d0)) + ".pdf");
      o.toast(got.length > 1 ? "نزلت ملفاتك وعليها بياناتك" : "نزل الملف وعليه بياناتك"); o.after && o.after();
    } catch (e) { o.toast(e.message, true); }
    busy = false; b.disabled = false; b.removeAttribute("aria-busy"); say(was);
  }
  function askEdited(names, one) {
    return new Promise((done) => { let end = false; const fin = (v) => { if (!end) { end = true; U.closeSheet(); done(v); } };
      const b = U.openSheet(`<h3>${ic("alert", "sm")} عدّلت على ${esc(names.join(" و"))}</h3><p class="muted" style="margin:6px 0 14px">ملف التنزيل الجاهز بالنص الأصلي، وليس فيه تعديلك. لتحفظ نسختك المعدّلة افتح الملف واضغط «طباعة أو حفظ PDF».</p>
        <div class="row wrap" style="gap:8px">${one ? `<button class="btn primary grow" data-a="open">افتح نسختي المعدّلة</button>` : ""}<button class="btn outline ${one ? "" : "grow"}" data-a="ok">نزّل النص الأصلي</button><button class="btn ghost" data-a="no">إلغاء</button></div>`);
      b.querySelectorAll("[data-a]").forEach((x) => (x.onclick = () => fin(x.dataset.a))); });
  }

  // ---------- نافذة العرض والطباعة ----------
  const url = (f) => new URL("assets/" + f, location.href).href;
  const CSS = () => `@font-face{font-family:NtNaskh;src:url("${url("naskh-r.woff?v=1")}") format("woff");font-weight:400;font-display:block}@font-face{font-family:NtNaskh;src:url("${url("naskh-b.woff?v=1")}") format("woff");font-weight:700;font-display:block}
    @page{size:A4 landscape;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0}body{font-family:NtNaskh,"Noto Naskh Arabic","Traditional Arabic",serif;color:#000;direction:rtl;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .pg{position:relative;width:841.8pt;height:595.2pt;overflow:hidden;background:#fff;break-after:page}.pg:last-child{break-after:auto}
    .hd,.ft{position:absolute;right:36pt;left:36pt;display:flex;align-items:center;font-size:10pt;line-height:16pt;font-weight:700}.hd{top:15pt;border-bottom:1pt solid #0f2537;padding:1pt 0 3pt}.ft{bottom:15pt;border-top:1pt solid #0f2537;padding:3pt 0 1pt}.hd>*,.ft>*{padding:0 3.5pt;overflow:hidden;white-space:nowrap}
    .hd>:nth-child(1){width:200pt}.hd>:nth-child(2){width:339.9pt;text-align:center;font-size:9pt;color:#0f2537}.hd>:nth-child(3){width:230pt;text-align:center}.ft>:nth-child(1){width:260pt}.ft>:nth-child(2){width:249.9pt;text-align:center}.ft>:nth-child(3){width:260pt;text-align:center;font-size:9pt}
    .bd{position:absolute;top:50pt;right:36pt;width:769.9pt;height:502.8pt}.bd p{margin:0;white-space:pre-wrap;overflow-wrap:break-word}.bd table{border-collapse:collapse;table-layout:fixed;margin:0 auto}.bd td{border:.75pt solid #000;padding:1pt 3.5pt;vertical-align:middle;text-align:right}.bd td.t{vertical-align:top}
    .b{font-weight:700}.n{font-weight:400}.bd p.c{text-align:center}.k{color:#0f2537}.u{color:#1f3864}.x{color:#000}.A{background:#eeece1}.B{background:#ddd9c3}.C{background:#d6e3bc}.D{background:#fbd4b4}.F{background:#f2f2f2}.bd p.i{height:51.65pt;margin-bottom:6pt}.i img{width:244.8pt;height:51.65pt;display:block}bdi{unicode-bidi:isolate}
    .tb{position:sticky;top:0;z-index:9;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;padding:10px 16px;background:#06402a;color:#fff;font:500 15px/1.6 Tajawal,Tahoma,sans-serif}.tb b{font-size:16px}.tb .g{flex:1;min-width:200px}.tb small{display:block;font-size:13.5px;color:#f6ecd3}
    .tb button{border:0;border-radius:10px;min-height:44px;padding:0 18px;font:700 15px Tajawal,Tahoma,sans-serif;cursor:pointer;background:#d6ab3c;color:#1d1a08}.tb button.o{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.55)}
    @media screen{body{background:#d9ddd6}.pg{zoom:var(--z,1);margin:14px auto;box-shadow:0 12px 34px -18px rgba(0,0,0,.5)}td[contenteditable]{cursor:text}td[contenteditable]:hover{box-shadow:inset 0 0 0 2px #d6ab3c}td[contenteditable]:focus{outline:2.5px solid #bf902a;outline-offset:-2px;background:#fffbe9}}
    @media print{.tb{display:none}.pg{zoom:1;margin:0;box-shadow:none}}`;
  const LOCK = `@media print{body *{display:none!important}body:after{content:"نسخة معاينة. الطباعة للمشتركين";display:block;font:700 22px sans-serif;text-align:center;margin-top:40mm}}.wm{position:fixed;inset:0;display:grid;place-items:center;pointer-events:none;z-index:8}.wm span{font:800 min(15vw,120px) Tajawal,sans-serif;color:rgba(168,119,31,.2);transform:rotate(-24deg);white-space:nowrap}`;

  // تعديلات المعلم على النص تُحفظ على جهازه، بوسوم التنسيق فقط
  function clean(h) { const d = new DOMParser().parseFromString("<body>" + h, "text/html"), ok = { P: 1, SPAN: 1, BDI: 1, BR: 1, B: 1, DIV: 1 };
    d.body.querySelectorAll("*").forEach((e) => { if (!ok[e.tagName]) return e.replaceWith(d.createTextNode(e.textContent)); [...e.attributes].forEach((a) => { if (!(a.name === "class" || a.name === "dir" || (a.name === "style" && /^[\w\s:;.,%#-]*$/.test(a.value)))) e.removeAttribute(a.name); }); });
    return d.body.innerHTML; }
  // لو طال النص (اسم طويل أو تعديل) يصغر محتوى الصفحة حتى يبقى كله ظاهرًا
  function fit(pg) { const b = pg.querySelector(".bd"), i = b.firstElementChild; let z = 1; i.style.zoom = ""; while (z > 0.6 && i.getBoundingClientRect().height > b.getBoundingClientRect().height + 1) { z -= 0.02; i.style.zoom = z.toFixed(2); } }
  function fitLine(e, w) { let f = parseFloat(w.getComputedStyle(e).fontSize); while (f > 8 && e.scrollWidth > e.clientWidth + 1) { f -= 0.4; e.style.fontSize = f + "px"; } }

  async function show(o) {
    const w = window.open("", "_blank"); if (!w) return o.toast("اسمح للمتصفح بفتح نافذة جديدة", true);   // نفتحها فورًا مع الضغطة حتى لا يحجبها المتصفح
    w.document.write('<p dir="rtl" style="font:16px Tahoma,sans-serif;padding:30px">جارٍ تجهيز الملف…</p>');
    let r; try { await o.before(); r = await U.rpcFetch("doc_get", { p_id: o.id }); if (!r || !r.ok) throw new Error((r && r.error) || "تعذّر تجهيز الملف"); } catch (e) { w.close(); return o.toast(e.message, true); }
    const K = KINDS[r.kind][0], KEY = "nitajati_doc_" + o.uid + "_" + r.id + "_" + r.rev, ed = r.locked ? {} : o.ls.get(KEY, {}), img = url("moe.webp?v=1");
    const hd = `<div class="hd"><span>${esc(r.dir)}</span><span>${esc(r.head)}</span><span>${esc(r.school)}</span></div>`, ft = (i) => `<div class="ft"><span>${esc(r.tt)}: ${esc(r.tn)}</span><span>صفحة ${i + 1} من ${r.n}</span><span dir="ltr">${esc(r.form)}</span></div>`;
    w.document.open(); w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(r.head.split(" | ").slice(0, 3).join(" - "))}</title><link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@500;700;800&display=swap" rel="stylesheet"><style>${CSS()}${r.locked ? LOCK : ""}</style></head><body>
      <div class="tb"><div class="g"><b>${K} — ${esc(r.title)}</b><small>${r.locked ? "معاينة أول " + pgs(r.pages.length) + " من " + r.n + ". الملف كاملًا والطباعة للمشتركين" : pgs(r.n) + " · اضغط على أي خانة في الجدول لتعدّلها قبل الطباعة"}</small></div>${r.locked ? `<button id="sub">افتح الملف كاملًا ${esc(o.price)}</button>` : `<button class="o" id="rst" ${Object.keys(ed).length ? "" : "hidden"}>أرجع النص الأصلي</button><button id="prt">طباعة أو حفظ PDF</button>`}</div>
      ${r.locked ? '<div class="wm"><span>نسخة معاينة</span></div>' : ""}${r.pages.map((p, i) => `<section class="pg">${hd}<div class="bd"><div class="in">${p.replace("§IMG§", img)}</div></div>${ft(i)}</section>`).join("")}</body></html>`); w.document.close();
    const d = w.document, sheets = [...d.querySelectorAll(".pg")], scale = () => d.documentElement.style.setProperty("--z", Math.min(1, (d.documentElement.clientWidth - 12) / 1122.5).toFixed(3));
    const real = (f) => { d.documentElement.style.setProperty("--z", 1); f(); scale(); };   // القياس بحجم الورقة الحقيقي لا بحجم الشاشة
    const all = () => real(() => { sheets.forEach(fit); d.querySelectorAll(".hd>*,.ft>*").forEach((e) => fitLine(e, w)); });
    scale(); w.addEventListener("resize", scale);
    if (r.locked) d.getElementById("sub").onclick = () => { w.close(); window.focus(); o.sub(); };
    else {
      const rst = d.getElementById("rst"), back = [];
      sheets.forEach((pg, a) => pg.querySelectorAll(".bd td").forEach((td, b) => { if (td.querySelector(".w")) return; const k = a + "." + b, org = clean(td.innerHTML); back.push(() => { td.innerHTML = org; }); if (ed[k] != null) td.innerHTML = clean(ed[k]); td.contentEditable = "true"; td.spellcheck = false;   // خانات الاسم والمدرسة ثابتة
        td.onpaste = (e) => { e.preventDefault(); d.execCommand("insertText", false, (e.clipboardData || w.clipboardData).getData("text/plain")); };
        td.onblur = () => { const h = clean(td.innerHTML); if (h === org) delete ed[k]; else ed[k] = h.slice(0, 20000); o.ls.set(KEY, ed); rst.hidden = !Object.keys(ed).length; real(() => fit(pg)); }; }));
      d.getElementById("prt").onclick = () => { if (d.activeElement) d.activeElement.blur(); w.focus(); w.print(); };
      rst.onclick = () => { if (!w.confirm("نحذف تعديلاتك على هذا الملف ونرجع النص الأصلي؟")) return; Object.keys(ed).forEach((k) => delete ed[k]); o.ls.set(KEY, ed); back.forEach((f) => f()); rst.hidden = true; real(() => sheets.forEach(fit)); };
    }
    // الخط والشعار قبل القياس والطباعة، ولا ننتظرهما أكثر من ثوانٍ لو بطؤ الإنترنت
    const wait = (p) => Promise.race([Promise.resolve(p).catch(() => {}), new Promise((s) => setTimeout(s, 5000))]), im = d.querySelector(".i img");
    await wait(Promise.all([d.fonts ? d.fonts.ready : null, im && !im.complete ? new Promise((s) => { im.onload = im.onerror = s; }) : null])); all();
    if (o.prt && !r.locked) setTimeout(() => { w.focus(); w.print(); }, 250);
  }

  window.LearnPlan = { load, page, grades, ready, subjects, has, covers, terms, KINDS, get me() { return M && M.me; } };
})();
