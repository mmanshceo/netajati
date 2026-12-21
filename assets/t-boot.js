// التشغيل: السمة، الهيكل، الدخول، تحميل البيانات الموحّد، ثم التوجيه
(function () {
  const { $, toast } = U;
  U.initSkin("teacher");
  T.buildShell();
  async function boot() {
    $("vLogin").classList.add("hide"); $("app").classList.remove("hide");
    $("view").innerHTML = '<div class="loading"><span class="spin"></span>جارٍ تحميل المنظومة…</div>';
    try { await T.loadAll(); }
    catch (e) {
      $("view").innerHTML = T.empty("alert", "تعذّر تحميل البيانات", U.esc(e.message), '<button class="btn primary" style="margin-top:12px" onclick="location.reload()">إعادة المحاولة</button>');
      if (/JWT|session|auth/i.test(e.message)) { await T.sb.auth.signOut(); location.replace("index.html"); }
      return;
    }
    if (!location.hash) location.hash = "#dash";
    T.route();
  }
  window.addEventListener("hashchange", () => T.route());
  T.wireLogin(boot);
  // بدون جلسة أو بحساب غير معلّم ← صفحة الدخول أو صفحة صاحب الحساب
  T.sb.auth.getSession().then(async ({ data }) => {
    if (!data.session) return location.replace("index.html");
    const r = await T.sb.rpc("my_account");
    const a = r.data || {};
    if (a.role !== "teacher") return location.replace(a.role ? "hub.html" : "index.html");
    if (!a.survey_done) return location.replace("survey.html");
    // صفحة «زوّار القسم العام» لصاحب المنصة فقط: نخفيها عن باقي المعلّمين
    T.S.owner = !!a.owner;
    if (!T.S.owner) { document.querySelectorAll('[data-v="visitors"]').forEach((e) => e.remove()); if (/^#visitors/.test(location.hash)) location.hash = "#dash"; }
    boot();
  });
  // تحديث صامت للبيانات كل ٣ دقائق إن كانت الصفحة ظاهرة (مثلًا بعد تسليم الطلبة)
  setInterval(async () => {
    if (document.hidden || !T.S.ready || ["grid", "marks", "people", "settings"].includes(T.S.cur) || document.querySelector(".sheet.on")) return;
    try { await T.refreshExams(); T.fillShell(); } catch (e) {}
  }, 180000);
})();
