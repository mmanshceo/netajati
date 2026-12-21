// حساب المستخدم المشترك بين الصفحات (Supabase Auth)
(function () {
  const C = window.APP_CONFIG || {};
  const sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" }
  });

  async function session() { const { data } = await sb.auth.getSession(); return data.session || null; }
  async function rpc(fn, args) {
    const { data, error } = await sb.rpc(fn, args || {});
    if (error) throw new Error(error.message);
    return data;
  }
  async function account() { return (await session()) ? rpc("my_account") : null; }

  // الصفحة المناسبة لكل نوع حساب
  function home(a) {
    if (!a || !a.role) return "index.html";
    if (!a.survey_done && !a.owner) return "survey.html";   // صاحب المنصة معفى   // أسئلة البداية إلزامية مرة واحدة بعد إنشاء الحساب
    // منظومة المعلّم (لوحة القيادة وما فيها) لصاحب المنصة فقط؛ باقي المعلّمين لقسم المعلّم في المنصة
    if (a.role === "teacher" && a.owner) return "teacher.html";
    return "hub.html";
  }

  // صفحة تحتاج حسابًا: بدون جلسة نرجع لصفحة الدخول
  async function guard(roles) {
    const a = await account().catch(() => null);
    if (!a || !a.role) { location.replace("index.html"); return null; }
    if (!a.survey_done && !a.owner && !/survey\.html$/.test(location.pathname)) { location.replace("survey.html"); return null; }
    if (roles && roles.indexOf(a.role) < 0) { location.replace(home(a)); return null; }
    return a;
  }

  async function signOut() {
    try { await sb.auth.signOut(); } catch (e) {}
    try { sessionStorage.removeItem("nitajati_st_token"); } catch (e) {}
    location.replace("index.html");
  }

  // إشارة فورية من الخادم عند الحظر أو الحذف: نفحص الحساب في اللحظة نفسها
  (async () => { try { const s = await session(); if (!s || !s.user || !sb.channel) return;
    sb.channel("acct-" + s.user.id).on("broadcast", { event: "check" }, () => window.__acctPing && window.__acctPing()).subscribe((st) => { if (st === "SUBSCRIBED" && window.__acctPing) window.__acctPing(); });
  } catch (e) {} })();

  window.NA = { sb, session, rpc, account, home, guard, signOut };
})();
