// القسم العام: السجلات الرسمية الفارغة بأسماء طلاب المعلّم (طباعة مدفوعة رمزيًّا عبر CliQ) + الطلبات والتفعيل
(function () {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const OL = "#2f3c18", GD = "#bf902a";
  const REC = [
    ["sum", "السجل التجميعي", "التقويم الأول + الوحدات + التقويم الثاني + النهائي + المجموع والتقدير", "p"],
    ["det", "السجل التفصيلي", "كل نتاج عمود (صفحة لكل وحدة)", "l"],
    ["checklist", "قائمة الشطب", "إتقان نتاجات كل وحدة", "l"],
    ["evidence", "سجل القياس بالأدوات", "النتاج والأداة والتاريخ والمستوى — دليل المشرف", "l"],
    ["verbal", "سجل التقدير اللفظي والعددي", "وفق المادة (18) من أسس النجاح", "p"],
    ["marks", "كشف العلامات المختصر", "الأول والثاني والنهائي والمجموع", "p"],
    ["attendance", "كشف الحضور والغياب", "أيام الدوام لشهر تختاره", "l"],
    ["daily", "ورقة الرصد اليومي للحصة", "المشاركة والسلوك — ٢٠ عمودًا", "p"]
  ];

  // ---------- بصمة الأسماء (لربط الدفع بشعبة واحدة دون حفظ الأسماء عندنا) ----------
  const norm = (s) => String(s).replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();
  const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ("0000000" + h.toString(16)).slice(-8); };
  const hashes = (names) => names.map((n) => fnv(norm(n)));
  const parseNames = (t) => String(t || "").split(/\r?\n/).map((l) => l.split("\t").filter((c) => c.trim() && !/^\d+$/.test(c.trim())).join(" ").trim()).filter((l) => l.length >= 3).slice(0, 80);

  // ---------- الطلبات ----------
  const O = { list: [], at: 0 };
  async function loadOrders(vid, force) { if (force || Date.now() - O.at > 8000) { try { O.list = await U.rpcFetch("public_orders", { p_vid: vid }); O.at = Date.now(); } catch (e) {} } return O.list; }
  const wlUnlocked = () => O.list.some((o) => o.kind === "wl" && o.status === "active");

  // ½ · 1½ · 6 مع الكلمة الصحيحة بعدها
  const num = (v) => (+v === 0.5 ? "½" : String(+v).replace(/\.5$/, "½")), unit = (v) => (+v >= 3 && +v <= 10 && +v % 1 === 0 ? "دنانير" : "دينار");
  const money = (v) => (+v === 0.5 ? "نصف دينار" : +v === 1 ? "دينارًا واحدًا" : +v === 2 ? "دينارين" : num(v) + " " + unit(v)), moneyN = (v) => (+v === 1 ? "دينار واحد" : +v === 2 ? "ديناران" : money(v));   // بعد «حوّل»، ووحدها

  // نافذة الدفع: CliQ + رقم الطلب + واتساب (التفعيل من صاحب المنصة، ويظهر تلقائيًا على حساب المشتري)
  // cfg.wait: طلب أرسله من قبل، فنعرض حالته ولا نطلب منه التحويل مرة ثانية
  let turn = 0;   // رقم آخر نافذة: المتابعة تتوقف عند إغلاق نافذتها أو فتح غيرها
  function buySheet(cfg) {   // cfg: {vid, me, kind, grades, items, amount, label, perks, until, wait, onSent, onActive}
    const C = window.APP_CONFIG || {}, ph = String(C.CONTACT_PHONE || "").replace(/\D/g, ""), intl = ph.startsWith("0") ? "962" + ph.slice(1) : ph, alias = C.CLIQ || "sahm1990", my = ++turn, w = cfg.wait;
    const to = `عبر <b>CliQ</b> إلى الاسم المستعار: <span class="alias" dir="ltr">${esc(alias)}</span> <button type="button" class="btn ghost sm" id="pyCp">نسخ</button>${C.CLIQ_NAME ? `<div class="tiny">باسم: <b>${esc(C.CLIQ_NAME)}</b></div>` : ""}`;
    const b = U.openSheet(w ? `<h3>${ic("clock", "sm")} طلبك رقم ${w.no} بانتظار التأكيد</h3><p class="muted" style="margin:4px 0 0">${esc(cfg.label)}، ${moneyN(cfg.amount)}.</p>
      <div id="pySt"></div><details class="py-d"><summary>لم أحوّل المبلغ بعد</summary><p>حوّل ${money(cfg.amount)} ${to}</p></details>`
      : `<h3>${ic("printer", "sm")} ${esc(cfg.label)}</h3>
      <div class="pay-hero"><div><span class="tiny">المبلغ</span><b class="num">${num(cfg.amount)}</b><span>${unit(cfg.amount)}</span></div>
        <div class="grow"><p>${cfg.until ? "مفتوح لك حتى " + esc(cfg.until) : "طوال الفصل"}، بلا حد لعدد مرات الطباعة.</p></div></div>${cfg.perks || ""}
      <ol class="pay-steps"><li>حوّل المبلغ ${to}</li>
        <li><label class="field" style="margin:4px 0 0"><span>اسم المحوِّل كما يظهر في التحويل</span><input class="input" id="pyN" maxlength="80" value="${esc((cfg.me && cfg.me.name) || "")}"></label></li>
        <li>اضغط «أرسلت المبلغ»، وسنفعّل اشتراكك فور التأكد من وصول التحويل.</li></ol>
      <div class="row" style="margin-top:10px"><button class="btn primary grow" id="pyGo">${ic("check", "sm")}أرسلت المبلغ</button></div>
      <div id="pySt"></div>`);
    b.querySelector("#pyCp").onclick = () => { try { navigator.clipboard.writeText(alias); } catch (e) {} U.toast("نُسخ الاسم المستعار"); };
    const st = b.querySelector("#pySt"), open = () => turn === my && st.isConnected && document.getElementById("sheet").classList.contains("on");
    const waitFor = (no, id, payer) => {
      const msg = encodeURIComponent(`مرحبًا، ${cfg.kind === "sub" ? "طلب اشتراك" : "طلب طباعة"} رقم ${no} على نتاجاتي${cfg.label ? " (" + cfg.label + ")" : ""}.\nحوّلت ${money(cfg.amount)} عبر CliQ${payer ? " باسم: " + payer : ""}\nالاسم: ${(cfg.me && cfg.me.name) || ""}`);
      st.innerHTML = `<div class="pay-wait" role="status"><b>${w ? "وصلنا طلبك. إذا حوّلت المبلغ فلا تحوّله مرة ثانية" : `طلبك رقم ${no} — بانتظار تأكيد التحويل`}</b><span class="tiny">يُفتح اشتراكك هنا تلقائيًّا بعد التأكيد. لتسريعه أرسل صورة التحويل:</span>
        ${intl ? `<a class="btn primary" target="_blank" rel="noopener" href="https://wa.me/${intl}?text=${msg}">${ic("chat", "sm")}أرسل صورة التحويل على واتساب</a>` : ""}</div>`;
      const poll = setInterval(async () => { if (!open()) return clearInterval(poll);
        await loadOrders(cfg.vid, true); const o = O.list.find((x) => x.id === id); if (!o || o.status !== "active" || !open()) return;
        clearInterval(poll); U.closeSheet(); U.toast("تم التفعيل. اشتراكك مفتوح لك الآن"); cfg.onActive && cfg.onActive(); }, 12000);
    };
    if (w) return waitFor(w.no, w.id, "");
    b.querySelector("#pyGo").onclick = async () => {
      const btn = b.querySelector("#pyGo"); U.spin(btn, true, "جارٍ الإرسال…");
      try { const payer = b.querySelector("#pyN").value.trim();
        const r = await U.rpcFetch("public_sub_create", { p_vid: cfg.vid, p_grades: cfg.grades, p_items: cfg.items, p_payer: payer });
        if (r.code === "HAVE") { await loadOrders(cfg.vid, true); U.closeSheet(); U.toast("هذا مفتوح لك، ولا يحتاج دفعًا"); cfg.onActive && cfg.onActive(); return; }   // مشترك أصلًا
        if (r.ok && r.amount != null && +r.amount !== +cfg.amount) { cfg.amount = +r.amount; b.querySelector(".pay-hero b").textContent = num(r.amount); }
        if (!r.ok) throw new Error(r.error); btn.classList.add("hide"); await loadOrders(cfg.vid, true); waitFor(r.no, r.id, payer); cfg.onSent && cfg.onSent(); }
      catch (e) { U.spin(btn, false); U.toast(e.message, true); }
    };
  }

  // ---------- السجلات: الخادم يبني الصفحات بعد فحص الاشتراك (records_build)، وأسماء الطلبة تُعبّأ هنا في المتصفح ولا تُرسل ----------
  // كل سجل في صفحته: يصغّر محتوى الصفحة (zoom) حتى يتسع طولها، بحدّ أدنى مقروء ثم يُكمل في صفحة تالية
  function fitPages(w) {
    const mm = 96 / 25.4, d = w.document;
    d.querySelectorAll(".pg").forEach((pg) => {
      const pi = pg.querySelector(".pi"); if (!pi) return; const land = pg.classList.contains("l"), avail = (land ? 194 : 279) * mm * 0.97, pad = 2 * (land ? 7 : 8) * mm;
      let z = 1; pi.style.zoom = 1;
      for (let i = 0; i < 6; i++) { const h = pg.getBoundingClientRect().height - pad; if (h <= avail + 1) break; z = Math.max(0.62, Math.floor(z * (avail / h) * 100) / 100); pi.style.zoom = z; if (z === 0.62) break; }
    });
  }
  async function printRecords(grade, kinds, ctx, preview) {
    const w = window.open("", "_blank"); if (!w) { U.toast("اسمح للمتصفح بفتح نافذة جديدة للطباعة", true); return false; }
    w.document.write('<p dir="rtl" style="font:16px Tahoma,sans-serif;padding:30px">جارٍ تجهيز السجلات…</p>');
    const c = Object.assign({}, ctx); delete c.names;
    let r; try { r = await U.rpcFetch("records_build", { p_grade: grade, p_kinds: kinds, p_ctx: c, p_n: ctx.names.length, p_preview: !!preview }); if (!r || !r.ok) throw new Error((r && r.error) || "تعذّر التجهيز"); }
    catch (e) { w.close(); U.toast(e.message, true); return false; }
    const pages = r.pages.map(([o, h]) => [o, h.replace(/\{\{N(\d+)\}\}/g, (_, i) => esc(ctx.names[i - 1]))]);
    const cp = window.LearnPlan && LearnPlan.me && LearnPlan.me.code ? " · نسخة " + LearnPlan.me.code : "";   // رقم نسخة المعلم أسفل كل صفحة
    const locked = r.locked ? (r.rows < ctx.names.length ? "معاينة أول " + r.rows + " أسماء — كل الأسماء والطباعة للمشتركين" : "نسخة معاينة — اضغط «اطبع» لطباعة النسخة النظيفة") : null;
    w.document.open();
    w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>السجلات — ${esc(ctx.section || "")}</title>
      <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet" media="print" onload="this.media='all'"><style>
      @page{size:A4;margin:8mm;@bottom-center{content:"أُعدّ عبر نتاجاتي للاختبارات الذكية وتقويم الأداء${cp}";font:7pt Tajawal,sans-serif;color:#333}}
      @page land{size:A4 landscape;margin:7mm}
      *{box-sizing:border-box}body{margin:0;background:#e6e8de;font-family:Tajawal,Tahoma,sans-serif;color:#141a0c;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      .tb{position:sticky;top:0;z-index:9;display:flex;justify-content:space-between;align-items:center;padding:10px 16px;background:${OL};color:#fff}
      .tb button{background:${GD};color:#fff;border:0;border-radius:10px;padding:9px 16px;font-weight:700;cursor:pointer}.tb .lk{background:#fff3d6;color:#5a3d00;border-radius:8px;padding:6px 10px;font-weight:700}
      .pg{background:#fff;margin:14px auto;padding:8mm;box-shadow:0 10px 30px -18px rgba(0,0,0,.4);width:210mm}.pg.l{width:297mm;padding:7mm}
      @media print{body{background:#fff}.tb{display:none}.pg,.pg.l{margin:0;padding:0;box-shadow:none;width:auto;break-after:page}.pg.l{page:land}.pg:last-child{break-after:auto}}
      ${locked ? "@media print{body *{display:none!important}body:after{content:'نسخة معاينة — اطلب الطباعة من المنصة';display:block;font:700 22px sans-serif;text-align:center;margin-top:40mm}}" : ""}
      .lockwm{position:fixed;inset:0;display:grid;place-items:center;pointer-events:none;z-index:50}.lockwm span{font:800 70px sans-serif;color:rgba(168,119,31,.22);transform:rotate(-26deg)}
      .rh{display:grid;grid-template-columns:1fr auto 1fr;gap:12px;align-items:center;border-bottom:2.5px solid ${OL};padding-bottom:6px;margin-bottom:8px}
      .rs{font-size:11.5px;font-weight:600;line-height:1.7}.rs.l{text-align:left}.rt{text-align:center}.rt h1{font-family:Tajawal,sans-serif;font-size:23px;margin:0;color:${OL}}.rt span{font-size:12px;color:#5e400a;font-weight:700}
      table{border-collapse:collapse;width:100%;font-size:11px}th,td{border:1px solid #6e7660;padding:3px 5px;text-align:center}
      th{background:${OL};color:#fff;font-weight:600;line-height:1.3}th small{display:block;font-weight:400;opacity:.9}
      td.nm{text-align:right;white-space:nowrap;min-width:150px;font-weight:600}td.c{width:26px}tbody tr:nth-child(even) td{background:#f4f5ee}tbody td{height:21px}
      thead{display:table-header-group}tr{break-inside:avoid}
      .vtab th.vt{padding:4px 1px;vertical-align:bottom;width:24px}.vtab th.vt div{writing-mode:vertical-rl;transform:rotate(180deg);font-size:9.5px;font-weight:500;max-height:200px;white-space:normal;line-height:1.25;margin:0 auto}
      .vtab th.dy{width:22px;font-size:10px}td.sq{width:22px}
      .nt{font-size:10.5px;color:#111;margin:6px 0 0}.sg{display:flex;justify-content:space-around;margin-top:16px;font-family:Tajawal,sans-serif;font-weight:700;font-size:13.5px}
      </style></head><body><div class="tb"><span>${pages.length} صفحات · ${ctx.names.length} طالبًا</span>${locked ? `<span class="lk">${esc(locked)}</span>` : '<button onclick="window.print()">طباعة / حفظ PDF</button>'}</div>
      ${locked ? '<div class="lockwm"><span>نسخة معاينة</span></div>' : ""}${pages.map(([o, h]) => `<section class="pg ${o === "l" ? "l" : ""}"><div class="pi">${h}</div></section>`).join("")}</body></html>`);
    w.document.close(); U.guard(w);
    const fit = () => fitPages(w); fit();
    if (!locked) { let done = 0; const go = () => { if (done++) return; const f = w.document.fonts && w.document.fonts.ready ? w.document.fonts.ready : Promise.resolve(); f.then(() => { fit(); setTimeout(() => { w.focus(); w.print(); }, 450); }); };
      const lk = w.document.querySelector('link[href*="fonts.googleapis"]'); if (lk && lk.media !== "all") { lk.addEventListener("load", go); lk.addEventListener("error", go); setTimeout(go, 2500); } else go(); }
    return !r.locked;
  }

  window.LearnRecords = { REC, parseNames, hashes, loadOrders, wlUnlocked, buySheet, printRecords, O };
})();
