// الخطة الفصلية وتحليل المحتوى ودفتر التحضير: ملفات كاملة محفوظة في الخادم.
// الخادم يفحص الاشتراك ويكتب اسم المعلم ومدرسته وأسماء المدير والمشرف في خاناتها (doc_get)، والعرض والطباعة هنا.
(function () {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const KINDS = {
    term: ["الخطة الدراسية الفصلية", "النتاجات والاستراتيجيات والتقويم لكل وحدة، موزّعة على أسابيع الفصل", "cal"],
    analysis: ["تحليل المحتوى", "المفاهيم والحقائق والقيم والمهارات والأنشطة لكل درس", "layers"],
    prep: ["دفتر تحضير الدروس", "تحضير كامل لكل درس: التهيئة والشرح والتطبيق والغلق، مع زمن كل مرحلة", "book"]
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
  const subjects = (g) => uniq(docs().filter((d) => d.grade === String(g)).map((d) => d.subject));
  const has = (g, s) => docs().some((d) => d.grade === String(g) && (!s || d.subject === s));

  // ---------- الصفحة ----------
  const V = { s: "", open: false };   // المادة المعروضة، وهل بطاقة البيانات مفتوحة
  const splitSec = (t) => uniq(String(t || "").split(/[،,\n]+/).map((x) => x.trim()).filter(Boolean)).slice(0, 8);
  async function page(A) {   // A: ما تحتاجه من learn.js
    const { $, G, GN, ls, has: paid, crumb, gradeChips, wire, toast, buy, jt, PR } = A;
    await load(true); if (!M) throw new Error("load");
    const subs = subjects(G), S = subs.includes(V.s) ? V.s : subs.includes(A.subj) ? A.subj : subs[0], me = M.me;
    const top = crumb("الخطة والتحليل ودفتر التحضير", "ملفات كاملة مكتوب عليها اسمك ومدرستك، جاهزة للطباعة") + gradeChips();
    if (!S) { const g = grades();
      $("ln").innerHTML = top + `<div class="card pad soon">${ic("clock", "lg")}<div><h3>ملفات ${GN(G)} قيد التجهيز</h3><p>${g.length ? "الجاهز الآن من صفوفك: " + g.map(GN).join("، ") + "." : "نجهّز ملفات موادك الآن، وستظهر هنا فور جاهزيتها."}</p>
        ${g.length ? `<div class="row wrap" style="gap:8px">${g.map((x) => `<button class="btn primary" data-grade="${x}">افتح ملفات ${GN(x)}</button>`).join("")}</div>` : ""}</div></div>`;
      return wire(); }
    const pro = paid(G, "rec:sum") && paid(G, "rec:det"), sup = me.sup[S] || { n: "", g: "m" }, saved = me.sec[G];
    // F: ما في البطاقة الآن. الجنس يُقترح من اسم المدرسة حتى يؤكده المعلم
    const F = { gender: me.gender || me.auto || "", principal: me.principal, principal_g: me.principal_g || me.auto || "m", supervisor: sup.n, supervisor_g: sup.g, sec: (saved || (A.sections ? A.sections(G) : [])).join("، ") };
    let dirty = !me.gender || !saved && !!F.sec;
    const shut = !V.open && me.gender && me.principal && sup.n;
    const two = (k, a, b) => `<div class="seg pn-g" role="group" data-k="${k}">${[["m", a], ["f", b]].map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${F[k] === v}">${t}</button>`).join("")}</div>`;
    const lock = (t, v, x) => `<div class="pn-r"><div class="pn-n"><span>${t}</span><b>${ic("lock", "sm")}${esc(v || "—")}</b></div>${x || ""}</div>`;
    const inp = (id, t, v, x, ph) => `<div class="pn-r"><label class="field grow"><span>${t}</span><input class="input" id="${id}" maxlength="60" value="${esc(v)}" placeholder="${ph || "اكتب الاسم"}" autocomplete="off"></label>${x || ""}</div>`;
    const card = shut
      ? `<section class="card pad pn-me shut"><span class="pn-ok">${ic("check", "sm")}</span><div class="grow"><b>بياناتك مكتوبة على كل الملفات</b><span class="tiny">${me.gender === "f" ? "المعلّمة" : "المعلّم"} ${esc(me.name)} · ${me.principal_g === "f" ? "المديرة" : "المدير"} ${esc(me.principal)} · ${sup.g === "f" ? "المشرفة" : "المشرف"} ${esc(sup.n)}</span></div><button class="btn outline sm" id="pnEd">تعديل</button></section>`
      : `<section class="card pad pn-me"><h3 class="pl-h">${ic("user", "sm")} البيانات التي تُكتب على الملفات</h3>
          ${lock("المعلّم/ة", me.name, two("gender", "معلّم", "معلّمة"))}
          ${!me.gender ? `<p class="tiny pn-hint">${me.auto ? "اخترناها من اسم مدرستك، وغيّرها إن لم تكن صحيحة." : "اختر معلّم أو معلّمة حتى نكتبها صحيحة على الملفات."}</p>` : ""}
          ${lock("المدرسة", [me.school, me.directorate].filter(Boolean).join(" — "))}
          ${inp("pnP", "مدير المدرسة أو مديرتها", F.principal, two("principal_g", "مدير", "مديرة"))}
          ${inp("pnS", "المشرف التربوي لمبحث " + esc(S), F.supervisor, two("supervisor_g", "مشرف", "مشرفة"))}
          ${inp("pnC", "شعبك في " + GN(G) + " (اختياري)", F.sec, "", "مثال: أ، ب")}
          <div class="row wrap" style="gap:10px;margin-top:14px"><button class="btn primary" id="pnSv">حفظ البيانات</button><span class="tiny grow">تعبّئها مرة واحدة وتُكتب على كل ملفاتك. الخانة التي تتركها فارغة تبقى منقّطة لتكتبها بيدك.</span></div></section>`;
    const sets = uniq(docs().filter((d) => d.grade === G && d.subject === S).map((d) => d.term + "|" + d.title));
    $("ln").innerHTML = top + (subs.length > 1 ? `<div class="pn-sb" role="tablist" aria-label="المادة">${subs.map((s) => `<button class="chip ${s === S ? "on" : ""}" role="tab" aria-selected="${s === S}" data-s="${esc(s)}">${esc(s)}</button>`).join("")}</div>` : "") +
      (pro ? "" : `<div class="rec-promo pn-buy">${ic("award", "lg")}<div class="grow"><b>كل ملفات ${GN(G)} بـ${jt(PR.recAll)} طوال الفصل</b><span>عاين الصفحات الأولى مجانًا وشاهد اسمك عليها، ثم اشترك لتفتحها كاملة وتطبعها.</span></div><button class="btn gold" id="pnBuy">اشترك واطبع</button></div>`) + `<div class="${shut ? "" : "pn-w"}">${card}<div>` +
      sets.map((k) => { const L = docs().filter((d) => d.grade === G && d.subject === S && d.term + "|" + d.title === k), a = L[0];
        return `<section class="card pad pn-set"><div class="row sp wrap" style="gap:8px"><div><h3>${esc(a.title)}</h3><span class="tiny">${esc(a.track)} · ${esc(a.units)}</span></div><span class="pill gold">${TERM[a.term]}</span></div>
          ${L.map((d) => { const x = KINDS[d.kind]; return `<div class="pn-d"><span class="rec-i">${ic(x[2])}</span><div class="grow"><b>${x[0]}</b><span class="tiny">${pgs(d.n)} · ${x[1]}</span></div>
            <div class="pn-b"><button class="btn outline sm" data-doc="${d.id}">${ic("eye", "sm")}${pro ? "افتح" : "معاينة مجانية"}</button><button class="btn primary sm" data-prt="${d.id}">${ic("printer", "sm")}اطبع</button></div></div>`; }).join("")}</section>`; }).join("") + "</div></div>";
    wire();
    const qa = (q) => [...document.querySelectorAll(q)], again = () => page(A);
    qa("[data-s]").forEach((b) => (b.onclick = () => { V.s = b.dataset.s; V.open = false; again(); }));
    if ($("pnEd")) $("pnEd").onclick = () => { V.open = true; again(); };
    qa(".pn-g button").forEach((b) => (b.onclick = () => { const g = b.parentNode; F[g.dataset.k] = b.dataset.v; dirty = true; g.classList.remove("bad"); g.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); }));
    [["pnP", "principal"], ["pnS", "supervisor"], ["pnC", "sec"]].forEach(([id, k]) => { if ($(id)) $(id).oninput = (e) => { F[k] = e.target.value; dirty = true; }; });
    const need = () => { if (F.gender) return true; const g = document.querySelector('.pn-g[data-k="gender"]'); if (g) { g.classList.add("bad"); g.scrollIntoView({ block: "center" }); } toast("اختر أولًا: معلّم أم معلّمة", true); return false; };
    async function saveMe() {
      const r = await U.rpcFetch("doc_people_set", { p: { gender: F.gender, principal: F.principal, principal_g: F.principal_g, subject: S, supervisor: F.supervisor, supervisor_g: F.supervisor_g, grade: G, sections: splitSec(F.sec) } });
      if (!r || !r.ok) throw new Error((r && r.error) || "تعذّر الحفظ، حاول مرة ثانية"); M.me = r.me; dirty = false; }
    if ($("pnSv")) $("pnSv").onclick = async () => { if (!need()) return; const b = $("pnSv"); U.spin(b, true, "جارٍ الحفظ…"); try { await saveMe(); V.open = false; toast("حُفظت بياناتك، وستُكتب على كل ملفاتك"); again(); } catch (e) { U.spin(b, false); toast(e.message, true); } };
    const sub = () => buy([G], A.recs, again), go = (id, prt) => need() && show({ id, prt, ls, toast, uid: A.uid, sub, price: jt(PR.recAll), before: () => (dirty ? saveMe() : null) });
    if ($("pnBuy")) $("pnBuy").onclick = sub;
    qa("[data-doc]").forEach((b) => (b.onclick = () => go(+b.dataset.doc, false)));
    qa("[data-prt]").forEach((b) => (b.onclick = () => (pro ? go(+b.dataset.prt, true) : sub())));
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
      <div class="tb"><div class="g"><b>${K} — ${esc(r.title)}</b><small>${r.locked ? "معاينة أول " + pgs(r.pages.length) + " من " + r.n + ". الملف كاملًا والطباعة للمشتركين" : pgs(r.n) + " · اضغط على أي خانة في الجدول لتعدّلها قبل الطباعة"}</small></div>${r.locked ? `<button id="sub">اشترك بـ${esc(o.price)}</button>` : `<button class="o" id="rst" ${Object.keys(ed).length ? "" : "hidden"}>أرجع النص الأصلي</button><button id="prt">طباعة أو حفظ PDF</button>`}</div>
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

  window.LearnPlan = { load, page, grades, subjects, has, KINDS, get me() { return M && M.me; } };
})();
