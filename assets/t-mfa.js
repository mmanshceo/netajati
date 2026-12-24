// رمز التلفون لصاحب المنصة (TOTP): بعد ربط التطبيق لا يفتح الخادم لوحة الإدارة إلا بجلسة أُدخل فيها الرمز
(function () {
  const { $, esc, toast } = U, ic = window.ic, mfa = () => T.sb.auth.mfa;
  const digits = (s) => String(s || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\D/g, "").slice(0, 6);
  const why = (e) => { const m = String((e && e.message) || e || ""); return /invalid|incorrect|code|expired/i.test(m) ? "الرمز غير صحيح. تأكّد من آخر رمز في التطبيق، ومن أن ساعة التلفون تلقائية." : /rate|too many/i.test(m) ? "محاولات كثيرة. انتظر قليلًا ثم حاول." : "تعذّر التحقق: " + m; };
  async function factors() { const { data, error } = await mfa().listFactors(); if (error) throw error; const a = (data && data.all) || []; return { on: a.filter((f) => f.factor_type === "totp" && f.status === "verified"), off: a.filter((f) => f.status !== "verified") }; }
  // التحقق بأي تطبيق مربوط (قد يكون له أكثر من جهاز)
  async function check(code, list) { let last; for (const f of list) { const { error } = await mfa().challengeAndVerify({ factorId: f.id, code }); if (!error) return true; last = error; } throw last || new Error("no factor"); }
  const box = (inner) => { const v = $("vLogin"); v.classList.remove("hide"); $("app").classList.add("hide"); v.innerHTML = `<div style="min-height:100vh;display:grid;place-items:center;padding:20px"><div class="card pad" style="width:100%;max-width:420px">${inner}</div></div>`; return v; };
  const codeField = (id) => `<label class="field"><span>الرمز من التطبيق (6 أرقام)</span><input class="input mono" id="${id}" dir="ltr" inputmode="numeric" autocomplete="one-time-code" maxlength="6" style="font-size:24px;letter-spacing:8px;text-align:center"></label>`;

  // شاشة إدخال الرمز عند الدخول
  function ask(list) {
    return new Promise((done) => {
      const v = box(`<h2 style="font-size:20px;margin-bottom:6px">${ic("lock", "sm")} رمز التلفون</h2><p class="tiny" style="margin-bottom:14px">افتح تطبيق الرموز على تلفونك واكتب رمز نتاجاتي.</p>
        <form id="mfF">${codeField("mfC")}<p class="tiny" id="mfE" role="alert" style="color:var(--bad,#b42318);min-height:22px;margin-top:8px"></p><button class="btn primary block" id="mfB">دخول</button></form>
        <button class="btn ghost block" id="mfO" style="margin-top:8px">تسجيل الخروج</button>`);
      const c = v.querySelector("#mfC"), b = v.querySelector("#mfB"), er = v.querySelector("#mfE"); c.focus(); let busy = false;
      const go = async () => { const code = digits(c.value); if (code.length !== 6) { er.textContent = "اكتب 6 أرقام."; return; } if (busy) return; busy = b.disabled = true; er.textContent = "";
        try { await check(code, list); v.classList.add("hide"); v.innerHTML = ""; done(true); } catch (e) { er.textContent = why(e); c.value = ""; c.focus(); busy = b.disabled = false; } };
      v.querySelector("#mfF").onsubmit = (e) => { e.preventDefault(); go(); }; c.oninput = () => { c.value = digits(c.value); if (c.value.length === 6) go(); };
      v.querySelector("#mfO").onclick = async () => { await T.sb.auth.signOut(); location.replace("index.html"); };
    });
  }

  // ربط تطبيق: QR للكمبيوتر، ورابط ومفتاح للتلفون نفسه
  async function enroll(after) {
    let d; try { const f = await factors(); for (const x of f.off) await mfa().unenroll({ factorId: x.id });
      const r = await mfa().enroll({ factorType: "totp", issuer: "Nitajati", friendlyName: "تلفون " + (f.on.length + 1) + " " + Date.now().toString(36) }); if (r.error) throw r.error; d = r.data; } catch (e) { return toast("تعذّر بدء الربط: " + ((e && e.message) || e), true); }
    const uri = /^otpauth:\/\//.test(d.totp.uri || "") ? d.totp.uri : "", qr = /^data:image\/svg\+xml/.test(d.totp.qr_code || "") ? d.totp.qr_code : "";
    const b = U.openSheet(`<h3>${ic("lock", "sm")} ربط تطبيق الرموز</h3><ol style="margin:8px 18px 12px;line-height:2;font-size:15px"><li>نزّل Google Authenticator على تلفونك.</li><li>اضغط + داخل التطبيق وصوّر هذا المربع.</li><li>اكتب الرمز الذي يظهر لك.</li></ol>
      ${qr ? `<div style="background:#fff;border-radius:12px;padding:12px;width:204px;margin:0 auto"><img alt="رمز QR للربط" width="180" height="180" style="display:block" id="enQ"></div>` : ""}
      <details style="margin:12px 0"><summary class="tiny" style="cursor:pointer">أنا فاتح الصفحة من نفس التلفون</summary><div style="margin-top:8px">${uri ? `<a class="btn outline sm" id="enL">افتح تطبيق الرموز</a>` : ""}<p class="tiny" style="margin:8px 0 4px">أو انسخ المفتاح إلى التطبيق (لا تعطه لأحد):</p><input class="input mono" dir="ltr" readonly value="${esc(d.totp.secret)}" id="enS"></div></details>
      ${codeField("enC")}<p class="tiny" id="enE" role="alert" style="color:var(--bad,#b42318);min-height:22px;margin-top:8px"></p><div class="row"><button class="btn primary grow" id="enOk">تفعيل</button><button class="btn ghost" id="enNo">إلغاء</button></div>`);
    if (qr) b.querySelector("#enQ").src = qr; if (uri) b.querySelector("#enL").href = uri; b.querySelector("#enS").onclick = (e) => e.target.select();
    const c = b.querySelector("#enC"), ok = b.querySelector("#enOk"); c.oninput = () => (c.value = digits(c.value));
    b.querySelector("#enNo").onclick = () => { mfa().unenroll({ factorId: d.id }).catch(() => {}); U.closeSheet(); };
    ok.onclick = async () => { const code = digits(c.value); if (code.length !== 6) return (b.querySelector("#enE").textContent = "اكتب 6 أرقام."); ok.disabled = true;
      const { error } = await mfa().challengeAndVerify({ factorId: d.id, code }); if (error) { b.querySelector("#enE").textContent = why(error); ok.disabled = false; c.value = ""; return c.focus(); }
      U.closeSheet(); toast("تفعّل رمز التلفون"); if (after) after(); };
  }

  // قبل فتح لوحة الإدارة
  async function gate() {
    let f; try { f = await factors(); } catch (e) { f = { on: [] }; }
    if (f.on.length) { const { data } = await mfa().getAuthenticatorAssuranceLevel(); if (!data || data.currentLevel !== "aal2") await ask(f.on); }
    T.mfaOn = f.on.length > 0;
  }
  // بطاقة «حسابي»
  async function card(el) {
    const box = el.querySelector("#mfBox"); if (!box) return; let f; try { f = await factors(); } catch (e) { box.innerHTML = '<p class="tiny">تعذّر تحميل حالة رمز التلفون.</p>'; return; }
    T.mfaOn = f.on.length > 0; const re = () => { card(el); banner(); };
    box.innerHTML = `<h3 style="font-size:16px;margin-bottom:8px">${ic("shield", "sm")} رمز التلفون ${f.on.length ? '<span class="pill open">مفعّل</span>' : '<span class="pill bad">غير مفعّل</span>'}</h3>
      <p class="tiny" style="line-height:1.9;margin-bottom:12px">${f.on.length ? "لا أحد يفتح لوحة الإدارة بدون رمز من تلفونك، حتى لو عرف كلمة السر. اربط جهازًا ثانيًا احتياطًا لو ضاع تلفونك." : "الآن من يعرف كلمة سرك يفتح لوحة الإدارة. اربط تطبيق الرموز حتى يُطلب رمز من تلفونك أيضًا."}</p>
      <div class="row wrap" style="gap:8px"><button class="btn ${f.on.length ? "outline" : "primary"}" id="mfAdd">${f.on.length ? "ربط جهاز ثانٍ" : "تفعيل الآن"}</button>${f.on.length > 1 ? `<button class="btn ghost" id="mfDel">إزالة أقدم جهاز</button>` : ""}</div>`;
    box.querySelector("#mfAdd").onclick = () => enroll(re);
    const del = box.querySelector("#mfDel"); if (del) del.onclick = async () => { if (!(await U.confirmSheet("إزالة أقدم جهاز؟", "لن يعمل الرمز من ذلك الجهاز بعد الآن.", "إزالة", true))) return; const old = f.on.slice().sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))[0]; const { error } = await mfa().unenroll({ factorId: old.id }); toast(error ? why(error) : "أُزيل الجهاز", !!error); re(); };
  }
  // تذكير ثابت أعلى اللوحة حتى يتفعّل
  function banner() {
    let n = $("mfBan"); if (T.mfaOn) { if (n) n.remove(); return; } if (n) return;
    n = document.createElement("div"); n.id = "mfBan"; n.className = "card pad row sp wrap"; n.style.cssText = "gap:10px;margin:14px 14px 0"; n.innerHTML = `<span>${ic("shield", "sm")} <b>لوحتك محمية بكلمة سر فقط.</b> فعّل رمز التلفون.</span><button class="btn primary sm">تفعيل الآن</button>`;
    n.querySelector("button").onclick = () => enroll(() => { T.mfaOn = true; banner(); T.route(); }); const v = $("view"); v.parentNode.insertBefore(n, v);
  }
  T.mfa = { gate, card, banner, enroll };
})();
