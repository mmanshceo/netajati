// لوحة الإدارة (لصاحب المنصة فقط): العملاء · الاشتراكات والأرباح · الشهرة · الأمان
// كل الدوال a_* تفحص في الخادم أن المتصل صاحب المنصة؛ ما هنا عرض فقط
(function () {
  const { esc, toast, confirmSheet } = U, S = T.S;
  const nf = (v) => Number(v || 0).toLocaleString("ar-JO");
  const jd = (v) => Number(v || 0).toLocaleString("ar-JO", { maximumFractionDigits: 2 });
  const day = (d) => (d ? new Date(d).toLocaleDateString("ar-JO", { day: "numeric", month: "short", year: "numeric" }) : "—");
  const ROLE = { teacher: ["معلّم", "gold"], student: ["طالب", "open"], parent: ["ولي أمر", ""] };
  const rolePill = (r) => { const x = ROLE[r] || ["—", ""]; return `<span class="pill ${x[1]}">${x[0]}</span>`; };
  const kp = (v, t, s) => `<div class="kp"><b class="num">${v}</b><span>${t}</span>${s ? `<small>${s}</small>` : ""}</div>`;
  async function call(fn, args) { const r = await T.rpc(fn, args); if (!r || r.ok === false) throw new Error((r && r.error) || "غير مسموح."); return r; }
  const fail = (el, e) => (el.innerHTML = T.empty("lock", "تعذّر التحميل", esc(e.message)));
  const norm = (t) => String(t || "").replace(/[ًٌٍَُِّْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").toLowerCase();

  // نبضة: النظام يعرف أنك فاتح المنصة، فلا يحظر تلقائيًّا وأنت موجود — القرار لك
  function beat() { if (!document.hidden) T.rpc("a_heartbeat").catch(() => {}); }
  setTimeout(beat, 1500); setInterval(beat, 60000);
  document.addEventListener("visibilitychange", beat);

  // ===================== العملاء =====================
  const CF = { q: "", role: "all", sub: "all" };
  T.view("customers", {
    title: "العملاء", sub: () => "كل الحسابات: الاسم، آخر زيارة، تاريخ إنشاء الحساب، والاشتراك",
    async render(el) {
      el.innerHTML = T.empty("users", "جارٍ التحميل…");
      let r; try { r = await call("a_customers"); } catch (e) { return fail(el, e); }
      let rows = r.rows || [];
      const st = rows.filter((x) => x.role !== "teacher").length, te = rows.filter((x) => x.role === "teacher").length, sb = rows.filter((x) => x.subscribed).length;
      const wk = rows.filter((x) => x.last_seen && Date.now() - new Date(x.last_seen) < 7 * 864e5).length;
      el.innerHTML = `<div class="kpi-row" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr))">${kp(nf(rows.length), "حسابًا")}${kp(nf(st), "طالبًا وولي أمر")}${kp(nf(te), "معلّمًا")}${kp(nf(sb), "مشتركًا الآن")}${kp(nf(wk), "زار خلال ٧ أيام")}</div>
        <div class="card pad" style="margin-top:14px"><div class="row sp wrap" style="gap:8px">
          <input class="input sm" id="cQ" placeholder="بحث بالاسم أو الإيميل أو المدرسة" value="${esc(CF.q)}" style="width:260px">
          <div class="row wrap" style="gap:6px"><select class="input sm" id="cR" style="width:auto">${T.opt(CF.role, [["all", "كل الأنواع"], ["student", "الطلبة"], ["teacher", "المعلّمون"], ["parent", "أولياء الأمور"]])}</select>
            <select class="input sm" id="cS" style="width:auto">${T.opt(CF.sub, [["all", "الكل"], ["yes", "مشترك"], ["no", "غير مشترك"]])}</select></div></div>
          <div class="tw" style="margin-top:10px"><table class="t"><thead><tr><th>الاسم</th><th>النوع</th><th>المدرسة</th><th>إنشاء الحساب</th><th>آخر زيارة</th><th>الاشتراك</th><th></th></tr></thead><tbody id="cB"></tbody></table></div>
          <p class="tiny" id="cN" style="margin-top:8px"></p></div>`;
      const filt = () => rows.filter((x) => (CF.role === "all" || (x.role || "student") === CF.role) && (CF.sub === "all" || (CF.sub === "yes") === !!x.subscribed) &&
        (!CF.q || norm([x.name, x.email, x.school, x.directorate].join(" ")).includes(norm(CF.q))));
      const draw = () => { const f = filt();
        el.querySelector("#cB").innerHTML = f.length ? f.slice(0, 500).map((x) => `<tr><td><b>${esc(x.name)}</b>${x.is_owner ? ' <span class="pill gold">أنت</span>' : ""}<div class="tiny" dir="ltr" style="text-align:right">${esc(x.email || "")}</div></td>
          <td>${rolePill(x.role)}${x.grades ? `<div class="tiny">${esc(x.grades.slice().sort((a, b) => a - b).join("، "))}</div>` : ""}</td>
          <td class="tiny">${esc(x.school || "—")}${x.directorate ? `<div>${esc(x.directorate)}</div>` : ""}</td>
          <td class="tiny">${day(x.created_at)}</td><td class="tiny">${x.last_seen ? esc(U.ago(x.last_seen)) : "لم يدخل"}</td>
          <td>${x.subscribed ? '<span class="pill open">مشترك</span>' : '<span class="pill">غير مشترك</span>'}${x.banned ? ' <span class="pill" style="background:#b42318;color:#fff">محظور</span>' : ""}</td>
          <td>${x.is_owner ? "" : `<div class="row wrap" style="gap:4px">${x.banned ? `<button class="btn ghost sm" data-cunban="${esc(x.email || "")}">فك الحظر</button>` : `<button class="btn ghost sm" data-cban="${esc(x.email || "")}" data-name="${esc(x.name)}">حظر</button>`}<button class="btn ghost sm" data-del="${esc(x.id)}" style="color:var(--bad,#b42318)">${ic("x", "sm")}حذف</button></div>`}</td></tr>`).join("")
          : `<tr><td colspan="7" class="tiny" style="text-align:center;padding:18px">لا نتائج.</td></tr>`;
        el.querySelector("#cN").textContent = f.length + " من " + rows.length;
        el.querySelectorAll("[data-cban]").forEach((b) => (b.onclick = async () => { if (await T.banEmail(b.dataset.cban, b.dataset.name)) T.route(); }));
        el.querySelectorAll("[data-cunban]").forEach((b) => (b.onclick = async () => { if (await T.unbanEmail(b.dataset.cunban)) T.route(); }));
        el.querySelectorAll("[data-del]").forEach((b) => (b.onclick = async () => {
          const x = rows.find((y) => y.id === b.dataset.del); if (!x) return;
          const ok = await confirmSheet("حذف حساب " + x.name + "؟", `سيُحذف الحساب <b dir="ltr">${esc(x.email || "")}</b> نهائيًّا مع استبانته وبياناته، ولا يمكن التراجع. اشتراكاته تبقى في سجل الأرباح.`, "احذف نهائيًّا", true);
          if (!ok) return;
          try { await call("a_delete_user", { p_id: x.id }); rows = rows.filter((y) => y.id !== x.id); toast("حُذف الحساب"); draw(); } catch (e) { toast(e.message, true); }
        }));
      };
      draw();
      el.querySelector("#cQ").oninput = (e) => { CF.q = e.target.value.trim(); draw(); };
      el.querySelector("#cR").onchange = (e) => { CF.role = e.target.value; draw(); };
      el.querySelector("#cS").onchange = (e) => { CF.sub = e.target.value; draw(); };
    }
  });

  // ===================== الاشتراكات والأرباح =====================
  const RN = { sum: "التجميعي", det: "التفصيلي", checklist: "الشطب", evidence: "القياس بالأدوات", verbal: "التقدير اللفظي", marks: "العلامات", attendance: "الحضور", daily: "الرصد اليومي" };
  const what = (o) => {
    if (o.kind === "book") return "ملزمة طالب";
    if (o.kind === "wl") return "اختبار بترويسة خاصة";
    if (o.kind === "records") return "سجلات: " + ((o.records || []).length >= 8 ? "كلها" : (o.records || []).map((r) => RN[r] || r).join("، "));
    const it = o.items || [], rc = it.filter((x) => x.startsWith("rec:"));
    return "اشتراك معلّم: " + [rc.length >= 2 ? "كل السجلات" : rc.length ? "سجل " + (RN[rc[0].slice(4)] || "") : "", it.includes("ws") ? "أوراق العمل" : "", it.includes("wl") ? "الترويسة" : "", it.includes("book") ? "الملزمة" : ""].filter(Boolean).join(" + ");
  };
  const STATUS = (o) => o.status === "active" && o.expired ? ["منتهٍ", ""] : { active: ["مفعّل", "open"], pending: ["بانتظارك", "gold"], rejected: ["مرفوض", ""], ended: ["أُنهي", ""] }[o.status] || [o.status, ""];
  const OF = { st: "all", role: "all" };
  T.view("subs", {
    title: "الاشتراكات والأرباح", sub: () => "كل الطلبات: متى طُلب، ومتى ينتهي، وتفعيل أو إنهاء",
    async render(el) {
      el.innerHTML = T.empty("key", "جارٍ التحميل…");
      let r; try { r = await call("a_orders"); } catch (e) { return fail(el, e); }
      const rows = r.rows || [], E = r.earn || {};
      el.innerHTML = `<div class="kpi-row" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${kp(jd(E.all), "دينار — كل الأرباح", "المدفوع فقط، بدون المنح")}${kp(jd(E.month), "دينار هذا الشهر")}${kp(nf(E.active), "اشتراكًا فعّالًا")}${kp(nf(E.pending), "طلبًا بانتظارك")}</div>
        <div class="card pad" style="margin-top:14px"><h3 style="font-size:16px;margin-bottom:10px">${ic("users", "sm")} أزرار للكل</h3>
          <p class="tiny" style="margin-bottom:10px">«اشتراك للكل» يمنح كل حساب اشتراكًا مجانيًّا لصفوفه حتى نهاية الفصل (لا يُحسب في الأرباح). «إنهاء» يوقف كل الاشتراكات الفعّالة لهذه الفئة فورًا، المدفوع منها والممنوح.</p>
          <div class="row wrap" style="gap:8px"><button class="btn primary" data-bulk="grant:student">اشتراك لكل الطلاب</button><button class="btn primary" data-bulk="grant:teacher">اشتراك لكل المعلّمين</button>
            <button class="btn danger" data-bulk="end:student">إنهاء اشتراك كل الطلاب</button><button class="btn danger" data-bulk="end:teacher">إنهاء اشتراك كل المعلّمين</button></div></div>
        <div class="card pad" style="margin-top:14px"><div class="row sp wrap" style="gap:8px"><h3 style="font-size:16px">${ic("list", "sm")} الطلبات (${rows.length})</h3>
          <div class="row wrap" style="gap:6px"><select class="input sm" id="oS" style="width:auto">${T.opt(OF.st, [["all", "كل الحالات"], ["pending", "بانتظارك"], ["active", "مفعّل"], ["expired", "منتهٍ"], ["ended", "أُنهي"], ["rejected", "مرفوض"]])}</select>
            <select class="input sm" id="oR" style="width:auto">${T.opt(OF.role, [["all", "الكل"], ["student", "الطلبة"], ["teacher", "المعلّمون"]])}</select></div></div>
          <div class="tw" style="margin-top:10px"><table class="t"><thead><tr><th>#</th><th>العميل</th><th>الطلب</th><th class="num">المبلغ</th><th>طُلب في</th><th>ينتهي في</th><th>الحالة</th><th></th></tr></thead><tbody id="oB"></tbody></table></div></div>`;
      const filt = () => rows.filter((o) => (OF.role === "all" || (OF.role === "teacher" ? o.role === "teacher" : o.role !== "teacher")) &&
        (OF.st === "all" || (OF.st === "expired" ? o.status === "active" && o.expired : OF.st === "active" ? o.status === "active" && !o.expired : o.status === OF.st)));
      const draw = () => { const f = filt();
        el.querySelector("#oB").innerHTML = f.length ? f.map((o) => { const s = STATUS(o);
          return `<tr><td class="num">${o.no}</td><td><b>${esc(o.name)}</b> ${rolePill(o.role)}<div class="tiny" dir="ltr" style="text-align:right">${esc(o.email || "")}</div></td>
            <td>${esc(what(o))}${(o.grades || []).length ? `<div class="tiny">الصفوف: ${esc(o.grades.slice().sort((a, b) => a - b).join("، "))}</div>` : ""}${o.source === "admin" ? '<div class="tiny">منحة من الإدارة</div>' : o.payer ? `<div class="tiny">المحوِّل: ${esc(o.payer)}</div>` : ""}</td>
            <td class="num"><b>${jd(o.amount)}</b></td><td class="tiny">${day(o.created_at)}</td><td class="tiny">${day(o.expires_at)}</td>
            <td><span class="pill ${s[1]}">${s[0]}</span></td>
            <td><div class="row wrap" style="gap:4px">${o.status !== "active" ? `<button class="btn primary sm" data-set="${o.id}:active">تفعيل</button>` : `<button class="btn ghost sm" data-set="${o.id}:ended">إنهاء</button>`}${o.status === "pending" ? `<button class="btn ghost sm" data-set="${o.id}:rejected">رفض</button>` : ""}</div></td></tr>`; }).join("")
          : `<tr><td colspan="8" class="tiny" style="text-align:center;padding:18px">لا طلبات.</td></tr>`;
        el.querySelectorAll("[data-set]").forEach((b) => (b.onclick = async () => { const [id, st] = b.dataset.set.split(":");
          try { await call("a_order_set", { p_id: id, p_status: st }); toast(st === "active" ? "فُعّل الطلب" : st === "ended" ? "أُنهي الاشتراك" : "رُفض الطلب"); T.route(); } catch (e) { toast(e.message, true); } }));
      };
      draw();
      el.querySelector("#oS").onchange = (e) => { OF.st = e.target.value; draw(); };
      el.querySelector("#oR").onchange = (e) => { OF.role = e.target.value; draw(); };
      el.querySelectorAll("[data-bulk]").forEach((b) => (b.onclick = async () => {
        const [act, role] = b.dataset.bulk.split(":"), who = role === "teacher" ? "كل المعلّمين" : "كل الطلاب (وأولياء الأمور)";
        const ok = await confirmSheet(act === "grant" ? "اشتراك مجاني لـ" + who + "؟" : "إنهاء اشتراك " + who + "؟",
          act === "grant" ? "كل حساب يأخذ اشتراكًا لصفوفه حتى نهاية الفصل. من عنده منحة فعّالة لا تتكرر له." : "تتوقف كل اشتراكاتهم الفعّالة فورًا، المدفوعة والممنوحة. تقدر تفعّل أي طلب بعدها يدويًّا.",
          act === "grant" ? "امنح الاشتراك" : "أنهِ الاشتراكات", act === "end");
        if (!ok) return;
        try { const x = await call("a_bulk", { p_role: role, p_action: act }); toast((act === "grant" ? "مُنح اشتراك لـ " : "أُنهي ") + nf(x.n) + (act === "grant" ? " حساب" : " اشتراك")); T.route(); } catch (e) { toast(e.message, true); }
      }));
    }
  });

  // ===================== الشهرة =====================
  const HEARD = { google: "Google", instagram: "إنستغرام", facebook: "فيسبوك", tiktok: "تيك توك", friend: "زميل أو صديق", teacher: "من المعلّم أو المدرسة", other: "غير ذلك" };
  T.view("fame", {
    title: "الشهرة", sub: () => "أكثر المدارس والمديريات والطلاب والمعلّمين — النشاط آخر ٣٠ يومًا",
    async render(el) {
      el.innerHTML = T.empty("trend", "جارٍ التحميل…");
      let r; try { r = await call("a_popularity"); } catch (e) { return fail(el, e); }
      const top = (title, icn, rows, head, cell) => `<div class="card pad"><h3 style="font-size:16px;margin-bottom:10px">${ic(icn, "sm")} ${title}</h3>
        ${rows.length ? `<div class="tw"><table class="t"><thead><tr><th class="num">#</th>${head.map((h) => `<th${h[1] ? ' class="num"' : ""}>${h[0]}</th>`).join("")}</tr></thead><tbody>${rows.map((x, i) => `<tr><td class="num">${i + 1}</td>${cell(x)}</tr>`).join("")}</tbody></table></div>` : '<p class="tiny">لا بيانات بعد — تظهر بعد أن يعبّئ المستخدمون أسئلة البداية.</p>'}</div>`;
      const tot = (r.heard || []).reduce((a, x) => a + x.n, 0) || 1;
      el.innerHTML = `<div class="g2">${top("أكثر المدارس", "home", r.schools || [], [["المدرسة"], ["طلبة", 1], ["معلّمون", 1]], (x) => `<td>${esc(x.name || "—")}<div class="tiny">${esc(x.directorate || "")}</div></td><td class="num">${nf(x.st)}</td><td class="num">${nf(x.te)}</td>`)}
          ${top("أكثر المديريات", "flag", r.directorates || [], [["المديرية"], ["طلبة", 1], ["معلّمون", 1]], (x) => `<td>${esc(x.name)}</td><td class="num">${nf(x.st)}</td><td class="num">${nf(x.te)}</td>`)}</div>
        <div class="g2" style="margin-top:14px">${top("أكثر الطلاب نشاطًا", "user", r.students || [], [["الطالب"], ["نشاط", 1], ["أيام", 1]], (x) => `<td>${esc(x.name)}<div class="tiny">${esc(x.school || "")}${x.grades ? " · الصف " + esc(x.grades.join("، ")) : ""}</div></td><td class="num">${nf(x.acts)}</td><td class="num">${nf(x.days)}</td>`)}
          ${top("أكثر المعلّمين نشاطًا", "award", r.teachers || [], [["المعلّم"], ["نشاط", 1], ["أيام", 1]], (x) => `<td>${esc(x.name)}<div class="tiny">${esc(x.school || "")}${x.subjects ? " · " + esc(x.subjects.join("، ")) : ""}</div></td><td class="num">${nf(x.acts)}</td><td class="num">${nf(x.days)}</td>`)}</div>
        <div class="card pad" style="margin-top:14px"><h3 style="font-size:16px;margin-bottom:10px">${ic("spark", "sm")} كيف عرفوا عنّا</h3>
          ${(r.heard || []).length ? (r.heard || []).map((x) => `<div style="margin:8px 0"><div class="row sp"><span>${esc(HEARD[x.k] || x.k)}</span><b class="num">${nf(x.n)}</b></div><div class="bar" style="margin-top:4px"><i style="width:${Math.round((x.n * 100) / tot)}%"></i></div></div>`).join("") : '<p class="tiny">لا بيانات بعد.</p>'}</div>`;
    }
  });

  // ===================== الأمان =====================
  // الحظر على الحساب والإيميل: يُقفل الحساب فورًا، ولا يقدر يسجّل من جديد بنفس الإيميل (ولا بأشكاله في Gmail)
  const SEC = { admin_denied: "محاولة دخول صفحة الإدارة", redeem_blocked: "محاولة تفعيل برمز", redeem_fail: "رمز تفعيل خاطئ", rate_limit: "تجاوز حد المحاولات", order_set: "تغيير طلب" };
  async function banEmail(email, name) {
    const ok = await confirmSheet("حظر " + (name || email) + "؟", `يُقفل حساب <b dir="ltr">${esc(email)}</b> ويخرج من المنصة فورًا، ولا يقدر يدخل أو يسجّل حسابًا جديدًا بنفس الإيميل. تقدر تفك الحظر بعدين.`, "احظر الحساب", true);
    if (!ok) return false;
    try { await call("a_ban", { p_email: email }); toast("حُظر الحساب"); return true; } catch (e) { toast(e.message, true); return false; }
  }
  async function unbanEmail(email) { try { await call("a_unban", { p_email: email }); toast("فُكّ الحظر"); return true; } catch (e) { toast(e.message, true); return false; } }
  T.banEmail = banEmail; T.unbanEmail = unbanEmail;
  T.view("security", {
    title: "الأمان", sub: () => "من حاول، وحظر الحساب والإيميل",
    async render(el) {
      el.innerHTML = T.empty("shield", "جارٍ التحميل…");
      let r; try { r = await call("a_security"); } catch (e) { return fail(el, e); }
      const who = r.who || [], bans = r.bans || [];
      el.innerHTML = `<div class="kpi-row" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${kp(nf(who.filter((x) => x.uid).length), "حسابًا حاول (٣٠ يومًا)")}${kp(nf(who.reduce((a, x) => a + x.n, 0)), "محاولة")}${kp(nf(bans.length), "إيميلًا محظورًا")}</div>
        <div class="card pad" style="margin-top:14px"><div class="row sp wrap" style="gap:10px"><div><h3 style="font-size:16px">${ic("shield", "sm")} الحظر التلقائي</h3>
            <p class="tiny" style="margin-top:4px">إذا حاول حساب ٣ مرات خلال ١٠ دقائق <b>وأنت لست فاتحًا المنصة</b>، يُقفل حسابه ويُحظر إيميله فورًا. وأنت فاتحها، القرار لك من هنا. حسابك أنت لا يُحظر أبدًا.</p></div>
          <label class="row" style="gap:8px;cursor:pointer"><input type="checkbox" id="aB" ${r.auto_ban ? "checked" : ""} style="width:22px;height:22px"><b>${r.auto_ban ? "مفعّل" : "متوقف"}</b></label></div></div>
        <div class="card pad" style="margin-top:14px"><h3 style="font-size:16px;margin-bottom:10px">${ic("alert", "sm")} من حاول</h3>
          ${who.length ? `<div class="tw"><table class="t"><thead><tr><th>الحساب</th><th>ماذا حاول</th><th class="num">مرات</th><th>آخر محاولة</th><th></th></tr></thead><tbody>${who.map((x) => `<tr>
            <td>${x.uid ? `<b>${esc(x.name || "")}</b><div class="tiny" dir="ltr" style="text-align:right">${esc(x.email || "")}</div>` : '<span class="tiny">زائر بلا حساب</span>'}</td>
            <td class="tiny">${(x.kinds || []).map((k) => esc(SEC[k] || k)).join("، ")}</td><td class="num">${nf(x.n)}</td><td class="tiny">${esc(U.ago(x.last))}</td>
            <td>${!x.email ? "" : x.banned ? `<button class="btn ghost sm" data-unban="${esc(x.email)}">فك الحظر</button>` : `<button class="btn danger sm" data-ban="${esc(x.email)}" data-name="${esc(x.name || "")}">حظر الحساب</button>`}</td></tr>`).join("")}</tbody></table></div>` : '<p class="tiny">لا محاولات — المنصة هادئة.</p>'}</div>
        <div class="card pad" style="margin-top:14px"><div class="row sp wrap" style="gap:8px"><h3 style="font-size:16px">${ic("lock", "sm")} الإيميلات المحظورة (${bans.length})</h3>
            <div class="row" style="gap:6px"><input class="input sm" id="bEm" dir="ltr" placeholder="name@gmail.com" style="width:220px"><button class="btn danger sm" id="bAdd">احظر إيميلًا</button></div></div>
          ${bans.length ? `<div class="tw" style="margin-top:10px"><table class="t"><thead><tr><th>الإيميل</th><th>السبب</th><th>متى</th><th></th></tr></thead><tbody>${bans.map((b) => `<tr>
            <td dir="ltr" style="text-align:right"><b>${esc(b.shown)}</b></td><td class="tiny">${esc(b.reason || "")}${b.auto ? ' <span class="pill gold">تلقائي</span>' : ""}</td><td class="tiny">${day(b.at)}</td>
            <td><button class="btn ghost sm" data-unban="${esc(b.shown)}">فك الحظر</button></td></tr>`).join("")}</tbody></table></div>` : '<p class="tiny" style="margin-top:8px">لا أحد محظور.</p>'}</div>
        <div class="card pad" style="margin-top:14px"><h3 style="font-size:16px;margin-bottom:10px">${ic("clock", "sm")} آخر الأحداث</h3>
          ${(r.recent || []).length ? `<div class="tw"><table class="t"><thead><tr><th>متى</th><th>الحدث</th><th>مين</th></tr></thead><tbody>${r.recent.map((e) => `<tr><td class="tiny">${esc(U.ago(e.at))}</td><td>${esc(SEC[e.kind] || e.kind)}<div class="tiny">${esc(e.detail || "")}</div></td><td>${esc(e.who || "زائر")}<div class="tiny" dir="ltr" style="text-align:right">${esc(e.email || "")}</div></td></tr>`).join("")}</tbody></table></div>` : '<p class="tiny">لا أحداث.</p>'}</div>`;
      el.querySelector("#aB").onchange = async (e) => { try { await call("a_set_autoban", { p_on: e.target.checked }); toast(e.target.checked ? "الحظر التلقائي مفعّل" : "الحظر التلقائي متوقف"); T.route(); } catch (x) { toast(x.message, true); } };
      el.querySelectorAll("[data-ban]").forEach((b) => (b.onclick = async () => { if (await banEmail(b.dataset.ban, b.dataset.name)) T.route(); }));
      el.querySelectorAll("[data-unban]").forEach((b) => (b.onclick = async () => { if (await unbanEmail(b.dataset.unban)) T.route(); }));
      el.querySelector("#bAdd").onclick = async () => { const em = el.querySelector("#bEm").value.trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) return toast("اكتب إيميلًا صحيحًا", true); if (await banEmail(em)) T.route(); };
    }
  });
})();
